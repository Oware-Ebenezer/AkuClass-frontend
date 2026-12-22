import { useCallback } from 'react';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { ErrorState } from '../../../components/ui/ErrorState';
import { TextSkeleton } from '../../../components/ui/Skeleton';
import { useAsync } from '../../../hooks/useAsync';
import { getResultsSummary, releaseResults } from '../../../services/resultService';
import type { ClassSubject } from '../../../types/class';

interface Props { yearId: string; term: { id: string; name: string }; cls: { id: string; name: string }; subjects: ClassSubject[]; onClose: () => void; onReleased: () => void; }

/** Releases every subject of a class for a term (contract §9.26), after showing what is still missing. */
export function ReleaseResultsModal({ yearId, term, cls, subjects, onClose, onReleased }: Props) {
  const { data, error, loading, reload } = useAsync(useCallback(() => {
    const unique = [...new Map(subjects.map((s) => [s.subject.id, s.subject])).values()]; // two teachers may share a subject
    return Promise.all(unique.map(async (subject) => ({ subject, ...await getResultsSummary({ academic_year_id: yearId, term_id: term.id, class_id: cls.id, subject_id: subject.id }) })));
  }, [subjects, yearId, term.id, cls.id]));
  const rows = !loading && !error ? data ?? [] : [];
  const missing = rows.filter((r) => r.entered < r.expected);
  const nothing = rows.every((r) => r.entered === 0);

  return (
    <ConfirmModal title={`Publish ${term.name} results for ${cls.name}?`} confirm="Publish Results" disabled={rows.length === 0 || nothing} onClose={onClose}
      onConfirm={async () => { await releaseResults({ class_id: cls.id, term_id: term.id }); onReleased(); }}>
      <p>Every student in {cls.name} will see their own {term.name} results in all subjects. <b className="text-charcoal">This cannot be undone here.</b></p>
      {loading && <div className="mt-4"><TextSkeleton label="Checking every subject…" lines={4} /></div>}
      {error && <ErrorState title="Unable to check the results" message={`${error.message} Please try again.`} onRetry={reload} />}
      {rows.length > 0 && (
        <>
          <p className={`mt-4 rounded-lg px-3 py-2 ${missing.length ? 'bg-orange-pale text-charcoal' : 'bg-teal-pale text-teal-dark'}`}>
            {nothing ? 'No results have been entered for this term yet.'
              : missing.length ? `${missing.length} of ${rows.length} subjects still have results missing. Students will see those as not entered.` : 'All results are entered.'}
          </p>
          <ul aria-label="Results entered per subject" className="mt-3 max-h-60 divide-y divide-warm-200 overflow-y-auto">
            {rows.map((r) => (
              <li key={r.subject.id} className="flex justify-between gap-4 py-2">
                <span className="text-charcoal">{r.subject.name}</span>
                <span className={r.entered < r.expected ? 'font-semibold text-orange-dark' : ''}>{r.entered} of {r.expected}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </ConfirmModal>
  );
}
