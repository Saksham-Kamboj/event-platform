import { AuthLayout } from "@/components/auth/auth-layout";
import { RegisterForm } from "@/components/forms/register-form";

export default function RegisterPage() {
  return (
    <AuthLayout footer="Secure registration for your Gatherly organization workspace.">
      <RegisterForm />
    </AuthLayout>
  );
}
