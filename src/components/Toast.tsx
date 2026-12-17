interface ToastProps {
  msg: string | null;
}

export default function Toast({ msg }: ToastProps) {
  if (!msg) return null;
  return (
    <div
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[60] max-w-xs bg-[#0F172A] border-2 border-[#1E40AF] text-[#F8FAFC] text-sm font-bold px-4 py-3 rounded-2xl animate-toast-in"
      role="status"
      aria-live="polite"
    >
      {msg}
    </div>
  );
}
