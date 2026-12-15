import { Webhook } from "npm:standardwebhooks@1.0.0";
import forge from "npm:node-forge@1.4.0";

const endpoint = "https://api.sms-gate.app/3rdparty/v1/messages";
const encoder = new TextEncoder();
const maxBytes = 64 * 1024;
const base64 = (v: Uint8Array) => btoa(String.fromCharCode(...v));

type Gateway = {
  id: string;
  publicKey: string;
  keyVersion: number;
  token: string;
  refreshToken?: string;
  storageKey?: string;
  simNumber?: number;
};
type AuthEvent = {
  user?: { phone?: unknown; phone_change?: unknown };
  sms?: { otp?: unknown };
};
type Transport = (url: string, init: RequestInit) => Promise<Response>;

function configure(secret?: string, device?: string) {
  if (!secret || !device || !/^v1,whsec_[A-Za-z0-9+/]+=*$/.test(secret)) return null;
  try {
    const gw: Gateway = JSON.parse(device);
    if (typeof gw.id !== "string" || !/^[\w-]{1,128}$/.test(gw.id) ||
        typeof gw.token !== "string" || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(gw.token) ||
        !Number.isSafeInteger(gw.keyVersion) || gw.keyVersion < 1 ||
        typeof gw.publicKey !== "string" || !/^[A-Za-z0-9+/]{300,512}={0,2}$/.test(gw.publicKey) ||
        (gw.simNumber !== undefined && ![1, 2, 3].includes(gw.simNumber))) return null;

    // Only used to hide an expired integration. SMSGate authenticates the JWT itself.
    const claims = JSON.parse(atob(gw.token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (!Number.isSafeInteger(claims.exp)) return null;
    const key = forge.pki.publicKeyFromPem("-----BEGIN PUBLIC KEY-----\n" + gw.publicKey + "\n-----END PUBLIC KEY-----");
    if (key.n.bitLength() !== 2048) return null;
    return { gw, key, expires: claims.exp * 1000, hook: new Webhook(secret.slice(3)) };
  } catch {
    return null;
  }
}

// SMSGate device-paired format. Android Keystore uses SHA-256 for OAEP but SHA-1 for MGF1.
// Each field has an independent key and IV. The pinned public key never comes from a request.
async function seal(value: string, cfg: NonNullable<ReturnType<typeof configure>>) {
  const rawKey = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, ["encrypt"]);
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv, tagLength: 128 }, key, encoder.encode(value));
  const wrapped = cfg.key.encrypt(String.fromCharCode(...rawKey), "RSA-OAEP", {
    md: forge.md.sha256.create(),
    mgf1: { md: forge.md.sha1.create() },
    seed: String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))),
  });
  return ["", "rsa-oaep-aes-256-gcm", "v=1", "k=" + cfg.gw.keyVersion,
    btoa(wrapped), base64(iv), base64(new Uint8Array(ciphertext))].join("$");
}

function reject(status: number) {
  return Response.json({ error: { http_code: status, message: "SMS unavailable" } }, { status });
}

async function readBody(req: Request) {
  const reader = req.body?.getReader();
  if (!reader || Number(req.headers.get("content-length")) > maxBytes) return null;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let body = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) return body + decoder.decode();
    bytes += value.length;
    if (bytes > maxBytes) {
      await reader.cancel();
      return null;
    }
    body += decoder.decode(value, { stream: true });
  }
}

export function createHandler(secret?: string, device?: string, send: Transport = fetch, resolve?: (seed: {token:string;refreshToken:string;storageKey:string}) => Promise<string|null>) {
  const cfg = configure(secret, device);
  async function current() {
    if (!cfg) return null;
    const {token, refreshToken, storageKey} = cfg.gw;
    if (!refreshToken && !storageKey) return cfg.expires>Date.now() ? token : null;
    if (!refreshToken || !storageKey || !resolve) return null;
    try { return await resolve({token,refreshToken,storageKey}); }
    catch { console.warn("SMS session unavailable"); return null; }
  }
  return async (req: Request): Promise<Response> => {

    if (req.method === "GET" && new URL(req.url).pathname.endsWith("/status")) {
      return Response.json({ available: !!(await current()) }, {
        headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" },
      });
    }
    if (req.method !== "POST") return reject(405);
    if (!cfg || (!cfg.gw.refreshToken && cfg.expires <= Date.now())) return reject(503);
    const id = req.headers.get("webhook-id");
    if (!id || id.length > 200 || !req.headers.get("webhook-signature")) return reject(401);
    let event: AuthEvent;
    try {
      const body = await readBody(req);
      if (body === null) return reject(413);
      event = cfg.hook.verify(body, Object.fromEntries(req.headers)) as AuthEvent;
    } catch {
      return reject(401);
    }

    const phone = event?.user?.phone;
    const otp = event?.sms?.otp;
    if (event?.user?.phone_change || typeof phone !== "string" || !/^\+?993\d{8}$/.test(phone) ||
        typeof otp !== "string" || !/^\d{6}$/.test(otp)) return reject(400);
    try {
      const token = await current();
      if (!token) return reject(503);
      const [recipient, text, digest] = await Promise.all([
        seal("+" + phone.replace(/^\+/, ""), cfg),
        seal("VEMONTES: " + otp + ". Do not share this code.", cfg),
        crypto.subtle.digest("SHA-256", encoder.encode(id)),
      ]);
      // The same signed delivery uses the same message ID on transport retries.
      const messageId = Array.from(new Uint8Array(digest).slice(0, 16), b => b.toString(16).padStart(2, "0")).join("");
      const response = await send(endpoint, {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(3500),
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({
          id: messageId, deviceId: cfg.gw.id, simNumber: cfg.gw.simNumber,
          textMessage: { text }, phoneNumbers: [recipient], isEncrypted: true, ttl: 120,
        }),
      });
      await response.body?.cancel();
      if (!response.ok) return reject(502);
      return Response.json({});
    } catch {
      // No payload, OTP, recipient or provider error in logs or in the public response.
      return reject(502);
    }
  };
}
