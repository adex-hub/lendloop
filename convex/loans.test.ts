import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import {
  createNeighborhood,
  expectDenied,
  getEventTypes,
  getLoan,
  requestLoan,
  setDay,
  TODAY,
} from "./test.setup";

// A neighborhood where the borrower's loan (15 to 17 March) is approved.
async function createApprovedLoan() {
  const hood = await createNeighborhood();
  const loanId = await requestLoan(
    hood.borrower,
    hood.toolId,
    "2027-03-15",
    "2027-03-17",
  );
  await hood.owner.as.mutation(api.loans.approve, { loanId });
  return { ...hood, loanId };
}

describe("request", () => {
  test("creates a pending request that both sides can see", async () => {
    const { t, owner, borrower, toolId } = await createNeighborhood();
    const loanId = await requestLoan(borrower, toolId, TODAY, "2027-03-12");
    expect(await borrower.as.query(api.loans.listMyRequests, {})).toMatchObject([
      { _id: loanId, status: "pending", ownerName: "Olu O." },
    ]);
    expect(await owner.as.query(api.loans.listIncoming, {})).toMatchObject([
      {
        _id: loanId,
        status: "pending",
        borrowerName: "Bea O.",
        toolId,
        picture: "drill",
      },
    ]);
    expect(await getEventTypes(t, loanId)).toEqual(["requested"]);
  });

  test("denied for your own tool, even for an admin", async () => {
    const { owner, admin, toolId } = await createNeighborhood();
    await expectDenied(requestLoan(owner, toolId, TODAY, TODAY), "OWN_TOOL");
    const adminTool = await admin.as.mutation(api.tools.create, {
      name: "Rake",
      category: "garden",
      condition: "good",
      description: "Leaves.",
      picture: "toolbox",
    });
    await expectDenied(requestLoan(admin, adminTool, TODAY, TODAY), "OWN_TOOL");
  });

  test("denied when signed out", async () => {
    const { t, toolId } = await createNeighborhood();
    await expectDenied(
      t.mutation(api.loans.request, {
        toolId,
        startDate: TODAY,
        endDate: TODAY,
      }),
      "UNAUTHENTICATED",
    );
  });

  test("denied for invalid dates", async () => {
    const { borrower, toolId } = await createNeighborhood();
    await expectDenied(
      requestLoan(borrower, toolId, "2027-03-12", "2027-03-11"),
      "INVALID_INPUT",
    );
  });

  test("denied when the dates touch an approved loan, allowed right after", async () => {
    const { stranger, toolId } = await createApprovedLoan();
    await expectDenied(
      requestLoan(stranger, toolId, "2027-03-17", "2027-03-19"),
      "DATES_UNAVAILABLE",
    );
    await requestLoan(stranger, toolId, "2027-03-18", "2027-03-19");
  });

  test("an overdue tool stays booked up to today, not beyond", async () => {
    const { stranger, toolId } = await createApprovedLoan();
    setDay("2027-03-25");
    await expectDenied(
      requestLoan(stranger, toolId, "2027-03-25", "2027-03-28"),
      "DATES_UNAVAILABLE",
    );
    await requestLoan(stranger, toolId, "2027-04-01", "2027-04-02");
  });

  test("denied for a second overlapping request, allowed for other dates or people", async () => {
    const { borrower, stranger, toolId } = await createNeighborhood();
    await requestLoan(borrower, toolId, "2027-03-15", "2027-03-17");
    await expectDenied(
      requestLoan(borrower, toolId, "2027-03-17", "2027-03-18"),
      "DUPLICATE_REQUEST",
    );
    await requestLoan(borrower, toolId, "2027-03-20", "2027-03-21");
    await requestLoan(stranger, toolId, "2027-03-15", "2027-03-17");
  });
});

describe("approve", () => {
  test("the owner can approve", async () => {
    const { t, loanId } = await createApprovedLoan();
    expect((await getLoan(t, loanId)).status).toBe("approved");
    expect(await getEventTypes(t, loanId)).toEqual(["requested", "approved"]);
  });

  test("denied for everyone but the owner", async () => {
    const { t, borrower, stranger, admin, toolId } = await createNeighborhood();
    const loanId = await requestLoan(borrower, toolId, TODAY, TODAY);
    const approve = api.loans.approve;
    await expectDenied(borrower.as.mutation(approve, { loanId }), "FORBIDDEN");
    await expectDenied(stranger.as.mutation(approve, { loanId }), "NOT_FOUND");
    await expectDenied(admin.as.mutation(approve, { loanId }), "NOT_FOUND");
    await expectDenied(t.mutation(approve, { loanId }), "UNAUTHENTICATED");
    expect((await getLoan(t, loanId)).status).toBe("pending");
  });

  test("denied once an overlapping request has been approved", async () => {
    const { t, owner, borrower, stranger, toolId } = await createNeighborhood();
    const first = await requestLoan(borrower, toolId, "2027-03-15", "2027-03-17");
    const second = await requestLoan(stranger, toolId, "2027-03-17", "2027-03-18");
    await owner.as.mutation(api.loans.approve, { loanId: first });
    await expectDenied(
      owner.as.mutation(api.loans.approve, { loanId: second }),
      "DATES_UNAVAILABLE",
    );
    expect((await getLoan(t, second)).status).toBe("pending");

    // The second request is still open, so it can go ahead if the first falls through.
    await borrower.as.mutation(api.loans.cancel, { loanId: first });
    await owner.as.mutation(api.loans.approve, { loanId: second });
  });

  test("denied when the start date has passed", async () => {
    const { owner, borrower, toolId } = await createNeighborhood();
    const loanId = await requestLoan(borrower, toolId, TODAY, "2027-03-20");
    setDay("2027-03-12");
    await expectDenied(
      owner.as.mutation(api.loans.approve, { loanId }),
      "REQUEST_EXPIRED",
    );
  });

  test("denied twice, and after declining", async () => {
    const { owner, stranger, toolId, loanId } = await createApprovedLoan();
    await expectDenied(
      owner.as.mutation(api.loans.approve, { loanId }),
      "INVALID_STATE",
    );
    const other = await requestLoan(stranger, toolId, TODAY, TODAY);
    await owner.as.mutation(api.loans.decline, { loanId: other });
    await expectDenied(
      owner.as.mutation(api.loans.approve, { loanId: other }),
      "INVALID_STATE",
    );
  });
});

describe("decline", () => {
  test("the owner can decline a pending request, once", async () => {
    const { t, owner, borrower, toolId } = await createNeighborhood();
    const loanId = await requestLoan(borrower, toolId, TODAY, TODAY);
    await owner.as.mutation(api.loans.decline, { loanId });
    expect((await getLoan(t, loanId)).status).toBe("declined");
    await expectDenied(
      owner.as.mutation(api.loans.decline, { loanId }),
      "INVALID_STATE",
    );
  });

  test("denied for everyone but the owner", async () => {
    const { t, borrower, stranger, admin, toolId } = await createNeighborhood();
    const loanId = await requestLoan(borrower, toolId, TODAY, TODAY);
    const decline = api.loans.decline;
    await expectDenied(borrower.as.mutation(decline, { loanId }), "FORBIDDEN");
    await expectDenied(stranger.as.mutation(decline, { loanId }), "NOT_FOUND");
    await expectDenied(admin.as.mutation(decline, { loanId }), "NOT_FOUND");
    await expectDenied(t.mutation(decline, { loanId }), "UNAUTHENTICATED");
  });
});

describe("cancel", () => {
  test("the borrower can withdraw a pending request; the owner cannot", async () => {
    const { t, owner, borrower, toolId } = await createNeighborhood();
    const loanId = await requestLoan(borrower, toolId, TODAY, TODAY);
    await expectDenied(
      owner.as.mutation(api.loans.cancel, { loanId }),
      "FORBIDDEN",
    );
    await borrower.as.mutation(api.loans.cancel, { loanId });
    expect((await getLoan(t, loanId)).status).toBe("cancelled");
  });

  test.each(["owner", "borrower"] as const)(
    "the %s can cancel an approved loan before it starts",
    async (who) => {
      const hood = await createApprovedLoan();
      await hood[who].as.mutation(api.loans.cancel, { loanId: hood.loanId });
      expect((await getLoan(hood.t, hood.loanId)).status).toBe("cancelled");
    },
  );

  test("denied once the loan has started or is finished", async () => {
    const { owner, borrower, loanId } = await createApprovedLoan();
    setDay("2027-03-15");
    await expectDenied(
      borrower.as.mutation(api.loans.cancel, { loanId }),
      "INVALID_STATE",
    );
    await owner.as.mutation(api.loans.markReturned, { loanId });
    await expectDenied(
      borrower.as.mutation(api.loans.cancel, { loanId }),
      "INVALID_STATE",
    );
  });

  test("denied for people who are not involved", async () => {
    const { t, stranger, admin, loanId } = await createApprovedLoan();
    const cancel = api.loans.cancel;
    await expectDenied(stranger.as.mutation(cancel, { loanId }), "NOT_FOUND");
    await expectDenied(admin.as.mutation(cancel, { loanId }), "NOT_FOUND");
    await expectDenied(t.mutation(cancel, { loanId }), "UNAUTHENTICATED");
  });
});

describe("markReturned", () => {
  test("the owner can confirm a return, and only once", async () => {
    const { t, owner, loanId } = await createApprovedLoan();
    setDay("2027-03-17");
    await owner.as.mutation(api.loans.markReturned, { loanId });
    await expectDenied(
      owner.as.mutation(api.loans.markReturned, { loanId }),
      "INVALID_STATE",
    );
    expect(await getEventTypes(t, loanId)).toEqual([
      "requested",
      "approved",
      "returned",
    ]);
  });

  test("denied for everyone but the owner", async () => {
    const { t, borrower, stranger, admin, loanId } = await createApprovedLoan();
    setDay("2027-03-17");
    const markReturned = api.loans.markReturned;
    await expectDenied(
      borrower.as.mutation(markReturned, { loanId }),
      "FORBIDDEN",
    );
    await expectDenied(
      stranger.as.mutation(markReturned, { loanId }),
      "NOT_FOUND",
    );
    await expectDenied(admin.as.mutation(markReturned, { loanId }), "NOT_FOUND");
    await expectDenied(t.mutation(markReturned, { loanId }), "UNAUTHENTICATED");
  });

  test("denied for a pending request or a loan that has not started", async () => {
    const { owner, stranger, toolId, loanId } = await createApprovedLoan();
    await expectDenied(
      owner.as.mutation(api.loans.markReturned, { loanId }),
      "INVALID_STATE",
    );
    const pending = await requestLoan(stranger, toolId, TODAY, TODAY);
    await expectDenied(
      owner.as.mutation(api.loans.markReturned, { loanId: pending }),
      "INVALID_STATE",
    );
  });
});

describe("listMyRequests and listIncoming", () => {
  test("never show other people's loans, even to an admin", async () => {
    const { stranger, admin } = await createApprovedLoan();
    for (const { as } of [stranger, admin]) {
      expect(await as.query(api.loans.listMyRequests, {})).toEqual([]);
      expect(await as.query(api.loans.listIncoming, {})).toEqual([]);
    }
  });

  test("denied when signed out", async () => {
    const { t } = await createApprovedLoan();
    await expectDenied(
      t.query(api.loans.listMyRequests, {}),
      "UNAUTHENTICATED",
    );
    await expectDenied(t.query(api.loans.listIncoming, {}), "UNAUTHENTICATED");
  });
});
