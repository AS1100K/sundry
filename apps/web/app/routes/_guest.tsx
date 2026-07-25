import { Outlet, redirect } from "react-router"
import { authClient } from "~/lib/auth-client"

export async function clientLoader() {
  const { data: session } = await authClient.getSession()

  if (session) {
    throw redirect("/")
  }

  return null
}

export default function GuestLayout() {
  return <Outlet />
}
