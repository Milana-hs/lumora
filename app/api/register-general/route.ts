import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { query, withTransaction } from "@/lib/db";
import { generalRegistrationSchema } from "@/lib/validation/registration";
import { jsonError, jsonOk } from "@/lib/api-response";
import { findParticipantByNameAndContact, hasActiveRegistrationOnTrack, hasConfirmedRegistrationOnTrack } from "@/lib/queries";
import { getSettingNumber } from "@/lib/settings";
import { initiateEasebuzzPayment } from "@/lib/easebuzz";
import type { EventRow } from "@/types/db";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200, headers: corsHeaders });
}

function getSiteOrigin(request: NextRequest): string {
  const configured = process.env.SITE_URL?.trim().replace(/\/+$/, "");
  return configured || request.nextUrl.origin;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) return jsonError("Invalid request body");

    const parsed = generalRegistrationSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid registration data");
    const data = parsed.data;

    const eventIds = [...new Set(data.event_ids)];
    const placeholders = eventIds.map(() => "?").join(",");
    const eventRows = await query<EventRow>(`SELECT * FROM events WHERE id IN (${placeholders})`, eventIds);

    if (eventRows.length !== eventIds.length) return jsonError("One or more selected talks/panels were not found");
    for (const event of eventRows) {
      if (!event.is_registrable) return jsonError(`"${event.name}" is not open for registration`);
      if (event.registration_track !== "general") {
        return jsonError(`"${event.name}" isn't part of General Registration`);
      }
    }

    const mobile = data.mobile_number.trim();

    // Competition/Workshop registration and General Registration are mutually exclusive per person.
    if (await hasActiveRegistrationOnTrack(data.full_name, data.college_email, mobile, "competition")) {
      return jsonError(
        "This mobile number (or email) is already registered for a competition/workshop. General Registration and competition registration can't both be used by the same person."
      );
    }

    // General Registration is one flat fee covering any number of talks/panels — a repeat
    // submission after a payment that appeared to fail (a timeout, a reopened abandoned tab)
    // shouldn't charge that flat fee again for someone who's already confirmed.
    if (await hasConfirmedRegistrationOnTrack(data.full_name, data.college_email, mobile, "general")) {
      return jsonError(
        "You're already registered under General Registration. To add more talks/panels to your existing registration, please contact the organizers."
      );
    }

    const amount = await getSettingNumber("general_registration_fee", 300);
    if (amount <= 0) return jsonError("General Registration isn't configured yet — please contact the organizers");

    const existing = await findParticipantByNameAndContact(data.full_name, data.college_email, data.mobile_number);
    const participantId = existing?.id ?? randomUUID();

    const registrationId = randomUUID();
    const txnid = `LUMORAGEN${Date.now()}${randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`;

    try {
      await withTransaction(async (conn) => {
        if (!existing) {
          await conn.query(
            `INSERT INTO participants (id, full_name, college_name, college_email, mobile_number, attendee_type, profession, organisation)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              participantId,
              data.full_name,
              data.college_name,
              data.college_email ?? null,
              data.mobile_number,
              data.attendee_type,
              data.profession || null,
              data.organisation || null,
            ]
          );
        } else {
          await conn.query(
            "UPDATE participants SET attendee_type = ?, profession = ?, organisation = ? WHERE id = ?",
            [data.attendee_type, data.profession || null, data.organisation || null, participantId]
          );
        }

        await conn.query(
          `INSERT INTO registrations (id, participant_id, transaction_id, amount, agree_terms, status)
           VALUES (?, ?, ?, ?, ?, 'pending')`,
          [registrationId, participantId, txnid, amount, data.agree_terms ? 1 : 0]
        );

        for (const eventId of eventIds) {
          const registrationEventId = randomUUID();
          await conn.query(
            "INSERT INTO registration_events (id, registration_id, event_id) VALUES (?, ?, ?)",
            [registrationEventId, registrationId, eventId]
          );
          await conn.query(
            `INSERT INTO registration_event_members (id, registration_event_id, participant_id, is_leader)
             VALUES (?, ?, ?, 1)`,
            [randomUUID(), registrationEventId, participantId]
          );
        }
      });
    } catch (err) {
      const mysqlErr = err as { code?: string };
      if (mysqlErr.code === "ER_DUP_ENTRY") {
        return jsonError("Duplicate registration detected (an email or mobile number is already in use)");
      }
      throw err;
    }

    const origin = getSiteOrigin(request);
    try {
      // See the equivalent comment in /api/register/route.ts — Easebuzz needs some email string
      // regardless; this placeholder is never stored or shown when the registrant didn't give one.
      const paymentEmail = data.college_email ?? `${data.mobile_number.replace(/\D/g, "")}@no-email.lumora`;
      const paymentUrl = await initiateEasebuzzPayment({
        txnid,
        amount,
        firstname: data.full_name,
        email: paymentEmail,
        phone: data.mobile_number,
        productinfo: "LUMORA 2026 General Registration",
        successUrl: `${origin}/payment-success?txnid=${encodeURIComponent(txnid)}`,
        failureUrl: `${origin}/payment-failure?txnid=${encodeURIComponent(txnid)}`,
      });

      return jsonOk({ registration_id: registrationId, payment_url: paymentUrl }, 201);
    } catch (err) {
      console.error("Easebuzz initiation error:", err);
      await query("UPDATE registrations SET status = 'rejected' WHERE id = ?", [registrationId]);
      return jsonError("Could not start the payment. Please try again in a moment.", 502);
    }
  } catch (err) {
    console.error("General registration error:", err);
    return jsonError("Server error while processing registration", 500);
  }
}
