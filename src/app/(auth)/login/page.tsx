import { AuthLayout } from "@/components/auth/auth-layout";
import { LoginForm } from "@/components/forms/login-form";
import { getDemoLoginAccounts } from "@/lib/env";

/** Renders the login page component. */
export default async function LoginPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ created?: string }>;
}>) {
  const { created } = await searchParams;
  const demoAccounts = getDemoLoginAccounts();

  return (
    <AuthLayout footer="Secure sign-in to your Gatherly workspace.">
      <LoginForm created={created === "1"} demoAccounts={demoAccounts} />
    </AuthLayout>
  );
}
