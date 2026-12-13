import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { EditorPage } from "@/components/editor-page";
import { getSession } from "@/lib/auth";

export default async function DocumentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { id } = await params;

  return (
    <div className="min-h-screen">
      <AppHeader user={session} />
      <EditorPage id={id} />
    </div>
  );
}
