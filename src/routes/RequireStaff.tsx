import { useMemo, type ReactNode } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/auth';
import { SessionContext, toSession, useSession } from '../context/session';
import { useAsync } from '../hooks/useAsync';
import { getMyClasses } from '../services/teachingService';
import type { CurrentUser } from '../types/auth';
import type { MyClass } from '../types/teaching';
import { AuthLayout } from '../pages/auth/AuthLayout';
import { LINK } from '../pages/auth/links';
import { GateScreen } from '../pages/auth/SessionGate';
import { Gate } from './Gate';

function StaffSession({ me, classes, children }: { me: CurrentUser; classes?: MyClass[]; children: ReactNode }) {
  const session = useMemo(() => toSession(me, classes), [me, classes]);
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

/** Every screen of a teacher depends on which classes are theirs, so those are read first. */
function TeacherSession({ me, children }: { me: CurrentUser; children: ReactNode }) {
  const { signOut } = useAuth();
  const { data, error, reload } = useAsync(getMyClasses);
  if (!data) return <GateScreen error={error ? `${error.message} Please try again.` : null} onRetry={reload} onSignOut={() => void signOut()} />;
  return <StaffSession me={me} classes={data}>{children}</StaffSession>;
}

function StaffOnly({ me, children }: { me: CurrentUser; children: ReactNode }) {
  const { signOut } = useAuth();
  if (me.role === 'SUPER_ADMIN') return <Navigate to="/platform/dashboard" replace />;
  if (me.role === 'TEACHER') return <TeacherSession key={me.id} me={me}>{children}</TeacherSession>;
  if (me.role !== 'SCHOOL_ADMIN') {
    return (
      <AuthLayout title="No screens for this account yet" description="Students use the AkuClass mobile app. Here you can only change your password.">
        <p className="mb-6 text-center">You are signed in as <strong>{me.display_name}</strong>.</p>
        <Button variant="primary" className="w-full justify-center" onClick={() => void signOut()}>Sign out</Button>
        <p className="mt-4 text-center"><Link to="/change-password" className={LINK}>Change password</Link></p>
      </AuthLayout>
    );
  }
  // The backend refuses such accounts (contract §8.1); without a division no screen has anything to show.
  if (!toSession(me).divisions.length) {
    return (
      <AuthLayout title="Your account is not ready yet" description="It has no school division to manage.">
        <p className="mb-6 text-center">Ask AkuClass support to set the division for <strong>{me.display_name}</strong>.</p>
        <Button variant="primary" className="w-full justify-center" onClick={() => void signOut()}>Sign out</Button>
      </AuthLayout>
    );
  }
  return <StaffSession me={me}>{children}</StaffSession>;
}

/**
 * Lets only a signed-in school admin or teacher reach the screens inside it. This decides what is shown;
 * the backend decides what is allowed, on every request (contract §17).
 */
export const RequireStaff = ({ children }: { children: ReactNode }) => <Gate>{(me) => <StaffOnly me={me}>{children}</StaffOnly>}</Gate>;

/** Lets only a Super Admin reach the screens inside it (contract §7.1). Everyone else goes to their own. */
export const RequireSuperAdmin = ({ children }: { children: ReactNode }) => (
  <Gate>{(me) => (me.role === 'SUPER_ADMIN' ? <StaffSession me={me}>{children}</StaffSession> : <Navigate to="/app/dashboard" replace />)}</Gate>
);

/** The admin's screen or the teacher's at one address. Without a teacher's screen, a teacher goes to their dashboard. */
export function ByRole({ admin, teacher }: { admin: ReactNode; teacher?: ReactNode }) {
  if (!useSession().isTeacher) return admin;
  return teacher ?? <Navigate to="/app/dashboard" replace />;
}
