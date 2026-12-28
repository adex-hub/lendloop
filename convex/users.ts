import type { UserIdentity } from "convex/server";
import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { findUserByToken } from "./lib/auth";
import { fail } from "./lib/errors";
import { role } from "./lib/validators";

// Neighbors see "Ada L.", never a full surname or an email address. Clerk leaves
// names out of its token by default: add `given_name` and `family_name` under
// Sessions > Claims in its dashboard, or everyone is called "Neighbor".
function toDisplayName(identity: UserIdentity): string {
  const given = identity.givenName?.trim();
  const familyInitial = identity.familyName?.trim().charAt(0);
  if (!given) return "Neighbor";
  return familyInitial ? `${given} ${familyInitial}.` : given;
}

// The app calls this after sign-in. It takes no arguments on purpose: there is
// no way for a caller to ask for a role, a badge or someone else's profile.
export const syncProfile = mutation({
  args: {},
  returns: v.id("users"),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) fail("UNAUTHENTICATED", "Sign in to continue.");

    const displayName = toDisplayName(identity);
    const existing = await findUserByToken(ctx, identity.tokenIdentifier);
    if (existing !== null) {
      if (existing.displayName !== displayName) {
        await ctx.db.patch("users", existing._id, { displayName });
      }
      return existing._id;
    }
    return await ctx.db.insert("users", {
      tokenIdentifier: identity.tokenIdentifier,
      displayName,
      role: "user",
      isTrustedLender: false,
    });
  },
});

// Null while signed out or before syncProfile has run, so the UI can ask
// without handling an error.
export const me = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id("users"),
      displayName: v.string(),
      role,
      isTrustedLender: v.boolean(),
    }),
  ),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) return null;
    const user = await findUserByToken(ctx, identity.tokenIdentifier);
    if (user === null) return null;
    return {
      _id: user._id,
      displayName: user.displayName,
      role: user.role,
      isTrustedLender: user.isTrustedLender,
    };
  },
});

// The only way anyone becomes an admin, including the first one. Internal
// functions cannot be called from a browser, only by someone with deploy access
// to this Convex project:
//   npx convex run users:setRole '{"userId": "...", "role": "admin"}'
export const setRole = internalMutation({
  args: { userId: v.id("users"), role },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await ctx.db.get("users", args.userId);
    if (user === null) fail("NOT_FOUND", "User not found.");
    await ctx.db.patch("users", args.userId, { role: args.role });
    return null;
  },
});
