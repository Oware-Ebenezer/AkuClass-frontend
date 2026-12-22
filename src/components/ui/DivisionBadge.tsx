import type { Division } from '../../types';
import { Badge } from './Badge';

export const DivisionBadge = ({ division }: { division: Division }) => (
  <Badge tone={division === 'JHS' ? 'teal' : 'orange'}>{division}</Badge>
);
