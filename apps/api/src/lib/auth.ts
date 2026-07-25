import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { openAPI } from "better-auth/plugins";

import { db } from "../db/client.js";
import * as schema from "../db/schema.js";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true },
  trustedOrigins: [process.env.WEB_APP_URL ?? "http://localhost:5173"],
  baseURL: process.env.BETTER_AUTH_URL,
  // TODO: Should we not expose these OpenAPI specs in productino url
  // like: http://localhost:3000/api/auth/open-api/generate-schema
  plugins: [openAPI()],
});
