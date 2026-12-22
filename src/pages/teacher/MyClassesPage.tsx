import { Link } from 'react-router-dom';
import { PageContainer } from '../../components/layout/PageContainer';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { DivisionBadge } from '../../components/ui/DivisionBadge';
import { Icon } from '../../components/ui/Icon';
import { useSession } from '../../context/session';
import type { MyClass } from '../../types/teaching';
import { NoClasses } from './NoClasses';

const LINK = 'inline-flex items-center gap-1 rounded-md bg-warm-100 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-warm-200';

function ClassCard({ c, twoDivisions }: { c: MyClass; twoDivisions: boolean }) {
  const query = `class_id=${encodeURIComponent(c.class.id)}`;
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold"><Link to={`/app/classes/${encodeURIComponent(c.class.id)}`} className="hover:text-teal">{c.class.name}</Link></h2>
          <p className="text-xs text-charcoal-muted">{c.class.student_count} {c.class.student_count === 1 ? 'student' : 'students'}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-1">
          {twoDivisions && <DivisionBadge division={c.class.division} />}
          {c.is_class_teacher && <Badge tone="teal">Class teacher</Badge>}
        </div>
      </div>
      <div className="flex-1">
        <p className="text-[11px] font-bold tracking-wider text-charcoal-muted uppercase">Subjects you teach</p>
        <p className="mt-1 text-sm">{c.subjects.map((s) => s.subject.name).join(', ') || 'None in this class'}</p>
      </div>
      <div className="flex flex-wrap gap-2 border-t border-warm-200 pt-4">
        <Link to={`/app/classes/${encodeURIComponent(c.class.id)}`} className={LINK}><Icon name="groups" size={16} className="text-teal" />Class roll</Link>
        {c.is_class_teacher && <Link to={`/app/attendance?${query}`} className={LINK}><Icon name="fact_check" size={16} className="text-teal" />Register</Link>}
        <Link to={`/app/results?${query}`} className={LINK}><Icon name="grade" size={16} className="text-teal" />Results</Link>
      </div>
    </Card>
  );
}

export default function MyClassesPage() {
  const { myClasses, divisions, year } = useSession();
  return (
    <PageContainer title="My Classes" description={`The classes you teach${year ? ` in ${year.name}` : ''}, and what you teach in each.`}>
      {myClasses.length === 0 ? <NoClasses /> : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {myClasses.map((c) => <ClassCard key={c.class.id} c={c} twoDivisions={divisions.length > 1} />)}
        </div>
      )}
    </PageContainer>
  );
}
