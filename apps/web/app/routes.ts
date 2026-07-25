import {
  type RouteConfig,
  index,
  layout,
  route,
} from "@react-router/dev/routes"

export default [
  layout("routes/_protected.tsx", [index("routes/home.tsx")]),
  layout("routes/_guest.tsx", [
    route("/login", "routes/login.tsx"),
    route("/create-account", "routes/create-account.tsx"),
    route("/forgot-password", "routes/forgot-password.tsx"),
  ]),
] satisfies RouteConfig
