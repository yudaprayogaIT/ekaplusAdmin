// src/components/layout/Sidebar.tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { dispatchOpenLoginModal } from "@/lib/loginPrompt";
import { isRewardsDemoMode } from "@/config/rewardsBenefits";
import { rewardsNavigation } from "@/components/rewards-benefits/navigation";
import { usePromoAccess } from "@/components/promos/promoAccess";
import {
  FaHeart,
  FaShoppingBag,
  FaBoxes,
  FaTags,
  FaBuilding,
  FaWhatsapp,
  FaEnvelope,
  FaUser,
  FaUserShield,
  FaLayerGroup,
  FaShieldAlt,
  FaSitemap,
  FaCog,
  FaLock,
  FaDatabase,
  FaCircle,
  FaKey,
  FaAddressBook,
  FaIdBadge,
  FaFolder,
  FaHome,
  FaSignOutAlt,
  FaCreditCard,
  FaEdit,
  FaUsers,
  FaStar,
  FaGift,
} from "react-icons/fa";
import { RiCustomerService2Line } from "react-icons/ri";
import { BiSolidPurchaseTag, BiSolidUserDetail } from "react-icons/bi";
import { AiFillProduct } from "react-icons/ai";
import { GiKnightBanner } from "react-icons/gi";

export type MenuItem = {
  label: string;
  href: string;
  icon: React.ReactNode | string;
  category?: string;
  permission?: string;
  permissions?: string[];
  roles?: string[];
  requireAuth?: boolean;
};

const DASHBOARD_MENU: MenuItem[] = [
  {
    label: "Dashboard",
    href: "/",
    icon: <FaHome className="w-5 h-5" />,
    category: "Main",
  },
];

// Main menu - requires auth
const MAIN_MENU: MenuItem[] = [
  {
    label: "Wishlist",
    href: "/wishlist",
    icon: <FaHeart className="w-5 h-5" />,
    category: "Main",
    requireAuth: true,
  },
  {
    label: "Banner",
    href: "/banners",
    icon: <GiKnightBanner className="w-5 h-5" />,
    category: "Main",
    requireAuth: true,
  },

  {
    label: "Customer Service",
    href: "/customer-service",
    icon: <RiCustomerService2Line className="w-4 h-4" />,
    category: "Customer",
    permission: "feedback.read",
    requireAuth: true,
  },
  // {
  //   label: "Inbox",
  //   href: "/inbox",
  //   icon: <MdMessage className="w-5 h-5" />,
  //   category: "Main",
  //   requireAuth: true,
  // },
  // {
  //   label: "Order Lists",
  //   href: "/orders",
  //   icon: <FaClipboardList className="w-5 h-5" />,
  //   category: "Main",
  //   requireAuth: true,
  // },
];

const SECONDARY_MENU: MenuItem[] = [
  {
    label: "File Management",
    href: "/files",
    icon: <FaFolder className="w-5 h-5" />,
    category: "Tools",
    requireAuth: true,
  },
  {
    label: "Whatsapp",
    href: "/whatsapp",
    icon: <FaWhatsapp className="w-5 h-5" />,
    category: "Tools",
    requireAuth: true,
  },
  //   {
  //     label: "To-Do",
  //     href: "/todo",
  //     icon: <FaClipboardList className="w-5 h-5" />,
  //     category: "Tools",
  //     requireAuth: true,
  //   },
];

const ADMIN_MENU: MenuItem[] = [
  {
    label: "Email",
    href: "/emails",
    icon: <FaEnvelope className="w-4 h-4" />,
    category: "System",
    requireAuth: true,
  },
  {
    label: "Roles",
    href: "/roles",
    icon: <FaUserShield className="w-5 h-5" />,
    category: "System",
    requireAuth: true,
  },
  {
    label: "Permissions",
    href: "/permissions",
    icon: <FaShieldAlt className="w-5 h-5" />,
    category: "System",
    requireAuth: true,
  },
  {
    label: "Resources",
    href: "/resources",
    icon: <FaBoxes className="w-5 h-5" />,
    category: "System",
    requireAuth: true,
  },
  {
    label: "Users",
    href: "/users",
    icon: <FaUser className="w-5 h-5" />,
    category: "System",
    requireAuth: true,
    roles: ["administrator"],
  },
  {
    label: "Integration Token",
    href: "/integration-token",
    icon: <FaKey className="w-4 h-4" />,
    category: "System",
    requireAuth: true,
  },
  {
    label: "Workflows",
    href: "/workflows",
    icon: <FaSitemap className="w-5 h-5" />,
    category: "System",
    requireAuth: true,
    roles: ["administrator"],
  },
  {
    label: "Workflow States",
    href: "/workflow-states",
    icon: <FaCircle className="w-4 h-4" />,
    category: "System",
    requireAuth: true,
  },
];

const MASTER_MENU: MenuItem[] = [
  {
    label: "Member Of",
    href: "/member-of",
    icon: <FaUsers className="w-4 h-4" />,
    category: "Master Data",
    requireAuth: true,
  },
  {
    label: "Branches",
    href: "/branches",
    icon: <FaBuilding className="w-4 h-4" />,
    category: "Master Data",
    requireAuth: true,
  },
  {
    label: "Sales Team",
    href: "/sales-teams",
    icon: <FaLayerGroup className="w-4 h-4" />,
    category: "Master Data",
    requireAuth: true,
  },
  {
    label: "Items",
    href: "/items",
    icon: <BiSolidPurchaseTag className="w-4 h-4" />,
    category: "Master Data",
    requireAuth: true,
  },
  {
    label: "Contact",
    href: "/contact",
    icon: <FaAddressBook className="w-4 h-4" />,
    category: "Customer",
    requireAuth: true,
  },
  {
    label: "Customer Position",
    href: "/customer-position",
    icon: <FaIdBadge className="w-4 h-4" />,
    category: "Customer",
    requireAuth: true,
  },
];

const CATALOG_SUBMENU: MenuItem[] = [
  {
    label: "Type",
    href: "/types",
    icon: <BiSolidPurchaseTag className="w-4 h-4" />,
    category: "Catalog",
    requireAuth: true,
  },
  {
    label: "Categories",
    href: "/categories",
    icon: <FaTags className="w-4 h-4" />,
    category: "Catalog",
    requireAuth: true,
  },
  {
    label: "Products",
    href: "/products",
    icon: <FaShoppingBag className="w-4 h-4" />,
    category: "Catalog",
    requireAuth: true,
  },
  {
    label: "Variants",
    href: "/variants",
    icon: <AiFillProduct className="w-4 h-4" />,
    category: "Catalog",
    requireAuth: true,
  },
];

const CUSTOMER_SUBMENU: MenuItem[] = [
  // {
  //   label: "Data Customer",
  //   href: "/customers/data",
  //   icon: <FaIdBadge className="w-4 h-4" />,
  //   category: "Customer",
  //   requireAuth: true,
  // },
  {
    label: "All Customers",
    href: "/customers/company",
    icon: <FaLayerGroup className="w-4 h-4" />,
    category: "Customer",
    requireAuth: true,
  },
  {
    label: "Customer Register",
    href: "/customers/registrations",
    icon: <BiSolidUserDetail className="w-4 h-4" />,
    category: "Customer",
    requireAuth: true,
  },
  {
    label: "Customer Change Request",
    href: "/customers/change-request",
    icon: <FaEdit className="w-4 h-4" />,
    category: "Customer",
    requireAuth: true,
  },
  {
    label: "Credit Change Request",
    href: "/customers/credit-change-request",
    icon: <FaCreditCard className="w-4 h-4" />,
    category: "Customer",
    requireAuth: true,
  },
];

const REWARDS_SUBMENU: MenuItem[] = [
  {
    label: "Ringkasan",
    href: "/rewards-benefits",
    icon: <FaHome className="w-4 h-4" />,
    category: "Rewards & Benefits",
    permissions: rewardsNavigation
      .filter((item) => item.group !== "overview")
      .map((item) => item.permission),
    requireAuth: true,
  },
  {
    label: "Program",
    href: "/programs",
    icon: <FaGift className="w-4 h-4" />,
    category: "Rewards & Benefits",
    permissions: rewardsNavigation
      .filter((item) => item.group === "program")
      .map((item) => item.permission),
    requireAuth: true,
  },
  {
    label: "Promo",
    href: "/promos",
    icon: <FaTags className="w-4 h-4" />,
    category: "Rewards & Benefits",
    permission: "promo.read",
    requireAuth: true,
  },
  {
    label: "Loyalty Point",
    href: "/loyalty/rewards",
    icon: <FaStar className="w-4 h-4" />,
    category: "Rewards & Benefits",
    permissions: rewardsNavigation
      .filter((item) => item.group === "loyalty")
      .map((item) => item.permission),
    requireAuth: true,
  },
  {
    label: "Voucher",
    href: "/vouchers",
    icon: <FaCreditCard className="w-4 h-4" />,
    category: "Rewards & Benefits",
    permissions: rewardsNavigation
      .filter((item) => item.group === "voucher")
      .map((item) => item.permission),
    requireAuth: true,
  },
];

const rewardIcon = (group: string) =>
  group === "program" ? (
    <FaGift className="w-4 h-4" />
  ) : group === "promo" ? (
    <FaTags className="w-4 h-4" />
  ) : group === "voucher" ? (
    <FaCreditCard className="w-4 h-4" />
  ) : (
    <FaStar className="w-4 h-4" />
  );
const REWARDS_SEARCH_MENU: MenuItem[] = rewardsNavigation.map((item) => ({
  label: item.label,
  href: item.href,
  icon: rewardIcon(item.group),
  category: `Rewards & Benefits · ${item.section || item.group}`,
  permission: item.group === "overview" ? undefined : item.permission,
  permissions:
    item.group === "overview"
      ? rewardsNavigation
          .filter((child) => child.group !== "overview")
          .map((child) => child.permission)
      : undefined,
  requireAuth: true,
}));

const REWARDS_PATHS = new Set(REWARDS_SEARCH_MENU.map((item) => item.href));

// Export function to get all menu items for search functionality
export function getAllMenuItems(): MenuItem[] {
  return [
    ...DASHBOARD_MENU,
    ...MAIN_MENU,
    ...MASTER_MENU,
    ...CATALOG_SUBMENU,
    ...CUSTOMER_SUBMENU,
    ...REWARDS_SEARCH_MENU,
    ...SECONDARY_MENU,
    ...ADMIN_MENU,
  ];
}

// Export hook untuk digunakan di AdminLayout
export function useSidebarCollapse() {
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    try {
      const v = localStorage.getItem("sidebar-collapsed");
      if (v === "1") {
        setCollapsed(true);
      }
      setIsInitialized(true);
    } catch {
      setIsInitialized(true);
    }
  }, []);

  useEffect(() => {
    if (isInitialized) {
      try {
        localStorage.setItem("sidebar-collapsed", collapsed ? "1" : "0");
      } catch {}
    }
  }, [collapsed, isInitialized]);

  return { collapsed, setCollapsed };
}

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (value: boolean | ((prev: boolean) => boolean)) => void;
}

// Submenu names for accordion
type SubmenuName =
  | "master"
  | "catalog"
  | "customer"
  | "rewards"
  | "admin"
  | null;

export default function Sidebar({ collapsed, setCollapsed }: SidebarProps) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const {
    hasPermission,
    hasAnyPermission,
    hasAnyRole,
    isAuthenticated,
    currentRole,
    logout,
  } = useAuth();
  const canManagePromo = usePromoAccess();

  // Single state for accordion - only one submenu can be open at a time
  const [openSubmenu, setOpenSubmenu] = useState<SubmenuName>(null);
  const [isMobile, setIsMobile] = useState<boolean>(false);

  const collapsedWidth = 72;
  const expandedWidth = 240;

  // Toggle submenu with accordion behavior
  const toggleSubmenu = (menuName: SubmenuName) => {
    setOpenSubmenu((prev) => (prev === menuName ? null : menuName));
  };

  const canSeeMenu = (item: MenuItem): boolean => {
    if (item.requireAuth && !isAuthenticated) return false;
    if (item.href === "/promos") return canManagePromo("read");
    if (item.roles && !hasAnyRole(item.roles)) return false;
    if (
      isRewardsDemoMode &&
      REWARDS_PATHS.has(item.href) &&
      hasAnyRole(["demo"])
    )
      return true;
    if (!item.permission && !item.permissions) return true;
    if (!isAuthenticated) return false;
    if (item.permission) return hasPermission(item.permission);
    if (item.permissions) return hasAnyPermission(item.permissions);
    return true;
  };

  const resolveRewardsLanding = (item: MenuItem) => {
    const groupByLabel: Record<
      string,
      "program" | "promo" | "loyalty" | "voucher"
    > = {
      Program: "program",
      Promo: "promo",
      "Loyalty Point": "loyalty",
      Voucher: "voucher",
    };
    const group = groupByLabel[item.label];
    if (!group || group === "promo") return item.href;
    const firstAllowed = rewardsNavigation.find(
      (entry) =>
        entry.group === group &&
        ((isRewardsDemoMode && hasAnyRole(["demo"])) ||
          hasPermission(entry.permission)),
    );
    return firstAllowed?.href || item.href;
  };

  const showAdminSection =
    isAuthenticated && ADMIN_MENU.some((item) => canSeeMenu(item));

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) {
        setCollapsed(true);
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [setCollapsed]);

  // Auto-open submenu based on current path
  useEffect(() => {
    if (
      pathname.startsWith("/branches") ||
      pathname.startsWith("/sales-teams") ||
      pathname.startsWith("/items") ||
      pathname.startsWith("/member-of")
    ) {
      setOpenSubmenu("master");
    } else if (
      pathname.startsWith("/programs") ||
      pathname.startsWith("/promos") ||
      pathname.startsWith("/loyalty") ||
      pathname.startsWith("/vouchers") ||
      pathname.startsWith("/rewards-benefits")
    ) {
      setOpenSubmenu("rewards");
    } else if (
      pathname.startsWith("/products") ||
      pathname.startsWith("/categories") ||
      pathname.startsWith("/types") ||
      pathname.startsWith("/variants")
    ) {
      setOpenSubmenu("catalog");
    } else if (
      pathname.startsWith("/customers") ||
      pathname.startsWith("/customer/loyalty-point") ||
      pathname.startsWith("/members") ||
      pathname.startsWith("/memberGroups") ||
      pathname.startsWith("/customer-service")
    ) {
      setOpenSubmenu("customer");
    } else if (
      pathname.startsWith("/roles") ||
      pathname.startsWith("/workflows") ||
      pathname.startsWith("/workflow-states") ||
      pathname.startsWith("/permissions") ||
      pathname.startsWith("/resources") ||
      pathname.startsWith("/emails") ||
      pathname.startsWith("/integration-token")
    ) {
      setOpenSubmenu("admin");
    }
  }, [pathname]);

  const isMenuActive = (href: string) => {
    if (href === "/rewards-benefits") return pathname === href;
    if (href === "/programs") return pathname.startsWith("/programs");
    if (href === "/promos") return pathname.startsWith("/promos");
    if (href === "/loyalty/rewards") return pathname.startsWith("/loyalty");
    if (href === "/vouchers") return pathname.startsWith("/vouchers");
    return (
      pathname === href ||
      (!REWARDS_PATHS.has(href) && pathname.startsWith(href + "/"))
    );
  };

  const handleMenuClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    active: boolean,
  ) => {
    if (active) {
      e.preventDefault();
      router.refresh();
      return;
    }

    if (isMobile) {
      setCollapsed(true);
    }
  };

  const renderMenuItem = (m: MenuItem, isSubmenu = false) => {
    if (!canSeeMenu(m)) return null;
    const targetHref = resolveRewardsLanding(m);
    const active =
      m.href === "/loyalty" ? pathname === m.href : isMenuActive(m.href);

    return (
      <li key={m.href}>
        <Link
          href={targetHref}
          className="no-underline block"
          onClick={(e) => handleMenuClick(e, active && m.href !== "/promos")}
        >
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`flex items-center gap-3 px-3 ${
              isSubmenu ? "py-2" : "py-2.5"
            } ${isSubmenu ? "rounded-lg" : "rounded-xl"} transition-all ${
              active
                ? isSubmenu
                  ? "bg-gradient-to-r from-pink-400 to-red-500 text-white shadow-md"
                  : "bg-gradient-to-r from-red-500 to-red-600 text-white shadow-lg shadow-red-200"
                : "text-gray-600 hover:bg-gray-50"
            } ${collapsed && !isMobile ? "justify-center px-2" : ""}`}
            title={collapsed && !isMobile ? m.label : undefined}
          >
            <div
              className={`flex items-center justify-center flex-shrink-0 ${
                active
                  ? "text-white"
                  : isSubmenu
                    ? "text-gray-400"
                    : "text-gray-500"
              }`}
            >
              {typeof m.icon === "string" ? (
                <Image
                  src={m.icon}
                  alt={m.label}
                  width={isSubmenu ? 16 : 20}
                  height={isSubmenu ? 16 : 20}
                />
              ) : (
                m.icon
              )}
            </div>
            {(!collapsed || isMobile) && (
              <>
                <span
                  className={`${
                    isSubmenu ? "text-sm" : "text-sm font-medium"
                  } flex-1 truncate`}
                >
                  {m.label}
                </span>
                {active && !isSubmenu && (
                  <motion.svg
                    initial={{ x: -5, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path
                      d="M9 6l6 6-6 6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </motion.svg>
                )}
              </>
            )}
          </motion.div>
        </Link>
      </li>
    );
  };

  const renderSubmenuParent = (
    label: string,
    icon: React.ReactNode,
    menuName: SubmenuName,
    submenu: MenuItem[],
  ) => {
    const visibleSubmenu = submenu.filter(canSeeMenu);
    if (visibleSubmenu.length === 0) return null;

    const isOpen = openSubmenu === menuName;
    const parentActive = visibleSubmenu.some((c) => isMenuActive(c.href));

    return (
      <li>
        <button
          className="w-full"
          onClick={() => toggleSubmenu(menuName)}
          aria-expanded={isOpen}
          title={collapsed && !isMobile ? label : undefined}
        >
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
              parentActive
                ? "bg-gradient-to-r from-red-500 to-red-600 text-white shadow-lg shadow-red-200"
                : "text-gray-600 hover:bg-gray-50"
            } ${collapsed && !isMobile ? "justify-center px-2" : ""}`}
          >
            <div
              className={`flex-shrink-0 ${
                parentActive ? "text-white" : "text-gray-500"
              }`}
            >
              {icon}
            </div>
            {(!collapsed || isMobile) && (
              <>
                <span className="text-sm font-medium flex-1 text-left">
                  {label}
                </span>
                <motion.svg
                  animate={{ rotate: isOpen ? 90 : 0 }}
                  transition={{ duration: 0.2 }}
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    d="M9 6l6 6-6 6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </motion.svg>
              </>
            )}
          </motion.div>
        </button>
        <AnimatePresence initial={false}>
          {isOpen && (!collapsed || isMobile) && (
            <motion.ul
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="mt-1 ml-3 space-y-1 overflow-hidden"
            >
              {visibleSubmenu.map((c) => renderMenuItem(c, true))}
            </motion.ul>
          )}
        </AnimatePresence>
      </li>
    );
  };

  return (
    <>
      {/* Backdrop for mobile */}
      {isMobile && !collapsed && (
        <div
          className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm"
          onClick={() => setCollapsed(true)}
          aria-hidden
        />
      )}

      <motion.aside
        aria-label="Sidebar"
        initial={false}
        animate={{
          x: isMobile ? (collapsed ? "-100%" : 0) : 0,
          width: isMobile
            ? expandedWidth
            : collapsed
              ? collapsedWidth
              : expandedWidth,
        }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        style={{
          minWidth: isMobile
            ? expandedWidth
            : collapsed
              ? collapsedWidth
              : expandedWidth,
          maxWidth: expandedWidth,
        }}
        className={`h-screen bg-white flex flex-col ${
          isMobile
            ? "fixed top-0 left-0 z-50 shadow-2xl"
            : "relative border-r border-gray-100"
        }`}
      >
        {/* Logo section */}
        <div className="px-3 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <Image
              src="/images/ekaplus_icon.png"
              alt="alt"
              width={100}
              height={100}
              className="w-10 h-10"
            />
            {(!collapsed || isMobile) && (
              <span className="text-base font-semibold text-gray-800 truncate">
                EKA+ Admin
              </span>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1 px-2">
            {/* Dashboard - always visible */}
            {DASHBOARD_MENU.map((m) => renderMenuItem(m))}

            {/* Show login prompt if not authenticated - only when expanded */}
            {!isAuthenticated && (!collapsed || isMobile) && (
              <div className="mt-4 mx-1 p-3 bg-gradient-to-br from-red-50 to-orange-50 rounded-xl border border-red-100">
                <div className="flex items-center gap-2 mb-2">
                  <FaLock className="w-3.5 h-3.5 text-red-500" />
                  <span className="text-xs font-semibold text-gray-700">
                    Login Required
                  </span>
                </div>
                <p className="text-xs text-gray-500 mb-2">
                  Silakan login untuk mengakses menu lainnya
                </p>
                <div className="text-xs text-red-600">
                  Klik <span className="font-semibold">Login</span> di kanan
                  atas
                </div>
              </div>
            )}

            {/* Show lock icon when collapsed and not authenticated */}
            {!isAuthenticated && collapsed && !isMobile && (
              <li className="flex justify-center py-4">
                <div
                  className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center"
                  title="Login required"
                >
                  <FaLock className="w-4 h-4 text-red-400" />
                </div>
              </li>
            )}

            {/* Other menus - only show when authenticated */}
            {isAuthenticated && (
              <>
                {MAIN_MENU.filter(canSeeMenu).map((m) => renderMenuItem(m))}

                <div className="my-3 border-t border-gray-100 mx-1" />

                {renderSubmenuParent(
                  "Master Data",
                  <FaDatabase className="w-5 h-5" />,
                  "master",
                  MASTER_MENU,
                )}

                <div className="my-3 border-t border-gray-100 mx-1" />

                {renderSubmenuParent(
                  "Catalog",
                  <FaBoxes className="w-5 h-5" />,
                  "catalog",
                  CATALOG_SUBMENU,
                )}

                <div className="my-3 border-t border-gray-100 mx-1" />

                {renderSubmenuParent(
                  "Customer",
                  <FaLayerGroup className="w-5 h-5" />,
                  "customer",
                  CUSTOMER_SUBMENU,
                )}

                <div className="my-3 border-t border-gray-100 mx-1" />

                {REWARDS_SUBMENU.filter(
                  (item) => item.href === "/promos" && canSeeMenu(item),
                ).map((item) => renderMenuItem(item))}

                <div className="my-3 border-t border-gray-100 mx-1" />

                {SECONDARY_MENU.filter(canSeeMenu).map((m) =>
                  renderMenuItem(m),
                )}

                {showAdminSection && (
                  <>
                    <div className="my-3 border-t border-gray-100 mx-1" />

                    {(!collapsed || isMobile) && (
                      <div className="px-3 mb-2">
                        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                          <FaLock className="w-2.5 h-2.5" />
                          Admin Only
                        </span>
                      </div>
                    )}

                    {renderSubmenuParent(
                      "System",
                      <FaCog className="w-5 h-5" />,
                      "admin",
                      ADMIN_MENU,
                    )}
                  </>
                )}
              </>
            )}
          </ul>
        </nav>

        {/* Footer */}
        <div className="px-2 py-3 border-t border-gray-100">
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => {
                logout();
                router.push("/");
                dispatchOpenLoginModal();
              }}
              className={`mb-3 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-red-600 transition-all hover:bg-red-50 ${
                collapsed && !isMobile ? "justify-center px-2" : ""
              }`}
              title={collapsed && !isMobile ? "Logout" : undefined}
            >
              <FaSignOutAlt className="h-4 w-4 flex-shrink-0" />
              {(!collapsed || isMobile) && (
                <span className="text-sm font-medium">Logout</span>
              )}
            </button>
          )}
          {(!collapsed || isMobile) && currentRole && (
            <div className="mb-2 px-2 transition-all">
              <span
                className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium rounded-lg text-gray-400"
                // style={{
                //   backgroundColor: `${currentRole.color}15`,
                //   color: currentRole.color,
                // }}
              >
                <FaUserShield className="w-3 h-3" />
                {/* {currentRole.display_name} */} &copy; Ekatunggal Group 2025
              </span>
            </div>
          )}
          <div className="text-center text-xs text-gray-400">v3.0.0</div>
        </div>
      </motion.aside>
    </>
  );
}
