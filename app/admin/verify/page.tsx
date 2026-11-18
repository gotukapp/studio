import Link from "next/link";
import { redirect } from "next/navigation";
import {
  createSessionToken,
  setSessionCookie,
  verifyEmailToken,
} from "@/lib/auth";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminVerifyPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const raw = params.token;
  const token = Array.isArray(raw) ? raw[0] : raw;

  if (!token) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f3f1ea] px-6 text-center">
        <div>
          <p className="text-lg font-semibold">Missing verification link</p>
          <Link href="/admin" className="mt-4 inline-block text-sm underline">
            Back to admin
          </Link>
        </div>
      </div>
    );
  }

  let errorMessage: string | null = null;
  try {
    const user = await verifyEmailToken(token);
    const session = await createSessionToken(user);
    await setSessionCookie(session);
  } catch (error) {
    errorMessage =
      error instanceof Error ? error.message : "Could not verify email";
  }

  if (!errorMessage) {
    redirect("/admin");
  }

  return (
    <div className="grid min-h-screen place-items-center bg-[#f3f1ea] px-6 text-center">
      <div>
        <p className="text-lg font-semibold text-red-700">{errorMessage}</p>
        <Link href="/admin" className="mt-4 inline-block text-sm underline">
          Back to admin
        </Link>
      </div>
    </div>
  );
}
