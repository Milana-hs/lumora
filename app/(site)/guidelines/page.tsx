import { ShieldCheck } from "lucide-react";
import Reveal from "@/components/site/Reveal";
import { PARTICIPATION_GUIDELINES, REGISTRATION_FEES } from "@/lib/guidelines-content";

export default function GuidelinesPage() {
  return (
    <div className="min-h-screen pb-20 pt-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <span className="section-kicker">Read Before You Register</span>
        <h1 className="section-title mb-4">General Guidelines</h1>
        <p className="section-copy mb-10">
          These guidelines apply to every participant at LUMORA 2026. Rules specific to an individual
          competition — team size, fees, submission format — are listed on that event's own page.
        </p>

        <Reveal>
          <div className="premium-card p-6 sm:p-8">
            <ol className="space-y-4">
              {PARTICIPATION_GUIDELINES.map((item, i) => (
                <li key={i} className="flex gap-4">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-xs font-semibold text-zinc-300">
                    {i + 1}
                  </span>
                  <p className="text-sm leading-6 text-zinc-300">{item}</p>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>

        <Reveal>
          <div className="premium-card mt-8 p-6 sm:p-8">
            <div className="mb-5 flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-white">General Registration Fees</h2>
            </div>
            <dl className="space-y-3">
              {REGISTRATION_FEES.map((fee) => (
                <div key={fee.label} className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                  <dt className="text-sm font-medium text-white">{fee.label}</dt>
                  <dd className="text-sm text-zinc-400">{fee.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
