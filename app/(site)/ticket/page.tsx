"use client";

import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Calendar, Download, MapPin, Search, Ticket as TicketIcon } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import TicketCard from "@/components/ticket-card/TicketCard";

interface RegisteredEvent {
  name: string;
  department: string;
}

interface EventTicket {
  kind: "event";
  id: string;
  full_name: string;
  college_name: string;
  events: RegisteredEvent[];
}

interface PassTicket {
  kind: "pass";
  id: string;
  full_name: string;
  tier_label: string;
  relation: string | null;
}

type TicketResult = EventTicket | PassTicket;

/** "10–12 September 2026" rather than just the start date — Lumora runs across all three days,
 *  not a single one, so the ticket shouldn't imply it's only valid on day one. */
function formatFestDateRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const month = start.toLocaleDateString("en-IN", { month: "long" });
  const year = start.getFullYear();
  return `${start.getDate()}–${end.getDate()} ${month} ${year}`;
}

export default function TicketPage() {
  const [searchInput, setSearchInput] = useState("");
  const [ticket, setTicket] = useState<TicketResult | null>(null);
  // Set only when the mobile/email matched more than one distinct person — never carries their
  // names, just that a verification step is now required to proceed. `verifyField` says which
  // field to ask for: "email" for event registrations (always collected there), or "name" for
  // Live Show Pass holders, since the pass form never requires an email and most leave it blank.
  const [needsEmail, setNeedsEmail] = useState(false);
  const [verifyField, setVerifyField] = useState<"email" | "name">("email");
  const [verifyEmail, setVerifyEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [downloading, setDownloading] = useState(false);
  const ticketRef = useRef<HTMLDivElement>(null);

  const search = async (verification?: { email?: string; name?: string }) => {
    if (!searchInput.trim()) return;
    setIsLoading(true);
    setMessage("");

    try {
      const res = await fetch("/api/ticket/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: searchInput.trim(), ...verification }),
      });
      const result = await res.json();
      if (!result.success) {
        setMessage(result.error ?? "Participant not found");
        setTicket(null);
        // Only a wrong/mistyped verification value keeps the box open so they can correct it —
        // any other failure (participant not found at all, or found but not yet confirmed) means
        // re-showing the box would be confusing rather than helpful.
        if (result.retry_email) {
          setVerifyField(result.verify_field === "name" ? "name" : "email");
          setNeedsEmail(true);
        } else {
          setNeedsEmail(false);
        }
      } else if (result.data.needs_email) {
        setVerifyField(result.data.verify_field === "name" ? "name" : "email");
        setNeedsEmail(true);
        setTicket(null);
      } else if (result.data.kind === "pass") {
        setTicket({ kind: "pass", ...result.data.pass });
        setNeedsEmail(false);
      } else {
        setTicket({
          kind: "event",
          id: result.data.participant.id,
          full_name: result.data.participant.full_name,
          college_name: result.data.participant.college_name,
          events: result.data.events ?? [],
        });
        setNeedsEmail(false);
      }
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const downloadTicket = async () => {
    if (!ticketRef.current || !ticket) return;
    setDownloading(true);

    // The card has a floating hover animation (translateY + scale). If we
    // snapshot mid-animation, the transformed content overflows the node's
    // static box and html-to-image clips it — most visibly at the top edge.
    // Freeze the transform for the capture, then restore it.
    const node = ticketRef.current;
    const prevAnimation = node.style.animation;
    const prevTransform = node.style.transform;
    node.style.animation = "none";
    node.style.transform = "none";

    try {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const dataUrl = await toPng(node, { pixelRatio: 3, cacheBust: true });
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `ticket-${ticket.full_name}.png`;
      link.click();
    } catch {
      setMessage("Couldn't download the ticket. Please try again.");
    } finally {
      node.style.animation = prevAnimation;
      node.style.transform = prevTransform;
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen pb-20 pt-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <span className="section-kicker justify-center">Ticket</span>
          <h1 className="mx-auto mb-4 max-w-3xl text-5xl font-black leading-none text-white sm:text-6xl">
            Generate Your <span className="text-primary">Event Ticket</span>
          </h1>
          <p className="section-copy mx-auto">
            Enter your mobile number to generate your QR ticket — no email needed. Works for both event
            registrations and Live Show passes.
          </p>
        </div>

        <div className="premium-card p-5 sm:p-8">
          <div className="mb-8">
            <label className="block text-sm font-medium text-zinc-300 mb-2">Mobile Number (or Email)</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 h-5 w-5" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setNeedsEmail(false);
                  }}
                  onKeyDown={(e) => e.key === "Enter" && search()}
                  placeholder="Enter your mobile number"
                  className="field-control pl-10"
                />
              </div>
              <button
                onClick={() => search()}
                disabled={isLoading || !searchInput.trim()}
                className="premium-button disabled:opacity-50"
              >
                <Search className="h-4 w-4" />
                <span>Search</span>
              </button>
            </div>
          </div>

          {message && (
            <div className="mb-6 p-4 bg-red-900/30 border border-red-500/30 rounded-lg text-red-300">{message}</div>
          )}
          {isLoading && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
              <p className="text-zinc-400 mt-2">Searching...</p>
            </div>
          )}

          {needsEmail && !isLoading && (
            <div className="mb-6 rounded-2xl border border-primary/30 bg-primary/10 p-4">
              <p className="mb-3 text-sm text-zinc-200">
                {verifyField === "name"
                  ? "This number is registered for more than one person. Enter your full name to verify it's you."
                  : "This number is registered for more than one person. Enter your email address to verify it's you."}
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type={verifyField === "name" ? "text" : "email"}
                  value={verifyEmail}
                  onChange={(e) => setVerifyEmail(e.target.value)}
                  onKeyDown={(e) =>
                    e.key === "Enter" &&
                    verifyEmail.trim() &&
                    search(verifyField === "name" ? { name: verifyEmail.trim() } : { email: verifyEmail.trim() })
                  }
                  placeholder={verifyField === "name" ? "Your full name" : "Your email address"}
                  className="field-control flex-1"
                />
                <button
                  onClick={() =>
                    search(verifyField === "name" ? { name: verifyEmail.trim() } : { email: verifyEmail.trim() })
                  }
                  disabled={isLoading || !verifyEmail.trim()}
                  className="premium-button disabled:opacity-50"
                >
                  Verify
                </button>
              </div>
            </div>
          )}

          {ticket && (
            <div className="flex flex-col items-center gap-6 rounded-2xl border border-primary/30 bg-primary/10 p-6 sm:flex-row sm:justify-center">
              <TicketCard
                ref={ticketRef}
                title={siteConfig.name.toUpperCase()}
                passLabel={ticket.full_name}
                dateLabel={formatFestDateRange(siteConfig.festStartDate, siteConfig.festEndDate)}
                venueLabel={siteConfig.contact.address}
                code={ticket.id.substring(0, 8).toUpperCase()}
                qrValue={ticket.id}
              />
              <div className="text-center sm:text-left">
                <h2 className="text-3xl font-bold text-white mb-2">{siteConfig.name}</h2>
                <p className="text-primary text-lg">
                  {ticket.kind === "pass" ? `Live Show Pass — ${ticket.tier_label}` : "Official Event Ticket"}
                </p>
                <div className="mt-4 flex flex-col items-center gap-2 text-sm text-zinc-300 sm:items-start">
                  <div className="flex items-center space-x-1">
                    <Calendar className="h-4 w-4" />
                    <span>{siteConfig.tagline}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <MapPin className="h-4 w-4" />
                    <span>{siteConfig.contact.address}</span>
                  </div>
                </div>

                {ticket.kind === "pass" ? (
                  <p className="mt-3 text-xs text-zinc-400">
                    {ticket.relation ? `${ticket.relation} · ` : ""}Show the QR code on this ticket at the Live Show entry.
                  </p>
                ) : (
                  <p className="mt-3 text-xs text-zinc-400">
                    {ticket.college_name} &middot; Show the QR code on this ticket at the registration desk.
                  </p>
                )}

                {ticket.kind === "event" && ticket.events.length > 0 && (
                  <div className="mt-4 text-left">
                    <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      <TicketIcon className="h-3.5 w-3.5" /> Registered For
                    </p>
                    <ul className="space-y-1">
                      {ticket.events.map((e, i) => (
                        <li key={i} className="text-sm text-zinc-300">
                          {e.name} <span className="text-zinc-500">({e.department})</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <button
                  onClick={downloadTicket}
                  disabled={downloading}
                  className="secondary-button mt-5 disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  <span>{downloading ? "Preparing..." : "Download Ticket"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
