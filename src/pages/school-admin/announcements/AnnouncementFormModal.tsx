import { useRef, useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { audiencesFor } from '../../../constants/announcement';
import { useSession } from '../../../context/session';
import { ApiError } from '../../../services/apiClient';
import { publishAnnouncement, saveAnnouncement } from '../../../services/announcementService';
import type { AnnouncementDetail, Audience } from '../../../types/announcement';
import type { ClassListItem } from '../../../types/class';
import { AudiencePicker } from './AudiencePicker';

export interface FormEditor { announcement?: AnnouncementDetail; }
interface Props { editor: FormEditor; classes: ClassListItem[]; onClose: () => void; onSaved: () => void; }

// Mount only while open: each opening starts from the given announcement.
export function AnnouncementFormModal({ editor, classes, onClose, onSaved }: Props) {
  const offered = audiencesFor(useSession());
  const existing = editor.announcement;
  const formRef = useRef<HTMLFormElement>(null);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [audiences, setAudiences] = useState<Audience[]>(() => existing?.audiences
    ?? (offered[0] !== 'CLASS' ? [{ audience_type: offered[0], target_id: null }] : classes.length === 1 ? [{ audience_type: 'CLASS', target_id: classes[0].id }] : []));
  const [content, setContent] = useState(existing?.content ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftId, setDraftId] = useState<string | null>(null); // saved, but publishing it failed

  const save = async (publish: boolean) => {
    if (!formRef.current?.reportValidity()) return;
    if (!audiences.length) return setError('Choose who this announcement is for.');
    setBusy(true); setError(null);
    try {
      const saved = await saveAnnouncement(existing?.id ?? draftId, { title: title.trim(), content: content.trim(), audiences });
      if (!existing) setDraftId(saved.id); // trying again changes this draft instead of adding another
      if (publish) await publishAnnouncement(saved.id);
      onSaved();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Unable to save this announcement. Please try again.');
    } finally { setBusy(false); }
  };

  const close = () => (draftId ? onSaved() : onClose()); // the list must show the draft
  const isDraftOrNew = !existing || existing.status === 'DRAFT';
  return (
    <Modal open onClose={close} title={existing ? 'Edit Announcement' : 'Create Announcement'}
      footer={<>
        <Button onClick={close} disabled={busy}>{draftId ? 'Close' : 'Cancel'}</Button>
        <Button onClick={() => save(false)} disabled={busy}>{isDraftOrNew ? 'Save as Draft' : 'Save Changes'}</Button>
        {isDraftOrNew && <Button variant="primary" onClick={() => save(true)} disabled={busy}>{busy ? 'Saving…' : 'Publish Now'}</Button>}
      </>}>
      <form ref={formRef} onSubmit={(e) => e.preventDefault()} className="space-y-4">
        <Input label="Title" required maxLength={150} placeholder="e.g. Mid-Term Examination Schedule" value={title} onChange={(e) => setTitle(e.target.value)} />
        <AudiencePicker offered={offered} classes={classes} value={audiences} disabled={busy} onChange={(v) => { setAudiences(v); setError(null); }} />
        <div>
          <label htmlFor="announcement-body" className="mb-1 block text-xs font-semibold text-charcoal-lighter">Message</label>
          <textarea id="announcement-body" required rows={8} maxLength={5000} placeholder="Write the announcement…" value={content} onChange={(e) => setContent(e.target.value)}
            className="w-full rounded-lg border border-warm-200 bg-surface p-3 text-sm placeholder:text-charcoal-muted focus:outline-2 focus:outline-teal" />
        </div>
        {draftId && error && <p className="text-xs text-charcoal-lighter">Your announcement is saved as a draft, but not published.</p>}
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
      </form>
    </Modal>
  );
}
