import type { BadgeTone } from '../components/ui/Badge';

// How a notification looks and where it leads, by reference_type (contract §9.22). The contract
// fixes no list of types, so anything unknown falls back to GENERAL and shows without a link.
interface NotificationKind { label: string; icon: string; tone: BadgeTone; link?: (id: string) => string; action?: string; }

export const NOTIFICATION_KIND: Record<string, NotificationKind> = {
  ANNOUNCEMENT: { label: 'Announcement', icon: 'campaign', tone: 'orange', link: (id) => `/app/announcements?announcement=${encodeURIComponent(id)}`, action: 'Read announcement' },
  ASSIGNMENT: { label: 'Assignment', icon: 'assignment', tone: 'orange', link: (id) => `/app/assignments/${encodeURIComponent(id)}`, action: 'Open assignment' },
  CLASS: { label: 'Class', icon: 'meeting_room', tone: 'teal', link: (id) => `/app/classes/${encodeURIComponent(id)}`, action: 'Open class' },
  STUDENT: { label: 'Student', icon: 'school', tone: 'teal', link: (id) => `/app/students/${encodeURIComponent(id)}`, action: 'Open student profile' },
  TEACHING: { label: 'Teaching', icon: 'person_apron', tone: 'teal', link: () => '/app/classes', action: 'Open my classes' },
  TEACHER: { label: 'Teacher', icon: 'person_apron', tone: 'teal', link: (id) => `/app/teachers/${encodeURIComponent(id)}`, action: 'Open teacher profile' },
};

export const GENERAL_KIND: NotificationKind = { label: 'General', icon: 'notifications', tone: 'neutral' };

export const kindOf = (referenceType: string | null) => (referenceType && NOTIFICATION_KIND[referenceType]) || GENERAL_KIND;

// A teacher has no teacher profiles to open.
export function linkOf(n: { reference_type: string | null; reference_id: string | null }, isTeacher: boolean): string | null {
  if (isTeacher && n.reference_type === 'TEACHER') return null;
  const kind = kindOf(n.reference_type);
  return kind.link && n.reference_id ? kind.link(n.reference_id) : null;
}
