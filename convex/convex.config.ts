import { defineApp } from "convex/server";
import { v } from "convex/values";

// Declared here so a deploy fails straight away if the setting is missing.
export default defineApp({
  env: { CLERK_FRONTEND_API_URL: v.string() },
});
