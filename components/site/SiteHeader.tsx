"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Menu, Ticket, X } from "lucide-react";
import MobileMenuOverlay from "./MobileMenuOverlay";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/events", label: "Events" },
  { href: "/schedule", label: "Schedule" },
  { href: "/departments", label: "Departments" },
  { href: "/gallery", label: "Gallery" },
  { href: "/sponsors", label: "Sponsors" },
  { href: "/guidelines", label: "Guidelines" },
];

const MORE_LINKS = [
  { href: "/live-show", label: "Live Show Pass" },
  { href: "/stalls", label: "Stalls & Exhibitions" },
  { href: "/venue", label: "Venue Guide" },
  { href: "/team", label: "Team & Organizers" },
  { href: "/contact", label: "Contact & FAQ" },
];

export default function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-black/72 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="group flex items-center gap-3 text-2xl font-extrabold tracking-tight text-white">
              LUMORA
            </Link>

            <nav className="hidden lg:flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.045] p-1 shadow-2xl shadow-black/20">
              {NAV_LINKS.slice(1).map((link) => (
                <Link key={link.href} href={link.href} className="rounded-full px-4 py-2 text-sm font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white">
                  {link.label}
                </Link>
              ))}

              <div
                className="relative"
                onMouseEnter={() => setMoreMenuOpen(true)}
                onMouseLeave={() => setMoreMenuOpen(false)}
              >
                <button className="flex items-center gap-1 rounded-full px-4 py-2 text-sm font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white">
                  More <ChevronDown className="h-3 w-3" />
                </button>
                <div
                  className={`absolute top-full right-0 w-60 pt-3 transition-all duration-200 ${
                    moreMenuOpen ? "opacity-100 scale-100 pointer-events-auto" : "opacity-0 scale-95 pointer-events-none"
                  }`}
                >
                  <div className="premium-card origin-top p-2">
                    {MORE_LINKS.map((link) => (
                      <Link key={link.href} href={link.href} className="relative block px-3 py-2 rounded-xl text-sm text-zinc-300 hover:bg-white/[0.08] hover:text-white">
                        {link.label}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </nav>

            <div className="hidden lg:flex items-center gap-3">
              <Link href="/ticket" className="flex items-center gap-1 text-sm font-medium text-zinc-300 hover:text-white">
                <Ticket className="h-4 w-4" /> My Ticket
              </Link>
              <Link
                href="/register"
                className="premium-button min-h-0 px-4 py-2 text-sm"
              >
                Register Now
              </Link>
            </div>

            <button
              className="lg:hidden text-white relative z-50"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* Rendered as a sibling of <header>, not nested inside it: <header> has backdrop-blur,
          and per spec a backdrop-filter/filter/transform on an ancestor creates a new
          containing block for position:fixed descendants. Nested here, this overlay's
          `fixed inset-0` was resolving against the header's own 64px box instead of the
          viewport — squashing the whole menu into a sliver at the top. */}
      <MobileMenuOverlay
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        links={NAV_LINKS}
        moreLinks={MORE_LINKS}
      />
    </>
  );
}
