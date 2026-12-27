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
      styles: "bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]",
      icon: <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" strokeWidth={1.75} />,
    },
    error: {
      styles: "bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]",
      icon: <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" strokeWidth={1.75} />,
    },
    info: {
      styles: "bg-stone-100 border-[#E7E5E4] text-[#111111]",
      icon: <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#57534E]" strokeWidth={1.75} />,
    },
  }[tone];

  return (
    <div
      className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-3 ${config.styles}`}
      role="status"
    >
      {config.icon}
      <div className="min-w-0">
        <p className="text-sm font-medium leading-snug">{title}</p>
        {message && <p className="mt-0.5 text-xs leading-relaxed opacity-90">{message}</p>}
      </div>
    </div>
  );
}
