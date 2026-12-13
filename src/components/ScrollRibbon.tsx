"use client";

import { useState, useEffect } from "react";

interface ScrollRibbonProps {
  targetId: string;
  className?: string;
}

export default function ScrollRibbon({
  targetId,
  className = "",
}: ScrollRibbonProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target) return;

    const checkScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = target;
      setCanScrollDown(
        scrollHeight > clientHeight &&
          scrollTop < scrollHeight - clientHeight - 10,
      );
      setIsVisible(scrollHeight > clientHeight);
    };

    checkScroll();
    target.addEventListener("scroll", checkScroll);
    window.addEventListener("resize", checkScroll);

    return () => {
      target.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, [targetId]);

  const scrollDown = () => {
    const target = document.getElementById(targetId);
    if (target) {
      target.scrollBy({ top: 200, behavior: "smooth" });
    }
  };

  if (!isVisible || !canScrollDown) return null;

  return (
    <div className={`scroll-ribbon ${className}`}>
      <button
        onClick={scrollDown}
        className="scroll-ribbon-btn"
        title="Faire défiler vers le bas"
      >
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 14l-7 7-7-7"
          />
        </svg>
      </button>
    </div>
  );
}
