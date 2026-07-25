import { Form, Link, redirect, useNavigation } from "react-router"
import type { Route } from "./+types/login"
import { Button, buttonVariants } from "~/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "~/components/ui/field"
import { Input } from "~/components/ui/input"
import { authClient } from "~/lib/auth-client"

export async function clientAction({ request }: Route.ClientActionArgs) {
  const formData = await request.formData()
  const email = String(formData.get("email"))
  const password = String(formData.get("password"))

  const { error } = await authClient.signIn.email({ email, password })

  if (error) {
    return { error: error.message ?? "Unable to log in." }
  }

  return redirect("/")
}

export default function Login({ actionData }: Route.ComponentProps) {
  const navigation = useNavigation()
  const isSubmitting = navigation.state === "submitting"

  return (
    <div className="flex min-h-svh w-full items-center justify-center">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Login to your account</CardTitle>
          <CardDescription>
            Enter your email below to login to your account
          </CardDescription>
          <CardAction>
            <Link
              to="/create-account"
              className={buttonVariants({ variant: "link", size: "sm" })}
            >
              Sign Up
            </Link>
          </CardAction>
        </CardHeader>
        <CardContent>
          <Form method="post">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="m@example.com"
                  required
                />
              </Field>
              <Field>
                <div className="flex items-center justify-between">
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                  <Link
                    to="/forgot-password"
                    className={buttonVariants({
                      variant: "link",
                      size: "sm",
                    })}
                  >
                    Forgot Password?
                  </Link>
                </div>
                <Input id="password" name="password" type="password" required />
              </Field>
              {actionData?.error && <FieldError>{actionData.error}</FieldError>}
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Logging in..." : "Login"}
              </Button>
            </FieldGroup>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}
