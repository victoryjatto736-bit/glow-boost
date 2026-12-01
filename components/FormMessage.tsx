export type FormState = { ok?: boolean; error?: string; message?: string } | undefined;

export default function FormMessage({ state }: { state: FormState }) {
  if (!state) return null;
  if (state.error) {
    return <p role="alert" className="rounded-2xl bg-[#FFE1E8] px-4 py-3 text-sm font-semibold text-[#A3123F]">{state.error}</p>;
  }
  if (state.message) {
    return <p role="status" className="rounded-2xl bg-[#E7F6EE] px-4 py-3 text-sm font-semibold text-[#1E6B45]">{state.message}</p>;
  }
  return null;
}
