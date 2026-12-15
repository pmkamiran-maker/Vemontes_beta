import { strict as assert } from "node:assert";
import { session } from "./session.ts";
const jwt = (seconds: number) =>
  "demo." +
  btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + seconds }))
    .replace(/=/g, "") +
  ".x";
const seed = {
  token: jwt(-10),
  refreshToken: "initial-refresh",
  storageKey: btoa("k".repeat(32)),
};
Deno.test("Concurrent expired sessions rotate once and recover from a lost save acknowledgement", async () => {
  let box = "", owner = "", exchanges = 0, saves = 0, ready = false;
  const next = jwt(600);
  const mock = async (url: string | URL | Request, init?: RequestInit) => {
    if (String(url).endsWith("/auth/token/refresh")) {
      assert.equal(
        new Headers(init?.headers).get("Authorization"),
        "Bearer " + seed.refreshToken,
      );
      exchanges++;
      return Response.json({
        access_token: next,
        refresh_token: "next-refresh",
      });
    }
    const p = JSON.parse(String(init?.body));
    assert.ok(
      !String(init?.body).includes("refresh") &&
        !String(init?.body).includes(next),
    );
    if (p.p_save) {
      assert.equal(owner, p.p_owner);
      box = p.p_box;
      ready = true;
      if (++saves === 1) throw Error("lost response");
      return Response.json({ saved: true });
    }
    if (ready) return Response.json({ box });
    if (owner) return Response.json({ busy: true });
    owner = p.p_owner;
    return Response.json({ box: p.p_box, refresh: true });
  };
  const run = () => session(seed, "https://example.test", "mock", mock);
  assert.deepEqual(await Promise.all([run(), run(), run()]), [
    next,
    next,
    next,
  ]);
  assert.equal(await run(), next);
  assert.equal(exchanges, 1);
  assert.equal(saves, 2);
});
Deno.test("Corrupt state and rejected renewals fail closed", async () => {
  await assert.rejects(() =>
    session(
      seed,
      "https://example.test",
      "mock",
      async () => Response.json({ box: "broken" }),
    )
  );
  await assert.rejects(
    () =>
      session(seed, "https://example.test", "mock", async (url, init) => {
        if (String(url).endsWith("/refresh")) {
          return new Response(null, { status: 401 });
        }
        return Response.json({
          box: JSON.parse(String(init?.body)).p_box,
          refresh: true,
        });
      }),
    /refresh/,
  );
});
