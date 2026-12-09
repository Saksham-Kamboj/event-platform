import { AuthLayout } from "@/components/auth/auth-layout";
import { LoginForm } from "@/components/forms/login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string }>;
}) {
  const { created } = await searchParams;

  return (
    <AuthLayout footer="Secure sign-in for your Gatherly organization workspace.">
      <LoginForm created={created === "1"} />
    </AuthLayout>
  );
}
