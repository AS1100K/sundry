import { CircleCheckIcon, CircleXIcon } from "lucide-react"
import { useState } from "react"
import { Form, Link, redirect, useNavigation } from "react-router"
import type { Route } from "./+types/create-account"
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
  const name = String(formData.get("fullName"))
  const email = String(formData.get("email"))
  const password = String(formData.get("password"))

  const { error } = await authClient.signUp.email({ name, email, password })

  if (error) {
    return { error: error.message ?? "Unable to create account." }
  }

  return redirect("/")
}

export default function CreateAccount({ actionData }: Route.ComponentProps) {
  const navigation = useNavigation()
  const isSubmitting = navigation.state === "submitting"

  const [passwordConstraintList, setPasswordConstraintList] = useState({
    minLength: false,
    specialSymbol: false,
    uppercase: false,
    lowercase: false,
  })

  function handlePasswordChange(e: React.ChangeEvent<HTMLInputElement>) {
    const password = e.target.value
    const minLength = password.length >= 8
    const specialSymbol = /[^a-zA-Z0-9 ]/.test(password)
    const uppercase = /[A-Z]/.test(password)
    const lowercase = /[a-z]/.test(password)

    setPasswordConstraintList({
      minLength,
      specialSymbol,
      uppercase,
      lowercase,
    })
  }

  return (
    <div className="flex min-h-svh w-full items-center justify-center">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Create Account</CardTitle>
          <CardDescription>
            Enter your information below to create your account
          </CardDescription>
          <CardAction>
            <Link
              to="/login"
              className={buttonVariants({ variant: "link", size: "sm" })}
            >
              Login
            </Link>
          </CardAction>
        </CardHeader>
        <CardContent>
          <Form method="post">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="fullName">Full Name</FieldLabel>
                <Input
                  id="fullName"
                  name="fullName"
                  type="text"
                  placeholder="John Doe"
                  required
                />
              </Field>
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
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  required
                  onChange={handlePasswordChange}
                />

                <PasswordConstraint
                  text="Minimum 8 characters"
                  isSatisfied={passwordConstraintList.minLength}
                />

                <PasswordConstraint
                  text="At least 1 special character"
                  isSatisfied={passwordConstraintList.specialSymbol}
                />

                <PasswordConstraint
                  text="At least 1 uppercase character"
                  isSatisfied={passwordConstraintList.uppercase}
                />

                <PasswordConstraint
                  text="At least 1 lowercase character"
                  isSatisfied={passwordConstraintList.lowercase}
                />
              </Field>
              {actionData?.error && <FieldError>{actionData.error}</FieldError>}
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Creating account..." : "Create Account"}
              </Button>
            </FieldGroup>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}

function PasswordConstraint({
  text,
  isSatisfied,
}: {
  text: string
  isSatisfied: boolean
}) {
  return (
    <div className="flex items-center justify-start gap-1">
      {isSatisfied ? (
        <CircleCheckIcon className="size-4 text-green-300" />
      ) : (
        <CircleXIcon className="size-4 text-destructive" />
      )}

      <span className="text-xs">{text}</span>
    </div>
  )
}
