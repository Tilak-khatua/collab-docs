import type { ShareRole } from "@/db/schema";

/** Effective role a user has on a document. `null` = no access at all. */
export type AccessRole = "owner" | ShareRole | null;

export interface AccessInput {
  userId: string;
  ownerId: string;
  /** Share rows for this document (any subset — only the user's is consulted). */
  shares: ReadonlyArray<{ userId: string; role: ShareRole }>;
}

export interface Access {
  role: AccessRole;
  canView: boolean;
  /** Edit the document body + title. Owner and shared editors. */
  canEdit: boolean;
  /** Share, delete, rename-as-owner. Owner only. */
  canManage: boolean;
}

/**
 * Pure access-control resolver — the single source of truth for who can do what.
 * Kept free of DB/request concerns so it is fully unit-testable.
 */
export function resolveAccess(input: AccessInput): Access {
  const { userId, ownerId, shares } = input;

  if (userId === ownerId) {
    return { role: "owner", canView: true, canEdit: true, canManage: true };
  }

  const share = shares.find((s) => s.userId === userId);
  if (!share) {
    return { role: null, canView: false, canEdit: false, canManage: false };
  }

  const canEdit = share.role === "editor";
  return { role: share.role, canView: true, canEdit, canManage: false };
}
