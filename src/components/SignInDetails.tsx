import { useState } from 'react';
import { usePrintJob } from '../hooks/usePrintJob';
import type { SignInAccount } from '../types';
import { PrintDocument, PrintFacts } from './print/Print';
import { Button } from './ui/Button';
import { Icon } from './ui/Icon';

interface Props { account: SignInAccount; slipTitle: string; name: string; facts: [string, string][]; onKept: () => void; }

/** The username and temporary password, to copy or print. They exist only here (docs/api-contract.md §6.9). */
export function SignInDetails({ account, slipTitle, name, facts, onKept }: Props) {
  const [copied, setCopied] = useState<'username' | 'password' | null>(null);
  const [copyError, setCopyError] = useState(false);
  const print = usePrintJob<SignInAccount>();

  const copy = async (which: 'username' | 'password') => {
    try {
      await navigator.clipboard.writeText(which === 'username' ? account.username : account.temporary_password);
      setCopied(which); setCopyError(false);
      if (which === 'password') onKept();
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
    <div className="mx-auto w-full max-w-md">
      <div className="space-y-3 rounded-xl border border-warm-200 bg-warm-100 p-5 text-left">
        {row('Username', account.username, 'username')}
        <div className="border-t border-warm-200 pt-3">{row('Temporary Password', account.temporary_password, 'password')}</div>
        <Button variant="surface" className="w-full justify-center border border-warm-200 shadow-none" disabled={print.preparing}
          onClick={() => { onKept(); print.start(async () => account); }}>
          <Icon name="print" size={18} />Print Slip
        </Button>
      </div>
      <p role="status" className="sr-only">{copied ? `${copied === 'username' ? 'Username' : 'Password'} copied.` : ''}</p>
      {copyError && <p role="alert" className="mt-2 text-xs text-danger">Copying is blocked in this browser. Select the text and copy it instead.</p>}
      <p className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-orange-pale p-3 text-sm text-orange-dark">
        <Icon name="warning" size={18} />This password is shown only once.
      </p>
      {print.data && (
        <PrintDocument title={slipTitle} subtitle={name}>
          <PrintFacts items={[...facts, ['Username', account.username], ['Temporary password', account.temporary_password]]} />
          <p className="mt-4">Sign in at the AkuClass portal with the username and temporary password above. You will be asked to choose a new password straight away. Keep this slip private.</p>
        </PrintDocument>
      )}
    </div>
  );
}
