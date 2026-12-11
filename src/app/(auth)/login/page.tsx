import { Suspense } from "react";
import { AuthLayout } from "@/components/auth/auth-layout";
import { LoginForm } from "@/components/forms/login-form";
import { getDemoLoginAccounts } from "@/lib/env";

/** Reads searchParams inside a Suspense boundary so /login keeps an instant shell. */
async function LoginFormContent({
  searchParams,
  demoAccounts,
}: Readonly<{
  searchParams: Promise<{ created?: string }>;
  demoAccounts: ReturnType<typeof getDemoLoginAccounts>;
}>) {
  const { created } = await searchParams;
  return <LoginForm created={created === "1"} demoAccounts={demoAccounts} />;
}

/** Renders the login page component. */
export default function LoginPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ created?: string }>;
}>) {
  const demoAccounts = getDemoLoginAccounts();

  return (
    <AuthLayout footer="Secure sign-in to your Gatherly workspace.">
      <Suspense fallback={<LoginForm demoAccounts={demoAccounts} />}>
        <LoginFormContent
          searchParams={searchParams}
          demoAccounts={demoAccounts}
        />
      </Suspense>
    </AuthLayout>
  );
}
