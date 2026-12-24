import { useState, type FormEvent } from 'react';
import { useSession } from '../../../context/session';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Select } from '../../../components/ui/Select';
import { CATEGORY_LABEL } from '../../../constants/subject';
import { useSave } from '../../../hooks/useSave';
import { createSubject, updateSubject } from '../../../services/subjectService';
import type { SubjectCategory, SubjectLevel, SubjectListItem } from '../../../types/subject';
import { changedFields } from '../../../utils/changes';

const levelOptions = [{ value: 'JHS', label: 'JHS' }, { value: 'SHS', label: 'SHS' }];
const categoryOptions = (Object.keys(CATEGORY_LABEL) as SubjectCategory[]).map((v) => ({ value: v, label: CATEGORY_LABEL[v] }));

interface Props { subject?: SubjectListItem; onClose: () => void; onSaved: () => void; }

/** Adds a subject, or changes one. Mount only while open. */
export function SubjectFormModal({ subject, onClose, onSaved }: Props) {
  const { divisions } = useSession();
  const [name, setName] = useState(subject?.name ?? '');
  const [code, setCode] = useState(subject?.code ?? '');
  const [level, setLevel] = useState<SubjectLevel>(subject?.level ?? divisions[0]);
  const [category, setCategory] = useState<SubjectCategory>(subject?.category ?? 'CORE');
  const [description, setDescription] = useState(subject?.description ?? '');
  const { saving, error, fields, save } = useSave(['name', 'code']);
  const levelFixed = !!subject?.class_count; // classes of that level take it

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next = { name: name.trim(), code: code.trim().toUpperCase() || null, level, category: level === 'JHS' ? 'CORE' as const : category, description: description.trim() || null };
    void save(async () => {
      if (subject) await updateSubject(subject.id, changedFields({ name: subject.name, code: subject.code, level: subject.level, category: subject.category, description: subject.description }, next));
      else await createSubject(next);
      onSaved();
    });
  };

  return (
    <Modal open onClose={onClose} title={subject ? `Edit ${subject.name}` : 'Add Subject'}
      footer={<><Button onClick={onClose} disabled={saving}>Cancel</Button><Button type="submit" form="subject-form" variant="primary" disabled={saving}>{saving ? 'Saving…' : subject ? 'Save Changes' : 'Save Subject'}</Button></>}>
      <form id="subject-form" onSubmit={submit} className="space-y-4">
        <Input id="subject-name" error={fields.name} label="Subject name" required placeholder="e.g. Geography" value={name} onChange={(e) => setName(e.target.value)} />
        <div className={divisions.length > 1 ? 'grid grid-cols-2 gap-4' : ''}>
          <Input id="subject-code" error={fields.code} label="Subject code (optional)" maxLength={12} placeholder="e.g. GEO" value={code} onChange={(e) => setCode(e.target.value)} />
          {divisions.length > 1 && <Select id="subject-level" disabled={levelFixed} label="School level" options={levelOptions} value={level} onChange={(e) => setLevel(e.target.value as SubjectLevel)} />}
        </div>
        {level === 'SHS' && <Select id="subject-category" label="Category" options={categoryOptions} value={category} onChange={(e) => setCategory(e.target.value as SubjectCategory)} />}
        <div>
          <label htmlFor="subject-description" className="mb-1 block text-xs font-semibold text-charcoal-lighter">Description</label>
          <textarea id="subject-description" rows={2} maxLength={200} placeholder="Optional" value={description} onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-warm-200 bg-surface p-3 text-sm placeholder:text-charcoal-muted focus:outline-2 focus:outline-teal" />
        </div>
        {levelFixed && divisions.length > 1 && <p className="text-xs text-charcoal-muted">The school level cannot change while classes take this subject.</p>}
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
      </form>
    </Modal>
  );
}
