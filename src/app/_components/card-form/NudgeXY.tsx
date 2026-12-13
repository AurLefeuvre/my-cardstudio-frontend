import { useRef } from "react";

type Props = {
  onNudge: (axis: "x" | "y", delta: number) => void;
  step?: number;
};

const ARROW_BUTTON_CLASS =
  "w-4 h-3 flex items-center justify-center text-[10px] text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-sm transition-colors";

/** Four directional nudge buttons (left/up/down/right) with click-and-hold repeat. */
export default function NudgeXY({ onNudge, step = 2 }: Props) {
  const holdTimerRef = useRef<number | null>(null);

  function startHold(action: () => void) {
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    action();
    holdTimerRef.current = window.setInterval(action, 60);
  }

  function stopHold() {
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }

  function press(axis: "x" | "y", delta: number) {
    return {
      onMouseDown: (e: React.MouseEvent) => {
        e.preventDefault();
        startHold(() => onNudge(axis, delta));
      },
      onMouseUp: stopHold,
      onMouseLeave: stopHold,
      onTouchStart: (e: React.TouchEvent) => {
        e.preventDefault();
        startHold(() => onNudge(axis, delta));
      },
      onTouchEnd: stopHold,
      onTouchCancel: stopHold,
    };
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className={ARROW_BUTTON_CLASS}
        {...press("x", -step)}
      >
        <svg className="w-2 h-2" fill="currentColor" viewBox="0 0 8 8">
          <path d="M4 0L0 4l4 4V0z" />
        </svg>
      </button>
      <div className="flex flex-col gap-0.5">
        <button
          type="button"
          className={ARROW_BUTTON_CLASS}
          {...press("y", -step)}
        >
          <svg className="w-2 h-2" fill="currentColor" viewBox="0 0 8 8">
            <path d="M4 0L0 4h8L4 0z" />
          </svg>
        </button>
        <button
          type="button"
          className={ARROW_BUTTON_CLASS}
          {...press("y", step)}
        >
          <svg className="w-2 h-2" fill="currentColor" viewBox="0 0 8 8">
            <path d="M0 0l4 4 4-4H0z" />
          </svg>
        </button>
      </div>
      <button
        type="button"
        className={ARROW_BUTTON_CLASS}
        {...press("x", step)}
      >
        <svg className="w-2 h-2" fill="currentColor" viewBox="0 0 8 8">
          <path d="M4 0v8l4-4-4-4z" />
        </svg>
      </button>
    </div>
  );
}
