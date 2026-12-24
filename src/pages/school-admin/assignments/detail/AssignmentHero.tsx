import { useState } from 'react';
import { Badge } from '../../../../components/ui/Badge';
import { ExportButton } from '../../../../components/ExportButton';
import { Button } from '../../../../components/ui/Button';
import { Card } from '../../../../components/ui/Card';
import { Icon } from '../../../../components/ui/Icon';
import { Modal } from '../../../../components/ui/Modal';
import { ReadOnlyNote } from '../../../../components/ui/ReadOnlyNote';
import { hasSubject, useSession } from '../../../../context/session';
import { ApiError } from '../../../../services/apiClient';
import { closeAssignment, publishAssignment } from '../../../../services/assignmentService';
import type { AssignmentDetail } from '../../../../types/assignment';
import { EditAssignmentModal } from '../EditAssignmentModal';
import { AssignmentStatusBadge, CategoryBadge } from '../AssignmentBadges';

export function AssignmentHero({ a, onChanged }: { a: AssignmentDetail; onChanged: () => void }) {
  const canChange = hasSubject(useSession(), a.class.id, a.subject.id);
  const [confirmClose, setConfirmClose] = useState(false);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError(null);
    try { await fn(); setConfirmClose(false); onChanged(); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.'); }
    finally { setBusy(false); }
  };

  return (
    <Card className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <AssignmentStatusBadge status={a.status} />
          <Badge tone="teal">{a.subject.name}{a.subject.code && ` (${a.subject.code})`}</Badge>
          <Badge>{a.class.name}</Badge>
          <CategoryBadge category={a.category} />
        </div>
        <h1 className="text-[28px] leading-9 font-bold tracking-tight">{a.title}</h1>
        <p className="text-xs text-charcoal-muted">
          Assigned to <b className="font-medium text-charcoal">{a.class.name}</b>
          {a.teacher && <> • Teacher: <b className="font-medium text-charcoal">{a.teacher.display_name}</b> ({a.teacher.staff_number})</>}
        </p>
      </div>
      <div className="flex flex-col items-start gap-2 xl:items-end">
        <div className="flex flex-wrap items-center gap-2">
          {a.status !== 'DRAFT' && <ExportButton label="Export Submissions" path={`/assignments/${encodeURIComponent(a.id)}/submissions`} fileName={`submissions ${a.title}`} />}
          {canChange && <>
          {a.status === 'PUBLISHED' && <Button variant="surface" onClick={() => setConfirmClose(true)}><Icon name="lock_clock" size={18} className="text-charcoal-muted" />Close Submissions</Button>}
          {a.status === 'DRAFT' && <Button variant="primary" disabled={busy} onClick={() => run(() => publishAssignment(a.id))}><Icon name="publish" size={18} />{busy ? 'Publishing…' : 'Publish'}</Button>}
          {a.status !== 'CLOSED' && <Button variant="surface" onClick={() => setEditing(true)}><Icon name="edit_note" size={18} className="text-charcoal-muted" />Edit Assignment</Button>}
          </>}
        </div>
        {!canChange && <ReadOnlyNote>Another teacher now takes this subject, so only they or an admin can change or mark this work.</ReadOnlyNote>}
        {error && !confirmClose && <p role="alert" className="text-xs text-danger">{error}</p>}
      </div>
      {editing && <EditAssignmentModal assignmentId={a.id} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); onChanged(); }} />}
      <Modal open={confirmClose} onClose={() => setConfirmClose(false)} title="Close submissions?"
        footer={<><Button onClick={() => setConfirmClose(false)} disabled={busy}>Cancel</Button><Button variant="primary" disabled={busy} onClick={() => run(() => closeAssignment(a.id))}>{busy ? 'Closing…' : 'Close Submissions'}</Button></>}>
        <p className="text-sm text-charcoal-lighter">Learners will no longer be able to submit work for “{a.title}”. Marking can continue.</p>
        {error && <p role="alert" className="mt-3 text-xs text-danger">{error}</p>}
      </Modal>
    </Card>
  );
}
