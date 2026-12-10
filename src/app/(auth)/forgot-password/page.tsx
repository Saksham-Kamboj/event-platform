import { AuthLayout } from "@/components/auth/auth-layout";
import { ForgotPasswordForm } from "@/components/forms/forgot-password-form";

/** Renders the forgot password page component. */
export default function ForgotPasswordPage() {
  return (
    <AuthLayout footer="Secure password recovery for your Gatherly account.">
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
