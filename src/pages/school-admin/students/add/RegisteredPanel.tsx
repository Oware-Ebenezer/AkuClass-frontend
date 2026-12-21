import { useState } from 'react';
import { PrintDocument, PrintFacts } from '../../../../components/print/Print';
import { Button } from '../../../../components/ui/Button';
import { Icon } from '../../../../components/ui/Icon';
import { usePrintJob } from '../../../../hooks/usePrintJob';
import type { StudentCreateResult } from '../../../../types/student';

interface Props { result: StudentCreateResult; onKept: () => void; }

// Shown after saving. The temporary password exists only here (docs/api-contract.md §6.9).
export function RegisteredPanel({ result, onKept }: Props) {
  const { student, account } = result;
  const [copied, setCopied] = useState<'username' | 'password' | null>(null);
  const [copyError, setCopyError] = useState(false);
  const print = usePrintJob<StudentCreateResult>();

  const copy = async (which: 'username' | 'password') => {
    try {
      await navigator.clipboard.writeText(which === 'username' ? account.username : account.temporary_password);
      setCopied(which); setCopyError(false); onKept();
    } catch {
      setCopyError(true);
    }
  };

  const row = (label: string, value: string, which: 'username' | 'password') => (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <span className="block text-[11px] font-bold tracking-wider text-charcoal-muted uppercase">{label}</span>
        <span className={`block font-mono text-base font-bold break-all select-all ${which === 'password' ? 'text-teal' : ''}`}>{value}</span>
      </div>
      <Button variant="surface" className="shrink-0 border border-warm-200 shadow-none" onClick={() => copy(which)} aria-label={`Copy ${label.toLowerCase()}`}>
        <Icon name={copied === which ? 'check' : 'content_copy'} size={16} />{copied === which ? 'Copied' : 'Copy'}
      </Button>
    </div>
  );

  return (
    <div className="flex flex-1 flex-col items-center overflow-y-auto px-6 py-8 text-center">
      <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-teal-pale text-teal-dark"><Icon name="check_circle" size={36} /></span>
      <h3 className="text-xl font-bold" tabIndex={-1} id="registered-heading">{student.display_name} has been registered in {student.class.name}</h3>
      <p className="mt-1 max-w-md text-sm text-charcoal-muted">Share these sign-in details with the student or guardian. The student must change the password at first sign-in.</p>

      <div className="mt-6 w-full max-w-md space-y-3 rounded-xl border border-warm-200 bg-warm-100 p-5 text-left">
        {row('Username', account.username, 'username')}
        <div className="border-t border-warm-200 pt-3">{row('Temporary Password', account.temporary_password, 'password')}</div>
        <Button variant="surface" className="w-full justify-center border border-warm-200 shadow-none" disabled={print.preparing}
          onClick={() => { onKept(); print.start(async () => result); }}>
          <Icon name="print" size={18} />Print Slip
        </Button>
      </div>
      <p role="status" className="sr-only">{copied ? `${copied === 'username' ? 'Username' : 'Password'} copied.` : ''}</p>
      {copyError && <p role="alert" className="mt-2 text-xs text-danger">Copying is blocked in this browser. Select the text and copy it instead.</p>}

      <p className="mt-4 flex w-full max-w-md items-center justify-center gap-2 rounded-lg bg-orange-pale p-3 text-sm text-orange-dark">
        <Icon name="warning" size={18} />This password is shown only once.
      </p>

      {print.data && (
        <PrintDocument title="Student Sign-in Slip" subtitle={student.display_name}>
          <PrintFacts items={[
            ['Student', student.display_name], ['Admission No.', student.admission_number], ['Class', student.class.name],
            ['Username', account.username], ['Temporary password', account.temporary_password],
          ]} />
          <p className="mt-4">Sign in at the AkuClass portal with the username and temporary password above. You will be asked to choose a new password straight away. Keep this slip private.</p>
        </PrintDocument>
      )}
    </div>
  );
}
