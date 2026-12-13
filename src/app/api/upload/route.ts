import { NextResponse } from "next/server";
import { db } from "@/db";
import { documents } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { ImportError, MAX_UPLOAD_BYTES, importFile } from "@/lib/import-file";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file was provided." }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "File is larger than the 2 MB limit." }, { status: 400 });
  }

  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    const { title, html } = await importFile(file.name, bytes);

    const [created] = await db
      .insert(documents)
      .values({ ownerId: session.id, title, content: html })
      .returning({ id: documents.id });

    if (!created) throw new Error("Insert returned no row.");
    return NextResponse.json({ id: created.id });
  } catch (err) {
    if (err instanceof ImportError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("Upload  failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Could not import that file." }, { status: 500 });
  }
}
