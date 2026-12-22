import { useSession } from '../../../context/session';
import { Card } from '../../../components/ui/Card';
import { Icon } from '../../../components/ui/Icon';
import { Input } from '../../../components/ui/Input';
import { Select, type SelectOption } from '../../../components/ui/Select';
import type { ClassStatus } from '../../../types/class';
import type { Division } from '../../../types';

export interface ClassFilterState { search: string; division: Division | ''; status: ClassStatus | ''; academic_year_id: string; }

const divisionOptions: SelectOption[] = [{ value: '', label: 'All Divisions' }, { value: 'JHS', label: 'JHS' }, { value: 'SHS', label: 'SHS' }];
const statuses: SelectOption[] = [{ value: '', label: 'All Statuses' }, { value: 'ACTIVE', label: 'Active' }, { value: 'INACTIVE', label: 'Inactive' }];

interface Props { value: ClassFilterState; yearOptions: SelectOption[]; onChange: (patch: Partial<ClassFilterState>) => void; onClear: () => void; }

export function ClassFilters({ value, yearOptions, onChange, onClear }: Props) {
  const twoDivisions = useSession().divisions.length > 1;
  return (
    <Card className="p-4">
      <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-2 lg:grid-cols-12">
        <Input filled icon="search" aria-label="Search classes" className={twoDivisions ? 'lg:col-span-4' : 'lg:col-span-6'} placeholder="Search classes, teachers, level..."
          value={value.search} onChange={(e) => onChange({ search: e.target.value })} />
        {twoDivisions && <Select filled aria-label="Division" className="lg:col-span-2" options={divisionOptions} value={value.division}
          onChange={(e) => onChange({ division: e.target.value as Division | '' })} />}
        <Select filled aria-label="Academic year" className="lg:col-span-2" options={yearOptions}
          value={value.academic_year_id} onChange={(e) => onChange({ academic_year_id: e.target.value })} />
        <Select filled aria-label="Status" className="lg:col-span-2" options={statuses} value={value.status}
          onChange={(e) => onChange({ status: e.target.value as ClassStatus | '' })} />
        <button type="button" onClick={onClear} className="flex h-10 items-center justify-center gap-1 rounded-lg text-xs font-semibold text-charcoal-lighter hover:bg-warm-100 hover:text-charcoal lg:col-span-2">
          <Icon name="close" size={16} />Clear Filters
        </button>
      </div>
    </Card>
  );
}
