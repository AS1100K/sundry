import { serve } from "@hono/node-server"
import { Hono } from "hono"
import { cors } from "hono/cors"

import { insertMandatoryRows } from "./db/mandatory_rows.js"
import { auth } from "./lib/auth.js"
import type { AuthVariables } from "./middleware/require-auth.js"
import { requireAuth } from "./middleware/require-auth.js"

const app = new Hono<{ Variables: AuthVariables }>()

app.use(
  "/api/auth/*",
  cors({
    origin: process.env.WEB_APP_URL ?? "http://localhost:5173",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["POST", "GET", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
    credentials: true
  })
)

app.on(["POST", "GET"], "/api/auth/*", (c) => auth.handler(c.req.raw))

app.get("/api/status", requireAuth, (c) => {
  const user = c.get("user")
  return c.json({ status: "ok", userId: user.id, email: user.email })
})

await insertMandatoryRows()

serve(
  {
    fetch: app.fetch,
    port: 3000
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`)
  }
)
