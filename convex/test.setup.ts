/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { expect, vi } from "vitest";
import { api, internal } from "./_generated/api";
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
  return convexTest(schema, modules);
}

export async function signUp(t: Backend, givenName: string, familyName = "Obi") {
  const as = t.withIdentity({ subject: givenName, givenName, familyName });
  const id = await as.mutation(api.users.syncProfile, {});
  return { as, id };
}

export async function signUpAdmin(t: Backend, givenName: string) {
  const admin = await signUp(t, givenName);
  await t.mutation(internal.users.setRole, { userId: admin.id, role: "admin" });
  return admin;
}

// Checks the error code, so a test cannot pass because of an unrelated failure.
export async function expectDenied(action: Promise<unknown>, code: ErrorCode) {
  await expect(action).rejects.toMatchObject({ data: { code } });
}
