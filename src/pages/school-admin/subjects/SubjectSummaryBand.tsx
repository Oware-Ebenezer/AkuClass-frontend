import { useSession } from '../../../context/session';
import { StatTile } from '../../../components/ui/StatTile';
import type { SubjectCounts } from '../../../services/subjectService';

export function SubjectSummaryBand({ counts }: { counts: SubjectCounts }) {
  const { divisions } = useSession();
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatTile label="Total Subjects" icon="menu_book" value={counts.total} />
      {divisions.length > 1 ? <>
        <StatTile label="JHS Subjects" icon="school" value={counts.jhs} aside="JHS 1–3" />
        <StatTile label="SHS Subjects" icon="apartment" value={counts.shs} aside="SHS 1–3" />
      </> : divisions[0] === 'JHS' ? <>
        <StatTile label="Active" icon="check_circle" value={counts.active} />
        <StatTile label="Inactive" icon="block" value={counts.inactive} />
      </> : <>
        <StatTile label="Core" icon="school" value={counts.core} />
        <StatTile label="Elective" icon="category" value={counts.total - counts.core} />
      </>}
    </div>
  );
}
