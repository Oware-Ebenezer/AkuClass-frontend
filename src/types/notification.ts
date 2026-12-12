// Fields per contract §9.22. The contract fixes no list of `type` or `reference_type` values,
// so both stay strings; the UI links only the reference types it knows (see constants/notification).
export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  reference_type: string | null;
  reference_id: string | null;
  read_at: string | null;
  created_at: string;
}

// PROPOSED: §10.11 documents no filters for GET /me/notifications; `unread_only` is assumed.
export interface NotificationListParams { page: number; page_size: number; unread_only?: boolean; }

export interface UnreadCount { count: number; }
