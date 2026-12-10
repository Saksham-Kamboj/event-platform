import { AuthLayout } from "@/components/auth/auth-layout";
import { ResetPasswordForm } from "@/components/forms/reset-password-form";
import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Renders the reset password page component. */
export default async function ResetPasswordPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ token?: string }>;
}>) {
  const { token } = await searchParams;

  return (
    <AuthLayout footer="Password reset links expire after 30 minutes.">
      <ResetPasswordForm token={token ?? ""} />
    </AuthLayout>
  );
}
