import type { PaginatedResponse } from '../../types/api';
import type { AnnouncementDetail, AnnouncementListItem, AnnouncementListParams, AnnouncementStatus, Audience, AudienceType, SaveAnnouncementPayload } from '../../types/announcement';
import { ApiError } from '../apiClient';
import { allClasses } from './classes';
import { signedIn } from './auth';
import { canSee, canSeeClass, divisionOfClass, outOfScope, scopeNow, teacherNow } from './scope';

// Dev-only data: 24 announcements (18 published, 4 drafts, 2 archived). Edits live in memory.
const TITLES: [string, AudienceType][] = [
  ['Mid-Term Examination Schedule and Timetable Guidelines', 'SCHOOL'], ['BECE Registration and Career Guidance Session', 'JHS'],
  ['PTA General Meeting: Facilities Levy', 'SCHOOL'], ['SHS 2 Mock Examination Practical Readiness', 'SHS'], ['Parents’ Consultation Day', 'CLASS'],
  ['Inter-House Athletics Schedule', 'SCHOOL'], ['Staff Meeting: Continuous Assessment Moderation', 'STAFF'], ['Library Books Return Notice', 'SCHOOL'],
  ['JHS Quiz Competition Registration', 'JHS'], ['SHS Career Talk', 'SHS'], ['Class Trip Permission Slips', 'CLASS'], ['Term Calendar Update', 'SCHOOL'],
];
const AUTHORS = [{ id: 'u-admin', display_name: 'Ama Mensah' }, { id: 'usr-3', display_name: 'Mrs. Adwoa Boateng' }, { id: 't-2', display_name: 'Mr. Emmanuel Osei' }];
const DAY = 86_400_000;
interface Rec { item: AnnouncementListItem; content: string; attachments: AnnouncementDetail['attachments']; }
const edits = new Map<string, Partial<Rec['item']> & { content?: string }>();
const extra: Rec[] = [];
const delay = () => new Promise((r) => setTimeout(r, 200));
const contentFor = (title: string) => `Dear AkuClass Academy community,\n\nThis notice concerns: ${title}.\n\nKey points:\n- Class teachers will share further details.\n- Please read this notice in full.\n\nBy order of the school administration.`;

let cache: Rec[] | null = null;
const isKnown = (a: Audience) => a.audience_type !== 'CLASS' || allClasses.some((c) => c.id === a.target_id);
/** An admin reads what is addressed to the school, its staff, or anything in their division (contract §7.5). */
const readable = (a: Audience) =>
  a.audience_type === 'JHS' || a.audience_type === 'SHS' ? canSee(a.audience_type) : a.audience_type !== 'CLASS' || canSee(divisionOfClass(a.target_id!));
/** The whole school and its staff can be addressed only by an admin of every division (contract §10.10). */
function needAudiences(list: Audience[]) {
  if (teacherNow()) {
    if (!list.every((a) => a.audience_type === 'CLASS' && canSeeClass(a.target_id!))) throw outOfScope('You can write only to the classes you teach.');
    return;
  }
  if (list.some((a) => a.audience_type === 'SCHOOL' || a.audience_type === 'STAFF') && !scopeNow().managesSchool) throw outOfScope('Only an admin who manages both divisions can address the whole school or its staff.');
  if (!list.every(readable)) throw outOfScope('This is also addressed to the other division, so only an admin who manages both can change it.');
}

function load(): Rec[] {
  if (!cache) {
    const classes = allClasses;
    cache = Array.from({ length: 24 }, (_, i): Rec => {
      const n = i + 1;
      const [title, audience] = TITLES[i % TITLES.length];
      const status: AnnouncementStatus = n % 6 === 0 ? 'DRAFT' : n === 11 || n === 23 ? 'ARCHIVED' : 'PUBLISHED';
      const created = new Date(Date.now() - (n * 2 + 1) * DAY).toISOString();
      const cls = classes[(n * 5) % classes.length];
      const audiences: Audience[] = [{ audience_type: audience, target_id: audience === 'CLASS' ? cls.id : null }];
      // Some class notices go to a second class, sometimes in the other division.
      if (audience === 'CLASS') audiences.push({ audience_type: 'CLASS', target_id: classes[(n * 7 + 1) % classes.length].id });
      return {
        item: { id: `n-${n}`, title: n > 12 ? `${title} (Update ${Math.ceil(n / 12)})` : title, status, audiences, author: AUTHORS[n % 3], created_at: created, published_at: status === 'DRAFT' ? null : created },
        content: contentFor(title),
        attachments: n % 5 === 1 ? [{ id: `n-${n}-f`, file_id: `file-n-${n}`, file_name: 'Circular.pdf', file_size: 1_800_000, file_type: 'application/pdf' }] : [],
      };
    });
  }
  const records = [...cache, ...extra];
  const me = teacherNow();
  // Shared with admins: for a teacher, only what they wrote (contract §7.6). What is addressed to them comes from received().
  return records.filter((r) => (me ? r.item.author.id === me.user_id : clean(r).audiences.some(readable)));
}
/** Published notices addressed to the signed-in teacher (contract §10.10). */
function received(): Rec[] {
  load();
  const me = teacherNow();
  const toMe = (a: Audience) => a.audience_type === 'SCHOOL' || a.audience_type === 'STAFF' || (a.audience_type === 'CLASS' && canSeeClass(a.target_id!))
    || (a.audience_type === 'USER' && a.target_id === me?.user_id) || ((a.audience_type === 'JHS' || a.audience_type === 'SHS') && canSee(a.audience_type));
  return me ? [...cache!, ...extra].filter((r) => clean(r).status === 'PUBLISHED' && clean(r).audiences.some(toMe)) : [];
}
/** One this user may change: 404 when hidden, 403 when a teacher did not write it. */
function changeable(id: string): Rec {
  const r = load().find((x) => x.item.id === id);
  if (!r && received().some((x) => x.item.id === id)) throw outOfScope('Only its author or an admin can change this announcement.');
  if (!r) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Announcement was not found.');
  needAudiences(clean(r).audiences);
  return r;
}
const view = (r: Rec): AnnouncementListItem => ({ ...r.item, ...edits.get(r.item.id), content: undefined } as unknown as AnnouncementListItem);
const clean = (r: Rec): AnnouncementListItem => { const item: AnnouncementListItem & { content?: string } = view(r); delete item.content; return item; };

export const queryAnnouncements = (p: AnnouncementListParams) => pageOf(load, p);
export const myAnnouncements = (p: AnnouncementListParams) => pageOf(received, p);
async function pageOf(from: () => Rec[], p: AnnouncementListParams): Promise<PaginatedResponse<AnnouncementListItem>> {
  await delay();
  const q = p.search?.trim().toLowerCase();
  const rows = from().map(clean).filter((a) => (!q || a.title.toLowerCase().includes(q) || a.author.display_name.toLowerCase().includes(q)) && (!p.status || a.status === p.status) && (!p.audience_type || a.audiences.some((x) => x.audience_type === p.audience_type)))
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return { success: true, data: rows.slice((p.page - 1) * p.page_size, p.page * p.page_size), pagination: { page: p.page, page_size: p.page_size, total: rows.length, total_pages: Math.max(1, Math.ceil(rows.length / p.page_size)) } };
}

export async function announcementDetail(id: string): Promise<AnnouncementDetail> {
  await delay();
  const r = [...load(), ...received()].find((x) => x.item.id === id);
  if (!r) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Announcement was not found.');
  return { ...clean(r), content: edits.get(id)?.content ?? r.content, attachments: r.attachments };
}

export async function saveAnnouncement(id: string | null, p: SaveAnnouncementPayload): Promise<AnnouncementListItem> {
  await delay();
  if (!p.title.trim() || !p.content.trim()) throw new ApiError('validation', 422, 'VALIDATION_ERROR', 'A title and message are required.');
  if (!p.audiences.length || !p.audiences.every(isKnown)) throw new ApiError('validation', 422, 'VALIDATION_ERROR', 'Choose who this announcement is for.');
  needAudiences(p.audiences);
  if (id) {
    changeable(id);
    edits.set(id, { ...edits.get(id), title: p.title.trim(), audiences: p.audiences, content: p.content.trim() });
    return clean(load().find((x) => x.item.id === id)!);
  }
  const me = signedIn();
  const rec: Rec = { item: { id: `n-${100 + extra.length + 1}`, title: p.title.trim(), status: 'DRAFT', audiences: p.audiences, author: me ? { id: me.id, display_name: me.display_name } : AUTHORS[0], created_at: new Date().toISOString(), published_at: null }, content: p.content.trim(), attachments: [] };
  extra.push(rec);
  return rec.item;
}

export async function setStatus(id: string, status: 'PUBLISHED' | 'ARCHIVED'): Promise<void> {
  await delay();
  const r = changeable(id);
  const current = clean(r).status;
  if (status === 'PUBLISHED' && current !== 'DRAFT') throw new ApiError('conflict', 409, 'CONFLICT', 'Only a draft can be published.');
  if (status === 'ARCHIVED' && current !== 'PUBLISHED') throw new ApiError('conflict', 409, 'CONFLICT', 'Only a published announcement can be archived.');
  edits.set(id, { ...edits.get(id), status, published_at: status === 'PUBLISHED' ? new Date().toISOString() : clean(r).published_at });
}
