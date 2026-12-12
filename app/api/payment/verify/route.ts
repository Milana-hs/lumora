import type { NextRequest } from "next/server";
import { z } from "zod";
import { query, queryOne } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { retrieveEasebuzzTransaction } from "@/lib/easebuzz";
import type { PassRegistrationRow, RegistrationRow } from "@/types/db";

const verifySchema = z.object({ txnid: z.string().trim().min(1) });

// The only place that ever flips a registration to "confirmed" or "rejected". Always re-checks
// the transaction directly against Easebuzz's servers rather than trusting the redirect the
// browser arrived with, so a user can't fake success by visiting this page unpaid.
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) return jsonError("Missing transaction ID");
    const { txnid } = parsed.data;

    const registration = await queryOne<RegistrationRow>(
      "SELECT * FROM registrations WHERE transaction_id = ?",
      [txnid]
    );
    if (registration) return verifyRegistration(txnid, registration);

    // Not an event registration — check Live Show passes. A family-pass payment covers several
    // rows (one per family member) sharing this txnid, verified and flipped together.
    const passes = await query<PassRegistrationRow>("SELECT * FROM pass_registrations WHERE transaction_id = ?", [
      txnid,
    ]);
    if (passes.length > 0) return verifyPasses(txnid, passes);

    return jsonError("Registration not found for this transaction", 404);
  } catch (err) {
    console.error("Payment verification error:", err);
    return jsonError("Server error while verifying payment", 500);
  }
}

async function verifyRegistration(txnid: string, registration: RegistrationRow) {
  // Idempotent: refreshing the success page (or a retried webhook) shouldn't re-hit Easebuzz.
  if (registration.status === "confirmed") {
    return jsonOk({ status: "confirmed", registration_id: registration.id, amount: registration.amount });
  }
  if (registration.status === "rejected") {
    return jsonOk({ status: "rejected", registration_id: registration.id });
  }

  const transaction = await retrieveEasebuzzTransaction(txnid);
  if (!transaction) {
    return jsonError("Could not verify this payment with Easebuzz yet. Please try again shortly.", 502);
  }

  if (transaction.status !== "success") {
    await query("UPDATE registrations SET status = 'rejected' WHERE id = ?", [registration.id]);
    return jsonOk({ status: "rejected", registration_id: registration.id, gateway_status: transaction.status });
  }

  // Sanity-check the amount Easebuzz actually captured against what we asked for — guards
  // against a tampered client-side amount ever being trusted.
  const paidAmount = Math.round(Number(transaction.amount));
  if (registration.amount != null && Math.abs(paidAmount - registration.amount) > 1) {
    await query("UPDATE registrations SET status = 'rejected' WHERE id = ?", [registration.id]);
    console.error(
      `Amount mismatch for txn ${txnid}: expected ${registration.amount}, Easebuzz reported ${paidAmount}`
    );
    return jsonError("Payment amount could not be verified. Please contact support.", 409);
  }

  await query(
    `UPDATE registrations
     SET status = 'confirmed', gateway_payment_id = ?, payment_mode = ?, verified_at = NOW()
     WHERE id = ?`,
    [transaction.easepayid, transaction.mode, registration.id]
  );

  return jsonOk({ status: "confirmed", registration_id: registration.id, amount: registration.amount });
}

async function verifyPasses(txnid: string, passes: PassRegistrationRow[]) {
  const representativeId = passes[0].id;

  if (passes.every((p) => p.status === "confirmed")) {
    return jsonOk({ status: "confirmed", registration_id: representativeId, amount: totalAmount(passes) });
  }
  if (passes.some((p) => p.status === "rejected")) {
    return jsonOk({ status: "rejected", registration_id: representativeId });
  }

  const transaction = await retrieveEasebuzzTransaction(txnid);
  if (!transaction) {
    return jsonError("Could not verify this payment with Easebuzz yet. Please try again shortly.", 502);
  }

  if (transaction.status !== "success") {
    await query("UPDATE pass_registrations SET status = 'rejected' WHERE transaction_id = ?", [txnid]);
    return jsonOk({ status: "rejected", registration_id: representativeId, gateway_status: transaction.status });
  }

  const paidAmount = Math.round(Number(transaction.amount));
  const expected = totalAmount(passes);
  if (Math.abs(paidAmount - expected) > 1) {
    await query("UPDATE pass_registrations SET status = 'rejected' WHERE transaction_id = ?", [txnid]);
    console.error(`Amount mismatch for pass txn ${txnid}: expected ${expected}, Easebuzz reported ${paidAmount}`);
    return jsonError("Payment amount could not be verified. Please contact support.", 409);
  }

  await query(
    `UPDATE pass_registrations
     SET status = 'confirmed', gateway_payment_id = ?, payment_mode = ?, verified_at = NOW()
     WHERE transaction_id = ?`,
    [transaction.easepayid, transaction.mode, txnid]
  );

  return jsonOk({ status: "confirmed", registration_id: representativeId, amount: expected });
}

function totalAmount(passes: PassRegistrationRow[]): number {
  return passes.reduce((sum, p) => sum + (p.amount ?? 0), 0);
}
