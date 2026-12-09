interface ToastProps {
  msg: string | null;
}

export default function Toast({ msg }: ToastProps) {
  if (!msg) return null;
  return (
    <div
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[60] max-w-xs bg-slate-800 border border-slate-600 text-slate-100 text-sm px-4 py-3 rounded-xl shadow-[0_20px_25px_-5px_rgba(0,0,0,0.5)] animate-toast-in"
      role="status"
      aria-live="polite"
    >
      {msg}
    </div>
  );
}
