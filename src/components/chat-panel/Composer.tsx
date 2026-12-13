import type { RefObject } from "react";
import ArcaneSendButton from "../ArcaneSendButton";

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSend: (text: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
};

export function Composer({ value, onChange, onSend, inputRef }: Props) {
  return (
    <div className="border-t border-slate-700/60 bg-surface/70 px-3 sm:px-5 py-4 flex items-center gap-3">
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            onSend(value);
          }
        }}
        placeholder="Describe the card, ask for ideas..."
        className="flex-1 chat-input rounded-xl px-4 py-3 text-[15px] placeholder:text-slate-400/70 font-body"
        aria-label="Message"
      />

      <ArcaneSendButton
        onClick={() => {
          onSend(value);
          inputRef.current?.focus();
        }}
        variant="emerald"
        size="md"
      >
        Send
      </ArcaneSendButton>
    </div>
  );
}
