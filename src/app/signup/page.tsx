import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthForm } from "@/components/AuthForm";

export default async function SignupPage() {
  const user = await getCurrentUser();
  if (user) redirect("/profile");
  return (
    <div className="min-h-screen grid place-items-center grid-bg px-4 py-12">
      <div className="w-full max-w-md rounded-xl thin-border bg-[color:var(--surface)]/80 backdrop-blur-sm p-8 glow-violet">
        <div className="mb-6">
          <div className="mono text-[11px] uppercase tracking-[0.3em] text-[color:var(--accent-2)]">{"// "}new_call_sign</div>
          <h1 className="mt-2 text-2xl font-semibold">Join English Hub</h1>
          <p className="mt-1 text-sm text-[color:var(--muted)]">
            Pick your call sign and start learning.
          </p>
        </div>
        <AuthForm mode="signup" />
        <div className="mt-6 text-center text-sm text-[color:var(--muted)]">
          Already have an account?{" "}
          <Link href="/login" className="text-[color:var(--accent)] hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
