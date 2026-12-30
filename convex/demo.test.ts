import { expect, test } from "vitest";
import { api, internal } from "./_generated/api";
import { rangesOverlap } from "./lib/dates";
import {
  type Backend,
  createNeighborhood,
  expectDenied,
  FIRST_PAGE,
  requestLoan,
  TODAY,
} from "./test.setup";

async function countRows(t: Backend) {
  return await t.run(async (ctx) => ({
    users: (await ctx.db.query("users").collect()).length,
    tools: (await ctx.db.query("tools").collect()).length,
    loans: (await ctx.db.query("loans").collect()).length,
    loanEvents: (await ctx.db.query("loanEvents").collect()).length,
  }));
}

test("seed gives you requests to answer, two of which clash", async () => {
  const { t, owner } = await createNeighborhood();
  await t.mutation(internal.demo.seed, { userId: owner.id });

  const incoming = await owner.as.query(api.loans.listIncoming, {});
  const drills = incoming.filter(
    (loan) => loan.toolName.includes("drill") && loan.status === "pending",
  );
  expect(drills).toHaveLength(2);
  await owner.as.mutation(api.loans.approve, { loanId: drills[0]._id });
  await expectDenied(
    owner.as.mutation(api.loans.approve, { loanId: drills[1]._id }),
    "DATES_UNAVAILABLE",
  );
});

test("seed never books a tool twice, or lends anyone their own", async () => {
  const { t, owner } = await createNeighborhood();
  await t.mutation(internal.demo.seed, { userId: owner.id });
  const loans = await t.run((ctx) => ctx.db.query("loans").collect());
  const approved = loans.filter((loan) => loan.status === "approved");
  for (const a of approved) {
    const clashes = approved.filter(
      (b) => a !== b && a.toolId === b.toolId && rangesOverlap(a, b),
    );
    expect(clashes).toEqual([]);
  }
  expect(loans.filter((loan) => loan.ownerId === loan.borrowerId)).toEqual([]);
});

test("clear removes everything seed added and keeps what was there", async () => {
  const { t, owner, borrower, stranger, toolId } = await createNeighborhood();
  await requestLoan(borrower, toolId, TODAY, TODAY);
  const before = await countRows(t);

  await t.mutation(internal.demo.seed, { userId: owner.id });
  const seeded = await countRows(t);
  // Running it again replaces the demo data instead of doubling it.
  await t.mutation(internal.demo.seed, { userId: owner.id });
  expect(await countRows(t)).toEqual(seeded);

  // Real people asking for demo tools, a neighbor's and one on your account.
  const { page } = await stranger.as.query(api.tools.browse, {
    today: TODAY,
    paginationOpts: FIRST_PAGE,
  });
  for (const name of ["Jigsaw", "Pressure washer"]) {
    const tool = page.find((item) => item.name === name);
    if (!tool) throw new Error(`${name} is missing`);
    await requestLoan(stranger, tool._id, "2027-04-01", "2027-04-02");
  }

  await t.mutation(internal.demo.clear, {});
  expect(await countRows(t)).toEqual(before);
});

test("clear keeps a demo listing you made your own", async () => {
  const { t, owner } = await createNeighborhood();
  await t.mutation(internal.demo.seed, { userId: owner.id });
  const mine = await owner.as.query(api.tools.listMine, { today: TODAY });
  const ladder = mine.find((tool) => tool.name.includes("ladder"));
  if (!ladder) throw new Error("The ladder is missing");
  await owner.as.mutation(api.tools.update, {
    toolId: ladder._id,
    name: ladder.name,
    category: ladder.category,
    condition: ladder.condition,
    picture: ladder.picture,
    description: "My real ladder.",
  });
  await t.mutation(internal.demo.clear, {});
  const left = await owner.as.query(api.tools.listMine, { today: TODAY });
  expect(left.map((tool) => tool.name).sort()).toEqual([
    "Cordless drill",
    ladder.name,
  ]);
});
