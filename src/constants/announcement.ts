import type { Session } from '../context/session';
import type { AnnouncementListItem, AnnouncementStatus, Audience, AudienceType } from '../types/announcement';

export const STATUS_LABEL: Record<AnnouncementStatus, string> = { DRAFT: 'Draft', PUBLISHED: 'Published', ARCHIVED: 'Archived' };
export const STATUS_TONE = { DRAFT: 'orange', PUBLISHED: 'teal', ARCHIVED: 'neutral' } as const;
export const AUDIENCE_LABEL: Record<AudienceType, string> = {
  SCHOOL: 'Entire School', JHS: 'JHS 1–3', SHS: 'SHS 1–3', CLASS: 'Specific Class', STAFF: 'Staff Only', USER: 'One Person',
};

type Reach = Pick<Session, 'divisions' | 'combinedSchool' | 'managesSchool' | 'isTeacher'>;

/** Audiences this user may address (contract §7.5, §7.6, §10.10). In a school with one division, that division is the whole school. */
export const audiencesFor = ({ divisions, combinedSchool, managesSchool, isTeacher }: Reach): AudienceType[] => isTeacher ? ['CLASS'] : [
  ...(managesSchool ? ['SCHOOL' as const] : []), ...(combinedSchool ? divisions : []), 'CLASS', ...(managesSchool ? ['STAFF' as const] : []),
];

/** Audiences this user can read about: their own, plus the whole school and staff. */
export const readableAudiences = ({ divisions, combinedSchool }: Reach): AudienceType[] =>
  audiencesFor({ divisions, combinedSchool, managesSchool: true, isTeacher: false });

/** A teacher changes only what they wrote. For an admin, every audience must be one they may address; the backend also checks which classes (contract §7.6, §10.10). */
export const canChange = (a: Pick<AnnouncementListItem, 'audiences' | 'author'>, reach: Reach & Pick<Session, 'user'>) => reach.isTeacher ? a.author.id === reach.user.id
  : a.audiences.every((x) => (x.audience_type === 'USER' ? reach.managesSchool : audiencesFor(reach).includes(x.audience_type)));

/** Class ids and their names, for the classes this user can see. */
export type ClassNames = Map<string, string>;
export const audienceText = (a: Audience, classNames: ClassNames) =>
  a.audience_type === 'CLASS' ? classNames.get(a.target_id ?? '') ?? 'Another class' : AUDIENCE_LABEL[a.audience_type];
