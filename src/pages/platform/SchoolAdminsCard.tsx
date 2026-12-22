import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AccountStatusModal } from '../../components/AccountStatusModal';
import { SignInDetailsModal } from '../../components/SignInDetailsModal';
import { AccountStatusBadge } from '../../components/ui/AccountStatusBadge';
import { ActionMenu } from '../../components/ui/ActionMenu';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { CardTitle } from '../../components/ui/DetailField';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { Icon } from '../../components/ui/Icon';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { Table, type Column } from '../../components/ui/Table';
import { statusActions } from '../../constants/accountStatus';
import { SCOPE_LABEL } from '../../constants/platform';
import { useAsync } from '../../hooks/useAsync';
import { listSchoolAdmins, resetSchoolAdminPassword, setSchoolAdminStatus } from '../../services/platformService';
import type { AccountStatus, SignInAccount } from '../../types';
import type { SchoolAdmin, SchoolDetail } from '../../types/platform';
import { formatDate } from '../../utils/format';
import { AdminFormModal } from './AdminFormModal';

type Open = { kind: 'form'; admin?: SchoolAdmin } | { kind: 'reset'; admin: SchoolAdmin } | { kind: 'status'; admin: SchoolAdmin; next: AccountStatus } | { kind: 'account'; admin: SchoolAdmin; account: SignInAccount; isNew: boolean } | null;

/** The people who run a school. `onChanged` refreshes the school, whose counts and warnings depend on them. */
export function SchoolAdminsCard({ school, onChanged }: { school: SchoolDetail; onChanged: () => void }) {
  const navigate = useNavigate();
  const { data, error, loading, reload } = useAsync(useCallback(() => listSchoolAdmins(school.id), [school.id]));
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  const changed = () => { reload(); onChanged(); };
  const rows = data && !error ? data : null;
  const lastActive = (a: SchoolAdmin) => a.status === 'ACTIVE' && rows?.filter((x) => x.status === 'ACTIVE').length === 1;
  const add = <Button variant="primary" onClick={() => setOpen({ kind: 'form' })}><Icon name="person_add" />Add Admin</Button>;

  const columns: Column<SchoolAdmin>[] = [
    { key: 'name', header: 'Admin', render: (a) => <div className="flex items-center gap-3"><Avatar name={a.display_name} size={36} /><div className="min-w-0"><span className="font-semibold whitespace-nowrap">{a.display_name}</span><span className="block text-xs text-charcoal-muted">{a.email}</span></div></div> },
    { key: 'scope', header: 'Manages', className: 'whitespace-nowrap', render: (a) => SCOPE_LABEL[a.administrative_scope] },
    { key: 'seen', header: 'Last Sign-in', className: 'whitespace-nowrap', render: (a) => (a.last_login_at ? formatDate(a.last_login_at) : <span className="text-charcoal-muted">Never</span>) },
    { key: 'status', header: 'Status', className: 'whitespace-nowrap', render: (a) => <AccountStatusBadge status={a.status} /> },
    { key: 'actions', header: 'Actions', className: 'text-right', render: (a) => (
      <ActionMenu label={`More actions for ${a.display_name}`} trigger="row" actions={[
        { label: 'Edit admin', icon: 'edit', run: () => setOpen({ kind: 'form', admin: a }) },
        ...(a.status === 'ACTIVE' ? [{ label: 'Reset password', icon: 'key', run: () => setOpen({ kind: 'reset', admin: a }) }] : []),
        { label: 'View activity', icon: 'history', run: () => void navigate(`/platform/audit-log?actor_user_id=${encodeURIComponent(a.id)}`) },
        ...statusActions(a.status, (next) => setOpen({ kind: 'status', admin: a, next })),
      ]} />
    ) },
  ];

  return (
    <Card className="overflow-hidden p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4"><CardTitle icon="admin_panel_settings">School Admins</CardTitle>{rows && rows.length > 0 && add}</div>
      {loading && !data && <TableSkeleton label="Loading admins…" rows={3} />}
      {error && <ErrorState title="Unable to load the admins" message={`${error.message} Please try again.`} onRetry={reload} />}
      {rows?.length === 0 && <EmptyState icon="person_add" title="No admins yet" message="Add the person who will run this school on AkuClass." action={add} />}
      {rows && rows.length > 0 && <Table columns={columns} rows={rows} getRowKey={(a) => a.id} />}

      {open?.kind === 'form' && (
        <AdminFormModal school={school} admin={open.admin} onClose={close} onSaved={(made) => { setOpen(made ? { kind: 'account', ...made, isNew: true } : null); changed(); }} />
      )}
      {open?.kind === 'reset' && (
        <ConfirmModal title={`Reset ${open.admin.display_name}'s password?`} confirm="Reset Password" onClose={close}
          onConfirm={async () => { const account = await resetSchoolAdminPassword(open.admin.id); setOpen({ kind: 'account', admin: open.admin, account, isNew: false }); reload(); }}>
          The current password stops working and they are signed out on every device. You get a new temporary password to pass on. Make sure the request really comes from them.
        </ConfirmModal>
      )}
      {open?.kind === 'account' && (
        <SignInDetailsModal title={open.isNew ? 'School admin added' : 'New temporary password'} note={`Share these sign-in details with ${open.admin.display_name}. They must choose a new password at the ${open.isNew ? 'first' : 'next'} sign-in.`}
          account={open.account} slipTitle="School Admin Sign-in Slip" name={open.admin.display_name} facts={[['Admin', open.admin.display_name], ['School', school.name]]} onClose={close} />
      )}
      {open?.kind === 'status' && (
        <AccountStatusModal name={open.admin.display_name} next={open.next} note={lastActive(open.admin) ? `This is the last active admin. Nobody will be able to run ${school.name} on AkuClass until it has another.` : undefined}
          onClose={close} onConfirm={async () => { await setSchoolAdminStatus(open.admin.id, open.next); close(); changed(); }} />
      )}
    </Card>
  );
}
