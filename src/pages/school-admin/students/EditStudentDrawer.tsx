import { useCallback, useState, type FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { Drawer } from '../../../components/ui/Drawer';
import { ErrorState } from '../../../components/ui/ErrorState';
import { TextSkeleton } from '../../../components/ui/Skeleton';
import { useAsync } from '../../../hooks/useAsync';
import { ApiError } from '../../../services/apiClient';
import { usePhotoUpload } from '../../../hooks/usePhotoUpload';
import { getStudent, updateStudent } from '../../../services/studentService';
import type { StudentDetail } from '../../../types/student';
import { changedFields } from '../../../utils/changes';
import { StudentFields } from './add/StudentFields';
import { focusFirstError, fromServerDetails, fromStudent, toDetails, validateStudentDetails, without, type StudentFormErrors, type StudentFormValues } from './add/studentForm';

interface Props { studentId: string; onClose: () => void; onSaved: () => void; }

/** Changes a student's details. Loads the full record first, since a list row holds only part of it. Mount only while open. */
export function EditStudentDrawer({ studentId, onClose, onSaved }: Props) {
  const { data, error, reload } = useAsync(useCallback(() => getStudent(studentId), [studentId]));
  if (data) return <EditForm student={data} onClose={onClose} onSaved={onSaved} />;
  return (
    <Drawer title="Edit Student" mayClose={() => true} onClose={onClose}>
      <div className="p-6">
        {error ? <ErrorState title="Unable to load this student" message={error.message} onRetry={reload} /> : <TextSkeleton label="Loading student…" lines={8} />}
      </div>
    </Drawer>
  );
}

function EditForm({ student, onClose, onSaved }: { student: StudentDetail; onClose: () => void; onSaved: () => void }) {
  const [saved] = useState(() => fromStudent(student));
  const [form, setForm] = useState(saved);
  const [photo, setPhoto] = useState<File | null>(null);
  const upload = usePhotoUpload();
  const [errors, setErrors] = useState<StudentFormErrors>({});
  const [general, setGeneral] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const dirty = photo !== null || JSON.stringify(form) !== JSON.stringify(saved);
  const mayClose = () => !saving && (!dirty || window.confirm('Discard your changes?'));
  const set = <K extends keyof StudentFormValues>(key: K, value: StudentFormValues[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => without(e, key));
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const found = validateStudentDetails(form);
    if (errors.photo) found.photo = errors.photo;
    setErrors(found); setGeneral([]);
    if (Object.keys(found).length) return focusFirstError(found);
    setSaving(true);
    try {
      const changes = changedFields(toDetails(saved), toDetails(form));
      if (photo || Object.keys(changes).length) await updateStudent(student.id, { ...changes, ...(photo ? { photo_file_id: await upload(photo) } : {}) });
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.details.length) {
        const mapped = fromServerDetails(err.details);
        setErrors(mapped.errors); setGeneral(mapped.general);
        focusFirstError(mapped.errors);
      } else {
        setGeneral([err instanceof ApiError ? err.message : 'Unable to save these changes. Please try again.']);
      }
      setSaving(false);
    }
  };

  return (
    <Drawer title={`Edit ${student.display_name}`} busy={saving} mayClose={mayClose} onClose={onClose}>
      <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col" aria-busy={saving}>
        <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
          <p className="text-xs text-charcoal-muted">Fields marked <span className="text-danger">*</span> are required. The class and the sign-in username do not change here.</p>
          <StudentFields form={form} set={set} errors={errors} saving={saving} photo={photo}
            onPhoto={(f, e) => { setPhoto(f); setErrors((prev) => (e ? { ...prev, photo: e } : without(prev, 'photo'))); }} />
          {general.length > 0 && <div role="alert" className="rounded-lg border border-danger/40 bg-danger/5 p-3 text-sm text-danger">{general.map((m) => <p key={m}>{m}</p>)}</div>}
        </div>
        <footer className="flex shrink-0 items-center justify-end gap-3 border-t border-warm-200 px-6 py-4">
          {Object.keys(errors).length > 0 && <p className="mr-auto text-xs text-danger">Check the highlighted fields.</p>}
          <Button onClick={() => { if (mayClose()) onClose(); }} disabled={saving}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</Button>
        </footer>
      </form>
    </Drawer>
  );
}
