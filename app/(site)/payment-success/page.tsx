"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle, Loader2, XCircle } from "lucide-react";

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={null}>
      <PaymentSuccessContent />
    </Suspense>
  );
}

type VerifyState = "verifying" | "confirmed" | "rejected" | "error";

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const txnid = searchParams.get("txnid");
  const [state, setState] = useState<VerifyState>("verifying");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!txnid) {
      setState("error");
      setMessage("No transaction reference was provided.");
      return;
    }

    fetch("/api/payment/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ txnid }),
    })
      .then((res) => res.json())
      .then((json) => {
        if (!json.success) {
          setState("error");
          setMessage(json.error ?? "Could not verify your payment.");
          return;
        }
        if (json.data.status === "confirmed") {
          setState("confirmed");
        } else {
          setState("rejected");
          setMessage("Easebuzz did not confirm this payment as successful.");
        }
      })
      .catch(() => {
        setState("error");
        setMessage("Something went wrong while verifying your payment.");
      });
  }, [txnid]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-20">
      <div className="premium-card max-w-md w-full p-8 text-center">
        {state === "verifying" && (
          <>
            <Loader2 className="h-12 w-12 text-primary mx-auto mb-4 animate-spin" />
            <h1 className="text-2xl font-black text-white mb-2">Confirming your payment&hellip;</h1>
            <p className="section-copy">Hold on while we verify this with Easebuzz.</p>
          </>
        )}

        {state === "confirmed" && (
          <>
            <CheckCircle className="h-14 w-14 text-green-400 mx-auto mb-4" />
            <h1 className="text-2xl font-black text-white mb-2">Registration confirmed!</h1>
            <p className="section-copy mb-6">
              Your payment went through and your registration is confirmed. Generate your ticket using
              your registered mobile number or email.
            </p>
            <Link href="/ticket" className="premium-button px-8 py-3 inline-flex">
              Get Your Ticket
            </Link>
          </>
        )}

        {(state === "rejected" || state === "error") && (
          <>
            <XCircle className="h-14 w-14 text-red-400 mx-auto mb-4" />
            <h1 className="text-2xl font-black text-white mb-2">We couldn&apos;t confirm this payment</h1>
            <p className="section-copy mb-6">
              {message || "If money was deducted, it will be refunded automatically. You can try registering again."}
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
