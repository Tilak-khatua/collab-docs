import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { getSession } from "@/lib/auth";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/documents");

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--color-accent)] text-lg font-bold text-white">
            C
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Collab Docs</h1>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            Sign in with a seeded demo account to continue.
          </p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
