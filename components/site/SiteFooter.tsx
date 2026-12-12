import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { siteConfig } from "@/lib/site-config";

const QUICK_LINKS = [
  { href: "/events", label: "Events" },
  { href: "/schedule", label: "Schedule" },
  { href: "/register", label: "Register" },
  { href: "/gallery", label: "Gallery" },
  { href: "/contact", label: "Contact & FAQ" },
];

export default function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-black">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:grid-cols-[1.2fr_0.8fr_1fr] sm:px-6 lg:px-8">
        <div>
          <div className="mb-3 text-2xl font-black text-white">
            LUM<span className="text-primary">ORA</span>
          </div>
          <p className="max-w-sm text-sm leading-6 text-zinc-400">{siteConfig.tagline}</p>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-white">Quick Links</h3>
          <ul className="space-y-2">
            {QUICK_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-sm text-zinc-400 hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-white">Contact</h3>
          <ul className="space-y-2 text-sm text-zinc-400">
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0" /> {siteConfig.contact.email}
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0" /> {siteConfig.contact.phone}
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0" /> {siteConfig.contact.address}
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/[0.08] py-4 text-center text-xs text-zinc-500">
        &copy; {new Date().getFullYear()} {siteConfig.name}. All rights reserved.
      </div>
    </footer>
  );
}
