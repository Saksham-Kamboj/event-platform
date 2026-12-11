import { Suspense } from "react";
import { AuthLayout } from "@/components/auth/auth-layout";
import { ResetPasswordForm } from "@/components/forms/reset-password-form";
import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Reads searchParams inside a Suspense boundary for instant navigation. */
async function ResetPasswordContent({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ token?: string }>;
}>) {
  const { token } = await searchParams;
  return <ResetPasswordForm token={token ?? ""} />;
}

/** Renders the reset password page component. */
export default function ResetPasswordPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ token?: string }>;
}>) {
  return (
    <AuthLayout footer="Password reset links expire after 30 minutes.">
      <Suspense fallback={<ResetPasswordForm token="" />}>
        <ResetPasswordContent searchParams={searchParams} />
      </Suspense>
    </AuthLayout>
  );
}
