import { Avatar, Heading } from '../components/common/UI.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { dateTime } from '../utils/incident.js';

export default function Profile() {
  const { user } = useAuth();
  return <>
    <Heading title="Profile" subtitle="Your workspace account" />
    <section className="panel max-w-xl space-y-5 p-6 wrap-anywhere">
      <Avatar name={user.name} large />
      <h2 className="text-xl font-bold">{user.name}</h2>
      <p>{user.email}</p>
      <span className="badge bg-indigo-50 text-indigo-700 capitalize">{user.role}</span>
      {user.createdAt && <p>Account created {dateTime(user.createdAt)}</p>}
      {user.lastLogin && <p>Last sign-in {dateTime(user.lastLogin)}</p>}
    </section>
  </>;
}
