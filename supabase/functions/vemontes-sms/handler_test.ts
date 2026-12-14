import { strict as assert } from "node:assert";
import { Webhook } from "npm:standardwebhooks@1.0.0";
import forge from "npm:node-forge@1.4.0";
import { createHandler } from "./handler.ts";

const keys = forge.pki.rsa.generateKeyPair(2048);
const secret = "v1,whsec_" + btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
const signer = new Webhook(secret.slice(3));
const jwt = (exp: number) => "test." + btoa(JSON.stringify({ exp })).replace(/=+$/, "") + ".stub";
const gateway = {
  id: "test-device", simNumber: 2, keyVersion: 7,
  publicKey: forge.pki.publicKeyToPem(keys.publicKey).split("\r\n").slice(1, -2).join(""),
  token: jwt(Math.floor(Date.now() / 1000) + 600),
};
const url = "https://example.invalid/vemontes-sms";
const config = JSON.stringify(gateway);
const payload = { user: { phone: "99365000000" }, sms: { otp: "001234" } };

function request(data: unknown = payload, ageSeconds = 0) {
  const body = JSON.stringify(data);
  const stamp = new Date(Date.now() - ageSeconds * 1000);
  return new Request(url, {
    method: "POST", body,
    headers: {
      "webhook-id": "test-id",
      "webhook-timestamp": String(Math.floor(stamp.getTime() / 1000)),
      "webhook-signature": signer.sign("test-id", stamp, body),
    },
  });
}

async function unseal(value: string) {
  const parts = value.split("$");
  assert.deepEqual(parts.slice(0, 4), ["", "rsa-oaep-aes-256-gcm", "v=1", "k=7"]);
  const raw = keys.privateKey.decrypt(atob(parts[4]), "RSA-OAEP", {
    md: forge.md.sha256.create(), mgf1: { md: forge.md.sha1.create() },
  });
  const bytes = (s: string) => Uint8Array.from(s, (c: string) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", bytes(raw), "AES-GCM", false, ["decrypt"]);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(atob(parts[5])) }, key, bytes(atob(parts[6])));
  return new TextDecoder().decode(plain);
}

Deno.test("disabled, malformed or expired configuration stays closed", async () => {
  for (const device of [undefined, "?", JSON.stringify({ ...gateway, token: jwt(1) }), JSON.stringify({ ...gateway, simNumber: 5 })]) {
    const handler = createHandler(secret, device);
    assert.deepEqual(await (await handler(new Request(url + "/status"))).json(), { available: false });
    assert.equal((await handler(request())).status, 503);
  }
  assert.equal((await createHandler(undefined, config)(request())).status, 503);
});

Deno.test("only signed, current and well-formed events can reach the gateway", async () => {
  let calls = 0;
  const handler = createHandler(secret, config, async () => { calls++; return new Response(); });
  assert.deepEqual(await (await handler(new Request(url + "/status"))).json(), { available: true });
  const unsigned = request();
  unsigned.headers.delete("webhook-signature");
  const tampered = request();
  tampered.headers.set("webhook-id", "different");
  for (const input of [unsigned, tampered, request(payload, 360), request(payload, -360)]) {
    assert.equal((await handler(input)).status, 401);
  }
  for (const data of [null, {}, { ...payload, user: { phone: "+99865000000" } },
    { ...payload, sms: { otp: "12345!" } }, { ...payload, user: { phone: ["99365000000"] } },
    { ...payload, user: { ...payload.user, phone_change: "99365000001" } }]) {
    assert.equal((await handler(request(data))).status, 400);
  }
  assert.equal((await handler(request({ ...payload, padding: "x".repeat(65536) }))).status, 413);
  assert.equal(calls, 0);
});

Deno.test("device can decrypt a single recipient and the original zero-padded code", async () => {
  const sent: RequestInit[] = [];
  const handler = createHandler(secret, config, async (endpoint, init) => {
    assert.equal(endpoint, "https://api.sms-gate.app/3rdparty/v1/messages");
    sent.push(init);
    return new Response("ignored", { status: 202 });
  });
  const req = request({ ...payload, user: { phone: "+99365000000", user_metadata: { phone: "untrusted" } } });
  assert.deepEqual(await (await handler(req.clone())).json(), {});
  await handler(req);
  assert.equal(sent.length, 2);
  const [first, retry] = sent.map(init => JSON.parse(String(init.body)));
  assert.equal(first.id, retry.id);
  assert.notEqual(first.textMessage.text, retry.textMessage.text);
  assert.equal(first.deviceId, gateway.id);
  assert.equal(first.simNumber, 2);
  assert.equal(first.isEncrypted, true);
  assert.equal(first.ttl, 120);
  assert.equal(first.phoneNumbers.length, 1);
  assert.equal(await unseal(first.phoneNumbers[0]), "+99365000000");
  assert.equal(await unseal(first.textMessage.text), "VEMONTES: 001234. Do not share this code.");
  assert.equal(new Headers(sent[0].headers).get("authorization"), "Bearer " + gateway.token);
  assert.equal(sent[0].redirect, "error");
});

Deno.test("provider rejections and timeouts do not expose private data", async () => {
  for (const send of [async () => new Response("secret error", { status: 429 }), async () => { throw Error("secret error"); }]) {
    const res = await createHandler(secret, config, send)(request());
    assert.equal(res.status, 502);
    assert.deepEqual(await res.json(), { error: { http_code: 502, message: "SMS unavailable" } });
  }
});
