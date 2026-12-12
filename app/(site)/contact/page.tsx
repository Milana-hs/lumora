"use client";

import { useEffect, useState } from "react";
import { CheckCircle, ChevronDown, Mail, MapPin, Phone, Send, XCircle } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import Reveal from "@/components/site/Reveal";
import BlobBackdrop from "@/components/site/BlobBackdrop";
import type { FaqRow } from "@/types/db";

export default function ContactPage() {
  const [faqs, setFaqs] = useState<FaqRow[]>([]);
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<"success" | "error" | null>(null);

  useEffect(() => {
    fetch("/api/faqs")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setFaqs(json.data as FaqRow[]);
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatus(null);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await res.json();
      if (result.success) {
        setStatus("success");
        setForm({ name: "", email: "", message: "" });
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden pb-20 pt-12">
      <BlobBackdrop className="w-lg h-128 -top-20 -right-40" />
      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <span className="section-kicker">Support</span>
        <h1 className="section-title mb-4">Contact & FAQ</h1>
        <p className="section-copy mb-10">Have a question? Check the FAQ below, or send us a message.</p>

        <div className="grid lg:grid-cols-2 gap-12">
          <div>
            <h2 className="text-xl font-semibold text-white mb-4">Frequently Asked Questions</h2>
            {faqs.length === 0 ? (
              <p className="text-zinc-500">No FAQs published yet.</p>
            ) : (
              <Reveal key={faqs.length} stagger y={16} className="space-y-2">
                {faqs.map((faq) => (
                  <div key={faq.id} className="premium-card overflow-hidden">
                    <button
                      onClick={() => setOpenFaq(openFaq === faq.id ? null : faq.id)}
                      className="relative w-full flex items-center justify-between px-4 py-3 text-left text-white font-medium"
                    >
                      {faq.question}
                      <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${openFaq === faq.id ? "rotate-180" : ""}`} />
                    </button>
                    {openFaq === faq.id && <p className="relative px-4 pb-4 text-sm leading-6 text-zinc-400">{faq.answer}</p>}
                  </div>
                ))}
              </Reveal>
            )}
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-4">Get in Touch</h2>
            <div className="space-y-2 text-sm text-zinc-400 mb-6">
              <p className="flex items-center gap-2">
                <Mail className="h-4 w-4" /> {siteConfig.contact.email}
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-4 w-4" /> {siteConfig.contact.phone}
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4" /> {siteConfig.contact.address}
              </p>
            </div>

            {status === "success" && (
              <div className="mb-4 p-3 bg-green-900/30 border border-green-500/30 rounded-lg flex items-center gap-2 text-sm text-green-300">
                <CheckCircle className="h-4 w-4" /> Message sent! We&apos;ll get back to you soon.
              </div>
            )}
            {status === "error" && (
              <div className="mb-4 p-3 bg-red-900/30 border border-red-500/30 rounded-lg flex items-center gap-2 text-sm text-red-300">
                <XCircle className="h-4 w-4" /> Something went wrong. Please try again.
              </div>
            )}

            <form onSubmit={handleSubmit} className="premium-card space-y-3 p-4 sm:p-5">
              <input
                required
                placeholder="Your Name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="field-control"
              />
              <input
                required
                type="email"
                placeholder="Your Email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="field-control"
              />
              <textarea
                required
                rows={4}
                placeholder="Your Message"
                value={form.message}
                onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                className="field-control"
              />
              <button
                type="submit"
                disabled={isSubmitting}
                className="premium-button w-full disabled:opacity-50"
              >
                {isSubmitting ? "Sending..." : (<><Send className="h-4 w-4" /> Send Message</>)}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
