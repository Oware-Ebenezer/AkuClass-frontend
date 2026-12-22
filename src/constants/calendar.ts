import type { BadgeTone } from '../components/ui/Badge';
import type { AcademicYearStatus } from '../types/academicYear';
import type { Outcome } from '../types/calendar';

export const PERIOD_STATUS: Record<AcademicYearStatus, { label: string; tone: BadgeTone }> = {
  PLANNED: { label: 'Not started', tone: 'neutral' }, ACTIVE: { label: 'Open', tone: 'teal' }, CLOSED: { label: 'Closed', tone: 'orange' },
};
export const OUTCOME_LABEL: Record<Outcome, string> = { PROMOTED: 'Promoted', REPEATED: 'Repeated', COMPLETED: 'Completed', LEFT: 'Left' };
