import { AuthLayout } from "@/components/auth/auth-layout";
import { LoginForm } from "@/components/forms/login-form";

export default function AdminLoginPage() {
  return (
    <AuthLayout footer="Restricted sign-in for the Gatherly platform administrator.">
      <LoginForm adminOnly />
    </AuthLayout>
  );
}
