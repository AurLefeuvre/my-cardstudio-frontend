import { Download, Save, RotateCcw } from "lucide-react";

export default function FantasyActionBar({
  onReset,
  onDownload,
  onSaveCard,
  disabledDownload,
}: {
  onReset: () => void;
  onDownload: () => void;
  onSaveCard: () => void;
  disabledDownload?: boolean;
}) {
  return (
    <div className="pointer-events-auto mx-auto w-full max-w-md px-3">
      <div className="relative rounded-3xl p-[2px] shadow-[0_10px_40px_rgba(0,0,0,.5)]">
        <div className="absolute inset-0 -z-10 rounded-3xl bg-[conic-gradient(from_180deg_at_50%_120%,rgba(80,180,255,.35),rgba(100,80,255,.2),rgba(80,180,255,.35))] blur-xl" />
        <div className="rounded-3xl bg-[#0e1320e6] ring-1 ring-white/10 backdrop-blur">
          <div className="flex items-stretch justify-between gap-2 p-2">
            <BarButton
              label="Reset"
              onClick={onReset}
              variant="danger"
              icon={<RotateCcw className="h-4 w-4" />}
            />
            <BarButton
              label="Download"
              onClick={onDownload}
              disabled={!!disabledDownload}
              icon={<Download className="h-4 w-4" />}
            />
            <BarButton
              label="Save Card"
              onClick={onSaveCard}
              variant="primary"
              icon={<Save className="h-4 w-4" />}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function BarButton({
  label,
  onClick,
  icon,
  variant = "neutral",
  disabled = false,
}: {
  label: string;
  onClick: () => void;
  icon: React.ReactNode;
  variant?: "primary" | "danger" | "neutral";
  disabled?: boolean;
}) {
  const base =
    "group relative h-9 flex-1 shrink-0 inline-flex items-center justify-center rounded-xl px-3 " +
    "text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 " +
    "transition will-change-transform cursor-pointer hover:cursor-pointer";
  const styles =
    variant === "primary"
      ? "bg-gradient-to-br from-cyan-300 to-indigo-400 text-black shadow-inner hover:brightness-105 active:scale-[.98]"
      : variant === "danger"
        ? "bg-red-500/15 text-red-200 ring-1 ring-red-400/40 hover:bg-red-500/25 active:scale-[.98]"
        : "bg-white/5 text-white ring-1 ring-white/10 hover:bg-white/10 active:scale-[.98]";
  const disabledCls = disabled ? "opacity-50 cursor-not-allowed" : "";

  return (
    <button
      className={`${base} ${styles} ${disabledCls}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
    >
      {icon}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
        {label}
        <div className="absolute top-full left-1/2 -translate-x-1/2 border-2 border-transparent border-t-gray-900"></div>
      </div>
    </button>
  );
}
