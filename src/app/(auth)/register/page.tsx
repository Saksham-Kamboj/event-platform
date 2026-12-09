import Link from "next/link";
import { RegisterForm } from "@/components/forms/register-form";
import { Card, CardContent } from "@/components/ui/card";
export default function RegisterPage() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-muted px-5 py-10">
      <div className="mx-auto w-full max-w-xl">
        <Link href="/" className="text-2xl font-bold tracking-tight">
          Gatherly<span className="text-primary">.</span>
        </Link>
        <Card className="mt-8 p-0 shadow-xl">
          <CardContent className="p-6 sm:p-9">
            <p className="text-sm font-semibold text-primary">GET STARTED</p>
            <h1 className="mt-2 text-3xl font-bold">
              Create your organization
            </h1>
            <p className="mb-7 mt-2 text-sm text-muted-foreground">
              Set up your workspace and start creating events.
            </p>
            <RegisterForm />
          </CardContent>
        </Card>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          By continuing, you agree to use Gatherly responsibly.
        </p>
      </div>
    </main>
  );
}
