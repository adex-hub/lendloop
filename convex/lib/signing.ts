// Signatures for the calls between Convex and n8n. Both sides know one secret
// and never send it: they send an HMAC, which only someone with the secret can
// make. n8n does the same steps in its workflows.

const MAX_AGE_MS = 5 * 60 * 1000;

const TIMESTAMP_HEADER = "x-lendloop-timestamp";
const SIGNATURE_HEADER = "x-lendloop-signature";

// Part of what is signed, so a signature made for one call is useless for the
// others.
type Purpose = "loan-event" | "overdue-loans" | "reminder-result";

const encoder = new TextEncoder();

async function importKey(secret: string): Promise<CryptoKey> {
  return await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function signedText(purpose: Purpose, timestamp: string, body: string) {
  return encoder.encode(`${purpose}.${timestamp}.${body}`);
}

function toHex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[0-9a-f]{64}$/.test(hex)) return null;
  return Uint8Array.from({ length: 32 }, (_, i) =>
    parseInt(hex.slice(i * 2, i * 2 + 2), 16),
  );
}

export async function signatureHeaders(
  secret: string,
  purpose: Purpose,
  body: string,
): Promise<Record<string, string>> {
  const timestamp = String(Date.now());
  const signature = await crypto.subtle.sign(
    "HMAC",
    await importKey(secret),
    signedText(purpose, timestamp, body),
  );
  return {
    [TIMESTAMP_HEADER]: timestamp,
    [SIGNATURE_HEADER]: toHex(signature),
  };
}

export async function hasValidSignature(
  secret: string,
  purpose: Purpose,
  headers: Headers,
  body: string,
): Promise<boolean> {
  const timestamp = headers.get(TIMESTAMP_HEADER) ?? "";
  const signature = fromHex(headers.get(SIGNATURE_HEADER) ?? "");
  if (!/^\d+$/.test(timestamp) || signature === null) return false;
  // An old call that someone recorded cannot be sent again later.
  if (Math.abs(Date.now() - Number(timestamp)) > MAX_AGE_MS) return false;
  // `verify` compares in constant time; `===` could leak the answer slowly.
  return await crypto.subtle.verify(
    "HMAC",
    await importKey(secret),
    signature,
    signedText(purpose, timestamp, body),
  );
}
