type Pair = { token: string; refreshToken: string };
type Seed = Pair & { storageKey: string };
type State = {
  box?: string;
  busy?: boolean;
  refresh?: boolean;
  saved?: boolean;
};
const enc = new TextEncoder();
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function expiration(pair: Pair) {
  if (
    !pair.refreshToken || typeof pair.refreshToken !== "string" ||
    !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(pair.token)
  ) throw Error("pair");
  const exp = JSON.parse(
    atob(pair.token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
  ).exp;
  if (!Number.isSafeInteger(exp) || exp < 1) throw Error("expiration");
  return exp as number;
}

export async function session(
  seed: Seed,
  base: string,
  role: string,
  request = fetch,
) {
  const raw = Uint8Array.from(atob(seed.storageKey), (c) => c.charCodeAt(0));
  if (raw.length !== 32 || !role || !base.startsWith("https://")) {
    throw Error("settings");
  }
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
  const slot = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", raw)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
  async function pack(pair: Pair) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = enc.encode(
      JSON.stringify({ token: pair.token, refreshToken: pair.refreshToken }),
    );
    const sealed = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      data,
    );
    return btoa(String.fromCharCode(...iv, ...new Uint8Array(sealed)));
  }
  async function unpack(box: string): Promise<Pair> {
    const bytes = Uint8Array.from(atob(box), (c) => c.charCodeAt(0));
    const data = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes.slice(0, 12) },
      key,
      bytes.slice(12),
    );
    return JSON.parse(new TextDecoder().decode(data));
  }
  const owner = crypto.randomUUID();
  async function rpc(box: string, exp: number, save: boolean): Promise<State> {
    const res = await request(base + "/rest/v1/rpc/vemontes_sms_session", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(1800),
      headers: {
        apikey: role,
        Authorization: "Bearer " + role,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        p_slot: slot,
        p_owner: owner,
        p_box: box,
        p_exp: exp,
        p_save: save,
      }),
    });
    if (!res.ok) {
      await res.body?.cancel();
      throw Error("storage");
    }
    return await res.json();
  }
  const initial = await pack(seed);
  for (let i = 0; i < 6; i++) {
    const state = await rpc(initial, expiration(seed), false);
    if (state.busy) {
      await pause(170 + i * 70);
      continue;
    }
    if (!state.box) throw Error("missing state");
    const pair = await unpack(state.box);
    const exp = expiration(pair);
    if (!state.refresh) {
      return exp * 1000 > Date.now() + 3000 ? pair.token : null;
    }
    // SMSGate consumes the refresh token. Never retry the exchange on an ambiguous response.
    const res = await request(
      "https://api.sms-gate.app/3rdparty/v1/auth/token/refresh",
      {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(3500),
        headers: { Authorization: "Bearer " + pair.refreshToken },
      },
    );
    if (!res.ok) {
      await res.body?.cancel();
      throw Error("refresh");
    }
    const next = await res.json();
    const fresh = {
      token: next.access_token,
      refreshToken: next.refresh_token,
    };
    const until = expiration(fresh);
    if (until * 1000 <= Date.now() + 3000) throw Error("expired");
    const box = await pack(fresh);
    for (let j = 0; j < 4; j++) {
      try {
        if ((await rpc(box, until, true)).saved) return fresh.token;
        return null;
      } catch {
        await pause(100 * (j + 1));
      }
    }
    throw Error("save");
  }
  return null;
}
