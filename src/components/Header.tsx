"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import UserMenu from "./UserMenu";

export default function Header() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
    }

    if (mobileMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [mobileMenuOpen]);

  const navLinks = [
    {
      href: "/",
      label: "Card Creator",
      icon: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z" />
          <path d="M12 16L12.5 18.5L15 19L12.5 19.5L12 22L11.5 19.5L9 19L11.5 18.5L12 16Z" />
        </svg>
      ),
    },
    {
      href: "/decks",
      label: "Decks",
      icon: (
        <svg
          className="w-4 h-4"
          fill="currentColor"
          viewBox="0 0 24 24"
          aria-hidden
        >
          <path d="M12 6.75c-1.25-1-2.75-1.5-4.5-1.5S4 5.75 3 6.75v10.5c1-1 2.5-1.5 4.5-1.5s3.25.5 4.5 1.5V6.75z" />
          <path d="M12 6.75c1.25-1 2.75-1.5 4.5-1.5S20 5.75 21 6.75v10.5c-1-1-2.5-1.5-4.5-1.5s-3.25.5-4.5 1.5V6.75z" />
          <path d="M12 6.75v10.5" />
        </svg>
      ),
    },
    {
      href: "/templates",
      label: "Templates",
      icon: (
        <svg
          className="w-4 h-4"
          fill="currentColor"
          viewBox="0 0 24 24"
          aria-hidden
        >
          <path d="M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5Z" />
          <path d="M7 7h10v4H7V7Z" />
          <path d="M7 13h6v2H7v-2Z" />
          <path d="M7 17h8v1H7v-1Z" />
        </svg>
      ),
    },
  ];

  return (
    <header className="app-header">
      <div className="container">
        <div className="flex items-center justify-between">
          {/* Logo - smaller on mobile */}
          <Link href="/">
            <Image
              src="/assets/logo.png"
              alt="My Card Studio"
              width={400}
              height={120}
              className="h-10 sm:h-14 md:h-16 lg:h-18 w-auto object-contain"
              priority
            />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-4">
            <nav className="flex gap-2">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`nav-btn ${pathname === link.href ? "nav-btn-active" : ""}`}
                >
                  {link.icon}
                  {link.label}
                </Link>
              ))}
            </nav>
            <UserMenu />
          </div>

          {/* Mobile: Credits + Hamburger */}
          <div className="flex md:hidden items-center gap-2" ref={menuRef}>
            <UserMenu />

            {/* Hamburger Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="nav-btn p-2"
              aria-label="Menu"
              aria-expanded={mobileMenuOpen}
            >
              <svg
                className={`w-5 h-5 transition-transform duration-200 ${mobileMenuOpen ? "rotate-90" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                {mobileMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>

            {/* Mobile Dropdown Menu */}
            <div
              className={`absolute right-4 top-full mt-2 w-48 mobile-menu-dropdown transition-all duration-200 origin-top-right ${
                mobileMenuOpen
                  ? "opacity-100 scale-100 pointer-events-auto"
                  : "opacity-0 scale-95 pointer-events-none"
              }`}
              style={{ zIndex: 9999 }}
            >
              <nav className="py-2">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`mobile-menu-item flex items-center gap-3 px-4 py-3 text-sm ${
                      pathname === link.href ? "mobile-menu-item-active" : ""
                    }`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {link.icon}
                    {link.label}
                  </Link>
                ))}
              </nav>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
