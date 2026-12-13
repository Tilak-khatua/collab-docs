import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { Dashboard } from "@/components/dashboard";
import { getSession } from "@/lib/auth";

export default async function DocumentsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="min-h-screen">
      <AppHeader user={session} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Dashboard />
      </main>
    </div>
  );
}
