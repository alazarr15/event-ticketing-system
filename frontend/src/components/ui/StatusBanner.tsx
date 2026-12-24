export function StatusBanner({
  tone,
  title,
  message,
}: {
  tone: "success" | "error" | "info";
  title: string;
  message?: string;
}) {
  const styles = {
    success: "bg-emerald-50 border-emerald-200 text-emerald-900",
    error: "bg-rose-50 border-rose-200 text-rose-900",
    info: "bg-neutral-100 border-neutral-200 text-neutral-900",
  }[tone];

  return (
    <div className={`rounded-lg border p-4 ${styles}`} role="status">
      <p className="font-semibold">{title}</p>
      {message && <p className="text-sm mt-1 opacity-90">{message}</p>}
    </div>
  );
}
