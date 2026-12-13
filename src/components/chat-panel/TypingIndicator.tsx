export function TypingIndicator() {
  return (
    <div className="flex items-center justify-end gap-2 pr-2">
      <div className="text-xs text-slate-400 font-heading">
        Assistant is typing
      </div>
      <div className="dots" aria-hidden>
        <span></span>
        <span></span>
        <span></span>
      </div>
    </div>
  );
}
