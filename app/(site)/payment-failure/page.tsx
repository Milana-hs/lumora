"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle, Loader2, XCircle } from "lucide-react";

export default function PaymentFailurePage() {
  return (
    <Suspense fallback={null}>
      <PaymentFailureContent />
    </Suspense>
  );
}

function PaymentFailureContent() {
  const searchParams = useSearchParams();
  const txnid = searchParams.get("txnid");
  const [checking, setChecking] = useState(true);
  const [confirmedAnyway, setConfirmedAnyway] = useState(false);

  useEffect(() => {
    if (!txnid) {
      setChecking(false);
      return;
    }
    // Easebuzz can occasionally land a genuinely successful payment on the failure URL (e.g. a
    // slow redirect after a retried attempt) — re-check with the server before telling the user
    // their registration failed when it may actually be confirmed.
    fetch("/api/payment/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ txnid }),
    })
      .then((res) => res.json())
      .then((json) => setConfirmedAnyway(Boolean(json.success && json.data.status === "confirmed")))
      .catch(() => setConfirmedAnyway(false))
      .finally(() => setChecking(false));
  }, [txnid]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-20">
      <div className="premium-card max-w-md w-full p-8 text-center">
        {checking ? (
          <>
            <Loader2 className="h-12 w-12 text-primary mx-auto mb-4 animate-spin" />
            <h1 className="text-2xl font-black text-white mb-2">Checking your payment&hellip;</h1>
          </>
        ) : confirmedAnyway ? (
          <>
            <CheckCircle className="h-14 w-14 text-green-400 mx-auto mb-4" />
            <h1 className="text-2xl font-black text-white mb-2">Good news — it went through!</h1>
            <p className="section-copy mb-6">
              Your payment was actually confirmed. You can generate your ticket now.
            </p>
            <Link href="/ticket" className="premium-button px-8 py-3 inline-flex">
              Get Your Ticket
            </Link>
          </>
        ) : (
          <>
            <XCircle className="h-14 w-14 text-red-400 mx-auto mb-4" />
            <h1 className="text-2xl font-black text-white mb-2">Payment not completed</h1>
            <p className="section-copy mb-6">
              Your registration wasn&apos;t confirmed. If any amount was deducted, it will be refunded
              automatically by the payment gateway. Please try registering again.
            </p>
            <Link href="/register" className="premium-button px-8 py-3 inline-flex">
              Back to Registration
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
