import { describe, expect, test } from "vitest";
import * as users from "./users";
import { api, internal } from "./_generated/api";
import { createBackend, expectDenied, signUp } from "./test.setup";

describe("syncProfile", () => {
  test("creates an ordinary user with a shortened name", async () => {
    const t = createBackend();
    const ada = await signUp(t, "Ada", "Lovelace");
    expect(await ada.as.query(api.users.me, {})).toEqual({
      _id: ada.id,
      displayName: "Ada L.",
      role: "user",
      isTrustedLender: false,
    });
  });

  test("stores no email address", async () => {
    const t = createBackend();
    const as = t.withIdentity({ givenName: "Ada", email: "ada@example.com" });
    const id = await as.mutation(api.users.syncProfile, {});
    const stored = await t.run((ctx) => ctx.db.get("users", id));
    expect(JSON.stringify(stored)).not.toContain("ada@example.com");
  });

  test("running it again updates the name but keeps the role and badge", async () => {
    const t = createBackend();
    const { id } = await signUp(t, "Ada");
    await t.run((ctx) =>
      ctx.db.patch("users", id, { role: "admin", isTrustedLender: true }),
    );
    const renamed = t.withIdentity({
      subject: "Ada",
      givenName: "Ada",
      familyName: "King",
    });
    expect(await renamed.mutation(api.users.syncProfile, {})).toBe(id);
    expect(await renamed.query(api.users.me, {})).toMatchObject({
      displayName: "Ada K.",
      role: "admin",
      isTrustedLender: true,
    });
  });

  test("denied when signed out", async () => {
    const t = createBackend();
    await expectDenied(t.mutation(api.users.syncProfile, {}), "UNAUTHENTICATED");
  });

  test("ignores a role claimed in the sign-in token", async () => {
    const t = createBackend();
    const as = t.withIdentity({ givenName: "Eve", role: "admin" });
    await as.mutation(api.users.syncProfile, {});
    expect(await as.query(api.users.me, {})).toMatchObject({ role: "user" });
  });
});

describe("me", () => {
  test("is null when signed out or not set up yet", async () => {
    const t = createBackend();
    expect(await t.query(api.users.me, {})).toBeNull();
    expect(await t.withIdentity({}).query(api.users.me, {})).toBeNull();
  });
});

describe("the first admin", () => {
  test("is assigned by the internal setRole function", async () => {
    const t = createBackend();
    const ada = await signUp(t, "Ada");
    await t.mutation(internal.users.setRole, { userId: ada.id, role: "admin" });
    expect(await ada.as.query(api.users.me, {})).toMatchObject({ role: "admin" });
  });

  // The mock backend lets tests call internal functions, so check the flag that
  // the real backend uses to refuse calls from a browser.
  test("cannot be self-assigned: setRole is internal, not public", () => {
    expect(users.setRole).toHaveProperty("isInternal", true);
    expect(users.setRole).not.toHaveProperty("isPublic");
    expect(users.syncProfile).toHaveProperty("isPublic", true);
  });
});
