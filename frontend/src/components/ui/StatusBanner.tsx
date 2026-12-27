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
      styles: "bg-emerald-50 border-emerald-200 text-emerald-950",
      icon: <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" strokeWidth={1.75} />,
    },
    error: {
      styles: "bg-rose-50 border-rose-200 text-rose-950",
      icon: <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" strokeWidth={1.75} />,
    },
    info: {
      styles: "bg-zinc-100 border-zinc-200 text-[#0F1115]",
      icon: <Info className="mt-0.5 h-4 w-4 shrink-0 text-zinc-600" strokeWidth={1.75} />,
    },
  }[tone];

  return (
    <div
      className={`animate-fade-slide-up flex items-start gap-2.5 rounded-lg border px-3.5 py-3 ${config.styles}`}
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
