import type { Metadata } from "next";
import { StudioResetPasswordForm } from "@/components/studio-reset-password-form";

export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false, follow: false },
};

export default async function AdminResetPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  return <StudioResetPasswordForm token={params.token?.trim() || ""} />;
}
