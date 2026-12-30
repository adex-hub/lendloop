import type { FunctionReturnType } from "convex/server";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import {
  createNeighborhood,
  DRILL,
  expectDenied,
  FIRST_PAGE,
  getEventTypes,
  getLoan,
  requestLoan,
  setDay,
  TODAY,
} from "./test.setup";

const TENT = {
  name: "Tent",
  category: "camping",
  condition: "worn",
  description: "Sleeps four.",
  picture: "tent",
} as const;

describe("listPublic", () => {
  test("returns only name and category to signed-out visitors", async () => {
    const { t } = await createNeighborhood();
    expect(await t.query(api.tools.listPublic, {})).toEqual([
      { name: "Cordless drill", category: "power_tools" },
    ]);
  });

  test("hides tools that are out, overdue or removed", async () => {
    const { t, owner, borrower, toolId } = await createNeighborhood();
    const loanId = await requestLoan(borrower, toolId, TODAY, "2027-03-12");
    expect(await t.query(api.tools.listPublic, {})).toHaveLength(1);

    await owner.as.mutation(api.loans.approve, { loanId });
    expect(await t.query(api.tools.listPublic, {})).toEqual([]);

    setDay("2027-03-20");
    expect(await t.query(api.tools.listPublic, {})).toEqual([]);

    await owner.as.mutation(api.loans.markReturned, { loanId });
    expect(await t.query(api.tools.listPublic, {})).toHaveLength(1);

    await owner.as.mutation(api.tools.remove, { toolId });
    expect(await t.query(api.tools.listPublic, {})).toEqual([]);
  });
});

describe("browse", () => {
  const args = { today: TODAY, paginationOpts: FIRST_PAGE };

  test("shows the owner's short name and badge, and no ids of people", async () => {
    const { owner, borrower } = await createNeighborhood();
    const { page: tools } = await borrower.as.query(api.tools.browse, args);
    expect(tools).toHaveLength(1);
    expect(tools[0]).toMatchObject({
      isMine: false,
      isAvailable: true,
      owner: { displayName: "Olu O.", isTrustedLender: false },
    });
    expect(JSON.stringify(tools)).not.toContain(owner.id);
  });

  test("filters by category", async () => {
    const { owner, borrower } = await createNeighborhood();
    await owner.as.mutation(api.tools.create, TENT);
    const { page: tools } = await borrower.as.query(api.tools.browse, {
      ...args,
      category: "camping",
    });
    expect(tools.map((tool) => tool.name)).toEqual(["Tent"]);
  });

  test("shows booked dates without saying who booked them", async () => {
    const { owner, borrower, stranger, toolId } = await createNeighborhood();
    const loanId = await requestLoan(borrower, toolId, "2027-03-15", "2027-03-16");
    await owner.as.mutation(api.loans.approve, { loanId });

    const { page: before } = await stranger.as.query(api.tools.browse, args);
    expect(before[0]).toMatchObject({
      isAvailable: true,
      bookedRanges: [{ startDate: "2027-03-15", endDate: "2027-03-16" }],
    });
    expect(JSON.stringify(before)).not.toContain(borrower.id);

    const { page: during } = await stranger.as.query(api.tools.browse, {
      ...args,
      today: "2027-03-15",
    });
    expect(during[0].isAvailable).toBe(false);
  });

  test("leaves out tools booked on any of the chosen days", async () => {
    const { owner, borrower, toolId } = await createNeighborhood();
    await owner.as.mutation(api.tools.create, TENT);
    const loanId = await requestLoan(borrower, toolId, "2027-03-15", "2027-03-16");
    const freeDuring = async (startDate: string, endDate: string) => {
      const { page } = await borrower.as.query(api.tools.browse, {
        ...args,
        freeDuring: { startDate, endDate },
      });
      return page.map((tool) => tool.name);
    };
    // A request nobody has approved yet does not hold the dates.
    expect(await freeDuring("2027-03-15", "2027-03-16")).toHaveLength(2);

    await owner.as.mutation(api.loans.approve, { loanId });
    expect(await freeDuring("2027-03-16", "2027-03-20")).toEqual(["Tent"]);
    expect(await freeDuring("2027-03-17", "2027-03-20")).toHaveLength(2);
  });

  test("an overdue tool is not free today, but is free later", async () => {
    const { owner, borrower, toolId } = await createNeighborhood();
    const loanId = await requestLoan(borrower, toolId, TODAY, "2027-03-12");
    await owner.as.mutation(api.loans.approve, { loanId });
    const today = "2027-03-20";
    setDay(today);
    const countFree = async (day: string) => {
      const { page } = await borrower.as.query(api.tools.browse, {
        ...args,
        today,
        freeDuring: { startDate: day, endDate: day },
      });
      return page.length;
    };
    expect(await countFree(today)).toBe(0);
    expect(await countFree("2027-03-21")).toBe(1);
  });

  test("an empty page in the middle does not end the list", async () => {
    const { owner, borrower } = await createNeighborhood();
    const day = { startDate: "2027-03-15", endDate: "2027-03-15" };
    const tentId = await owner.as.mutation(api.tools.create, TENT);
    await owner.as.mutation(api.tools.create, { ...TENT, name: "Stove" });
    const loanId = await requestLoan(borrower, tentId, day.startDate, day.endDate);
    await owner.as.mutation(api.loans.approve, { loanId });

    const pages: string[][] = [];
    let cursor: string | null = null;
    let isDone = false;
    while (!isDone) {
      const result: FunctionReturnType<typeof api.tools.browse> =
        await borrower.as.query(api.tools.browse, {
          today: TODAY,
          freeDuring: day,
          paginationOpts: { numItems: 1, cursor },
        });
      pages.push(result.page.map((tool) => tool.name));
      cursor = result.continueCursor;
      isDone = result.isDone;
    }
    expect(pages.slice(0, 3)).toEqual([["Stove"], [], ["Cordless drill"]]);
  });

  test("rejects dates that are not real days", async () => {
    const { borrower } = await createNeighborhood();
    await expectDenied(
      borrower.as.query(api.tools.browse, {
        ...args,
        freeDuring: { startDate: "2027-02-30", endDate: "2027-03-01" },
      }),
      "INVALID_INPUT",
    );
  });

  test("denied when signed out, or signed in without a profile", async () => {
    const { t } = await createNeighborhood();
    await expectDenied(t.query(api.tools.browse, args), "UNAUTHENTICATED");
    const newcomer = t.withIdentity({ subject: "newcomer" });
    await expectDenied(
      newcomer.query(api.tools.browse, args),
      "PROFILE_MISSING",
    );
  });
});

describe("get", () => {
  test("shows one listed tool as neighbors see it", async () => {
    const { owner, borrower, toolId } = await createNeighborhood();
    const args = { toolId, today: TODAY };
    const tool = await borrower.as.query(api.tools.get, args);
    expect(tool).toMatchObject({
      ...DRILL,
      isMine: false,
      owner: { displayName: "Olu O." },
    });
    expect(JSON.stringify(tool)).not.toContain(owner.id);
    expect(await owner.as.query(api.tools.get, args)).toMatchObject({
      isMine: true,
    });
  });

  test("is null for removed tools, made-up ids and ids of other things", async () => {
    const { owner, borrower, toolId } = await createNeighborhood();
    await owner.as.mutation(api.tools.remove, { toolId });
    for (const id of [toolId, "nonsense", owner.id]) {
      expect(
        await borrower.as.query(api.tools.get, { toolId: id, today: TODAY }),
      ).toBeNull();
    }
  });

  test("denied when signed out", async () => {
    const { t, toolId } = await createNeighborhood();
    await expectDenied(
      t.query(api.tools.get, { toolId, today: TODAY }),
      "UNAUTHENTICATED",
    );
  });
});

describe("listMine", () => {
  test("returns only the caller's listings", async () => {
    const { owner, borrower } = await createNeighborhood();
    await borrower.as.mutation(api.tools.create, TENT);
    const names = async (as: typeof owner.as) =>
      (await as.query(api.tools.listMine, { today: TODAY })).map((x) => x.name);
    expect(await names(owner.as)).toEqual(["Cordless drill"]);
    expect(await names(borrower.as)).toEqual(["Tent"]);
  });

  test("denied when signed out", async () => {
    const { t } = await createNeighborhood();
    await expectDenied(
      t.query(api.tools.listMine, { today: TODAY }),
      "UNAUTHENTICATED",
    );
  });
});

describe("create", () => {
  test("denied when signed out", async () => {
    const { t } = await createNeighborhood();
    await expectDenied(t.mutation(api.tools.create, DRILL), "UNAUTHENTICATED");
  });

  test("trims text", async () => {
    const { t, owner } = await createNeighborhood();
    const id = await owner.as.mutation(api.tools.create, {
      ...DRILL,
      name: "  Saw  ",
    });
    expect(await t.run((ctx) => ctx.db.get("tools", id))).toMatchObject({
      name: "Saw",
      ownerId: owner.id,
    });
  });

  test.each([
    ["an empty name", { name: "   " }],
    ["a long name", { name: "x".repeat(81) }],
    ["an empty description", { description: "" }],
    ["a long description", { description: "x".repeat(501) }],
  ])("rejects %s", async (_name, change) => {
    const { owner } = await createNeighborhood();
    await expectDenied(
      owner.as.mutation(api.tools.create, { ...DRILL, ...change }),
      "INVALID_INPUT",
    );
  });
});

describe("update", () => {
  test("the owner can edit their listing", async () => {
    const { t, owner, toolId } = await createNeighborhood();
    await owner.as.mutation(api.tools.update, {
      ...DRILL,
      toolId,
      condition: "worn",
    });
    expect(await t.run((ctx) => ctx.db.get("tools", toolId))).toMatchObject({
      condition: "worn",
      ownerId: owner.id,
    });
  });

  test("denied for other users, admins and signed-out visitors", async () => {
    const { t, stranger, admin, toolId } = await createNeighborhood();
    const args = { ...DRILL, toolId, name: "Hijacked" };
    await expectDenied(stranger.as.mutation(api.tools.update, args), "FORBIDDEN");
    await expectDenied(admin.as.mutation(api.tools.update, args), "FORBIDDEN");
    await expectDenied(t.mutation(api.tools.update, args), "UNAUTHENTICATED");
  });
});

describe("remove", () => {
  test("the owner can delete, which declines pending requests", async () => {
    const { t, owner, borrower, toolId } = await createNeighborhood();
    const loanId = await requestLoan(borrower, toolId, TODAY, TODAY);
    await owner.as.mutation(api.tools.remove, { toolId });

    expect((await getLoan(t, loanId)).status).toBe("declined");
    expect(await getEventTypes(t, loanId)).toEqual(["requested", "declined"]);
    await expectDenied(
      requestLoan(borrower, toolId, TODAY, TODAY),
      "NOT_FOUND",
    );
    await expectDenied(
      owner.as.mutation(api.tools.remove, { toolId }),
      "NOT_FOUND",
    );
  });

  test("past requests still show the deleted tool's name", async () => {
    const { owner, borrower, toolId } = await createNeighborhood();
    await requestLoan(borrower, toolId, TODAY, TODAY);
    await owner.as.mutation(api.tools.remove, { toolId });
    expect(await borrower.as.query(api.loans.listMyRequests, {})).toMatchObject([
      { toolName: "Cordless drill", status: "declined" },
    ]);
  });

  test("blocked while the tool is booked or out, allowed after return", async () => {
    const { owner, borrower, toolId } = await createNeighborhood();
    const loanId = await requestLoan(borrower, toolId, TODAY, TODAY);
    await owner.as.mutation(api.loans.approve, { loanId });
    await expectDenied(
      owner.as.mutation(api.tools.remove, { toolId }),
      "TOOL_ON_LOAN",
    );
    await owner.as.mutation(api.loans.markReturned, { loanId });
    await owner.as.mutation(api.tools.remove, { toolId });
  });

  test("denied for other users and signed-out visitors", async () => {
    const { t, stranger, toolId } = await createNeighborhood();
    await expectDenied(
      stranger.as.mutation(api.tools.remove, { toolId }),
      "FORBIDDEN",
    );
    await expectDenied(
      t.mutation(api.tools.remove, { toolId }),
      "UNAUTHENTICATED",
    );
  });
});
