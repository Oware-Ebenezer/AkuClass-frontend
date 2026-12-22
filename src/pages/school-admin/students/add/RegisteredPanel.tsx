import { SignInDetails } from '../../../../components/SignInDetails';
import { Icon } from '../../../../components/ui/Icon';
import type { StudentCreateResult } from '../../../../types/student';

interface Props { result: StudentCreateResult; onKept: () => void; }

// Shown after saving. The temporary password exists only here (docs/api-contract.md §6.9).
export function RegisteredPanel({ result: { student, account }, onKept }: Props) {
  return (
    <div className="flex flex-1 flex-col items-center overflow-y-auto px-6 py-8 text-center">
      <span className="mb-4 flex size-16 shrink-0 items-center justify-center rounded-full bg-teal-pale text-teal-dark"><Icon name="check_circle" size={36} /></span>
      <h3 className="text-xl font-bold" tabIndex={-1} id="registered-heading">{student.display_name} has been registered in {student.class.name}</h3>
      <p className="mt-1 mb-6 max-w-md text-sm text-charcoal-muted">Share these sign-in details with the student or guardian. The student must change the password at first sign-in.</p>
      <SignInDetails account={account} slipTitle="Student Sign-in Slip" name={student.display_name} onKept={onKept}
        facts={[['Student', student.display_name], ['Admission No.', student.admission_number], ['Class', student.class.name]]} />
    </div>
  );
}
