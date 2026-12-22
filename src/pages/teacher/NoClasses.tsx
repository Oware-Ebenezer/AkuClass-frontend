import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';

export const NoClasses = () => (
  <Card><EmptyState icon="meeting_room" title="No classes yet" message="Your school admin assigns your classes and subjects. If this is wrong, ask them, then open this page again." /></Card>
);
