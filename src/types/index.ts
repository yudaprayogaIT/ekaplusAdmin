// src/types/index.ts

export type Branch = {
  id: number;
  name: string;
  branch_name?: string;
  address: string;
  city: string;
  lat?: number;
  lng?: number;
  island?: string;
  area?: string;
  url?: string;
  token?: string;
  warehouse?: string;
  image?: string | null;
  phone?: string;
  email?: string;
  alias?: string;
  disabled?: number;
};

export type Category = {
  id: number;
  name: string;
  // Catatan Aktivitas
  created_at?: string;
  created_by?: number;
  updated_at?: string;
  updated_by?: number;
  owner?: number;
  disabled?: number;
};

export type Item = {
  id: number;
  code: string;
  name: string;
  color: string;
  type: string;
  uom: string;
  image?: string;
  branches?: Branch[];
  description?: string;
  category?: string; // Item category
  group?: string; // Item group
  packing_shape?: string | null;
  diameter?: string | number | null;
  compression_rate?: string | number | null;
  disabled?: number;
};

// API Response dari backend (actual structure)
export type ItemVariantApiResponse = {
  id: number;
  name: string; // Auto-generated hash oleh backend
  item: number; // Item ID (foreign key)
  idx: number; // Display order/urutan
  parent_id: number; // Product ID
  parent_type: string; // "ekatalog_product"
  parent_field: string; // "variants"
  created_at: string;
  updated_at: string;
  created_by: number;
  updated_by: number;
  owner: number;
};

// Variant mapping - links Item to Product (for frontend)
export type ItemVariant = {
  id: number;
  item: Item; // Full Item object (di-hydrate dari API)
  productid: number; // From parent_id
  displayOrder: number; // From idx
  // Catatan Aktivitas
  created_at?: string;
  created_by?: number;
  updated_at?: string;
  updated_by?: number;
  owner?: number;
};

// Request types untuk API (simplified - backend auto-generates the rest)
export type CreateVariantRequest = {
  item: number; // Item ID
  parent_id?: number; // Product ID (optional - required when creating standalone, auto-set when creating from product form)
  parent_type?: string; // "ekatalog_product" (optional - defaults to ekatalog_product)
  parent_field?: string; // "variants" (optional - defaults to variants)
};

export type UpdateVariantRequest = {
  item?: number; // Can update item
  idx?: number; // Can update order
};

// Product with variants (for display)
export type Product = {
  id: number;
  name: string;
  itemCategory: Category;
  variants: ItemVariant[];
  disabled: number;
  isHotDeals: boolean;
  // Catatan Aktivitas
  created_at?: string;
  created_by?: number;
  updated_at?: string;
  updated_by?: number;
  owner?: number;
};

// Product for modal (variants as Item[])
export type ProductFormData = {
  id?: number;
  name: string;
  itemCategory: Category;
  variants: Item[];
  disabled: number;
  isHotDeals: boolean;
  // Catatan Aktivitas
  created_at?: string;
  created_by?: number;
  updated_at?: string;
  updated_by?: number;
  owner?: number;
};

// Raw product from JSON (no variants)
export type ProductRaw = {
  id: number;
  name: string;
  itemCategory: Category;
  disabled: number;
  isHotDeals: boolean;
  // Catatan Aktivitas
  created_at?: string;
  created_by?: number;
  updated_at?: string;
  updated_by?: number;
  owner?: number;
};

// Wishlist API Response dari backend
export type WishlistApiResponse = {
  id: number;
  name: string; // Auto-generated hash
  item: number; // Item ID (foreign key)
  user_id: number; // User ID (foreign key)
  user?: {
    full_name?: string;
  };
  // owner?: number | { full_name?: string };
  created_by?: number | { full_name?: string };
  status: string; // "Draft", etc.
  docstatus: number;
  created_at: string;
  updated_at: string;
  updated_by?: number | { full_name?: string };
  owner?: number | { full_name?: string };
};

// Wishlist item for frontend (with hydrated Item)
export type WishlistItem = {
  id: number;
  item: Item; // Full Item object
  userId: number;
  userName?: string; // User full name
  createdAt: string;
  updatedAt?: string;
  createdBy?: string | number;
  updatedBy?: string | number;
};

// Request types for Wishlist API
export type CreateWishlistRequest = {
  item: number; // Item ID
};

export type DeleteWishlistRequest = {
  id: number;
};
