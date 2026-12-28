import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import {
  createNeighborhood,
  DRILL,
  expectDenied,
  FIRST_PAGE,
  TODAY,
} from "./test.setup";

const TENT = {
  name: "Tent",
  category: "camping",
  condition: "worn",
  description: "Sleeps four.",
} as const;

describe("listPublic", () => {
  test("returns only name and category to signed-out visitors", async () => {
    const { t } = await createNeighborhood();
    expect(await t.query(api.tools.listPublic, {})).toEqual([
      { name: "Cordless drill", category: "power_tools" },
    ]);
  });
});

describe("browse", () => {
  const args = { today: TODAY, paginationOpts: FIRST_PAGE };

  test("shows the owner's short name and badge, and no ids of people", async () => {
    const { owner, borrower } = await createNeighborhood();
    const { page } = await borrower.as.query(api.tools.browse, args);
    expect(page).toHaveLength(1);
    expect(page[0]).toMatchObject({
      isMine: false,
      isAvailable: true,
      owner: { displayName: "Olu O.", isTrustedLender: false },
    });
    expect(JSON.stringify(page)).not.toContain(owner.id);
  });

  test("filters by category", async () => {
    const { owner, borrower } = await createNeighborhood();
    await owner.as.mutation(api.tools.create, TENT);
    const { page } = await borrower.as.query(api.tools.browse, {
      ...args,
      category: "camping",
    });
    expect(page.map((tool) => tool.name)).toEqual(["Tent"]);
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
