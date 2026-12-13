"use client";

import React from "react";
import { motion } from "framer-motion";

// Fantasy "Send" button for Next.js + Tailwind. Requires framer-motion.

const palette = {
  emerald: {
    from: "#3a3f2b",
    to: "#4d5233",
    glow: "#a3ffb7",
    halo: "#50fa7b",
  },
  ruby: {
    from: "#4b2323",
    to: "#6a2a2a",
    glow: "#ffb3b3",
    halo: "#ff6b6b",
  },
  sapphire: {
    from: "#1d2c4d",
    to: "#263a66",
    glow: "#b3d4ff",
    halo: "#5aa7ff",
  },
} as const;

export type ArcaneSendButtonProps = {
  variant?: keyof typeof palette;
  size?: "md" | "lg";
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  children?: React.ReactNode;
};

export default function ArcaneSendButton({
  variant = "emerald",
  size = "md",
  children = "Envoyer",
  className = "",
  onClick,
  disabled = false,
}: ArcaneSendButtonProps) {
  const c = palette[variant];
  const pad =
    size === "lg" ? "py-2 px-6 text-[16px]" : "py-1.5 px-5 text-[14px]";

  return (
    <motion.div
      role="button"
      tabIndex={0}
      onClick={disabled ? undefined : onClick}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !disabled && onClick) {
          e.preventDefault();
          onClick();
        }
      }}
      whileHover={disabled ? {} : { y: -2, boxShadow: `0 0 24px ${c.halo}` }}
      whileTap={disabled ? {} : { scale: 0.97 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={[
        "relative inline-flex items-center justify-center select-none",
        "rounded-full border-2",
        "shadow-[0_0_10px_rgba(212,175,55,0.7)]",
        "text-white font-semibold",
        "tracking-wide",
        "font-title",
        "cursor-pointer",
        disabled ? "opacity-50 cursor-not-allowed" : "",
        pad,
        className,
      ].join(" ")}
      style={{
        background: `linear-gradient(145deg, ${c.from}, ${c.to})`,
        borderColor: "#d4af37",
        textShadow: `0 0 8px ${c.glow}`,
        boxShadow: `0 0 10px rgba(212,175,55,0.7), inset 0 0 10px ${hexToRgba(c.halo, 0.3)}`,
      }}
    >
      {/* Magical rotating runes ring */}
      <span className="pointer-events-none absolute inset-0 -z-10">
        <motion.span
          aria-hidden
          initial={{ opacity: 0.35, scale: 0.9 }}
          whileHover={{ opacity: 0.7, scale: 1 }}
          className="absolute -inset-3 rounded-full blur-md"
          style={{
            background: `radial-gradient(60% 60% at 50% 50%, ${hexToRgba(c.halo, 0.35)} 0%, transparent 70%)`,
          }}
        />
      </span>

      <span className="relative">{children}</span>

      {/* Ripple pulse when clicking */}
      <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
        <motion.span
          className="absolute inset-0"
          whileTap={{ scale: 1.2, opacity: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          style={{
            borderRadius: 999,
            boxShadow: `0 0 0 2px ${hexToRgba("#d4af37", 0.9)}, 0 0 24px ${hexToRgba(c.halo, 0.8)}`,
          }}
        />
      </span>
    </motion.div>
  );
}

function hexToRgba(hex: string, alpha = 1) {
  const h = hex.replace("#", "");
  const bigint = parseInt(h, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
