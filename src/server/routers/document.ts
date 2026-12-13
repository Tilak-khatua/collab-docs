import { TRPCError } from "@trpc/server";
import { and, desc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { documentShares, documents, users } from "@/db/schema";
import { resolveAccess } from "@/lib/access";
import { sanitizeHtml } from "@/lib/sanitize";
import { protectedProcedure, router } from "../trpc";

const titleSchema = z.string().trim().min(1, "Title is required").max(200);
const idSchema = z.string().uuid();

/** Plain-text preview of document HTML for dashboard cards. */
function excerpt(html: string, max = 140): string {
  const text = html
    .replace(/<[^>]+>/g, " ")
    .replace(/&(?:#\d+|#x[0-9a-f]+|[a-z]+);/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

/** Load a document with its owner + shares, resolve the caller's access, or throw. */
async function loadWithAccess(docId: string, userId: string) {
  const doc = await db.query.documents.findFirst({
    where: and(eq(documents.id, docId), isNull(documents.deletedAt)),
    with: {
      owner: { columns: { id: true, name: true, email: true } },
      shares: {
        with: { user: { columns: { id: true, name: true, email: true } } },
      },
    },
  });

  if (!doc) throw new TRPCError({ code: "NOT_FOUND", message: "Document not found." });

  const access = resolveAccess({
    userId,
    ownerId: doc.ownerId,
    shares: doc.shares.map((s) => ({ userId: s.userId, role: s.role })),
  });

  if (!access.canView) {
    // Don't leak existence to users with no access.
    throw new TRPCError({ code: "NOT_FOUND", message: "Document not found." });
  }

  return { doc, access };
}

export const documentRouter = router({
  /** Dashboard data: documents I own + documents shared with me. */
  list: protectedProcedure.query(async ({ ctx }) => {
    const ownedRows = await db
      .select({
        id: documents.id,
        title: documents.title,
        content: documents.content,
        updatedAt: documents.updatedAt,
      })
      .from(documents)
      .where(and(eq(documents.ownerId, ctx.user.id), isNull(documents.deletedAt)))
      .orderBy(desc(documents.updatedAt));

    const sharedRows = await db
      .select({
        id: documents.id,
        title: documents.title,
        content: documents.content,
        updatedAt: documents.updatedAt,
        role: documentShares.role,
        ownerName: users.name,
        ownerEmail: users.email,
      })
      .from(documentShares)
      .innerJoin(documents, eq(documentShares.documentId, documents.id))
      .innerJoin(users, eq(documents.ownerId, users.id))
      .where(and(eq(documentShares.userId, ctx.user.id), isNull(documents.deletedAt)))
      .orderBy(desc(documents.updatedAt));

    return {
      owned: ownedRows.map(({ content, ...d }) => ({ ...d, preview: excerpt(content) })),
      shared: sharedRows.map(({ content, ...d }) => ({ ...d, preview: excerpt(content) })),
    };
  }),

  /** Full document for the editor, plus the caller's access + collaborator list. */
  get: protectedProcedure.input(z.object({ id: idSchema })).query(async ({ ctx, input }) => {
    const { doc, access } = await loadWithAccess(input.id, ctx.user.id);
    return {
      id: doc.id,
      title: doc.title,
      content: doc.content,
      updatedAt: doc.updatedAt,
      owner: doc.owner,
      access,
      // Only the owner (canManage) needs the collaborator list.
      collaborators: access.canManage
        ? doc.shares.map((s) => ({
            userId: s.userId,
            name: s.user.name,
            email: s.user.email,
            role: s.role,
          }))
        : [],
    };
  }),

  create: protectedProcedure
    .input(z.object({ title: titleSchema.optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      const [created] = await db
        .insert(documents)
        .values({
          ownerId: ctx.user.id,
          title: input?.title ?? "Untitled document",
          content: "<p></p>",
        })
        .returning({ id: documents.id });
      if (!created) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      return { id: created.id };
    }),

  rename: protectedProcedure
    .input(z.object({ id: idSchema, title: titleSchema }))
    .mutation(async ({ ctx, input }) => {
      const { access } = await loadWithAccess(input.id, ctx.user.id);
      if (!access.canEdit) {
        throw new TRPCError({ code: "FORBIDDEN", message: "You can't edit this document." });
      }
      await db
        .update(documents)
        .set({ title: input.title, updatedAt: new Date() })
        .where(eq(documents.id, input.id));
      return { ok: true };
    }),

  updateContent: protectedProcedure
    .input(z.object({ id: idSchema, content: z.string().max(500_000) }))
    .mutation(async ({ ctx, input }) => {
      const { access } = await loadWithAccess(input.id, ctx.user.id);
      if (!access.canEdit) {
        throw new TRPCError({ code: "FORBIDDEN", message: "You can't edit this document." });
      }
      await db
        .update(documents)
        .set({ content: sanitizeHtml(input.content), updatedAt: new Date() })
        .where(eq(documents.id, input.id));
      return { ok: true };
    }),

  /** Soft delete — owner only. */
  remove: protectedProcedure
    .input(z.object({ id: idSchema }))
    .mutation(async ({ ctx, input }) => {
      const { access } = await loadWithAccess(input.id, ctx.user.id);
      if (!access.canManage) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Only the owner can delete." });
      }
      await db
        .update(documents)
        .set({ deletedAt: new Date() })
        .where(eq(documents.id, input.id));
      return { ok: true };
    }),

  /** Grant or update another user's access by email — owner only. */
  share: protectedProcedure
    .input(
      z.object({
        id: idSchema,
        email: z.string().trim().toLowerCase().email(),
        role: z.enum(["viewer", "editor"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { doc, access } = await loadWithAccess(input.id, ctx.user.id);
      if (!access.canManage) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Only the owner can share." });
      }

      const target = await db.query.users.findFirst({
        where: eq(users.email, input.email),
      });
      if (!target) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: `No account found for ${input.email}.`,
        });
      }
      if (target.id === doc.ownerId) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "That user already owns this document.",
        });
      }

      await db
        .insert(documentShares)
        .values({ documentId: input.id, userId: target.id, role: input.role })
        .onConflictDoUpdate({
          target: [documentShares.documentId, documentShares.userId],
          set: { role: input.role },
        });

      return { ok: true, user: { name: target.name, email: target.email } };
    }),

  /** Revoke a user's access — owner only. */
  unshare: protectedProcedure
    .input(z.object({ id: idSchema, userId: idSchema }))
    .mutation(async ({ ctx, input }) => {
      const { access } = await loadWithAccess(input.id, ctx.user.id);
      if (!access.canManage) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Only the owner can manage access." });
      }
      await db
        .delete(documentShares)
        .where(
          and(
            eq(documentShares.documentId, input.id),
            eq(documentShares.userId, input.userId),
          ),
        );
      return { ok: true };
    }),
});
