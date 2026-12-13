"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect } from "react";
import { Toolbar } from "./toolbar";

interface Props {
  initialContent: string;
  editable: boolean;
  onChange?: (html: string) => void;
}

export function DocumentEditor({ initialContent, editable, onChange }: Props) {
  const editor = useEditor({
    // StarterKit v3 bundles bold, italic, underline, headings, lists, history, etc.
    extensions: [StarterKit],
    content: initialContent || "<p></p>",
    editable,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "doc-content min-h-[55vh] focus:outline-none",
      },
    },
    onUpdate: ({ editor }) => onChange?.(editor.getHTML()),
  });

  useEffect(() => {
    editor?.setEditable(editable);
  }, [editor, editable]);

  return (
    <div className="space-y-3">
      {editable && editor && <Toolbar editor={editor} />}
      <div className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)] px-7 py-10 shadow-[var(--shadow-card)] sm:px-12 sm:py-12">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
