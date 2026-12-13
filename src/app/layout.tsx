import type { Metadata } from "next";
import {
  Geist,
  Geist_Mono,
  Cinzel,
  Cormorant_Garamond,
} from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/Header";
import Providers from "@/components/Providers";
import GlobalAssistant from "@/components/GlobalAssistant";
import { AssistantProvider } from "@/contexts/AssistantContext";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const titleFont = Cinzel({
  variable: "--font-title",
  subsets: ["latin"],
  weight: ["500", "700"],
});

const bodyFont = Cormorant_Garamond({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "600"],
});

export const metadata: Metadata = {
  title: "My Card Studio",
  description: "My Card Creator with AI - Generate your own custom cards",
  verification: {
    google: "UXGR28a33IpNAn-Q4FrcuQIHBKWis4lEYgPQA079oKg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${titleFont.variable} ${bodyFont.variable} antialiased bg-app`}
      >
        <Providers>
          <AssistantProvider>
            <Header />
            <main className="container mt-3 mb-3">{children}</main>
            <GlobalAssistant />
          </AssistantProvider>
        </Providers>
        <footer className="app-footer">
          <div className="container">
            <div className="footer-content">
              <div className="footer-section">
                <h3 className="footer-title">
                  My C<span className="text-red-500">A</span>rd Stud
                  <span className="text-red-500">I</span>o
                </h3>
                <p className="footer-text">
                  Create your own game cards with AI assistance
                </p>
                <p className="footer-text-small">2025 project</p>
              </div>
              <div className="footer-section">
                <h4 className="footer-subtitle">Navigation</h4>
                <div className="footer-links">
                  <Link href="/" className="footer-link">
                    Card Creator
                  </Link>
                  <Link href="/decks" className="footer-link">
                    Decks
                  </Link>
                  <Link href="/templates" className="footer-link">
                    Templates
                  </Link>
                </div>
              </div>
              <div className="footer-section">
                <h4 className="footer-subtitle">About</h4>
                <div className="footer-links">
                  <Link
                    href="https://www.linkedin.com/in/aur%C3%A9lien-lefeuvre-159926b1/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-link flex items-center gap-2"
                  >
                    <span>Aurélien Lefeuvre</span>
                    <Image
                      src="/assets/logo-linkedin-rond.webp"
                      alt="LinkedIn"
                      width={24}
                      height={24}
                      className="inline-block"
                    />
                  </Link>
                  <Link
                    href="https://github.com/AurLefeuvre"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-link flex items-center gap-2"
                  >
                    <span>GitHub</span>
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="inline-block"
                      aria-hidden="true"
                    >
                      <path d="M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.38 7.86 10.9.57.1.78-.25.78-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.35-3.88-1.35-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.74.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.64 1.59.24 2.77.12 3.06.74.8 1.18 1.83 1.18 3.09 0 4.42-2.69 5.4-5.25 5.68.41.36.78 1.07.78 2.15 0 1.56-.01 2.81-.01 3.19 0 .3.21.66.79.55A11.5 11.5 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5Z" />
                    </svg>
                  </Link>
                  <span className="footer-text-small">
                    Built with Next.js & Google ADK
                  </span>
                </div>
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
