import { useState } from 'react';
import { ActionMenu } from '../../../components/ui/ActionMenu';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { useSession } from '../../../context/session';
import { setClassTeacher, updateClass } from '../../../services/classService';
import type { ClassListItem } from '../../../types/class';
import { ClassFormModal } from './ClassFormModal';
import { TeacherPickerModal } from './TeacherPickerModal';

interface Props { cls: ClassListItem; onChanged: () => void; trigger?: 'row' | 'icon'; }

export function ClassActions({ cls, onChanged, trigger = 'row' }: Props) {
  const { year } = useSession();
  const [open, setOpen] = useState<'edit' | 'teacher' | 'status' | null>(null);
  const close = () => setOpen(null);
  const done = () => { close(); onChanged(); };
  const active = cls.status === 'ACTIVE';
  return (
    <>
      <ActionMenu label={`More actions for ${cls.name}`} trigger={trigger} actions={[
        ...(trigger === 'row' ? [{ label: 'Edit class', icon: 'edit', run: () => setOpen('edit') }] : []),
        ...(active && year ? [{ label: 'Set class teacher', icon: 'supervisor_account', run: () => setOpen('teacher') }] : []),
        active ? { label: 'Make inactive', icon: 'block', danger: true, run: () => setOpen('status') } : { label: 'Make active', icon: 'check_circle', run: () => setOpen('status') },
      ]} />
      {open === 'edit' && <ClassFormModal cls={cls} onClose={close} onSaved={done} />}
      {open === 'teacher' && year && (
        <TeacherPickerModal title={`Class teacher of ${cls.name}`} hint={`For the ${year.name} academic year. Earlier years keep their class teacher.`} currentId={cls.class_teacher?.id ?? null}
          onSave={async (id) => { if (id) await setClassTeacher(cls.id, id, year.id); done(); }} onClose={close} />
      )}
      {open === 'status' && (
        <ConfirmModal title={active ? `Make ${cls.name} inactive?` : `Make ${cls.name} active?`} confirm={active ? 'Make Inactive' : 'Make Active'} onClose={close}
          onConfirm={async () => { await updateClass(cls.id, { status: active ? 'INACTIVE' : 'ACTIVE' }); done(); }}>
          {active ? 'No new students can be placed in this class. Its past students, results and attendance are kept.' : 'Students can be placed in this class again.'}
        </ConfirmModal>
      )}
    </>
  );
}
