import { Link } from "react-router"
import { Button, buttonVariants } from "~/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "~/components/ui/field"
import { Input } from "~/components/ui/input"

function handleLogin(formData: FormData) {
  const email = formData.get("email")
  const password = formData.get("password")

  // TODO: Authentication Logic here...
  console.log(email)
  console.log(password)
}

export default function Login() {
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
          <form action={handleLogin}>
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
              <Button type="submit">Login</Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
