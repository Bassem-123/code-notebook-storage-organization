import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthForm } from "@/components/AuthForm";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/profile");
  return (
    <div className="min-h-screen grid place-items-center grid-bg px-4 py-12">
      <div className="w-full max-w-md rounded-xl thin-border bg-[color:var(--surface)]/80 backdrop-blur-sm p-8 glow">
        <div className="mb-6">
          <div className="mono text-[11px] uppercase tracking-[0.3em] text-[color:var(--accent)]">{"// "}access_terminal</div>
          <h1 className="mt-2 text-2xl font-semibold">Welcome back</h1>
          <p className="mt-1 text-sm text-[color:var(--muted)]">
            Sign in to your English Hub account.
          </p>
        </div>
        <AuthForm mode="login" />
        <div className="mt-6 text-center text-sm text-[color:var(--muted)]">
          No account?{" "}
          <Link href="/signup" className="text-[color:var(--accent)] hover:underline">
            Create one
          </Link>
        </div>
      </div>
    </div>
  );
}
