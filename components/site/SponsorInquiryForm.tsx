"use client";

import { useState } from "react";
import { CheckCircle, Send, XCircle } from "lucide-react";

const SPONSORSHIP_TYPES = ["Title Sponsor", "Co-Sponsor", "Associate Sponsor"];

export default function SponsorInquiryForm() {
  const [form, setForm] = useState({
    company_name: "",
    contact_person: "",
    email: "",
    phone: "",
    sponsorship_type: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<"success" | "error" | null>(null);

  const update = (field: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatus(null);

    try {
      const res = await fetch("/api/sponsor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await res.json();
      if (result.success) {
        setStatus("success");
        setForm({ company_name: "", contact_person: "", email: "", phone: "", sponsorship_type: "", message: "" });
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
    <div className="premium-card p-5 sm:p-8">
      {status === "success" && (
        <div className="mb-6 p-4 bg-green-900/30 border border-green-500/30 rounded-lg flex items-center">
          <CheckCircle className="h-5 w-5 text-green-400 mr-2" />
          <span className="text-green-300">Thanks! We&apos;ll be in touch soon.</span>
        </div>
      )}
      {status === "error" && (
        <div className="mb-6 p-4 bg-red-900/30 border border-red-500/30 rounded-lg flex items-center">
          <XCircle className="h-5 w-5 text-red-400 mr-2" />
          <span className="text-red-300">Something went wrong. Please try again.</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <input required placeholder="Company Name" value={form.company_name} onChange={(e) => update("company_name", e.target.value)} className={inputClass} />
        <input required placeholder="Contact Person" value={form.contact_person} onChange={(e) => update("contact_person", e.target.value)} className={inputClass} />
        <div className="grid sm:grid-cols-2 gap-4">
          <input required type="email" placeholder="Email" value={form.email} onChange={(e) => update("email", e.target.value)} className={inputClass} />
          <input required placeholder="Phone" value={form.phone} onChange={(e) => update("phone", e.target.value)} className={inputClass} />
        </div>
        <select required value={form.sponsorship_type} onChange={(e) => update("sponsorship_type", e.target.value)} className={inputClass}>
          <option value="">Select Sponsorship Type</option>
          {SPONSORSHIP_TYPES.map((type) => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
        <textarea placeholder="Message (optional)" value={form.message} onChange={(e) => update("message", e.target.value)} rows={4} className={inputClass} />
        <button
          type="submit"
          disabled={isSubmitting}
          className="premium-button w-full disabled:opacity-50"
        >
          {isSubmitting ? "Submitting..." : (<><Send className="h-4 w-4 mr-2" /> Send Inquiry</>)}
        </button>
      </form>
    </div>
  );
}

const inputClass =
  "field-control";
