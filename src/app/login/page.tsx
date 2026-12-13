import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { getSession } from "@/lib/auth";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/documents");

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-9 text-center">
          <h1 className="font-display text-4xl text-[var(--color-ink)]">
            Collab<span className="text-[var(--color-accent)]">.</span>Docs
          </h1>
          <p className="mx-auto mt-3 max-w-xs text-[15px] leading-relaxed text-[var(--color-muted)]">
            A quiet place to write together. Pick a demo account below to look around.
          </p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
