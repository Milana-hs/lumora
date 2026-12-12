import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { query, withTransaction } from "@/lib/db";
import { passRegistrationSchema } from "@/lib/validation/pass";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getSettingNumber } from "@/lib/settings";
import { initiateEasebuzzPayment } from "@/lib/easebuzz";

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

const MAX_FAMILY_MEMBERS = 3;
const MAX_GROUP_MEMBERS = 149;

/** Per-person price for a paid group booking, tiered by total headcount (leader included). */
async function groupPricePerPerson(totalPeople: number): Promise<number> {
  if (totalPeople >= 30) return getSettingNumber("pass_price_group_30plus", 400);
  if (totalPeople >= 20) return getSettingNumber("pass_price_group_20to29", 450);
  if (totalPeople >= 10) return getSettingNumber("pass_price_group_10to19", 500);
  return getSettingNumber("pass_price_group_upto9", 600);
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    let familyMembersRaw: unknown = undefined;
    const familyMembersField = formData.get("family_members");
    if (typeof familyMembersField === "string" && familyMembersField.trim()) {
      try {
        familyMembersRaw = JSON.parse(familyMembersField);
      } catch {
        return jsonError("Invalid family member data");
      }
    }

    let groupMembersRaw: unknown = undefined;
    const groupMembersField = formData.get("group_members");
    if (typeof groupMembersField === "string" && groupMembersField.trim()) {
      try {
        groupMembersRaw = JSON.parse(groupMembersField);
      } catch {
        return jsonError("Invalid group member data");
      }
    }

    const parsed = passRegistrationSchema.safeParse({
      tier: formData.get("tier") ?? undefined,
      full_name: formData.get("full_name") ?? undefined,
      mobile_number: formData.get("mobile_number") ?? undefined,
      email: formData.get("email") ?? undefined,
      college_name: formData.get("college_name") ?? undefined,
      register_number: formData.get("register_number") ?? undefined,
      id_proof_type: formData.get("id_proof_type") ?? undefined,
      id_proof_number: formData.get("id_proof_number") ?? undefined,
      family_members: familyMembersRaw,
      group_members: groupMembersRaw,
      agree_terms: formData.get("agree_terms") ?? undefined,
    });
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid pass registration data");
    const data = parsed.data;

    // Open Pass is no longer offered — kept in the schema/DB enum only so historical Open Pass
    // registrations already on file remain valid to read, not so new ones can be submitted.
    if (data.tier === "open") {
      return jsonError("Open Pass is no longer available.");
    }

    const origin = getSiteOrigin(request);

    if (data.tier === "loyola_student") {
      if (!data.register_number) return jsonError("Register number is required");
      if ((data.family_members?.length ?? 0) > MAX_FAMILY_MEMBERS) {
        return jsonError(`You can add at most ${MAX_FAMILY_MEMBERS} family members`);
      }

      const studentId = randomUUID();
      const familyMembers = data.family_members ?? [];
      const familyFee = await getSettingNumber("pass_price_family_member", 400);
      const totalFamilyAmount = familyFee * familyMembers.length;
      const txnid =
        totalFamilyAmount > 0
          ? `LUMORAPASS${Date.now()}${randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`
          : null;

      await withTransaction(async (conn) => {
        // The student's own pass is free and doesn't depend on the family members' payment outcome.
        await conn.query(
          `INSERT INTO pass_registrations
             (id, tier, full_name, mobile_number, email, college_name, register_number, amount, status)
           VALUES (?, 'loyola_student', ?, ?, ?, ?, ?, 0, 'confirmed')`,
          [studentId, data.full_name, data.mobile_number, data.email || null, data.college_name || null, data.register_number]
        );

        for (const member of familyMembers) {
          await conn.query(
            `INSERT INTO pass_registrations
               (id, tier, full_name, mobile_number, relation, student_pass_id, amount, transaction_id, status)
             VALUES (?, 'family_member', ?, ?, ?, ?, ?, ?, 'pending')`,
            [randomUUID(), member.full_name, member.mobile_number, member.relation, studentId, familyFee, txnid]
          );
        }
      });

      if (!txnid) {
        // No family members added — nothing to pay, confirmed immediately.
        return jsonOk({ pass_id: studentId, payment_url: null, status: "confirmed" }, 201);
      }

      try {
        const paymentUrl = await initiateEasebuzzPayment({
          txnid,
          amount: totalFamilyAmount,
          firstname: data.full_name,
          email: data.email || `${data.mobile_number}@lumora.local`,
          phone: data.mobile_number,
          productinfo: "LUMORA 2026 Live Show Family Passes",
          successUrl: `${origin}/payment-success?txnid=${encodeURIComponent(txnid)}`,
          failureUrl: `${origin}/payment-failure?txnid=${encodeURIComponent(txnid)}`,
        });
        return jsonOk({ pass_id: studentId, payment_url: paymentUrl }, 201);
      } catch (err) {
        console.error("Easebuzz initiation error (family passes):", err);
        await query("UPDATE pass_registrations SET status = 'rejected' WHERE transaction_id = ?", [txnid]);
        return jsonError("Could not start the payment. Please try again in a moment.", 502);
      }
    }

    if (data.tier === "group_leader") {
      const groupMembers = data.group_members ?? [];
      if (groupMembers.length > MAX_GROUP_MEMBERS) {
        return jsonError(`You can add at most ${MAX_GROUP_MEMBERS} additional group members`);
      }
      const totalPeople = 1 + groupMembers.length;
      if (totalPeople < 2) {
        return jsonError("Add at least one more person for a Group Booking — for just yourself, use Other College Student instead");
      }

      const perPerson = await groupPricePerPerson(totalPeople);
      const totalAmount = perPerson * totalPeople;
      const leaderId = randomUUID();
      const txnid = `LUMORAPASS${Date.now()}${randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`;

      await withTransaction(async (conn) => {
        await conn.query(
          `INSERT INTO pass_registrations
             (id, tier, full_name, mobile_number, email, college_name, amount, transaction_id, status)
           VALUES (?, 'group_leader', ?, ?, ?, ?, ?, ?, 'pending')`,
          [leaderId, data.full_name, data.mobile_number, data.email || null, data.college_name || null, perPerson, txnid]
        );

        for (const member of groupMembers) {
          await conn.query(
            `INSERT INTO pass_registrations
               (id, tier, full_name, mobile_number, student_pass_id, amount, transaction_id, status)
             VALUES (?, 'group_member', ?, ?, ?, ?, ?, 'pending')`,
            [randomUUID(), member.full_name, member.mobile_number, leaderId, perPerson, txnid]
          );
        }
      });

      try {
        const paymentUrl = await initiateEasebuzzPayment({
          txnid,
          amount: totalAmount,
          firstname: data.full_name,
          email: data.email || `${data.mobile_number}@lumora.local`,
          phone: data.mobile_number,
          productinfo: `LUMORA 2026 Live Show Group Booking (${totalPeople} people)`,
          successUrl: `${origin}/payment-success?txnid=${encodeURIComponent(txnid)}`,
          failureUrl: `${origin}/payment-failure?txnid=${encodeURIComponent(txnid)}`,
        });
        return jsonOk({ pass_id: leaderId, payment_url: paymentUrl }, 201);
      } catch (err) {
        console.error("Easebuzz initiation error (group booking):", err);
        await query("UPDATE pass_registrations SET status = 'rejected' WHERE transaction_id = ?", [txnid]);
        return jsonError("Could not start the payment. Please try again in a moment.", 502);
      }
    }

    // Only other_student reaches this point now — loyola_student and group_leader return above,
    // and open is rejected before this point (kept in the schema/DB only for historical rows).
    const amount = await getSettingNumber("pass_price_other_student", 500);

    const passId = randomUUID();
    const txnid = `LUMORAPASS${Date.now()}${randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`;

    await query(
      `INSERT INTO pass_registrations
         (id, tier, full_name, mobile_number, email, college_name, amount, transaction_id, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [passId, data.tier, data.full_name, data.mobile_number, data.email || null, data.college_name || null, amount, txnid]
    );

    try {
      const paymentUrl = await initiateEasebuzzPayment({
        txnid,
        amount,
        firstname: data.full_name,
        email: data.email || `${data.mobile_number}@lumora.local`,
        phone: data.mobile_number,
        productinfo: "LUMORA 2026 Live Show Student Pass",
        successUrl: `${origin}/payment-success?txnid=${encodeURIComponent(txnid)}`,
        failureUrl: `${origin}/payment-failure?txnid=${encodeURIComponent(txnid)}`,
      });
      return jsonOk({ pass_id: passId, payment_url: paymentUrl }, 201);
    } catch (err) {
      console.error("Easebuzz initiation error (pass):", err);
      await query("UPDATE pass_registrations SET status = 'rejected' WHERE id = ?", [passId]);
      return jsonError("Could not start the payment. Please try again in a moment.", 502);
    }
  } catch (err) {
    console.error("Pass registration error:", err);
    return jsonError("Server error while processing pass registration", 500);
  }
}
