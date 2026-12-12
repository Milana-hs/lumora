"use client";

import { useEffect, useState } from "react";
import type { AnalyticsSummary } from "@/lib/analytics";

export default function AnalyticsTab() {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/analytics")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setData(json.data as AnalyticsSummary);
        setLoading(false);
      });
  }, []);

  if (loading) return <div className="text-center py-12 text-zinc-500">Loading analytics...</div>;
  if (!data) return <div className="text-center py-12 text-zinc-500">Could not load analytics.</div>;

  const maxByDept = Math.max(1, ...data.registrationsByDepartment.map((d) => d.count));
  const maxByEvent = Math.max(1, ...data.registrationsByEvent.map((d) => d.count));
  const maxByDay = Math.max(1, ...data.registrationsByDay.map((d) => d.count));

  return (
    <div>
      <h2 className="text-xl font-semibold text-white mb-6">Analytics</h2>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-10">
        <StatTile label="Participants" value={data.totalParticipants} />
        <StatTile label="Registrations" value={data.totalRegistrations} />
        <StatTile label="Payment Verified" value={data.paymentVerified} />
        <StatTile label="Payment Pending" value={data.paymentPending} />
        <StatTile label="Attendance Marked" value={data.totalAttendanceMarked} />
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <ChartCard title="Confirmed Registrations by Department">
          {data.registrationsByDepartment.length === 0 ? (
            <EmptyNote />
          ) : (
            <div className="space-y-2">
              {data.registrationsByDepartment.map((row) => (
                <BarRow key={row.department} label={row.department} value={row.count} max={maxByDept} />
              ))}
            </div>
          )}
        </ChartCard>

        <ChartCard title="Top Events by Confirmed Registrations">
          {data.registrationsByEvent.length === 0 ? (
            <EmptyNote />
          ) : (
            <div className="space-y-2">
              {data.registrationsByEvent.map((row) => (
                <BarRow key={row.event_name} label={row.event_name} sublabel={row.department} value={row.count} max={maxByEvent} />
              ))}
            </div>
          )}
        </ChartCard>

        <ChartCard title="Registrations Over Time">
          {data.registrationsByDay.length === 0 ? (
            <EmptyNote />
          ) : (
            <div className="space-y-2">
              {data.registrationsByDay.map((row) => (
                <BarRow
                  key={row.day}
                  label={new Date(row.day).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  value={row.count}
                  max={maxByDay}
                />
              ))}
            </div>
          )}
        </ChartCard>

        <ChartCard title="Attendance Rate by Event">
          {data.attendanceRateByEvent.length === 0 ? (
            <EmptyNote />
          ) : (
            <div className="space-y-3">
              {data.attendanceRateByEvent.map((row) => (
                <div key={row.event_name}>
                  <div className="flex justify-between text-xs text-zinc-400 mb-1">
                    <span className="truncate pr-2">{row.event_name}</span>
                    <span className="shrink-0 tabular-nums">
                      {row.attended}/{row.registered}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${row.registered > 0 ? (row.attended / row.registered) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </ChartCard>
      </div>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-4 text-center">
      <div className="text-2xl font-bold text-white tabular-nums">{value}</div>
      <div className="text-xs text-zinc-500 mt-1">{label}</div>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-5">
      <h3 className="text-sm font-semibold text-white mb-4">{title}</h3>
      {children}
    </div>
  );
}

function BarRow({
  label,
  sublabel,
  value,
  max,
}: {
  label: string;
  sublabel?: string;
  value: number;
  max: number;
}) {
  return (
    <div>
      <div className="flex justify-between text-xs text-zinc-400 mb-1">
        <span className="truncate pr-2">
          {label}
          {sublabel && <span className="text-zinc-600"> · {sublabel}</span>}
        </span>
        <span className="shrink-0 tabular-nums">{value}</span>
      </div>
      <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
        <div className="h-full bg-primary rounded-full" style={{ width: `${(value / max) * 100}%` }} />
      </div>
    </div>
  );
}

function EmptyNote() {
  return <p className="text-sm text-zinc-500">No data yet.</p>;
}
