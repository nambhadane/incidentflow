import { useRef, useState } from 'react';
import { ArrowRight, Mail, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth.js';
import LoadingSpinner from './LoadingSpinner.jsx';
import PasswordInput from './PasswordInput.jsx';

function validate(fields, creating) {
  const errors = {};
  if (creating && (fields.name.length < 2 || fields.name.length > 60)) {
    errors.name = 'Enter a name between 2 and 60 characters.';
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fields.email) || fields.email.length > 254) {
    errors.email = 'Enter a valid email address.';
  }
  if (!fields.password.trim() || Array.from(fields.password).length < 8 || new TextEncoder().encode(fields.password).length > 72) {
    errors.password = 'Use at least 8 characters and no more than 72 bytes.';
  }
  if (creating && fields.confirm !== fields.password) errors.confirm = 'Passwords do not match.';
  return errors;
}

export default function AuthForm({ creating = false }) {
  const { login, register } = useAuth();
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const action = creating ? 'Create account' : 'Sign In';

  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    fields.email = fields.email.trim();
    if (creating) fields.name = fields.name.trim();
    const issues = validate(fields, creating);
    setErrors(issues);
    const first = Object.keys(issues)[0];
    if (first) {
      form.elements.namedItem(first).focus();
      return;
    }

    submitting.current = true;
    setBusy(true);
    try {
      const { name, email, password } = fields;
      if (creating) await register({ name, email, password });
      else await login({ email, password });
      toast.success(creating ? 'Account created' : 'Signed in');
    } catch (error) {
      const status = error.response?.status;
      if (status === 409) setErrors({ email: 'An account with this email already exists.' });
      else if (status === 401) setErrors({ form: 'Invalid email or password.' });
      else if (status === 403) setErrors({ form: 'This site is not allowed to sign in. Check the configured client URL.' });
      else if (status === 429) setErrors({ form: 'Too many attempts. Try again in 15 minutes.' });
      else if (status === 400) setErrors({ form: 'Check your details and try again.' });
      else setErrors({ form: 'The service is unavailable. Please try again later.' });
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  function field(id, label, Icon) {
    const hint = id === 'password' && creating;
    const props = {
      required: true,
      autoComplete: Icon ? id : creating ? 'new-password' : 'current-password',
      'aria-invalid': Boolean(errors[id]),
      'aria-describedby': errors[id] ? id + '-error' : hint ? 'password-hint' : undefined,
    };
    return (
      <div>
        <label className="mb-2 block text-sm font-semibold" htmlFor={id}>{label}</label>
        {Icon ? (
          <div className="relative">
            <Icon className="absolute left-4 top-4 size-[18px] text-slate-500" aria-hidden="true" />
            <input {...props} className="field" id={id} name={id} type={id === 'email' ? 'email' : 'text'}
              placeholder={id === 'email' ? 'you@company.com' : 'Your full name'} />
          </div>
        ) : (
          <PasswordInput {...props} id={id} placeholder={id === 'confirm' ? 'Repeat your password' : 'Enter your password'} />
        )}
        {hint && <p className="mt-2 text-xs text-slate-600" id="password-hint">At least 8 characters, up to 72 UTF-8 bytes.</p>}
        {errors[id] && <p className="mt-2 text-sm text-red-700" role="alert" id={id + '-error'}>{errors[id]}</p>}
      </div>
    );
  }

  return (
    <section className="w-full max-w-[460px] rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_16px_50px_-20px_#0f172a24] sm:p-10">
      <h1 className="text-3xl font-bold tracking-tight">{creating ? 'Create your account' : 'Welcome back'}</h1>
      <p className="mb-7 mt-2 text-slate-600">{creating ? 'Get started with IncidentFlow.' : 'Sign in to your IncidentFlow workspace.'}</p>
      <form onSubmit={submit} noValidate className="space-y-5" aria-busy={busy}>
        {creating && field('name', 'Full name', UserRound)}
        {field('email', 'Email address', Mail)}
        {field('password', 'Password')}
        {creating && field('confirm', 'Confirm password')}
        {errors.form && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">{errors.form}</p>}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? <><LoadingSpinner />{creating ? 'Creating account…' : 'Signing in…'}</> : <>{action}<ArrowRight size={18} aria-hidden="true" /></>}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">
        {creating ? 'Already have an account?' : 'New to IncidentFlow?'}{' '}
        <Link className="font-semibold text-indigo-700 hover:underline" to={creating ? '/login' : '/register'}>
          {creating ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </section>
  );
}
