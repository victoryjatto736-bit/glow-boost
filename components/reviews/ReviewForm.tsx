'use client';
import { useState } from 'react';
import { useFormState } from 'react-dom';
import { submitReviewAction } from '@/app/dashboard/actions';
import SubmitButton from '@/components/SubmitButton';
import FormMessage from '@/components/FormMessage';

const LABELS = ['', 'Poor', 'Okay', 'Good', 'Great', 'Amazing!'];

export default function ReviewForm({ orderId }: { orderId: number }) {
  const [state, action] = useFormState(submitReviewAction, undefined);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  if (state && 'message' in state && state.message) {
    return <p role="status" className="rounded-2xl bg-[#E7F6EE] p-4 font-semibold text-[#1E6B45]">{state.message}</p>;
  }
  const shown = hover || rating;
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="order" value={orderId} />
      <input type="hidden" name="rating" value={rating} />
      <FormMessage state={state} />
      <div className="flex flex-wrap items-center gap-3">
        <div role="radiogroup" aria-label="Rating" className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
              onClick={() => setRating(n)} onMouseEnter={() => setHover(n)}
              className={`text-4xl leading-none transition hover:scale-110 ${n <= shown ? 'text-[#F5A524]' : 'text-mist'}`}>★</button>
          ))}
        </div>
        {shown > 0 && <span className="font-bold text-muted">{LABELS[shown]}</span>}
      </div>
      <label className="label">Tell others about it <span className="font-medium text-sub">(optional)</span>
        <textarea className="input" name="body" rows={3} maxLength={500} placeholder="Fast delivery, real-looking likes…" />
      </label>
      <SubmitButton className="btn-primary self-start" pendingText="Sending…">Submit review</SubmitButton>
    </form>
  );
}
