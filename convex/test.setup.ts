/// <reference types="vite/client" />
import rateLimiter from "@convex-dev/rate-limiter/test";
import workpool from "@convex-dev/workpool/test";
import { convexTest } from "convex-test";
import { expect, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { ErrorCode } from "./lib/errors";
import schema from "./schema";

const modules = import.meta.glob(["./**/*.ts", "./_generated/*.js"]);

// Noon UTC, when "today" is 10 March at the earliest and 11 March at the latest.
export const TODAY = "2027-03-10";

export function setDay(day: string) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${day}T12:00:00Z`));
}

export type Backend = ReturnType<typeof convexTest<typeof schema.tables>>;

export function createBackend() {
  setDay(TODAY);
  const t = convexTest(schema, modules);
  workpool.register(t, "notificationPool");
  rateLimiter.register(t);
  return t;
}

export async function signUp(
  t: Backend,
  givenName: string,
  familyName = "Obi",
) {
  const as = t.withIdentity({ subject: givenName, givenName, familyName });
  const id = await as.mutation(api.users.syncProfile, {});
  return { as, id };
}

export async function signUpAdmin(t: Backend, givenName: string) {
  const admin = await signUp(t, givenName);
  await t.mutation(internal.users.setRole, { userId: admin.id, role: "admin" });
  return admin;
}

export type Person = Awaited<ReturnType<typeof signUp>>;

export const DRILL = {
  name: "Cordless drill",
  category: "power_tools",
  condition: "good",
  description: "18V, two batteries.",
  picture: "drill",
} as const;

// An owner with a listed drill, a borrower, an uninvolved neighbor, an admin.
export async function createNeighborhood() {
  const t = createBackend();
  const owner = await signUp(t, "Olu");
  const borrower = await signUp(t, "Bea");
  const stranger = await signUp(t, "Sam");
  const admin = await signUpAdmin(t, "Ada");
  const toolId = await owner.as.mutation(api.tools.create, DRILL);
  return { t, owner, borrower, stranger, admin, toolId };
}

export async function requestLoan(
  person: Person,
  toolId: Id<"tools">,
  startDate: string,
  endDate: string,
) {
  return await person.as.mutation(api.loans.request, {
    toolId,
    startDate,
    endDate,
  });
}

export async function getLoan(t: Backend, loanId: Id<"loans">) {
  const loan = await t.run((ctx) => ctx.db.get("loans", loanId));
  if (loan === null) throw new Error("Loan not found");
  return loan;
}

export async function getEventTypes(t: Backend, loanId: Id<"loans">) {
  const events = await t.run((ctx) =>
    ctx.db
      .query("loanEvents")
      .withIndex("by_loan", (q) => q.eq("loanId", loanId))
      .collect(),
  );
  return events.map((event) => event.type);
}

// Checks the error code, so a test cannot pass because of an unrelated failure.
export async function expectDenied(action: Promise<unknown>, code: ErrorCode) {
  await expect(action).rejects.toMatchObject({ data: { code } });
}

export const FIRST_PAGE = { numItems: 50, cursor: null };
