import { useSession } from '../../../src/session';
import { ParentToday } from '../../../src/today/Parent';
import { StaffToday } from '../../../src/today/Staff';
import { StudentToday } from '../../../src/today/Student';

export default function Today() {
  const { me } = useSession();
  if (!me) return null;
  if (me.role === 'student') return <StudentToday />;
  if (me.role === 'parent') return <ParentToday />;
  return <StaffToday />;
}
