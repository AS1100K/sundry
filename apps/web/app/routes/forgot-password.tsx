import { Link } from "react-router"
import { buttonVariants } from "~/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"

export default function ForgotPassword() {
  return (
    <div className="flex min-h-svh w-full items-center justify-center">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Forgot Password</CardTitle>
          <CardAction>
            <Link
              to="/login"
              className={buttonVariants({ variant: "link", size: "sm" })}
            >
              Sign In
            </Link>
          </CardAction>
        </CardHeader>
        <CardContent>
          <p>Implementation Pending...</p>
        </CardContent>
      </Card>
    </div>
  )
}
