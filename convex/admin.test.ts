import { describe, expect, test } from "vitest";
import { api, internal } from "./_generated/api";
import {
  createNeighborhood,
  expectDenied,
  FIRST_PAGE,
  getLoan,
  requestLoan,
  TODAY,
} from "./test.setup";

const firstPage = { paginationOpts: FIRST_PAGE };

describe("every admin function", () => {
  test("is denied to ordinary users and signed-out visitors", async () => {
    const { t, owner, borrower, toolId } = await createNeighborhood();
    const trust = { userId: borrower.id, isTrustedLender: true };
    for (const [caller, code] of [
      [borrower.as, "FORBIDDEN"],
      [t, "UNAUTHENTICATED"],
    ] as const) {
      await expectDenied(caller.mutation(api.admin.removeTool, { toolId }), code);
      await expectDenied(caller.mutation(api.admin.setTrustedLender, trust), code);
      await expectDenied(caller.query(api.admin.listLoans, firstPage), code);
      await expectDenied(caller.query(api.admin.listUsers, firstPage), code);
    }
    // Owning the tool does not open the admin route either.
    await expectDenied(
      owner.as.mutation(api.admin.removeTool, { toolId }),
      "FORBIDDEN",
    );
  });

  test("stops working as soon as the admin role is taken away", async () => {
    const { t, admin } = await createNeighborhood();
    await admin.as.query(api.admin.listLoans, firstPage);
    await t.mutation(internal.users.setRole, { userId: admin.id, role: "user" });
    await expectDenied(admin.as.query(api.admin.listLoans, firstPage), "FORBIDDEN");
  });
});

describe("removeTool", () => {
  test("removes anyone's listing and declines pending requests", async () => {
    const { t, borrower, admin, toolId } = await createNeighborhood();
    const loanId = await requestLoan(borrower, toolId, TODAY, TODAY);
    await admin.as.mutation(api.admin.removeTool, { toolId });
    expect(await t.query(api.tools.listPublic, {})).toEqual([]);
    expect((await getLoan(t, loanId)).status).toBe("declined");
  });

  test("works during a loan, which the owner can still close", async () => {
    const { t, owner, borrower, admin, toolId } = await createNeighborhood();
    const loanId = await requestLoan(borrower, toolId, TODAY, TODAY);
    await owner.as.mutation(api.loans.approve, { loanId });
    await admin.as.mutation(api.admin.removeTool, { toolId });
    expect((await getLoan(t, loanId)).status).toBe("approved");
    await owner.as.mutation(api.loans.markReturned, { loanId });
    expect((await getLoan(t, loanId)).status).toBe("returned");
  });
});

test("setTrustedLender adds and removes the badge neighbors see", async () => {
  const { owner, borrower, admin } = await createNeighborhood();
  const badge = async () => {
    const { page } = await borrower.as.query(api.tools.browse, {
      today: TODAY,
      ...firstPage,
    });
    return page[0].owner.isTrustedLender;
  };
  for (const isTrustedLender of [true, false]) {
    await admin.as.mutation(api.admin.setTrustedLender, {
      userId: owner.id,
      isTrustedLender,
    });
    expect(await badge()).toBe(isTrustedLender);
  }
});

test("listLoans shows loans the admin is not part of", async () => {
  const { borrower, admin, toolId } = await createNeighborhood();
  await requestLoan(borrower, toolId, TODAY, TODAY);
  const { page } = await admin.as.query(api.admin.listLoans, firstPage);
  expect(page).toMatchObject([
    {
      toolName: "Cordless drill",
      ownerName: "Olu O.",
      borrowerName: "Bea O.",
      status: "pending",
    },
  ]);
});

test("listUsers does not expose sign-in identifiers", async () => {
  const { admin } = await createNeighborhood();
  const { page } = await admin.as.query(api.admin.listUsers, firstPage);
  expect(page).toHaveLength(4);
  for (const user of page) expect(user).not.toHaveProperty("tokenIdentifier");
});
