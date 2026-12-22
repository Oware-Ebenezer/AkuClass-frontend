import type { Attachment } from './file';

// Contract §9.20, §10.10. Query params and the embedded author are still PROPOSED.
export type AnnouncementStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
// Contract §9.21. target_id is set only for CLASS and USER.
export type AudienceType = 'SCHOOL' | 'JHS' | 'SHS' | 'CLASS' | 'USER' | 'STAFF';
export interface Audience { audience_type: AudienceType; target_id: string | null; }

export interface AnnouncementListItem {
  id: string;
  title: string;
  status: AnnouncementStatus;
  audiences: Audience[];
  author: { id: string; display_name: string };
  created_at: string;
  published_at: string | null;
}

export interface AnnouncementListParams { page: number; page_size: number; search?: string; status?: AnnouncementStatus; audience_type?: AudienceType; }

export interface AnnouncementDetail extends AnnouncementListItem { content: string; attachments: Attachment[]; }

export interface SaveAnnouncementPayload { title: string; content: string; audiences: Audience[]; }
