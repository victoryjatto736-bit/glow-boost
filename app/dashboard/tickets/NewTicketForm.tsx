'use client';
import { useFormState } from 'react-dom';
import { createTicketAction } from '../actions';
import SubmitButton from '@/components/SubmitButton';
import FormMessage from '@/components/FormMessage';

const SUBJECTS = ['Order not started', 'Order is partial or dropped', 'Refill request', 'Payment not credited', 'Other'];

export default function NewTicketForm({ orderId }: { orderId: string }) {
  const [state, action] = useFormState(createTicketAction, undefined);
  return (
    <form action={action} className="card flex flex-col gap-5 p-6">
      <h2 className="text-lg font-bold">New ticket</h2>
      <FormMessage state={state} />
      <label className="label">
        Subject
        <select name="subject" className="input" defaultValue={orderId ? SUBJECTS[0] : SUBJECTS[4]}>
          {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      <label className="label">
        Order ID <span className="font-medium text-sub">(if it’s about an order)</span>
        <input name="order_id" className="input" inputMode="numeric" defaultValue={orderId} placeholder="e.g. 1042" />
      </label>
      <label className="label">
        Message
        <textarea name="body" rows={5} required className="input" placeholder="Tell us what happened…" />
      </label>
      <SubmitButton pendingText="Sending…">Send ticket</SubmitButton>
    </form>
  );
}
