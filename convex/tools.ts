import {
  paginationOptsValidator,
  paginationResultValidator,
} from "convex/server";
import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { requireUser } from "./lib/auth";
import { assertIsoDate, isBooked, toIsoDate } from "./lib/dates";
import { fail } from "./lib/errors";
import { assertNotTooMany } from "./lib/limits";
import { getActiveLoans } from "./lib/loans";
import { getListedTool, removeListing } from "./lib/tools";
import { toolCategory, toolCondition, toolPicture } from "./lib/validators";

const PUBLIC_LIST_LIMIT = 100;
const MY_LIST_LIMIT = 200;

const toolFields = {
  name: v.string(),
  category: toolCategory,
  condition: toolCondition,
  description: v.string(),
  picture: toolPicture,
};

const toolWithAvailability = {
  _id: v.id("tools"),
  ...toolFields,
  isAvailable: v.boolean(),
  // Dates only: who has the tool is between the owner and the borrower.
  bookedRanges: v.array(
    v.object({ startDate: v.string(), endDate: v.string() }),
  ),
};

function cleanText(label: string, value: string, maxLength: number): string {
  const text = value.trim();
  if (text === "") fail("INVALID_INPUT", `${label} is required.`);
  if (text.length > maxLength) {
    fail("INVALID_INPUT", `${label} can be at most ${maxLength} characters.`);
  }
  return text;
}

type ToolFields = Pick<Doc<"tools">, keyof typeof toolFields>;

function cleanToolFields(fields: ToolFields): ToolFields {
  return {
    name: cleanText("Name", fields.name, 80),
    category: fields.category,
    condition: fields.condition,
    description: cleanText("Description", fields.description, 500),
    picture: fields.picture,
  };
}

async function withAvailability(
  ctx: QueryCtx,
  tool: Doc<"tools">,
  today: string,
) {
  const activeLoans = await getActiveLoans(ctx, tool._id);
  return {
    _id: tool._id,
    name: tool.name,
    category: tool.category,
    condition: tool.condition,
    description: tool.description,
    picture: tool.picture,
    // No end-date check: a tool that is overdue is still not on the shelf.
    isAvailable: activeLoans.every((loan) => loan.startDate > today),
    bookedRanges: activeLoans.map(({ startDate, endDate }) => ({
      startDate,
      endDate,
    })),
  };
}

// The one query that works signed out. The `returns` validator makes Convex
// reject any extra field, so owner details cannot leak in by accident later.
export const listPublic = query({
  args: {},
  returns: v.array(v.object({ name: v.string(), category: toolCategory })),
  handler: async (ctx) => {
    // Convex advises against the clock in queries because live results can go
    // stale. Accepted here: the alternative is letting anonymous callers pass a
    // date and work out when each tool is away.
    // eslint-disable-next-line @convex-dev/no-time-or-random-in-queries
    const today = toIsoDate(Date.now());
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_status", (q) => q.eq("status", "listed"))
      .order("desc")
      .take(PUBLIC_LIST_LIMIT);

    const checked = await Promise.all(
      tools.map((tool) => withAvailability(ctx, tool, today)),
    );
    return checked
      .filter((tool) => tool.isAvailable)
      .map(({ name, category }) => ({ name, category }));
  },
});

const toolForNeighbors = {
  ...toolWithAvailability,
  isMine: v.boolean(),
  owner: v.object({
    displayName: v.string(),
    isTrustedLender: v.boolean(),
  }),
};

async function forNeighbors(
  ctx: QueryCtx,
  tool: Doc<"tools">,
  viewer: Doc<"users">,
  today: string,
) {
  const owner = await ctx.db.get("users", tool.ownerId);
  return {
    ...(await withAvailability(ctx, tool, today)),
    isMine: tool.ownerId === viewer._id,
    owner: {
      displayName: owner?.displayName ?? "Neighbor",
      isTrustedLender: owner?.isTrustedLender ?? false,
    },
  };
}

// `today` is the viewer's local date. It only affects what is displayed; the
// rules in the mutations use the server's clock.
//
// Booked tools are dropped after the page is read, since no index can answer
// "free on these dates". So a page can come back short, or empty, with more
// still to come: `isDone` says when to stop, not the number of tools.
export const browse = query({
  args: {
    today: v.string(),
    category: v.optional(toolCategory),
    // Only tools that are free on all of these days.
    freeDuring: v.optional(
      v.object({ startDate: v.string(), endDate: v.string() }),
    ),
    paginationOpts: paginationOptsValidator,
  },
  returns: paginationResultValidator(v.object(toolForNeighbors)),
  handler: async (ctx, { today, category, freeDuring, paginationOpts }) => {
    const user = await requireUser(ctx);
    assertIsoDate(today);
    if (freeDuring) {
      assertIsoDate(freeDuring.startDate);
      assertIsoDate(freeDuring.endDate);
    }

    const listed =
      category === undefined
        ? ctx.db
            .query("tools")
            .withIndex("by_status", (q) => q.eq("status", "listed"))
        : ctx.db
            .query("tools")
            .withIndex("by_status_and_category", (q) =>
              q.eq("status", "listed").eq("category", category),
            );
    const result = await listed.order("desc").paginate(paginationOpts);
    const tools = await Promise.all(
      result.page.map((tool) => forNeighbors(ctx, tool, user, today)),
    );
    return {
      ...result,
      page: freeDuring
        ? tools.filter((tool) => !isBooked(tool.bookedRanges, freeDuring, today))
        : tools,
    };
  },
});

// Null when the tool was removed or never existed. The id comes from the page
// address, so it is plain text until `normalizeId` has checked it.
export const get = query({
  args: { toolId: v.string(), today: v.string() },
  returns: v.union(v.null(), v.object(toolForNeighbors)),
  handler: async (ctx, { toolId, today }) => {
    const user = await requireUser(ctx);
    assertIsoDate(today);
    const id = ctx.db.normalizeId("tools", toolId);
    const tool = id === null ? null : await ctx.db.get("tools", id);
    if (tool === null || tool.status !== "listed") return null;
    return await forNeighbors(ctx, tool, user, today);
  },
});

export const listMine = query({
  args: { today: v.string() },
  returns: v.array(v.object(toolWithAvailability)),
  handler: async (ctx, { today }) => {
    const user = await requireUser(ctx);
    assertIsoDate(today);
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_owner_and_status", (q) =>
        q.eq("ownerId", user._id).eq("status", "listed"),
      )
      .order("desc")
      .take(MY_LIST_LIMIT);
    return await Promise.all(
      tools.map((tool) => withAvailability(ctx, tool, today)),
    );
  },
});

export const create = mutation({
  args: toolFields,
  returns: v.id("tools"),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    await assertNotTooMany(ctx, "listTool", user._id);
    return await ctx.db.insert("tools", {
      ...cleanToolFields(args),
      ownerId: user._id,
      status: "listed",
    });
  },
});

export const update = mutation({
  args: { toolId: v.id("tools"), ...toolFields },
  returns: v.null(),
  handler: async (ctx, { toolId, ...fields }) => {
    const user = await requireUser(ctx);
    const tool = await getListedTool(ctx, toolId);
    if (tool.ownerId !== user._id) {
      fail("FORBIDDEN", "You can only edit your own listings.");
    }
    await ctx.db.patch("tools", toolId, cleanToolFields(fields));
    return null;
  },
});

export const remove = mutation({
  args: { toolId: v.id("tools") },
  returns: v.null(),
  handler: async (ctx, { toolId }) => {
    const user = await requireUser(ctx);
    const tool = await getListedTool(ctx, toolId);
    if (tool.ownerId !== user._id) {
      fail("FORBIDDEN", "You can only delete your own listings.");
    }
    if ((await getActiveLoans(ctx, toolId)).length > 0) {
      fail(
        "TOOL_ON_LOAN",
        "This tool is on loan or booked. Finish or cancel the loan first.",
      );
    }
    await removeListing(ctx, toolId, user._id);
    return null;
  },
});
