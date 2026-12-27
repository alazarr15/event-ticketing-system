import { AlertCircle, CheckCircle2, Info } from "lucide-react";

export function StatusBanner({
  tone,
  title,
  message,
}: {
  tone: "success" | "error" | "info";
  title: string;
  message?: string;
}) {
  const config = {
    success: {
      styles: "bg-emerald-50/90 border-emerald-200 text-emerald-950",
      icon: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />,
    },
    error: {
      styles: "bg-rose-50/90 border-rose-200 text-rose-950",
      icon: <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />,
    },
    info: {
      styles: "bg-neutral-100 border-neutral-200 text-neutral-900",
      icon: <Info className="h-5 w-5 shrink-0 text-neutral-600" />,
    },
  }[tone];

  return (
    <div
      className={`animate-status-flash flex items-start gap-3 rounded-xl border p-4 ${config.styles}`}
      role="status"
    >
      {config.icon}
      <div className="min-w-0">
        <p className="text-sm font-semibold leading-snug">{title}</p>
        {message && <p className="mt-0.5 text-xs leading-relaxed opacity-85">{message}</p>}
      </div>
    </div>
  );
}
