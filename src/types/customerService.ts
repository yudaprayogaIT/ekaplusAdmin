export type FeedbackStatus = "Menunggu" | "Dibalas" | "Selesai";
export type FeedbackType = "Masukan" | "Kendala";
export type FeedbackSenderType = "Customer" | "Admin";

export type UserLink =
  | string
  | number
  | { id?: string | number; name?: string; full_name?: string };
export type CategoryLink =
  | string
  | number
  | { id?: string | number; name?: string; feedback_category_name?: string };

export interface Feedback {
  id?: string | number;
  name: string;
  type: FeedbackType;
  category?: CategoryLink | null;
  description: string;
  status_feedback: FeedbackStatus;
  last_reply_at?: string | null;
  last_reply_by?: UserLink | null;
  closed_at?: string | null;
  closed_by?: UserLink | null;
  file_attachment?: string | null;
  created_by: UserLink;
  created_at: string;
  updated_at?: string | null;
  "created_by.full_name"?: string;
  "category.feedback_category_name"?: string;
  "last_reply_by.full_name"?: string;
  "closed_by.full_name"?: string;
}

export interface FeedbackMessage {
  id?: string | number;
  name?: string;
  feedback?: string | number | { id?: string | number; name?: string };
  sender_type: FeedbackSenderType;
  message: string;
  is_read: boolean | number;
  read_at?: string | null;
  feedback_message_attachment?: string | null;
  created_by: UserLink;
  created_at: string;
  "created_by.full_name"?: string;
}

export interface FeedbackCategory {
  id?: string | number;
  name: string;
  feedback_category_name: string;
  type?: FeedbackType | "";
  disabled: boolean | number;
  description?: string | null;
}

export interface CustomerServiceList<T> {
  rows: T[];
  total: number;
  totalKnown: boolean;
  page: number;
  perPage: number;
  totalPages: number;
}

export interface CustomerServiceUser {
  id: string | number;
  full_name?: string | null;
  username?: string | null;
  email?: string | null;
  phone?: string | null;
  gender?: string | null;
  date_of_birth?: string | null;
  address?: string | null;
  city?: string | null;
  province?: string | null;
  country?: string | null;
  profile_pic?: string | null;
  picture?: string | null;
  status?: string | number | null;
  last_login?: string | null;
  created_at?: string | null;
}

export interface CustomerMembershipNode {
  level: string;
  id: string | number;
  code: string;
  name: string;
  children: CustomerMembershipNode[];
}

export interface CustomerMembershipTree {
  uid: string | number;
  highest_level: string | null;
  items: CustomerMembershipNode[];
}
