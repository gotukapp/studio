import { redirect } from "next/navigation";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Legacy link shape — forward to the API verifier that can set cookies. */
export default async function AdminVerifyPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const raw = params.token;
  const token = Array.isArray(raw) ? raw[0] : raw;
  if (!token) redirect("/admin?verify=missing");
  redirect(`/api/auth/verify?token=${encodeURIComponent(token)}`);
}
