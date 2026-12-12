"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import jsQR from "jsqr";
import {
  AlertCircle,
  CameraOff,
  CheckCircle,
  LogOut,
  QrCode,
  Search,
  Users,
  XCircle,
} from "lucide-react";
import type { VolunteerParticipantRow } from "@/lib/queries";

interface Toast {
  show: boolean;
  message: string;
  type: "success" | "error" | "warning";
}

export default function VolunteerDashboard({ volunteerName }: { volunteerName: string }) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [results, setResults] = useState<VolunteerParticipantRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState<Toast>({ show: false, message: "", type: "success" });
  const [showScanner, setShowScanner] = useState(false);
  const [scanStatus, setScanStatus] = useState("Starting camera...");
  const [scannedResults, setScannedResults] = useState<VolunteerParticipantRow[] | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const showToast = (message: string, type: Toast["type"] = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type }), 3000);
  };

  const fetchResults = async (term?: string) => {
    try {
      const url = term ? `/api/volunteer/participants?q=${encodeURIComponent(term)}` : "/api/volunteer/participants";
      const res = await fetch(url);
      const result = await res.json();
      if (result.success) setResults(result.data as VolunteerParticipantRow[]);
    } finally {
      setIsLoading(false);
    }
  };

  const loadResults = (term?: string) => {
    setIsLoading(true);
    fetchResults(term);
  };

  useEffect(() => {
    fetch("/api/volunteer/participants")
      .then((res) => res.json())
      .then((result) => {
        if (result.success) setResults(result.data as VolunteerParticipantRow[]);
        setIsLoading(false);
      });
  }, []);

  const handleLogout = async () => {
    await fetch("/api/volunteer/logout", { method: "POST" });
    router.refresh();
  };

  const markAttendance = async (registrationEventId: string, via: "search" | "qr_scan") => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/volunteer/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registration_event_id: registrationEventId, marked_via: via }),
      });
      const result = await res.json();
      if (result.success) {
        showToast("Attendance marked successfully!", "success");
        setResults((prev) => prev.filter((r) => r.registration_event.id !== registrationEventId));
        setScannedResults((prev) => prev?.filter((r) => r.registration_event.id !== registrationEventId) ?? null);
      } else {
        showToast(result.error ?? "Could not mark attendance", "error");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const stopScanner = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setShowScanner(false);
    setScannedResults(null);
    setScanStatus("Starting camera...");
  };

  const startScanner = async () => {
    setShowScanner(true);
    setScannedResults(null);
    setScanStatus("Starting camera...");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setScanStatus("Point the camera at a ticket QR code");
        scanLoop();
      }
    } catch {
      showToast("Camera access denied or unavailable", "error");
      setShowScanner(false);
    }
  };

  const scanLoop = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) {
      rafRef.current = requestAnimationFrame(scanLoop);
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, imageData.width, imageData.height);

    if (code?.data) {
      handleScannedValue(code.data.trim());
      return;
    }

    rafRef.current = requestAnimationFrame(scanLoop);
  };

  const handleScannedValue = async (participantId: string) => {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(participantId)) {
      setScanStatus("Not a valid ticket QR code — trying again");
      rafRef.current = requestAnimationFrame(scanLoop);
      return;
    }

    setScanStatus("Ticket scanned — looking up participant...");
    const res = await fetch(`/api/volunteer/participants?participantId=${participantId}`);
    const result = await res.json();

    if (!result.success || (result.data as VolunteerParticipantRow[]).length === 0) {
      setScanStatus("No pending events found for this ticket (already marked or unverified)");
      showToast("No pending events for this ticket", "warning");
      rafRef.current = requestAnimationFrame(scanLoop);
      return;
    }

    setScannedResults(result.data as VolunteerParticipantRow[]);
    setScanStatus("Select the event to mark present");
  };

  useEffect(() => stopScanner, []);

  return (
    <div className="pt-12 min-h-screen bg-black">
      {toast.show && (
        <div
          className={`fixed top-20 right-4 z-50 p-4 rounded-lg border shadow-lg ${
            toast.type === "success"
              ? "bg-green-900/90 border-green-500 text-green-100"
              : toast.type === "error"
                ? "bg-red-900/90 border-red-500 text-red-100"
                : "bg-yellow-900/90 border-yellow-500 text-yellow-100"
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === "success" ? <CheckCircle className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
            <span className="font-medium">{toast.message}</span>
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              Welcome, <span className="text-primary">{volunteerName}</span>
            </h1>
            <p className="text-zinc-400 text-sm">Mark attendance for participants</p>
          </div>
          <button onClick={handleLogout} className="flex items-center gap-2 text-zinc-400 hover:text-white px-4 py-2 rounded-lg border border-zinc-700">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>

        <div className="bg-zinc-950 rounded-2xl border border-zinc-800 p-4 sm:p-6 mb-6">
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 h-4 w-4" />
              <input
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  if (!e.target.value.trim()) loadResults();
                }}
                onKeyDown={(e) => e.key === "Enter" && loadResults(searchTerm)}
                placeholder="Search by name, email, mobile, or college ID..."
                className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button onClick={() => loadResults(searchTerm)} className="bg-primary text-white px-4 py-2 rounded-lg hover:opacity-90 transition-opacity flex items-center gap-2 text-sm">
                <Search className="h-4 w-4" /> Search
              </button>
              <button onClick={startScanner} className="bg-secondary text-white px-4 py-2 rounded-lg hover:opacity-90 transition-opacity flex items-center gap-2 text-sm">
                <QrCode className="h-4 w-4" /> Scan QR
              </button>
            </div>
          </div>

          <h3 className="text-lg font-semibold text-white mb-3">
            {results.length} {results.length === 1 ? "participant" : "participants"} pending
          </h3>

          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
            </div>
          ) : results.length === 0 ? (
            <div className="text-center py-8 bg-zinc-900 rounded-lg border border-zinc-700">
              <Users className="h-12 w-12 text-zinc-600 mx-auto mb-4" />
              <p className="text-zinc-400">No verified participants pending attendance</p>
            </div>
          ) : (
            <div className="space-y-3">
              {results.map((row) => (
                <ParticipantRow key={row.registration_event.id} row={row} onMark={() => markAttendance(row.registration_event.id, "search")} />
              ))}
            </div>
          )}
        </div>

        {showScanner && (
          <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 p-2 sm:p-4">
            <div className="bg-zinc-950 rounded-lg w-full max-w-md border border-zinc-800">
              <div className="flex justify-between items-center p-4 border-b border-zinc-800">
                <h3 className="text-lg font-semibold text-white">Scan QR Code</h3>
                <button onClick={stopScanner} className="text-zinc-400 hover:text-white">
                  <XCircle className="h-5 w-5" />
                </button>
              </div>
              <div className="p-4">
                <div className="relative bg-black rounded-lg overflow-hidden mb-4">
                  <video ref={videoRef} className="w-full h-56 object-cover" playsInline muted />
                  <canvas ref={canvasRef} className="hidden" />
                </div>
                <p className="text-zinc-400 text-sm text-center mb-4">{scanStatus}</p>

                {scannedResults && scannedResults.length > 0 && (
                  <div className="space-y-2 mb-4">
                    {scannedResults.map((row) => (
                      <ParticipantRow key={row.registration_event.id} row={row} onMark={() => markAttendance(row.registration_event.id, "qr_scan")} compact />
                    ))}
                  </div>
                )}

                <button onClick={stopScanner} className="bg-red-600 text-white px-4 py-3 rounded-lg hover:bg-red-700 flex items-center justify-center gap-2 w-full">
                  <CameraOff className="h-5 w-5" /> Close Scanner
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ParticipantRow({
  row,
  onMark,
  compact,
}: {
  row: VolunteerParticipantRow;
  onMark: () => void;
  compact?: boolean;
}) {
  const { participant, event, registration_event } = row;
  return (
    <div className="bg-zinc-900 rounded-lg p-3 sm:p-4 border border-zinc-700 hover:border-primary/50 transition-colors">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h4 className="font-semibold text-white text-sm sm:text-base">{participant.full_name}</h4>
            <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full border border-primary/30">
              {event.name}
            </span>
          </div>
          {!compact && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs sm:text-sm text-zinc-400">
              <span>College: <span className="text-white">{participant.college_name}</span></span>
              <span>Mobile: <span className="text-white">{participant.mobile_number}</span></span>
              {registration_event.team_name && (
                <span className="sm:col-span-2">Team: <span className="text-white">{registration_event.team_name}</span></span>
              )}
            </div>
          )}
        </div>
        <button onClick={onMark} className="bg-green-600 text-white px-3 sm:px-4 py-2 rounded-lg hover:bg-green-700 flex items-center justify-center gap-2 text-sm w-full sm:w-auto">
          <CheckCircle className="h-4 w-4" /> Mark Present
        </button>
      </div>
    </div>
  );
}
