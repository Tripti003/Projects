import {
  useState,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { Eye, EyeOff } from 'lucide-react';

const CONTROL_BASE =
  'w-full rounded-xl border border-[#E6E9F2] bg-white px-3.5 py-2.5 text-sm text-[#172B4D] placeholder:text-[#98A2B3] transition focus:border-[#C6283D] focus:outline-none focus:ring-4 focus:ring-[#C6283D]/12';

interface FieldWrapperProps {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
}

export function Input({
  label,
  htmlFor,
  error,
  hint,
  className = '',
  ...rest
}: FieldWrapperProps & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-[#172B4D]">
        {label}
      </label>
      <input
        id={htmlFor}
        className={`${CONTROL_BASE} ${error ? 'border-[#C6283D]' : ''} ${className}`}
        {...rest}
      />
      {hint && !error && <p className="text-xs text-[#667085]">{hint}</p>}
      {error && <p className="text-xs font-medium text-[#C6283D]">{error}</p>}
    </div>
  );
}

export function PasswordInput({
  label,
  htmlFor,
  error,
  hint,
  className = '',
  ...rest
}: FieldWrapperProps & Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-[#172B4D]">
        {label}
      </label>
      <div className="relative">
        <input
          id={htmlFor}
          type={visible ? 'text' : 'password'}
          className={`${CONTROL_BASE} pr-10 ${error ? 'border-[#C6283D]' : ''} ${className}`}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#667085] transition hover:bg-[#F7F8FC] hover:text-[#172B4D]"
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {hint && !error && <p className="text-xs text-[#667085]">{hint}</p>}
      {error && <p className="text-xs font-medium text-[#C6283D]">{error}</p>}
    </div>
  );
}

export function Select({
  label,
  htmlFor,
  error,
  children,
  className = '',
  ...rest
}: FieldWrapperProps & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-[#172B4D]">
        {label}
      </label>
      <select
        id={htmlFor}
        className={`${CONTROL_BASE} ${error ? 'border-[#C6283D]' : ''} ${className}`}
        {...rest}
      >
        {children}
      </select>
      {error && <p className="text-xs font-medium text-[#C6283D]">{error}</p>}
    </div>
  );
}

export function Textarea({
  label,
  htmlFor,
  error,
  className = '',
  ...rest
}: FieldWrapperProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-[#172B4D]">
        {label}
      </label>
      <textarea
        id={htmlFor}
        className={`${CONTROL_BASE} min-h-[92px] ${error ? 'border-[#C6283D]' : ''} ${className}`}
        {...rest}
      />
      {error && <p className="text-xs font-medium text-[#C6283D]">{error}</p>}
    </div>
  );
}
