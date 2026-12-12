import Link from "next/link";
import { Building2 } from "lucide-react";
import { query } from "@/lib/db";
import Reveal from "@/components/site/Reveal";
import TiltCard from "@/components/site/TiltCard";
import PosterFrame from "@/components/site/PosterFrame";
import type { DepartmentRow } from "@/types/db";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

export default async function DepartmentsPage() {
  const departments = await query<DepartmentRow>(
    "SELECT * FROM departments ORDER BY display_order ASC, name ASC"
  );

  return (
    <div className="min-h-screen pb-20 pt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <span className="section-kicker">Event Schools</span>
        <h1 className="section-title mb-4">Departments</h1>
        <p className="section-copy mb-10">Every school running events at Lumora.</p>

        <Reveal stagger className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments.map((dept) => (
            <TiltCard key={dept.id}>
              <Link
                href={`/departments/${dept.slug}`}
                className="premium-card group block h-full overflow-hidden transition-all hover:border-primary/60"
              >
                <PosterFrame src={dept.image_path} alt={dept.name} seed={dept.id} category={dept.name} icon={Building2} className="aspect-16/10 w-full" />
                <div className="relative p-6">
                  <h2 className="text-xl font-bold text-white">{dept.name}</h2>
                  {dept.description && <p className="mt-3 text-sm leading-6 text-zinc-400 line-clamp-2">{dept.description}</p>}
                </div>
              </Link>
            </TiltCard>
          ))}
        </Reveal>
      </div>
    </div>
  );
}
