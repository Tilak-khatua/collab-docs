import { describe, expect, it } from "vitest";
import { resolveAccess } from "@/lib/access";

const OWNER = "11111111-1111-1111-1111-111111111111";
const EDITOR = "22222222-2222-2222-2222-222222222222";
const VIEWER = "33333333-3333-3333-3333-333333333333";
const STRANGER = "44444444-4444-4444-4444-444444444444";

const shares = [
  { userId: EDITOR, role: "editor" as const },
  { userId: VIEWER, role: "viewer" as const },
];

describe("resolveAccess", () => {
  it("gives the owner full control", () => {
    const a = resolveAccess({ userId: OWNER, ownerId: OWNER, shares });
    expect(a).toEqual({ role: "owner", canView: true, canEdit: true, canManage: true });
  });

  it("lets a shared editor view and edit but not manage", () => {
    const a = resolveAccess({ userId: EDITOR, ownerId: OWNER, shares });
    expect(a.role).toBe("editor");
    expect(a.canView).toBe(true);
    expect(a.canEdit).toBe(true);
    expect(a.canManage).toBe(false);
  });

  it("lets a shared viewer view but not edit or manage", () => {
    const a = resolveAccess({ userId: VIEWER, ownerId: OWNER, shares });
    expect(a.role).toBe("viewer");
    expect(a.canView).toBe(true);
    expect(a.canEdit).toBe(false);
    expect(a.canManage).toBe(false);
  });

  it("denies a user with no share entry", () => {
    const a = resolveAccess({ userId: STRANGER, ownerId: OWNER, shares });
    expect(a).toEqual({ role: null, canView: false, canEdit: false, canManage: false });
  });

  it("treats owner as owner even if also listed in shares", () => {
    const a = resolveAccess({
      userId: OWNER,
      ownerId: OWNER,
      shares: [{ userId: OWNER, role: "viewer" }],
    });
    expect(a.canManage).toBe(true);
  });
});
