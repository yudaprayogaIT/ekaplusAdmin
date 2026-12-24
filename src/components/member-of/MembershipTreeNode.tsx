import type { CustomerMembershipNode } from "@/types/customerService";

export function membershipLabel(value?: string | null) {
  const labels: Record<string, string> = {
    nbid: "National Brand",
    gpid: "Group Parent",
    gcid: "Group Customer",
    bcid: "Branch Customer",
  };
  return value ? labels[value.toLowerCase()] || value.toUpperCase() : "Relasi";
}

export default function MembershipTreeNode({
  node,
  depth = 0,
}: {
  node: CustomerMembershipNode;
  depth?: number;
}) {
  const children = Array.isArray(node.children) ? node.children : [];
  return (
    <div className={depth ? "ml-3 border-l border-gray-200 pl-3" : ""}>
      <div className="mb-2 rounded-xl border border-gray-100 bg-gray-50 p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-gray-800">
              {node.name || "-"}
            </p>
            <p className="mt-1 truncate text-[11px] text-gray-500">
              {node.code || `ID ${node.id}`}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-white px-2 py-1 text-[10px] font-bold text-red-600 shadow-sm">
            {membershipLabel(node.level)}
          </span>
        </div>
      </div>
      {children.map((child) => (
        <MembershipTreeNode
          key={`${child.level}-${child.id}`}
          node={child}
          depth={depth + 1}
        />
      ))}
    </div>
  );
}
