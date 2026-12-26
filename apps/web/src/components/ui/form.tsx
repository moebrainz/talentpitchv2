'use client';

import { useRouter } from 'next/navigation';
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
  useId,
  useRef,
  useState,
} from 'react';
import { toast } from 'sonner';
import { type Method, RequestError, send } from '@/lib/api-client';
import { cn, type Option } from '@/lib/format';
import { Alert } from './basics';
import { Button } from './button';

interface FormState {
  errors: Record<string, string>;
  pending: boolean;
}
const FormContext = createContext<FormState>({ errors: {}, pending: false });
export const useFormState = () => useContext(FormContext);

export type Values = Record<string, string> & {
  all: (name: string) => string[];
  on: (name: string) => boolean;
};
function readForm(form: HTMLFormElement): Values {
  const data = new FormData(form);
  const text: Record<string, unknown> = Object.fromEntries(
    [...data.entries()].filter(([, value]) => typeof value === 'string'),
  );
  text.all = (name: string) => data.getAll(name).map(String);
  text.on = (name: string) => data.get(name) === 'on';
  return text as Values;
}

/**
 * Sends a form to the API. The server's field messages appear beside their inputs, the first problem gets
 * focus, and what the person typed is always kept.
 */
export function ApiForm<T = unknown>({
  method = 'POST',
  path,
  body,
  success,
  onDone,
  refresh = true,
  className,
  children,
}: {
  method?: Method;
  path: string;
  body?: (values: Values) => unknown;
  success?: string;
  onDone?: (result: T, values: Values) => void;
  refresh?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<FormState & { message?: string }>({ errors: {}, pending: false });

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation(); // A form in a dialog must not also submit the form around it.
    if (state.pending) return;
    const values = readForm(event.currentTarget);
    setState({ errors: {}, pending: true });
    try {
      const payload = body
        ? body(values)
        : Object.fromEntries(Object.entries(values).filter(([, value]) => typeof value === 'string'));
      const result = await send<T>(method, path, payload);
      setState({ errors: {}, pending: false });
      if (success) toast.success(success);
      onDone?.(result, values);
      if (refresh) router.refresh();
    } catch (error) {
      if (!(error instanceof RequestError)) throw error;
      const errors = error.body.fieldErrors ?? {};
      const names = ref.current
        ? new Set([...ref.current.elements].map((element) => (element as HTMLInputElement).name))
        : new Set();
      const homeless = Object.entries(errors).filter(([name]) => !names.has(name));
      setState({
        errors,
        pending: false,
        message: homeless.length ? homeless.map(([, text]) => text).join(' ') : error.message,
      });
      requestAnimationFrame(() => {
        const target =
          ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ??
          ref.current?.querySelector<HTMLElement>('[role="alert"]');
        target?.focus();
        target?.scrollIntoView({ block: 'center' });
      });
    }
  }

  return (
    <form ref={ref} noValidate onSubmit={submit} className={cn('space-y-5', className)}>
      <FormContext value={state}>
        {children}
        {state.message && <Alert tone="bad">{state.message}</Alert>}
      </FormContext>
    </form>
  );
}

export function Submit({ children, ...props }: ComponentProps<typeof Button>) {
  const { pending } = useFormState();
  return (
    <Button type="submit" aria-disabled={pending} {...props}>
      {pending ? 'Please wait…' : children}
    </Button>
  );
}

const control =
  'w-full rounded-control border border-field bg-white px-3 text-base text-ink placeholder:text-muted aria-invalid:border-danger-700 aria-invalid:ring-1 aria-invalid:ring-danger-700 disabled:bg-wash';

interface FieldProps {
  label: ReactNode;
  name: string;
  hint?: ReactNode;
  optional?: boolean;
  className?: string;
}
function Field({
  label,
  name,
  hint,
  optional,
  className,
  children,
}: FieldProps & {
  children: (aria: {
    id: string;
    name: string;
    'aria-invalid'?: boolean;
    'aria-describedby'?: string;
  }) => ReactNode;
}) {
  const id = useId();
  const error = useFormState().errors[name];
  return (
    <div className={cn('min-w-0', className)}>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label} {optional && <span className="font-normal text-muted">(optional)</span>}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="-mt-1 mb-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
      {children({
        id,
        name,
        'aria-invalid': error ? true : undefined,
        'aria-describedby':
          [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
      })}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-danger-700">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({
  label,
  name,
  hint,
  optional,
  className,
  ...props
}: FieldProps & Omit<ComponentProps<'input'>, 'name'>) {
  return (
    <Field {...{ label, name, hint, optional, className }}>
      {(aria) => (
        <input type="text" required={!optional} {...props} {...aria} className={cn(control, 'h-11')} />
      )}
    </Field>
  );
}
export function TextArea({
  label,
  name,
  hint,
  optional,
  className,
  ...props
}: FieldProps & Omit<ComponentProps<'textarea'>, 'name'>) {
  return (
    <Field {...{ label, name, hint, optional, className }}>
      {(aria) => (
        <textarea rows={4} required={!optional} {...props} {...aria} className={cn(control, 'py-2.5')} />
      )}
    </Field>
  );
}
export function SelectField({
  label,
  name,
  hint,
  optional,
  className,
  options,
  placeholder = 'Choose…',
  ...props
}: FieldProps & Omit<ComponentProps<'select'>, 'name'> & { options: Option[]; placeholder?: string | null }) {
  return (
    <Field {...{ label, name, hint, optional, className }}>
      {(aria) => (
        <select required={!optional} {...props} {...aria} className={cn(control, 'h-11')}>
          {placeholder !== null && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
export function Checkbox({
  label,
  name,
  hint,
  ...props
}: FieldProps & Omit<ComponentProps<'input'>, 'name'>) {
  const id = useId();
  const error = useFormState().errors[name];
  return (
    <div>
      <label className="flex min-h-11 items-start gap-3 py-2">
        <input
          type="checkbox"
          name={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 size-5 shrink-0 accent-pitch-700"
          {...props}
        />
        <span>
          {label}
          {hint && <span className="block text-sm text-muted">{hint}</span>}
        </span>
      </label>
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-danger-700">
          {error}
        </p>
      )}
    </div>
  );
}
/** A group of large options, either pick-one or pick-many. */
export function Choices({
  legend,
  name,
  options,
  defaultValue,
  multiple,
  hint,
  onChange,
  columns = 'sm:grid-cols-3',
}: {
  legend: string;
  name: string;
  options: (Option & { hint?: string })[];
  defaultValue?: string | string[];
  multiple?: boolean;
  hint?: string;
  onChange?: (value: string) => void;
  columns?: string;
}) {
  const id = useId();
  const error = useFormState().errors[name];
  const selected = [defaultValue ?? []].flat();
  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="mb-1.5 font-medium">{legend}</legend>
      {hint && <p className="-mt-1 mb-2 text-sm text-muted">{hint}</p>}
      <div className={cn('grid gap-2.5', columns)}>
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 items-start gap-3 rounded-control border border-field px-3.5 py-2.5 has-checked:border-pitch-700 has-checked:bg-pitch-50 has-checked:ring-1 has-checked:ring-pitch-700 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-info-700"
          >
            <input
              type={multiple ? 'checkbox' : 'radio'}
              name={name}
              value={option.value}
              defaultChecked={selected.includes(option.value)}
              onChange={() => onChange?.(option.value)}
              aria-invalid={error ? true : undefined}
              className="mt-0.5 size-5 shrink-0 accent-pitch-700 outline-none"
            />
            <span>
              <span className="font-medium">{option.label}</span>
              {option.hint && <span className="block text-sm text-muted">{option.hint}</span>}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-danger-700">
          {error}
        </p>
      )}
    </fieldset>
  );
}
