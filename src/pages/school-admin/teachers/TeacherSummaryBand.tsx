import { useSession } from '../../../context/session';
import { StatTile } from '../../../components/ui/StatTile';
import type { TeacherCounts } from '../../../services/teacherService';

export function TeacherSummaryBand({ counts }: { counts: TeacherCounts }) {
  const twoDivisions = useSession().divisions.length > 1;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatTile label="Total Teachers" icon="badge" value={counts.total} />
      {twoDivisions ? <>
        <StatTile label="JHS Only" icon="school" value={counts.jhs} aside="JHS 1–3" />
        <StatTile label="SHS Only" icon="apartment" value={counts.shs} aside="SHS 1–3" />
        <StatTile label="JHS & SHS" icon="swap_horiz" value={counts.both} aside="Teach at both levels" />
      </> : <>
        <StatTile label="Active" icon="check_circle" value={counts.active} />
        <StatTile label="Inactive" icon="pause_circle" value={counts.inactive} />
        <StatTile label="Suspended" icon="block" value={counts.suspended} />
      </>}
    </div>
  );
}
