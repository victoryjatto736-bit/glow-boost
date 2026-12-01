'use client';
import { useFormState } from 'react-dom';
import FormMessage, { type FormState } from './FormMessage';

// Wraps a server action of shape (prevState, formData) => state and shows its message.
export default function ActionForm({ action, children, className = 'flex flex-col gap-4' }: {
  action: (state: FormState, fd: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, run] = useFormState(action, undefined);
  return (
    <form action={run} className={className}>
      <FormMessage state={state} />
      {children}
    </form>
  );
}
