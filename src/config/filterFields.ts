// src/config/filterFields.ts

import { EntityFilterConfig } from "@/types/filter";

export const PROMO_FILTER_FIELDS: EntityFilterConfig = {
  entity: "promo",
  fields: [
    {
      field: "is_active",
      label: "Aktivasi",
      type: "select",
      operators: ["="],
      options: [{ value: 1, label: "Aktif" }, { value: 0, label: "Nonaktif" }],
    },
    {
      field: "is_featured",
      label: "Unggulan",
      type: "select",
      operators: ["="],
      options: [{ value: 1, label: "Unggulan" }, { value: 0, label: "Reguler" }],
    },
    { field: "end_date", label: "Periode dari (WIB)", type: "date", operators: [">="] },
    { field: "start_date", label: "Periode sampai (WIB)", type: "date", operators: ["<="] },
    { field: "branches.branch.id", label: "Cabang Terpilih", type: "relation", operators: ["="] },
  ],
};

// Product filter fields
export const PRODUCT_FILTER_FIELDS: EntityFilterConfig = {
  entity: "product",
  fields: [
    {
      field: "product_name",
      label: "Product Name",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "item_category",
      label: "Category",
      type: "relation",
      operators: ["=", "!=", "in", "not in"],
      relationEntity: "category",
    },
    {
      field: "hot_deals",
      label: "Hot Deals",
      type: "select",
      operators: ["="],
      options: [
        { value: 1, label: "Yes" },
        { value: 0, label: "No" },
      ],
    },
    {
      field: "disabled",
      label: "Status",
      type: "select",
      operators: ["="],
      options: [
        { value: 0, label: "Enabled" },
        { value: 1, label: "Disabled" },
      ],
    },
    {
      field: "variants",
      label: "Has Variants",
      type: "relation",
      operators: ["is", "is not"],
    },
    // Audit Trail filters
    {
      field: "created_by",
      label: "Created By (User ID)",
      type: "number",
      operators: ["=", "!=", "in", "not in"],
    },
    {
      field: "created_at",
      label: "Created Date",
      type: "date",
      operators: ["=", ">", ">=", "<", "<=", "between"],
    },
    {
      field: "updated_by",
      label: "Updated By (User ID)",
      type: "number",
      operators: ["=", "!=", "in", "not in"],
    },
    {
      field: "updated_at",
      label: "Updated Date",
      type: "date",
      operators: ["=", ">", ">=", "<", "<=", "between"],
    },
  ],
};

// Item filter fields
export const ITEM_FILTER_FIELDS: EntityFilterConfig = {
  entity: "item",
  fields: [
    {
      field: "item_name",
      label: "Item Name",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "item_code",
      label: "Item Code",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "item_category",
      label: "Category",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "item_group",
      label: "Item Group",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "ekatalog_type",
      label: "Type",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "item_color",
      label: "Color",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "image",
      label: "Image",
      type: "string",
      operators: ["is"],
    },
    {
      field: "disabled",
      label: "Status",
      type: "select",
      operators: ["="],
      options: [
        { value: 0, label: "Enabled" },
        { value: 1, label: "Disabled" },
      ],
    },
    // Audit Trail filters
    {
      field: "created_by",
      label: "Created By (User ID)",
      type: "number",
      operators: ["=", "!=", "in", "not in"],
    },
    {
      field: "created_at",
      label: "Created Date",
      type: "date",
      operators: ["=", ">", ">=", "<", "<=", "between"],
    },
    {
      field: "updated_by",
      label: "Updated By (User ID)",
      type: "number",
      operators: ["=", "!=", "in", "not in"],
    },
    {
      field: "updated_at",
      label: "Updated Date",
      type: "date",
      operators: ["=", ">", ">=", "<", "<=", "between"],
    },
  ],
};

// Variant filter fields
export const VARIANT_FILTER_FIELDS: EntityFilterConfig = {
  entity: "variant",
  fields: [
    {
      field: "name",
      label: "Variant Name",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "item",
      label: "Item",
      type: "relation",
      operators: ["=", "!=", "in", "not in"],
      relationEntity: "item",
    },
    {
      field: "parent_id",
      label: "Product",
      type: "relation",
      operators: ["=", "!=", "in", "not in"],
      relationEntity: "product",
    },
    {
      field: "item_category",
      label: "Category",
      type: "relation",
      operators: ["=", "!=", "in", "not in"],
      relationEntity: "category",
    },
    {
      field: "idx",
      label: "Display Order",
      type: "number",
      operators: ["=", "!=", ">", ">=", "<", "<="],
    },
    // Audit Trail filters
    {
      field: "created_by",
      label: "Created By (User ID)",
      type: "number",
      operators: ["=", "!=", "in", "not in"],
    },
    {
      field: "created_at",
      label: "Created Date",
      type: "date",
      operators: ["=", ">", ">=", "<", "<=", "between"],
    },
    {
      field: "updated_by",
      label: "Updated By (User ID)",
      type: "number",
      operators: ["=", "!=", "in", "not in"],
    },
    {
      field: "updated_at",
      label: "Updated Date",
      type: "date",
      operators: ["=", ">", ">=", "<", "<=", "between"],
    },
  ],
};

// User filter fields
export const USER_FILTER_FIELDS: EntityFilterConfig = {
  entity: "user",
  fields: [
    {
      field: "full_name",
      label: "Full Name",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "username",
      label: "Username",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "email",
      label: "Email",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "phone",
      label: "Phone",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "role",
      label: "Role",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "status",
      label: "Status",
      type: "select",
      operators: ["=", "!=", "in", "not in"],
      options: [
        { value: "active", label: "Active" },
        { value: "inactive", label: "Inactive" },
        { value: "pending", label: "Pending" },
        { value: "suspended", label: "Suspended" },
      ],
    },
    {
      field: "is_email_verified",
      label: "Email Verified",
      type: "select",
      operators: ["="],
      options: [
        { value: true, label: "Yes" },
        { value: false, label: "No" },
      ],
    },
    {
      field: "is_phone_verified",
      label: "Phone Verified",
      type: "select",
      operators: ["="],
      options: [
        { value: true, label: "Yes" },
        { value: false, label: "No" },
      ],
    },
  ],
};

// Category filter fields
export const CATEGORY_FILTER_FIELDS: EntityFilterConfig = {
  entity: "category",
  fields: [
    {
      field: "category_name",
      label: "Category Name",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "disabled",
      label: "Status",
      type: "select",
      operators: ["="],
      options: [
        { value: 0, label: "Enabled" },
        { value: 1, label: "Disabled" },
      ],
    },
  ],
};

// Branch filter fields
export const BRANCH_FILTER_FIELDS: EntityFilterConfig = {
  entity: "branch",
  fields: [
    {
      field: "branch_name",
      label: "Branch Name",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "area",
      label: "Area",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "island",
      label: "Island",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "kota",
      label: "City",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "disabled",
      label: "Status",
      type: "select",
      operators: ["="],
      options: [
        { value: 0, label: "Enabled" },
        { value: 1, label: "Disabled" },
      ],
    },
  ],
};

// Wishlist filter fields
export const WISHLIST_FILTER_FIELDS: EntityFilterConfig = {
  entity: "wishlist",
  fields: [
    {
      field: "name",
      label: "Name",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "item",
      label: "Item",
      type: "relation",
      operators: ["=", "!=", "in", "not in"],
      relationEntity: "item",
    },
    {
      field: "user_id",
      label: "User",
      type: "relation",
      operators: ["=", "!=", "in", "not in"],
      relationEntity: "user",
    },
    {
      field: "status",
      label: "Status",
      type: "select",
      operators: ["=", "!=", "in", "not in"],
      options: [
        { value: "Draft", label: "Draft" },
        { value: "Submitted", label: "Submitted" },
        { value: "Approved", label: "Approved" },
        { value: "Cancelled", label: "Cancelled" },
      ],
    },
    {
      field: "docstatus",
      label: "Document Status",
      type: "select",
      operators: ["="],
      options: [
        { value: 0, label: "Draft" },
        { value: 1, label: "Submitted" },
        { value: 2, label: "Cancelled" },
      ],
    },
  ],
};

// Customer Registration filter fields
export const CUSTOMER_REGISTER_FILTER_FIELDS: EntityFilterConfig = {
  entity: "customer_register",
  fields: [
    {
      field: "owner_full_name",
      label: "Owner Name",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "owner_phone",
      label: "Owner Phone",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "owner_email",
      label: "Owner Email",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "company_name",
      label: "Company Name",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "company_title",
      label: "Company Title",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "company_type",
      label: "Business Type",
      type: "select",
      operators: ["=", "!=", "in", "not in"],
      options: [
        { value: "Company", label: "Company" },
        { value: "Individual", label: "Individual" },
      ],
    },
    {
      field: "product_need",
      label: "Product Need",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "branch_id",
      label: "Branch",
      type: "relation",
      operators: ["=", "!=", "in", "not in"],
      relationEntity: "branch",
    },
    {
      field: "company_city",
      label: "City",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "company_province",
      label: "Province",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "status",
      label: "Status",
      type: "select",
      operators: ["=", "!=", "in", "not in"],
      options: [
        { value: "Draft", label: "Draft" },
        { value: "Pending", label: "Pending" },
        { value: "Approved", label: "Approved" },
        { value: "Rejected", label: "Rejected" },
      ],
    },
    {
      field: "docstatus",
      label: "Document Status",
      type: "select",
      operators: ["="],
      options: [
        { value: 0, label: "Draft" },
        { value: 1, label: "Submitted" },
        { value: 2, label: "Cancelled" },
      ],
    },
    // Audit Trail filters
    {
      field: "created_at",
      label: "Created Date",
      type: "date",
      operators: ["=", ">", ">=", "<", "<=", "between"],
    },
    {
      field: "updated_at",
      label: "Updated Date",
      type: "date",
      operators: ["=", ">", ">=", "<", "<=", "between"],
    },
  ],
};

// Customer Change Request filter fields
export const CUSTOMER_CHANGE_REQUEST_FILTER_FIELDS: EntityFilterConfig = {
  entity: "customer_change_request",
  fields: [
    {
      field: "name",
      label: "Request Number",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "entity_type",
      label: "Customer Type",
      type: "select",
      operators: ["=", "!=", "in", "not in"],
      options: [
        { value: "national_brand", label: "National Brand" },
        { value: "group_parent", label: "Group Parent" },
        { value: "group_customer", label: "Group Customer" },
        { value: "branch_customer", label: "Branch Customer" },
      ],
    },
    {
      field: "entity_id",
      label: "Customer ID",
      type: "number",
      operators: ["=", "!=", ">", ">=", "<", "<="],
    },
    {
      field: "status",
      label: "Status",
      type: "string",
      operators: ["=", "!=", "like", "not like", "in", "not in"],
    },
    {
      field: "reason",
      label: "Reason",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "docstatus",
      label: "Document Status",
      type: "select",
      operators: ["="],
      options: [
        { value: 0, label: "Draft" },
        { value: 1, label: "Submitted" },
        { value: 2, label: "Cancelled" },
      ],
    },
    {
      field: "created_at",
      label: "Created Date",
      type: "date",
      operators: ["=", ">", ">=", "<", "<=", "between"],
    },
    {
      field: "updated_at",
      label: "Updated Date",
      type: "date",
      operators: ["=", ">", ">=", "<", "<=", "between"],
    },
    {
      field: "applied_at",
      label: "Applied Date",
      type: "date",
      operators: ["=", ">", ">=", "<", "<=", "between"],
    },
  ],
};

// Group Parent (GP) filter fields
export const GROUP_PARENT_FILTER_FIELDS: EntityFilterConfig = {
  entity: "ekatalog_group_parent",
  fields: [
    {
      field: "name",
      label: "GP Name",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "disabled",
      label: "Status",
      type: "select",
      operators: ["="],
      options: [
        { value: 0, label: "Enabled" },
        { value: 1, label: "Disabled" },
      ],
    },
    // Audit Trail filters
    {
      field: "created_by",
      label: "Created By (User ID)",
      type: "number",
      operators: ["=", "!=", "in", "not in"],
    },
    {
      field: "created_at",
      label: "Created Date",
      type: "date",
      operators: ["=", ">", ">=", "<", "<=", "between"],
    },
    {
      field: "updated_by",
      label: "Updated By (User ID)",
      type: "number",
      operators: ["=", "!=", "in", "not in"],
    },
    {
      field: "updated_at",
      label: "Updated Date",
      type: "date",
      operators: ["=", ">", ">=", "<", "<=", "between"],
    },
  ],
};

// Group Customer (GC) filter fields
export const GROUP_CUSTOMER_FILTER_FIELDS: EntityFilterConfig = {
  entity: "ekatalog_group_customer",
  fields: [
    {
      field: "name",
      label: "GC Name",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "gp_id",
      label: "Group Parent",
      type: "relation",
      operators: ["=", "!=", "in", "not in"],
      relationEntity: "ekatalog_group_parent",
    },
    {
      field: "disabled",
      label: "Status",
      type: "select",
      operators: ["="],
      options: [
        { value: 0, label: "Enabled" },
        { value: 1, label: "Disabled" },
      ],
    },
    // Audit Trail filters
    {
      field: "created_by",
      label: "Created By (User ID)",
      type: "number",
      operators: ["=", "!=", "in", "not in"],
    },
    {
      field: "created_at",
      label: "Created Date",
      type: "date",
      operators: ["=", ">", ">=", "<", "<=", "between"],
    },
    {
      field: "updated_by",
      label: "Updated By (User ID)",
      type: "number",
      operators: ["=", "!=", "in", "not in"],
    },
    {
      field: "updated_at",
      label: "Updated Date",
      type: "date",
      operators: ["=", ">", ">=", "<", "<=", "between"],
    },
  ],
};

// Branch Customer (BC) filter fields
export const BRANCH_CUSTOMER_FILTER_FIELDS: EntityFilterConfig = {
  entity: "ekatalog_branch_customer",
  fields: [
    {
      field: "name",
      label: "BC Name",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "gc_id",
      label: "Group Customer",
      type: "relation",
      operators: ["=", "!=", "in", "not in"],
      relationEntity: "ekatalog_group_customer",
    },
    {
      field: "branch_id",
      label: "Branch",
      type: "relation",
      operators: ["=", "!=", "in", "not in"],
      relationEntity: "branch",
    },
    {
      field: "branch_city",
      label: "Branch City",
      type: "string",
      operators: ["=", "!=", "like", "not like"],
    },
    {
      field: "disabled",
      label: "Status",
      type: "select",
      operators: ["="],
      options: [
        { value: 0, label: "Enabled" },
        { value: 1, label: "Disabled" },
      ],
    },
    // Audit Trail filters
    {
      field: "created_by",
      label: "Created By (User ID)",
      type: "number",
      operators: ["=", "!=", "in", "not in"],
    },
    {
      field: "created_at",
      label: "Created Date",
      type: "date",
      operators: ["=", ">", ">=", "<", "<=", "between"],
    },
    {
      field: "updated_by",
      label: "Updated By (User ID)",
      type: "number",
      operators: ["=", "!=", "in", "not in"],
    },
    {
      field: "updated_at",
      label: "Updated Date",
      type: "date",
      operators: ["=", ">", ">=", "<", "<=", "between"],
    },
  ],
};
