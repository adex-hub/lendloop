import { expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import {
  createNeighborhood,
  DRILL,
  expectDenied,
  requestLoan,
  TODAY,
} from "./test.setup";

const REQUESTS = 10;
const LISTINGS = 20;

test("requesting and cancelling over and over is stopped", async () => {
  const { t, borrower, stranger, toolId } = await createNeighborhood();
  for (let i = 0; i < REQUESTS; i++) {
    const loanId = await requestLoan(borrower, toolId, TODAY, TODAY);
    await borrower.as.mutation(api.loans.cancel, { loanId });
  }
  await expectDenied(requestLoan(borrower, toolId, TODAY, TODAY), "TOO_MANY");
  const loans = await t.run((ctx) => ctx.db.query("loans").collect());
  expect(loans).toHaveLength(REQUESTS);

  // The limit is each person's own.
  await requestLoan(stranger, toolId, TODAY, TODAY);
});

test("the limit refills with time", async () => {
  const { borrower, toolId } = await createNeighborhood();
  for (let i = 0; i < REQUESTS; i++) {
    const loanId = await requestLoan(borrower, toolId, TODAY, TODAY);
    await borrower.as.mutation(api.loans.cancel, { loanId });
  }
  await expectDenied(requestLoan(borrower, toolId, TODAY, TODAY), "TOO_MANY");
  // One comes back every six minutes.
  vi.setSystemTime(Date.now() + 5 * 60 * 1000);
  await expectDenied(requestLoan(borrower, toolId, TODAY, TODAY), "TOO_MANY");
  vi.setSystemTime(Date.now() + 2 * 60 * 1000);
  await requestLoan(borrower, toolId, TODAY, TODAY);
});

test("a refused request does not count", async () => {
  const { owner, borrower, toolId } = await createNeighborhood();
  for (let i = 0; i < REQUESTS + 1; i++) {
    await expectDenied(requestLoan(owner, toolId, TODAY, TODAY), "OWN_TOOL");
  }
  await requestLoan(borrower, toolId, TODAY, TODAY);
  for (let i = 0; i < REQUESTS + 1; i++) {
    await expectDenied(
      requestLoan(borrower, toolId, TODAY, TODAY),
      "DUPLICATE_REQUEST",
    );
  }
  await requestLoan(borrower, toolId, "2027-03-20", "2027-03-20");
});

test("listing tools without end is stopped", async () => {
  const { stranger } = await createNeighborhood();
  for (let i = 0; i < LISTINGS; i++) {
    await stranger.as.mutation(api.tools.create, DRILL);
  }
  await expectDenied(stranger.as.mutation(api.tools.create, DRILL), "TOO_MANY");
});
