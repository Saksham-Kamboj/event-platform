import { AuthLayout } from "@/components/auth/auth-layout";
import { RegisterForm } from "@/components/forms/register-form";

/** Renders the register page component. */
export default function RegisterPage() {
  return (
    <AuthLayout footer="Secure registration for your Gatherly organization workspace.">
      <RegisterForm />
    </AuthLayout>
  );
}
