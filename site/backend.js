/* RISE 2027 – connects the session page to the Netlify backend (/api).
   Provides the same small interface the page expects: user, db, downloads, desktop. */
(function () {
  var API = "/api";
  var ls = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  function rnd() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
    var a = new Uint8Array(32); crypto.getRandomValues(a);
    return Array.from(a, function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  }

  // Personal device key (?k=... moves it to another device); presenter key (?presenter=...)
  var qp = new URLSearchParams(location.search), sec = ls.get("rps-secret");
  if (qp.get("k") && qp.get("k").length >= 24) { sec = qp.get("k"); ls.set("rps-secret", sec); }
  if (qp.get("presenter")) ls.set("rps-pkey", qp.get("presenter"));
  if (qp.has("k") || qp.has("presenter")) history.replaceState(null, "", location.pathname + location.hash);
  if (!sec) { sec = rnd(); ls.set("rps-secret", sec); }
  var pkey = ls.get("rps-pkey") || "";

  function call(a, opt) {
    opt = opt || {};
    return fetch(API + "?a=" + a + (opt.q || ""), {
      method: opt.body ? "POST" : "GET",
      headers: { "x-rps-secret": sec, "x-rps-presenter": pkey, "content-type": "application/json" },
      body: opt.body ? JSON.stringify(opt.body) : undefined,
      cache: "no-store",
    }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  }

  var who = null;
  function whoami() {
    return who ? Promise.resolve(who) : call("whoami").then(function (w) {
      who = w;
      // After a presenter reset, drop this device's old answers (never the letter).
      var ep = ls.get("rps-epoch");
      if (ep !== w.epoch) {
        ls.set("rps-epoch", w.epoch);
        if (ep !== null) { try { localStorage.removeItem("rps-me"); } catch (e) {} location.reload(); return new Promise(function () {}); }
      }
      return w;
    });
  }

  // Live updates: poll one snapshot every 3 s and notify only when something changed.
  var subs = { responses: [], groups: [], session: [] }, last = {}, timer = null, failing = false;
  function snapOf(list) { return { docs: list.map(function (d) { return { id: d.id, data: function () { return d.data; } }; }) }; }
  function poll() {
    return call("snap").then(function (s) {
      failing = false;
      Object.keys(subs).forEach(function (c) {
        var list = s[c] || [], j = JSON.stringify(list);
        if (j === last[c]) return;
        last[c] = j;
        subs[c].forEach(function (p) { try { p[0](snapOf(list)); } catch (e) { console.error(e); } });
      });
    }).catch(function (e) {
      if (failing) return; failing = true;
      Object.keys(subs).forEach(function (c) { subs[c].forEach(function (p) { if (p[1]) p[1](e); }); });
    });
  }
  function start() {
    if (timer) return;
    timer = setInterval(function () { if (!document.hidden) poll(); }, 3000);
    setTimeout(poll, 0);
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && timer) poll(); });

  function doc(path) {
    return {
      id: path.split("/").pop(),
      get: function () {
        return call("get", { q: "&p=" + encodeURIComponent(path) }).then(function (r) {
          return { exists: r.exists, data: function () { return r.data; } };
        });
      },
      set: function (d, o) { return call("set", { body: { path: path, data: d, merge: !!(o && o.merge) } }).then(function () { setTimeout(poll, 200); }); },
      update: function (d) { return call("set", { body: { path: path, data: d, merge: true } }).then(function () { setTimeout(poll, 200); }); },
    };
  }
  var db = {
    doc: doc,
    collection: function (c) {
      return {
        onSnapshot: function (cb, err) {
          if (!subs[c]) subs[c] = [];
          subs[c].push([cb, err]);
          if (last[c]) cb(snapOf(JSON.parse(last[c])));
          start();
          return function () {};
        },
      };
    },
  };

  var user = {
    id: function () { return whoami().then(function (w) { return w.id; }); },
    canEdit: function () { return whoami().then(function (w) { return !!w.presenter; }); },
  };

  var downloads = {
    save: function (o) {
      var u = URL.createObjectURL(o.data), a = document.createElement("a");
      a.href = u; a.download = o.filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
      return Promise.resolve();
    },
  };

  // Install as an app (Chrome, Edge, Android) through the browser's own install prompt.
  var bip = null;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); bip = e; });
  function standalone() { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; }
  var desktop = {
    install: {
      state: function () { return Promise.resolve(standalone() ? "installed" : bip ? "available" : null); },
      request: function () { if (!bip) return Promise.resolve(); bip.prompt(); return bip.userChoice.then(function () { bip = null; }); },
      open: function () {},
    },
  };

  var api = { user: user, db: db, downloads: downloads, desktop: desktop };
  window.claude = { use: function (n) { return Promise.resolve(api[n] || null); } };
  window.RPS = {
    personalLink: function () { return location.origin + location.pathname + "?k=" + sec; },
    reset: function () { return call("reset", { body: {} }); },
    whoami: whoami,
  };

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("/sw.js").catch(function () {}); });
  }
})();
