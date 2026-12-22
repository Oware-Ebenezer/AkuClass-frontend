import type { Notification } from '../../types/notification';

// Notifications caused by a change made here, waiting to join the list of the sample teacher they are for.
type Message = Omit<Notification, 'id' | 'read_at' | 'created_at'>;
const waiting = new Map<string, Notification[]>();
let seq = 0;
export function notifyTeacher(teacherId: string, m: Message) {
  waiting.set(teacherId, [{ ...m, id: `ntf-new-${++seq}`, read_at: null, created_at: new Date().toISOString() }, ...(waiting.get(teacherId) ?? [])]);
}
export function takeWaiting(teacherId: string): Notification[] {
  const list = waiting.get(teacherId) ?? [];
  waiting.delete(teacherId);
  return list;
}
