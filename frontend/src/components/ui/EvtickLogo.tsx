export function EvtickLogo({
  dark = false,
  className = "",
}: {
  dark?: boolean;
  className?: string;
}) {
  const textColor = dark ? "text-white" : "text-[#111110]";
  return (
    <span className={`inline-flex items-center gap-2 select-none ${className}`}>
      <span className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF4D29] text-white shadow-sm transition-transform duration-300 group-hover:rotate-[-6deg]">
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path
            d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M13 6v12" strokeDasharray="2 2.5" strokeLinecap="round" />
        </svg>
      </span>
      <span className={`text-xl font-extrabold tracking-[-0.04em] ${textColor}`}>
        evtick<span className="text-[#FF4D29]">.</span>
      </span>
    </span>
  );
}
