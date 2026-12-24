import { Loader2 } from "lucide-react";

export function Spinner({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-[#6B6A65]">
      <Loader2 className="h-6 w-6 animate-spin text-[#0F766E]" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
