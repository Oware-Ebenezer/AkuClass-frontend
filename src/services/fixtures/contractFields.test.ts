import { describe, expect, it } from 'vitest';
import { isLate } from '../../utils/submission';
import { addAssignment, assignmentDetail, gradeSubmission, queryAssignments, querySubmissions } from './assignments';
import { announcementDetail, saveAnnouncement } from './announcements';
import { bandFor, gradingNow } from './settings';
import { classSubjects } from './teachers';
import { addEntry, getTimetable, removeEntry, updateEntry } from './timetable';

const page = { page: 1, page_size: 1000 };

describe('submissions (§9.14)', () => {
  it('become GRADED with a grade from the school’s scale, and still count as late', async () => {
    let checked = 0;
    for (const a of (await queryAssignments(page)).data.filter((x) => x.received_count > 4)) {
      const late = (await querySubmissions(a.id, { ...page, status: 'LATE' })).data[0];
      if (!late) continue;
      const before = (await assignmentDetail(a.id)).summary;
      const row = await gradeSubmission(late.id, { score: a.max_score, feedback: null });
      expect(row).toMatchObject({ status: 'GRADED', grade: bandFor(gradingNow(), 100).grade });
      expect(isLate(row, a.deadline)).toBe(true);
      const after = (await assignmentDetail(a.id)).summary;
      expect(after).toMatchObject({ late: before.late, on_time: before.on_time, graded: before.graded + 1, awaiting_review: before.awaiting_review - 1 });
      checked += 1;
      break;
    }
    expect(checked).toBe(1);
  }, 20_000);
});

it('creates an assignment from a teacher assignment (§9.12)', async () => {
  const cs = (await classSubjects('jhs-1a')).find((s) => s.teacher_assignment_id)!;
  const made = await addAssignment({ title: 'T', teacher_assignment_id: cs.teacher_assignment_id!, category: 'HOMEWORK', max_score: 10, instructions: null, deadline: '2027-01-10T12:00:00Z' });
  expect(made).toMatchObject({ class: { id: 'jhs-1a' }, subject: { id: cs.subject.id }, teacher: { id: cs.teacher!.id }, deadline: '2027-01-10T12:00:00Z' });
});

describe('timetable (§9.19, §10.9)', () => {
  it('refuses to book a teacher or a room twice in one period', async () => {
    const clash = (await getTimetable('jhs-1a')).entries.concat((await getTimetable('jhs-1b')).entries, (await getTimetable('jhs-1c')).entries).find((e) => e.conflict)!;
    const payload = { class_id: clash.class_id, subject_id: clash.subject.id, teacher_id: clash.teacher!.id, academic_year_id: 'ay-2026-2027', day_of_week: clash.day_of_week, period_id: clash.period_id, room: null };
    await expect(updateEntry(clash.id, payload)).rejects.toMatchObject({ status: 409 });

    // A free teacher, but in a room another class uses then.
    const free = (await getTimetable('jhs-1a')).entries.find((e) => !e.conflict)!;
    const mine = { ...payload, class_id: 'jhs-1a', subject_id: free.subject.id, teacher_id: free.teacher!.id, day_of_week: free.day_of_week, period_id: free.period_id };
    await expect(updateEntry(free.id, { ...mine, room: 'Lab 1' })).resolves.toMatchObject({ room: 'Lab 1', day_of_week: free.day_of_week });
    const other = (await Promise.all(['jhs-1b', 'jhs-1c', 'jhs-1d', 'jhs-2a'].map((c) => getTimetable(c)))).flatMap((t) => t.entries)
      .find((e) => e.day_of_week === free.day_of_week && e.period_id === free.period_id && !e.conflict)!;
    const theirs = { ...mine, class_id: other.class_id, subject_id: other.subject.id, teacher_id: other.teacher!.id };
    await removeEntry(other.id);
    await expect(addEntry({ ...theirs, room: 'lab 1' })).rejects.toMatchObject({ status: 409, message: 'lab 1 is already in use at this time.' });
    await expect(addEntry({ ...theirs, room: 'Lab 2' })).resolves.toMatchObject({ room: 'Lab 2' });
  }, 20_000);
});

it('keeps every audience of an announcement (§10.10)', async () => {
  const audiences = [{ audience_type: 'JHS' as const, target_id: null }, { audience_type: 'CLASS' as const, target_id: 'shs-1-business' }];
  const saved = await saveAnnouncement(null, { title: 'T', content: 'Hello', audiences });
  expect(await announcementDetail(saved.id)).toMatchObject({ content: 'Hello', audiences });
  await expect(saveAnnouncement(null, { title: 'T', content: 'C', audiences: [] })).rejects.toMatchObject({ status: 422 });
});
