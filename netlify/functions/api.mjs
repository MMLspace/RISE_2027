// RISE 2027 live-session backend: a tiny document store on Netlify Blobs.
// Collections: responses/{id}  groups/{gid}  session/live  letters/{id} (private)
import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";

const MAX = 60 * 1024; // largest document accepted, in bytes
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
const idFor = (secret) => "u" + crypto.createHash("sha256").update(secret).digest("hex").slice(0, 20);
const SAFE = /^[A-Za-z0-9_-]{1,40}$/;

export default async (req) => {
  const url = new URL(req.url);
  const action = url.searchParams.get("a");
  const store = getStore({ name: "rise2027", consistency: "strong" });

  const secret = req.headers.get("x-rps-secret") || "";
  if (secret.length < 24) return json({ error: "missing device key" }, 401);
  const me = idFor(secret);
  const key = process.env.PRESENTER_KEY || "";
  const presenter = !!key && req.headers.get("x-rps-presenter") === key;

  // Map a client path to a storage key, checking who may read or write it.
  const route = (path, write) => {
    const p = String(path || "").split("/");
    if (p[0] === "responses" && p.length === 2 && SAFE.test(p[1]))
      return write && p[1] !== me ? null : "responses/" + p[1];
    if (p[0] === "groups" && p.length === 2 && SAFE.test(p[1])) return "groups/" + p[1];
    if (p[0] === "session" && p[1] === "live" && p.length === 2)
      return write && !presenter ? null : "session/live";
    if (p[0] === "data" && p[1] === "users" && p[2] === me && p[3] === "letter" && p.length === 4)
      return "letters/" + me; // only the writer can ever read their letter
    return null;
  };

  try {
    if (action === "whoami") return json({ id: me, presenter, epoch: (await store.get("meta/epoch")) || "0" });

    if (action === "snap") {
      const out = {};
      for (const c of ["responses", "groups", "session"]) {
        const { blobs } = await store.list({ prefix: c + "/" });
        out[c] = (
          await Promise.all(
            blobs.map(async (b) => ({ id: b.key.slice(c.length + 1), data: await store.get(b.key, { type: "json" }) }))
          )
        ).filter((d) => d.data);
      }
      return json(out);
    }

    if (action === "get") {
      const k = route(url.searchParams.get("p"), false);
      if (!k) return json({ error: "not allowed" }, 403);
      const data = await store.get(k, { type: "json" });
      return json({ exists: !!data, data: data || null });
    }

    if (action === "set" && req.method === "POST") {
      const raw = await req.text();
      if (raw.length > MAX) return json({ error: "too large" }, 413);
      const { path, data, merge } = JSON.parse(raw);
      const k = route(path, true);
      if (!k) return json({ error: "not allowed" }, 403);
      if (!data || typeof data !== "object" || Array.isArray(data)) return json({ error: "bad data" }, 400);
      let next = data;
      if (merge) next = { ...((await store.get(k, { type: "json" })) || {}), ...data };
      await store.setJSON(k, next);
      return json({ ok: true });
    }

    // Presenter only: clear answers, groups and the timer before the real session.
    // Sealed letters are never touched.
    if (action === "reset" && req.method === "POST") {
      if (!presenter) return json({ error: "presenter only" }, 403);
      let n = 0;
      for (const c of ["responses", "groups", "session"]) {
        const { blobs } = await store.list({ prefix: c + "/" });
        for (const b of blobs) { await store.delete(b.key); n++; }
      }
      await store.set("meta/epoch", String(Date.now()));
      return json({ ok: true, cleared: n });
    }

    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: "server error" }, 500);
  }
};

export const config = { path: "/api" };
