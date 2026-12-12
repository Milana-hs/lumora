"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, User } from "lucide-react";

export default function VolunteerLogin() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const res = await fetch("/api/volunteer/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, password }),
      });
      const result = await res.json();
      if (result.success) {
        router.refresh();
      } else {
        setMessage(result.error ?? "Invalid credentials");
      }
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-20 min-h-screen bg-black">
      <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">
            Volunteer <span className="text-primary">Login</span>
          </h1>
          <p className="text-zinc-400">Access the attendance marking system</p>
        </div>

        <div className="bg-zinc-950 rounded-2xl border border-zinc-800 p-8">
          {message && (
            <div className="mb-4 p-3 bg-red-900/30 border border-red-500/30 rounded-lg text-red-300 text-sm flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              <span>{message}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Enter your volunteer name"
              className="w-full px-4 py-3 bg-zinc-900 border border-zinc-700 rounded-lg focus:ring-2 focus:ring-primary text-white placeholder-zinc-500"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Enter your password"
              className="w-full px-4 py-3 bg-zinc-900 border border-zinc-700 rounded-lg focus:ring-2 focus:ring-primary text-white placeholder-zinc-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary text-white font-semibold py-3 px-6 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <User className="h-5 w-5" /> {loading ? "Logging in..." : "Login as Volunteer"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
