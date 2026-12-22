// src/config/api.ts
/**
 * Centralized API configuration
 * Change the base URL here when switching to production or different server
 */
export const API_CONFIG = {
  BASE_URL: "https://api-ekaplusdev.ekatunggal.com",
  FILE_BASE_URL: "https://api-ekaplusdev.ekatunggal.com",

  // Endpoints
  ENDPOINTS: {
    // Authentication
    LOGIN: "/api/auth/login",
    LOGOUT: "/api/auth/logout",

    // Resources
    BRANCH: "/api/resource/branch",
    SALES_TEAM: "/api/resource/sales_team",
    SALES_TEAM_AREA: "/api/resource/sales_team_area",
    TYPE: "/api/resource/ekatalog_type",
    CATEGORY: "/api/resource/ekatalog_category",
    ITEM: "/api/resource/item",
    PRODUCT: "/api/resource/ekatalog_product",
    PRODUCT_VARIANT: "/api/resource/ekatalog_variant",
    WISHLIST: "/api/resource/wishlist",
    BANNER: "/api/resource/ekatalog_banner",
    USER: "/api/resource/user",
    USERS: "/api/resource/users",
    USER_CREATE: "/api/user/create",
    USER_UPDATE: "/api/user",
    USER_ME: "/api/user/me",
    ROLES: "/api/resource/roles",
    USER_ROLES: "/api/resource/user_roles",
    INTEGRATION_TOKEN: "/api/user/integration-token",

    // Authorization (Authz)
    AUTHZ_ROLE: "/api/authz/roles",
    AUTHZ_USER_ROLE: "/api/authz/user-role",
    AUTHZ_PERMISSION: "/api/authz/permissions",
    AUTHZ_RESOURCE: "/api/authz/resources",
    AUTHZ_ROLE_PERMISSION: "/api/authz/role-permissions",
    EMAIL: "/resource/email",
    WHATSAPP: "/api/resource/whatsapp",
    FEEDBACK: "/api/resource/feedback",
    FEEDBACK_CATEGORY: "/api/resource/feedback_category",
    FEEDBACK_MESSAGE: "/api/resource/feedback_message",

    // Workflow
    WORKFLOW: "/api/workflow",
    WORKFLOW_STATE: "/api/workflow/state",
    WORKFLOW_EXECUTE: "/api/workflow/execute",

    CUSTOMER_REGISTER: "/api/resource/customer_register",
    CUSTOMER_REGISTER_ADDRESS: "/api/resource/customer_register_address",
    CUSTOMER_REGISTER_CONTACT: "/api/resource/customer_register_contact",
    CUSTOMER_CHANGE_REQUEST: "/api/resource/customer_change_request",
    CUSTOMER_CHANGE_REQUEST_DETAIL:
      "/api/resource/customer_change_request_detail",
    CUSTOMER_LIMIT: "/api/resource/customer_limit",
    CREDIT_CHANGE_REQUEST: "/api/resource/credit_change_request",
    CREDIT_POLICY: "/api/resource/credit_policy",
    NATIONAL_BRAND: "/api/resource/national_brand",
    GROUP_PARENT: "/api/resource/group_parent",
    GROUP_CUSTOMER: "/api/resource/group_customer",
    BRANCH_CUSTOMER_V2: "/api/resource/branch_customer",
    CUSTOMER_ADDRESS: "/api/resource/customer_address",
    CONTACT: "/api/resource/contact",
    CUSTOMER_POSITION: "/api/resource/customer_position",
    CUSTOMER_CONTACT: "/api/resource/customer_contact",
    CONTACT_IDENTITIES: "/api/resource/contact_identities",
    MEMBER_OF: "/api/resource/member_of",
    MEMBER_OF_USER_TREE: "/api/resource/member_of/method/memberofusertree",

    // Loyalty Point
    LOYALTY_PERIOD: "/api/resource/loyalty_period",
    LOYALTY_RULE: "/api/resource/loyalty_rule",
    LOYALTY_RULE_DETAIL: "/api/resource/loyalty_rule_detail",
    LOYALTY_LEVEL: "/api/resource/loyalty_level",
    LOYALTY_REWARD_TYPE: "/api/resource/loyalty_reward_type",
    LOYALTY_REWARD_CATEGORY: "/api/resource/loyalty_reward_category",
    LOYALTY_REWARD_PARTNER: "/api/resource/loyalty_reward_partner",
    LOYALTY_REWARD: "/api/resource/loyalty_reward",
    LOYALTY_REWARD_IMAGE: "/api/resource/loyalty_reward_image",
    LOYALTY_REWARD_STOCK: "/api/resource/loyalty_reward_stock",
    LOYALTY_POINT_LEDGER: "/api/resource/loyalty_point_ledger",
    LOYALTY_CALCULATION: "/api/resource/loyalty_calculation",
    LOYALTY_CALCULATION_DETAIL: "/api/resource/loyalty_calculation_detail",
    LOYALTY_CALCULATION_SOURCE: "/api/resource/loyalty_calculation_source",
    LOYALTY_CALCULATION_ERROR: "/api/resource/loyalty_calculation_error",
    LOYALTY_CALCULATION_BATCH: "/api/resource/loyalty_calculation_batch",
    LOYALTY_REDEMPTION: "/api/resource/loyalty_redemption",
    LOYALTY_REDEMPTION_DETAIL: "/api/resource/loyalty_redemption_detail",
    LOYALTY_REDEMPTION_STATUS_HISTORY:
      "/api/resource/loyalty_redemption_status_history",

    // Rewards & Benefits
    PROGRAM: "/api/resource/program",
    PROGRAM_PARTICIPANT: "/api/resource/program_participant",
    PROGRAM_AWARD: "/api/resource/program_award",
    PROMO: "/api/resource/promo",
    PROMO_APPLICATION: "/api/resource/promo_application",
    VOUCHER_TEMPLATE: "/api/resource/voucher_template",
    VOUCHER_DISTRIBUTION_BATCH: "/api/resource/voucher_distribution_batch",
    CUSTOMER_VOUCHER: "/api/resource/customer_voucher",
    VOUCHER_USAGE: "/api/resource/voucher_usage",

    // Customer Management - GP/GC/BC
    GLOBAL_PARTY: "/api/resource/ekatalog_global_party",
    GLOBAL_CUSTOMER: "/api/resource/ekatalog_global_customer",
    BRANCH_CUSTOMER: "/api/resource/ekatalog_branch_customer",

    // Customer Registration Actions (for temporary static implementation)
    CUSTOMER_REGISTER_APPROVE: "/api/method/customer_registration.approve",
    CUSTOMER_REGISTER_REJECT: "/api/method/customer_registration.reject",
    CUSTOMER_REGISTER_CHECK_GP: "/api/method/customer_registration.check_gp",
    CUSTOMER_REGISTER_UPDATE: "/api/method/customer_registration.update",

    // GP/GC/BC Update Actions
    GP_UPDATE_NAME: "/api/method/global_party.update_name",

    // File Management
    FILES: "/api/files",
  },
} as const;

/**
 * Helper function to build full API URL
 */
export function getApiUrl(endpoint: string): string {
  return `${API_CONFIG.BASE_URL}${endpoint}`;
}

/**
 * Helper function to build resource URL with ID
 */
export function getResourceUrl(endpoint: string, id?: number | string): string {
  const baseUrl = `${API_CONFIG.BASE_URL}${endpoint}`;
  return id ? `${baseUrl}/${id}` : baseUrl;
}

/**
 * Helper function to build query URL
 */
export function getQueryUrl(
  endpoint: string,
  spec?: Record<string, unknown>,
): string {
  const baseUrl = `${API_CONFIG.BASE_URL}${endpoint}`;
  if (spec) {
    return `${baseUrl}?spec=${encodeURIComponent(JSON.stringify(spec))}`;
  }
  return baseUrl;
}

/**
 * Common headers for authenticated requests (JSON)
 */
export function getAuthHeaders(token: string): HeadersInit {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

/**
 * Common headers for FormData requests
 * Don't set Content-Type, let browser set it automatically with boundary
 */
export function getAuthHeadersFormData(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    // DO NOT set Content-Type for FormData - browser will set multipart/form-data with boundary
  };
}

/**
 * Helper function to convert filename to full URL
 * Handles both filename and full URL
 */
export function getFileUrl(filename?: string | null): string | undefined {
  if (!filename) return undefined;

  const normalizedFilename = filename.trim();
  if (!normalizedFilename) return undefined;

  // Jika sudah berupa URL lengkap, return as is
  if (
    normalizedFilename.startsWith("http://") ||
    normalizedFilename.startsWith("https://")
  ) {
    return normalizedFilename;
  }

  if (normalizedFilename.startsWith("/files/")) {
    return `${API_CONFIG.FILE_BASE_URL}${normalizedFilename}`;
  }

  if (normalizedFilename.startsWith("files/")) {
    return `${API_CONFIG.FILE_BASE_URL}/${normalizedFilename}`;
  }

  // Jika hanya filename, buat full URL
  return `${API_CONFIG.FILE_BASE_URL}/files/${normalizedFilename}`;
}

/**
 * Session expiration callback
 * This will be set by the AuthProvider
 */
let sessionExpiredCallback: (() => void) | null = null;

/**
 * Register callback to be called when session expires (401 response)
 */
export function registerSessionExpiredCallback(callback: () => void) {
  sessionExpiredCallback = callback;
}

/**
 * Unregister session expired callback
 */
export function unregisterSessionExpiredCallback() {
  sessionExpiredCallback = null;
}

/**
 * Wrapper around fetch that automatically handles 401 responses
 * Usage: const response = await apiFetch(url, options, token)
 */
export async function apiFetch(
  url: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<Response> {
  // Add authorization header if token is provided
  const headers = new Headers(options.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  // Set default Content-Type to JSON if not FormData
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  // Handle 401 Unauthorized - Session expired
  const hasAuthHeader =
    headers.has("Authorization") || headers.has("authorization");
  if (response.status === 401 && sessionExpiredCallback && hasAuthHeader) {
    sessionExpiredCallback();
  }

  return response;
}
