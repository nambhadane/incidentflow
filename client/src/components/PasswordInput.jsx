import { useState } from 'react';
import { Eye, EyeOff, LockKeyhole } from 'lucide-react';

export default function PasswordInput({ id, ...props }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  const label = id === 'confirm' ? 'password confirmation' : 'password';
  return (
    <div className="relative">
      <LockKeyhole className="absolute left-4 top-4 size-[18px] text-slate-500" aria-hidden="true" />
      <input {...props} id={id} name={id} className="field" type={visible ? 'text' : 'password'} />
      <button type="button" className="absolute inset-y-1 right-1 grid w-11 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
        aria-label={`${visible ? 'Hide' : 'Show'} ${label}`} onClick={() => setVisible(!visible)}>
        <Icon size={19} aria-hidden="true" />
      </button>
    </div>
  );
}
