"use client";

import { useEffect, useState } from "react";
import { Download, RefreshCw, Trash2 } from "lucide-react";
import type { AttendanceWithDetails } from "@/lib/queries";
import { exportToCSV } from "./csv";

export default function AttendanceTab() {
  const [records, setRecords] = useState<AttendanceWithDetails[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    const res = await fetch("/api/admin/attendance");
    const json = await res.json();
    if (json.success) setRecords(json.data as AttendanceWithDetails[]);
    setLoading(false);
  };

  const load = () => {
    setLoading(true);
    fetchData();
  };

  useEffect(() => {
    fetch("/api/admin/attendance")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setRecords(json.data as AttendanceWithDetails[]);
        setLoading(false);
      });
  }, []);

  const remove = async (id: string) => {
    if (!confirm("Delete this attendance record?")) return;
    await fetch(`/api/admin/attendance/${id}`, { method: "DELETE" });
    load();
  };

  const exportCSV = () => {
    exportToCSV(
      records.map(({ attendance, volunteer, event, participant }) => ({
        participant_name: participant.full_name,
        event: event.name,
        college: participant.college_name,
        mobile: participant.mobile_number,
        marked_by: volunteer.name,
        marked_via: attendance.marked_via,
        marked_at: attendance.marked_at,
      })),
      "attendance"
    );
  };

  const byVolunteer = records.reduce<Record<string, number>>((acc, r) => {
    acc[r.volunteer.name] = (acc[r.volunteer.name] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Attendance Records</h2>
          <p className="text-zinc-400 text-sm">Total marked: {records.length}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="bg-zinc-800 text-white px-4 py-2 rounded-lg hover:bg-zinc-700">
            <RefreshCw className="h-4 w-4" />
          </button>
          <button onClick={exportCSV} className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700">
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
      </div>

      {Object.keys(byVolunteer).length > 0 && (
        <div className="bg-zinc-900 rounded-lg p-4 mb-6 border border-zinc-700">
          <h3 className="font-semibold text-white mb-3">By Volunteer</h3>
          <div className="space-y-2">
            {Object.entries(byVolunteer).map(([name, count]) => (
              <div key={name} className="flex justify-between text-zinc-300">
                <span>{name}</span>
                <span className="bg-primary text-white px-2 py-0.5 rounded text-sm">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-zinc-400">Loading...</div>
      ) : records.length === 0 ? (
        <div className="text-center py-12 bg-zinc-950 rounded-lg border border-zinc-800 text-zinc-400">
          No attendance records found
        </div>
      ) : (
        <div className="bg-zinc-950 rounded-lg border border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-zinc-800">
              <thead className="bg-zinc-900">
                <tr>
                  {["Participant", "Event", "Marked By", "Method", "Time", "Actions"].map((h) => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-medium text-zinc-400 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-zinc-950 divide-y divide-zinc-800">
                {records.map(({ attendance, volunteer, event, participant }) => (
                  <tr key={attendance.id} className="hover:bg-zinc-900">
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-white">{participant.full_name}</div>
                      <div className="text-xs text-zinc-400">{participant.college_name}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-white">{event.name}</td>
                    <td className="px-6 py-4 text-sm text-white">{volunteer.name}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full border ${
                          attendance.marked_via === "qr_scan"
                            ? "bg-green-900 text-green-300 border-green-700"
                            : "bg-blue-900 text-blue-300 border-blue-700"
                        }`}
                      >
                        {attendance.marked_via === "qr_scan" ? "QR Scan" : "Search"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-400">{new Date(attendance.marked_at).toLocaleString()}</td>
                    <td className="px-6 py-4">
                      <button onClick={() => remove(attendance.id)} className="text-red-400 hover:text-red-300">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
