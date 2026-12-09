import { AuthLayout } from "@/components/auth/auth-layout";
import { ForgotPasswordForm } from "@/components/forms/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <AuthLayout footer="We will only send a reset link if an account exists.">
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
