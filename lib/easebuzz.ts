import crypto from "node:crypto";

// Easebuzz payment gateway integration. Hash formats and endpoints follow Easebuzz's
// Initiate Payment Link + Transaction Retrieve APIs (see EASEBUZZ_* env vars).

const EASEBUZZ_KEY = process.env.EASEBUZZ_KEY ?? "";
const EASEBUZZ_SALT = process.env.EASEBUZZ_SALT ?? "";
const EASEBUZZ_BASE_URL = process.env.EASEBUZZ_BASE_URL ?? "https://testpay.easebuzz.in";
const EASEBUZZ_PAYMENT_URL = process.env.EASEBUZZ_PAYMENT_URL ?? "https://testpay.easebuzz.in/pay";
const EASEBUZZ_DASHBOARD_URL = (process.env.EASEBUZZ_DASHBOARD_URL ?? "https://testdashboard.easebuzz.in").replace(
  /\/+$/,
  ""
);

function assertConfigured() {
  if (!EASEBUZZ_KEY || !EASEBUZZ_SALT) {
    throw new Error("Easebuzz is not configured: set EASEBUZZ_KEY and EASEBUZZ_SALT");
  }
}

function sha512(input: string): string {
  return crypto.createHash("sha512").update(input).digest("hex");
}

/** Easebuzz expects a bare 10-digit mobile number — strip country codes/symbols. */
function toEasebuzzPhone(phone: string): string {
  return phone.replace(/\D/g, "").slice(-10);
}

export interface InitiatePaymentInput {
  txnid: string;
  amount: number;
  firstname: string;
  email: string;
  phone: string;
  productinfo: string;
  successUrl: string;
  failureUrl: string;
}

/**
 * Calls Easebuzz's Initiate Payment Link API and returns the hosted checkout URL to redirect
 * the browser to. Throws on any failure — the caller is responsible for rolling back whatever
 * pending registration it created.
 */
export async function initiateEasebuzzPayment(input: InitiatePaymentInput): Promise<string> {
  assertConfigured();

  const amount = input.amount.toFixed(2);
  const email = input.email.trim().toLowerCase();
  const firstname = input.firstname.trim();
  const productinfo = input.productinfo.trim();
  const phone = toEasebuzzPhone(input.phone);

  // Hash sequence: key|txnid|amount|productinfo|firstname|email|udf1..udf10|salt.
  // All 10 UDF slots must be present in the hash even though only udf1-7 go in the form body.
  const udfs = Array(10).fill("");
  const hash = sha512(
    [EASEBUZZ_KEY, input.txnid, amount, productinfo, firstname, email, ...udfs, EASEBUZZ_SALT].join("|")
  );

  const formData = new URLSearchParams();
  formData.set("key", EASEBUZZ_KEY);
  formData.set("txnid", input.txnid);
  formData.set("amount", amount);
  formData.set("productinfo", productinfo);
  formData.set("firstname", firstname);
  formData.set("email", email);
  formData.set("phone", phone);
  formData.set("surl", input.successUrl);
  formData.set("furl", input.failureUrl);
  formData.set("hash", hash);
  for (let i = 1; i <= 7; i++) formData.set(`udf${i}`, "");

  const response = await fetch(`${EASEBUZZ_BASE_URL}/payment/initiateLink`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: formData.toString(),
  });

  const result = await response.json().catch(() => null);

  if (!result || result.status !== 1 || !result.data) {
    const reason = result?.error_desc || result?.data || "Easebuzz declined the payment request";
    throw new Error(typeof reason === "string" ? reason : "Easebuzz declined the payment request");
  }

  const accessKey = String(result.data);
  if (accessKey.startsWith("http")) return accessKey;
  if (accessKey.startsWith("/")) return `${EASEBUZZ_PAYMENT_URL}${accessKey}`;
  return `${EASEBUZZ_PAYMENT_URL}/${accessKey}`;
}

export interface EasebuzzTransaction {
  txnid: string;
  status: string;
  amount: string;
  easepayid: string;
  mode: string | null;
  bank_ref_num: string | null;
  email: string;
}

/**
 * Calls Easebuzz's Transaction Retrieve API to fetch the *actual* server-side status of a
 * transaction, rather than trusting whatever query params the browser was redirected back
 * with. This is what makes payment confirmation safe against a user manually visiting the
 * success URL without having paid.
 */
export async function retrieveEasebuzzTransaction(txnid: string): Promise<EasebuzzTransaction | null> {
  assertConfigured();

  const hash = sha512(`${EASEBUZZ_KEY}|${txnid}|${EASEBUZZ_SALT}`);
  const formData = new URLSearchParams({ key: EASEBUZZ_KEY, txnid, hash });

  const response = await fetch(`${EASEBUZZ_DASHBOARD_URL}/transaction/v2.1/retrieve`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: formData.toString(),
  });

  if (!response.ok) {
    throw new Error(`Easebuzz transaction lookup failed (HTTP ${response.status})`);
  }

  const result = await response.json();
  if (!result || (result.status !== 1 && result.status !== true)) return null;

  const tx = result.msg?.[0];
  if (!tx) return null;

  return {
    txnid: tx.txnid,
    status: tx.status,
    amount: tx.amount,
    easepayid: tx.easepayid,
    mode: tx.mode ?? null,
    bank_ref_num: tx.bank_ref_num ?? null,
    email: tx.email,
  };
}
