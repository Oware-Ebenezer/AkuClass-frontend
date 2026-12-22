import { useSession } from '../../../context/session';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Select, type SelectOption } from '../../../components/ui/Select';
import type { AccountStatus, Division } from '../../../types';

export interface StudentFilterState {
  search: string;
  division: Division | '';
  class_id: string;
  status: AccountStatus | '';
  academic_year_id: string;
}

interface Props {
  value: StudentFilterState;
  yearOptions: SelectOption[];
  classOptions: SelectOption[];
  onChange: (patch: Partial<StudentFilterState>) => void;
  onClear: () => void;
  /** Students who moved on: their class and year are no longer in this division, so neither can filter them. */
  movedOn: boolean;
}

const divisionOptions: SelectOption[] = [{ value: '', label: 'All Divisions' }, { value: 'JHS', label: 'JHS' }, { value: 'SHS', label: 'SHS' }];
const statuses: SelectOption[] = [{ value: '', label: 'All Statuses' }, { value: 'ACTIVE', label: 'Active' }, { value: 'INACTIVE', label: 'Inactive' }];

export function StudentFilters({ value, yearOptions, classOptions, onChange, onClear, movedOn }: Props) {
  const twoDivisions = useSession().divisions.length > 1;
  return (
    <Card className="p-4">
      <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-2 lg:grid-cols-12">
        <Input filled icon="search" aria-label="Search students" className={movedOn ? 'lg:col-span-9' : twoDivisions ? 'lg:col-span-3' : 'lg:col-span-5'} placeholder="Name or admission no."
          value={value.search} onChange={(e) => onChange({ search: e.target.value })} />
        {twoDivisions && <Select filled aria-label="Division" className="lg:col-span-2" options={divisionOptions} value={value.division}
          onChange={(e) => onChange({ division: e.target.value as Division | '', class_id: '' })} />}
        {!movedOn && <Select filled aria-label="Class" className="lg:col-span-2" options={[{ value: '', label: 'All Classes' }, ...classOptions]} value={value.class_id}
          onChange={(e) => onChange({ class_id: e.target.value })} />}
        <Select filled aria-label="Status" className="lg:col-span-2" options={statuses} value={value.status}
          onChange={(e) => onChange({ status: e.target.value as AccountStatus | '' })} />
        {!movedOn && <Select filled aria-label="Academic year" className="lg:col-span-2" options={yearOptions} value={value.academic_year_id}
          onChange={(e) => onChange({ academic_year_id: e.target.value, class_id: '' })} />}
        <button type="button" onClick={onClear} className="h-10 rounded-lg text-xs font-semibold text-charcoal-lighter hover:bg-warm-100 hover:text-charcoal lg:col-span-1">Clear</button>
      </div>
    </Card>
  );
}
