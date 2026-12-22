import { useState, type FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Select } from '../../../components/ui/Select';
import { useSession } from '../../../context/session';
import { useSave } from '../../../hooks/useSave';
import { createClass, updateClass } from '../../../services/classService';
import type { ClassListItem } from '../../../types/class';
import { changedFields } from '../../../utils/changes';

/** "JHS 1" and "A" make "JHS 1A"; "SHS 1" and "Business" make "SHS 1 Business". */
const suggestName = (level: string, section: string) => (section.length > 2 ? `${level} ${section}` : level + section);

interface Props { cls?: ClassListItem; onClose: () => void; onSaved: (saved: ClassListItem) => void; }

/** Creates a class, or changes its name and section. The level is fixed, because the division follows from it. Mount only while open. */
export function ClassFormModal({ cls, onClose, onSaved }: Props) {
  const { divisions } = useSession();
  const levels = divisions.flatMap((d) => [1, 2, 3].map((n) => `${d} ${n}`));
  const [level, setLevel] = useState(cls?.level ?? levels[0]);
  const [section, setSection] = useState(cls?.section ?? '');
  const [typedName, setName] = useState<string | null>(cls?.name ?? null); // null: follow the level and section
  const { saving, error, fields, save } = useSave(['name', 'section']);
  const name = typedName ?? suggestName(level, section.trim());

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next = { name: name.trim(), section: section.trim() || null };
    void save(async () => onSaved(cls ? await updateClass(cls.id, changedFields({ name: cls.name, section: cls.section }, next)) : await createClass({ ...next, level })));
  };

  return (
    <Modal open onClose={onClose} title={cls ? `Edit ${cls.name}` : 'Create Class'}
      footer={<><Button onClick={onClose} disabled={saving}>Cancel</Button><Button type="submit" form="class-form" variant="primary" disabled={saving}>{saving ? 'Saving…' : cls ? 'Save Changes' : 'Create Class'}</Button></>}>
      <form id="class-form" onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {cls ? <Input id="class-level" label="Level" value={level} disabled hint="The level cannot change." />
            : <Select id="class-level" label="Level" options={levels.map((l) => ({ value: l, label: l }))} value={level} onChange={(e) => setLevel(e.target.value)} />}
          <Input id="class-section" label="Section (optional)" maxLength={40} placeholder="e.g. A or Business" value={section} error={fields.section} onChange={(e) => setSection(e.target.value)} />
        </div>
        <Input id="class-name" label="Class name" required maxLength={60} value={name} error={fields.name} hint={cls ? undefined : 'Filled in from the level and section. You can change it.'} onChange={(e) => setName(e.target.value)} />
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
      </form>
    </Modal>
  );
}
