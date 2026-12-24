import { useAuth } from "@/contexts/AuthContext";
import { buildPermissionSlug, normalizePermissionSlug, type PermissionRule } from "@/lib/authz";

type PromoAction = "read" | "create" | "update" | "delete";

type PromoSession = {
  isAuthenticated: boolean;
  token: string | null;
  permissions: string[];
  permissionRules: PermissionRule[];
  roles: { name: string }[];
  currentUser: { role: string } | null;
};

export function canManagePromo(session: PromoSession, action: PromoAction) {
  if (!session.isAuthenticated || !session.token) return false;

  const slug = buildPermissionSlug("promo", action);
  if (session.permissionRules.some((rule) =>
    rule.effect === "deny" && rule.scopeType === "all" && normalizePermissionSlug(rule.slug) === slug,
  )) return false;

  const assignedAdministrator = session.roles.some((role) => role.name === "administrator");
  const legacyRole = session.currentUser?.role;
  const legacyAdministrator = session.roles.length === 0 && typeof legacyRole === "string" &&
    legacyRole.trim().toLowerCase() === "administrator";

  return assignedAdministrator || legacyAdministrator ||
    session.permissions.some((permission) => normalizePermissionSlug(permission) === slug);
}

export function usePromoAccess() {
  const session = useAuth();
  return (action: PromoAction) => canManagePromo(session, action);
}
