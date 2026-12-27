export function EvtickLogo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 select-none ${className}`}>
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#111111] text-white">
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
        >
          <path
            d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M13 6v12" strokeDasharray="2 2.5" strokeLinecap="round" />
        </svg>
      </span>
      <span className="text-base font-semibold tracking-tight text-[#111111]">evtick</span>
    </span>
  );
}
