"use client";

import { useEffect, useState } from "react";
import { CheckCircle, Loader2, Plus, Send, ShieldCheck, Trash2, XCircle } from "lucide-react";
import DotGrid from "@/components/site/DotGrid";
import { LIVE_SHOW_AUDIENCE_GUIDELINES, LIVE_SHOW_COOPERATION_NOTE } from "@/lib/guidelines-content";
import type { PassTier } from "@/types/db";

type SelectableTier = Exclude<PassTier, "family_member" | "group_member" | "open">;

const TIER_OPTIONS: { value: SelectableTier; label: string; blurb: string }[] = [
  { value: "loyola_student", label: "Loyola Student", blurb: "Free entry — bring up to 3 family members" },
  { value: "other_student", label: "Other College Student", blurb: "For students from other colleges" },
  { value: "group_leader", label: "Group Booking", blurb: "Bulk pricing for 2+ people, booked together" },
];

interface FamilyMemberForm {
  full_name: string;
  mobile_number: string;
  relation: string;
}

interface GroupMemberForm {
  full_name: string;
  mobile_number: string;
}

const EMPTY_FAMILY_MEMBER: FamilyMemberForm = { full_name: "", mobile_number: "", relation: "" };
const EMPTY_GROUP_MEMBER: GroupMemberForm = { full_name: "", mobile_number: "" };
const MAX_FAMILY_MEMBERS = 3;
const MAX_GROUP_MEMBERS = 149;

/** Mirrors the server's per-person tiering in app/api/pass/route.ts — kept in sync so the
 *  total shown here matches what actually gets charged. */
function groupPricePerPerson(totalPeople: number, prices: { group_upto9: number; group_10to19: number; group_20to29: number; group_30plus: number }): number {
  if (totalPeople >= 30) return prices.group_30plus;
  if (totalPeople >= 20) return prices.group_20to29;
  if (totalPeople >= 10) return prices.group_10to19;
  return prices.group_upto9;
}

export default function LiveShowPage() {
  const [tier, setTier] = useState<SelectableTier>("loyola_student");
  const [prices, setPrices] = useState({
    other_student: 500,
    family_member: 400,
    group_upto9: 600,
    group_10to19: 500,
    group_20to29: 450,
    group_30plus: 400,
  });

  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [registerNumber, setRegisterNumber] = useState("");
  const [familyMembers, setFamilyMembers] = useState<FamilyMemberForm[]>([]);
  const [groupMembers, setGroupMembers] = useState<GroupMemberForm[]>([]);
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"error" | "confirmed" | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    fetch("/api/settings")
      .then((res) => res.json())
      .then((json) => {
        if (!json.success) return;
        setPrices({
          other_student: Number(json.data.pass_price_other_student ?? 500),
          family_member: Number(json.data.pass_price_family_member ?? 400),
          group_upto9: Number(json.data.pass_price_group_upto9 ?? 600),
          group_10to19: Number(json.data.pass_price_group_10to19 ?? 500),
          group_20to29: Number(json.data.pass_price_group_20to29 ?? 450),
          group_30plus: Number(json.data.pass_price_group_30plus ?? 400),
        });
      });
  }, []);

  const groupSize = 1 + groupMembers.length;
  const groupPerPerson = groupPricePerPerson(groupSize, prices);

  const total =
    tier === "loyola_student"
      ? familyMembers.length * prices.family_member
      : tier === "other_student"
        ? prices.other_student
        : groupSize * groupPerPerson;

  const addFamilyMember = () => {
    if (familyMembers.length >= MAX_FAMILY_MEMBERS) return;
    setFamilyMembers((prev) => [...prev, { ...EMPTY_FAMILY_MEMBER }]);
  };

  const updateFamilyMember = (index: number, field: keyof FamilyMemberForm, value: string) => {
    setFamilyMembers((prev) => prev.map((m, i) => (i === index ? { ...m, [field]: value } : m)));
  };

  const removeFamilyMember = (index: number) => {
    setFamilyMembers((prev) => prev.filter((_, i) => i !== index));
  };

  const addGroupMember = () => {
    if (groupMembers.length >= MAX_GROUP_MEMBERS) return;
    setGroupMembers((prev) => [...prev, { ...EMPTY_GROUP_MEMBER }]);
  };

  const updateGroupMember = (index: number, field: keyof GroupMemberForm, value: string) => {
    setGroupMembers((prev) => prev.map((m, i) => (i === index ? { ...m, [field]: value } : m)));
  };

  const removeGroupMember = (index: number) => {
    setGroupMembers((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);
    setErrorMessage("");

    try {
      const formData = new FormData();
      formData.set("tier", tier);
      formData.set("full_name", fullName);
      formData.set("mobile_number", mobile);
      formData.set("email", email);
      formData.set("agree_terms", agreeTerms ? "true" : "false");

      if (tier === "loyola_student") {
        formData.set("register_number", registerNumber);
        if (familyMembers.length > 0) formData.set("family_members", JSON.stringify(familyMembers));
      } else {
        formData.set("college_name", collegeName);
        if (tier === "group_leader" && groupMembers.length > 0) {
          formData.set("group_members", JSON.stringify(groupMembers));
        }
      }

      const response = await fetch("/api/pass", { method: "POST", body: formData });
      const result = await response.json();

      if (!result.success) {
        setSubmitStatus("error");
        setErrorMessage(result.error ?? "Registration failed. Please try again.");
        return;
      }

      if (result.data.payment_url) {
        window.location.href = result.data.payment_url;
        return;
      }

      // Free pass, no family members — nothing to pay, already confirmed.
      setSubmitStatus("confirmed");
    } catch {
      setSubmitStatus("error");
      setErrorMessage("Registration failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitStatus === "confirmed") {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-20">
        <div className="premium-card max-w-md w-full p-8 text-center">
          <CheckCircle className="h-14 w-14 text-green-400 mx-auto mb-4" />
          <h1 className="text-2xl font-black text-white mb-2">You&apos;re in!</h1>
          <p className="section-copy">Your Live Show pass is confirmed. No payment needed.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 pt-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative text-center mb-8 py-8 -mx-4 sm:-mx-6 lg:-mx-8">
          <DotGrid className="absolute inset-0" proximity={110} />
          <div className="relative">
            <span className="section-kicker justify-center">Music Performance</span>
            <h1 className="mx-auto mb-4 max-w-3xl text-5xl font-black leading-none text-white sm:text-6xl">
              Live Show <span className="text-primary">Pass</span>
            </h1>
            <p className="section-copy mx-auto">Pick the pass that fits you.</p>
          </div>
        </div>

        <div className="premium-card p-5 sm:p-8">
          {submitStatus === "error" && (
            <div className="mb-6 p-4 bg-red-900/30 border border-red-500/30 rounded-lg flex items-center">
              <XCircle className="h-5 w-5 text-red-400 mr-2" />
              <span className="text-red-300">{errorMessage}</span>
            </div>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
            {TIER_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setTier(option.value)}
                className={`text-left rounded-2xl border p-4 transition-all ${
                  tier === option.value ? "border-primary bg-primary/12 text-white" : "border-white/10 bg-black/35 text-zinc-400 hover:border-white/18"
                }`}
              >
                <p className="font-semibold">{option.label}</p>
                <p className="text-xs mt-1 opacity-80">{option.blurb}</p>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            <section>
              <h2 className="mb-6 border-b border-white/10 pb-3 text-2xl font-black text-white">Your Details</h2>
              <div className="grid md:grid-cols-2 gap-6">
                <Field label="Full Name *">
                  <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="field-control" />
                </Field>
                <Field label="Mobile Number *">
                  <input required value={mobile} onChange={(e) => setMobile(e.target.value)} className="field-control" />
                </Field>
                <Field label={tier === "loyola_student" ? "Email (optional)" : "Email"}>
                  <input required={tier !== "loyola_student"} type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field-control" />
                </Field>
                {tier === "loyola_student" ? (
                  <Field label="Register Number *">
                    <input required value={registerNumber} onChange={(e) => setRegisterNumber(e.target.value)} className="field-control" />
                  </Field>
                ) : (
                  <Field label="College / Institution">
                    <input value={collegeName} onChange={(e) => setCollegeName(e.target.value)} className="field-control" />
                  </Field>
                )}
              </div>
            </section>

            {tier === "loyola_student" && (
              <section>
                <h2 className="mb-6 border-b border-white/10 pb-3 text-2xl font-black text-white">
                  Family Members ({familyMembers.length}/{MAX_FAMILY_MEMBERS})
                </h2>
                <p className="text-xs text-zinc-500 mb-4">₹{prices.family_member} per family member. Optional — your own entry is free.</p>
                <div className="space-y-3">
                  {familyMembers.map((member, idx) => (
                    <div key={idx} className="rounded-xl border border-white/10 bg-black/25 p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-zinc-400">Family member {idx + 1}</span>
                        <button type="button" onClick={() => removeFamilyMember(idx)} className="text-red-400 hover:text-red-300 px-1">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid sm:grid-cols-3 gap-2">
                        <input
                          placeholder="Full name"
                          value={member.full_name}
                          onChange={(e) => updateFamilyMember(idx, "full_name", e.target.value)}
                          className="field-control"
                        />
                        <input
                          placeholder="Mobile number"
                          value={member.mobile_number}
                          onChange={(e) => updateFamilyMember(idx, "mobile_number", e.target.value)}
                          className="field-control"
                        />
                        <input
                          placeholder="Relation (e.g. Sister, Father)"
                          value={member.relation}
                          onChange={(e) => updateFamilyMember(idx, "relation", e.target.value)}
                          className="field-control"
                        />
                      </div>
                    </div>
                  ))}
                  {familyMembers.length < MAX_FAMILY_MEMBERS && (
                    <button type="button" onClick={addFamilyMember} className="text-sm text-primary hover:opacity-80 flex items-center gap-1">
                      <Plus className="h-3 w-3" /> Add family member
                    </button>
                  )}
                </div>
              </section>
            )}

            {tier === "group_leader" && (
              <section>
                <h2 className="mb-6 border-b border-white/10 pb-3 text-2xl font-black text-white">
                  Group Members ({groupSize} people total)
                </h2>
                <p className="text-sm text-zinc-400 mb-4">
                  You&apos;re person 1. Add everyone else in the group — pricing is per person, based on the total
                  group size: ₹600 up to 9, ₹500 for 10&ndash;19, ₹450 for 20&ndash;29, ₹400 for 30+. Right now
                  that&apos;s ₹{groupPerPerson} per person.
                </p>
                <div className="space-y-3">
                  {groupMembers.map((member, idx) => (
                    <div key={idx} className="rounded-xl border border-white/10 bg-black/25 p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-zinc-400">Person {idx + 2}</span>
                        <button type="button" onClick={() => removeGroupMember(idx)} className="text-red-400 hover:text-red-300 px-1">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-2">
                        <input
                          placeholder="Full name"
                          value={member.full_name}
                          onChange={(e) => updateGroupMember(idx, "full_name", e.target.value)}
                          className="field-control"
                        />
                        <input
                          placeholder="Mobile number"
                          value={member.mobile_number}
                          onChange={(e) => updateGroupMember(idx, "mobile_number", e.target.value)}
                          className="field-control"
                        />
                      </div>
                    </div>
                  ))}
                  {groupMembers.length < MAX_GROUP_MEMBERS && (
                    <button type="button" onClick={addGroupMember} className="text-sm text-primary hover:opacity-80 flex items-center gap-1">
                      <Plus className="h-3 w-3" /> Add person
                    </button>
                  )}
                </div>
                <p className="text-xs text-zinc-500 mt-4">
                  Prefer to book by phone instead? Contact Ms. Aparna: 7356292691.
                </p>
              </section>
            )}

            <section>
              <div className="flex items-center justify-between rounded-2xl border border-primary/30 bg-primary/10 px-6 py-4">
                <span className="text-white font-semibold">Total payable</span>
                <span className="text-2xl font-black text-primary">₹{total}</span>
              </div>
            </section>

            <section>
              <label className="flex items-start space-x-3 text-sm text-zinc-300">
                <input type="checkbox" checked={agreeTerms} onChange={(e) => setAgreeTerms(e.target.checked)} className="mt-1" />
                <span>I confirm that all details above are accurate, and I agree to the event terms and conditions.</span>
              </label>
            </section>

            <button
              type="submit"
              disabled={isSubmitting || !agreeTerms}
              className="premium-button w-full py-4 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" /> Processing...
                </>
              ) : total > 0 ? (
                <>
                  <Send className="h-5 w-5 mr-2" /> Proceed to Pay ₹{total}
                </>
              ) : (
                <>
                  <Send className="h-5 w-5 mr-2" /> Confirm Free Pass
                </>
              )}
            </button>
          </form>
        </div>

        <div className="premium-card mt-8 p-6 sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold text-white">Audience Guidelines for the Live Show</h2>
          </div>
          <div className="space-y-6">
            {LIVE_SHOW_AUDIENCE_GUIDELINES.map((section) => (
              <div key={section.heading}>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-zinc-500">{section.heading}</h3>
                <ul className="space-y-2">
                  {section.items.map((item, i) => (
                    <li key={i} className="flex gap-3 text-sm leading-6 text-zinc-300">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-6 border-t border-white/10 pt-5 text-xs leading-6 text-zinc-500">{LIVE_SHOW_COOPERATION_NOTE}</p>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-zinc-300 mb-2">{label}</label>
      {children}
    </div>
  );
}
