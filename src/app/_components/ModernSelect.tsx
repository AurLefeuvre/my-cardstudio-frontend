"use client";

import { ReactNode, useEffect, useRef, useState } from "react";

interface Option {
  value: string;
  label: ReactNode;
}

interface ModernSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: ReactNode;
  className?: string;
  onOpenChange?: (open: boolean) => void;
}

export default function ModernSelect({
  value,
  onChange,
  options,
  placeholder = "Sélectionner...",
  className = "",
  onOpenChange,
}: ModernSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const dropdownIdRef = useRef<string>(
    `msr_${Math.random().toString(36).slice(2)}`,
  );
  const suppressNextToggleRef = useRef<boolean>(false);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (isOpen && value) {
      // Use double requestAnimationFrame to ensure DOM is fully rendered
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const ribbonElement = document.getElementById(dropdownIdRef.current);
          if (ribbonElement) {
            const selectedButton = ribbonElement.querySelector(
              ".modern-select-option.selected",
            ) as HTMLElement;
            if (selectedButton) {
              const selectedIndex = options.findIndex(
                (opt) => opt.value === value,
              );
              if (selectedIndex !== -1) {
                // Assumes uniform button height
                const buttonHeight = selectedButton.offsetHeight;
                const containerHeight = ribbonElement.clientHeight;

                // Center the selected option in the ribbon
                const scrollPosition =
                  selectedIndex * buttonHeight -
                  containerHeight / 2 +
                  buttonHeight / 2;

                // Apply scroll immediately without any animation
                ribbonElement.style.scrollBehavior = "auto";
                ribbonElement.scrollTop = Math.max(0, scrollPosition);
              }
            }
          }
        });
      });
    }
  }, [isOpen, value, options]);

  // Close dropdown when value changes (extra safety)
  useEffect(() => {
    if (isOpen) {
      setIsOpen(false);
      onOpenChange?.(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // Close on outside click as a fallback
  useEffect(() => {
    function onDocDown(e: MouseEvent) {
      if (!isOpen) return;
      const target = e.target as Node;
      if (rootRef.current && !rootRef.current.contains(target)) {
        suppressNextToggleRef.current = true;
        setIsOpen(false);
        onOpenChange?.(false);
      }
    }
    document.addEventListener("mousedown", onDocDown);
    return () => document.removeEventListener("mousedown", onDocDown);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsOpen(false);
        onOpenChange?.(false);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen]);

  return (
    <div ref={rootRef} className={`modern-select ${className}`}>
      <button
        type="button"
        className="modern-select-trigger"
        onMouseDown={(e) => {
          e.stopPropagation();
        }}
        onClick={() => {
          if (suppressNextToggleRef.current) {
            suppressNextToggleRef.current = false;
            return;
          }
          const nextOpen = !isOpen;
          setIsOpen(nextOpen);
          onOpenChange?.(nextOpen);
        }}
      >
        <span className="modern-select-value">
          {selectedOption?.label || placeholder}
        </span>
        <svg
          className={`modern-select-arrow ${isOpen ? "open" : ""}`}
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {isOpen && (
        <>
          <div
            className="modern-select-backdrop"
            onClick={() => {
              suppressNextToggleRef.current = true;
              setIsOpen(false);
              onOpenChange?.(false);
            }}
          />
          <div
            className="modern-select-dropdown"
            onClick={() => {
              suppressNextToggleRef.current = true;
              setIsOpen(false);
              onOpenChange?.(false);
            }}
          >
            <div
              id={dropdownIdRef.current}
              className="modern-select-ribbon modern-scrollbar"
              onClick={(e) => e.stopPropagation()}
            >
              {options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`modern-select-option ${
                    value === option.value ? "selected" : ""
                  }`}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onChange(option.value);
                    setIsOpen(false);
                    onOpenChange?.(false);
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
