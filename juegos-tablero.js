/* =====================================================================
   JUEGOS · tablero por turnos (un móvil o dos)
   ===================================================================== */
(() => {
  const J = window.JUEGOS;
  if (!J) return;
  const P = J.P;
  const esc = window.JP.esc;

  /* ------------------------------------------------------------------
     Armazón común
     ------------------------------------------------------------------ */
  function board(def) {
    return {
      id: def.id, name: def.name, emoji: def.emoji, desc: def.desc,
      kind: "turnos", online: true,
      onlineNote: def.onlineNote || "Con un móvil jugáis los dos mirando la misma pantalla. Con dos móviles cada uno juega desde el suyo y la partida se guarda si la dejáis a medias.",
      start(api) {
        api.def = def;
        settled = false;
        const fresh = () => { api.st = def.init(); if (api.mode === "online") api.pushState(api.st); };
        if (api.mode === "online") {
          const ex = api.readState();
          if (ex && ex.st && !ex.st.over && Date.now() - (ex.at || 0) < 12 * 3600e3) api.st = ex.st;
          else fresh();
        } else fresh();
        api.paint = () => paint(api);
        api.paint();
      },
      onData(api) {
        const ex = api.readState();
        if (!ex || !ex.st) return;
        if (JSON.stringify(ex.st) === JSON.stringify(api.st)) return;
        api.st = ex.st;
        api.paint();
        if (api.st.over) settle(api, true);
      }
    };
  }

  const mine = api => api.mode !== "online" || api.st.t === api.me;

  function turnLine(api) {
    const st = api.st, p = P[st.t];
    let txt;
    if (api.mode === "online") txt = st.t === api.me ? "Te toca" : `Le toca a ${p.name}`;
    else txt = `Le toca a ${p.name}`;
    return `<div class="gminfo"><span class="gmdot" style="background:${p.color}"></span><span style="color:${p.color}">${esc(txt)}</span></div>`;
  }

  function paint(api) {
    const st = api.st;
    api.host.innerHTML = turnLine(api) + api.def.view(api, st) +
      (api.def.foot ? api.def.foot(api, st) : "");
    api.def.bind(api);
    if (st.sc) api.setScore(st.sc.A, st.sc.V);
    if (st.over) settle(api);
  }

  let settled = false;
  function settle(api) {
    if (settled) return; settled = true;
    const st = api.st;
    api.finish(st.w || "-", st.detail || "");
    if (api.mode === "online") api.clearState();
  }

  function commit(api) {
    settled = false;
    if (api.mode === "online") api.pushState(api.st);
    api.paint();
  }

  const swap = t => (t === "A" ? "V" : "A");

  /* ------------------------------------------------------------------ */
  /* 4 en raya                                                           */
  /* ------------------------------------------------------------------ */
  const C = 7, F = 6;
  J.register(board({
    id: "conecta4", name: "4 en raya", emoji: "🔴", desc: "El clásico. Cuatro fichas en línea y se acabó.",
    init: () => ({ b: Array(C * F).fill(0), t: Math.random() < .5 ? "A" : "V" }),
    view(api, st) {
      return `<div class="gmgrid" style="grid-template-columns:repeat(${C},1fr);max-width:340px">` +
        st.b.map((v, i) => `<button class="gmcell" data-i="${i}" style="border-radius:50%;background:${v ? P[v].color : "#fff"}"></button>`).join("") +
        `</div>`;
    },
    bind(api) {
      api.host.querySelectorAll(".gmcell").forEach(el => el.addEventListener("click", () => {
        if (!mine(api) || api.st.over) return;
        const col = (+el.dataset.i) % C;
        const st = api.st;
        let row = -1;
        for (let r = F - 1; r >= 0; r--) if (!st.b[r * C + col]) { row = r; break; }
        if (row < 0) return;
        st.b[row * C + col] = st.t;
        if (four(st.b, row, col, st.t)) { st.over = 1; st.w = st.t; st.detail = "Cuatro en raya"; }
        else if (st.b.every(Boolean)) { st.over = 1; st.w = "-"; st.detail = "Tablero lleno"; }
        else st.t = swap(st.t);
        commit(api);
      }));
    }
  }));
  function four(b, r, c, p) {
    const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    return dirs.some(([dr, dc]) => {
      let n = 1;
      for (const s of [1, -1]) {
        let rr = r + dr * s, cc = c + dc * s;
        while (rr >= 0 && rr < F && cc >= 0 && cc < C && b[rr * C + cc] === p) { n++; rr += dr * s; cc += dc * s; }
      }
      return n >= 4;
    });
  }

  /* ------------------------------------------------------------------ */
  /* Tres en raya                                                        */
  /* ------------------------------------------------------------------ */
  J.register(board({
    id: "tresenraya", name: "Tres en raya", emoji: "❌", desc: "Treinta segundos por partida. Para una cola.",
    init: () => ({ b: Array(9).fill(0), t: Math.random() < .5 ? "A" : "V" }),
    view(api, st) {
      return `<div class="gmgrid" style="grid-template-columns:repeat(3,1fr);max-width:280px">` +
        st.b.map((v, i) => `<button class="gmcell" data-i="${i}" style="font-size:2rem;color:${v ? P[v].color : "#000"}">${v ? (v === "A" ? "✕" : "◯") : ""}</button>`).join("") +
        `</div>`;
    },
    bind(api) {
      api.host.querySelectorAll(".gmcell").forEach(el => el.addEventListener("click", () => {
        const st = api.st, i = +el.dataset.i;
        if (!mine(api) || st.over || st.b[i]) return;
        st.b[i] = st.t;
        const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
        if (L.some(l => l.every(k => st.b[k] === st.t))) { st.over = 1; st.w = st.t; st.detail = "Tres en raya"; }
        else if (st.b.every(Boolean)) { st.over = 1; st.w = "-"; st.detail = "Tablas"; }
        else st.t = swap(st.t);
        commit(api);
      }));
    }
  }));

  /* ------------------------------------------------------------------ */
  /* Timbiriche                                                          */
  /* ------------------------------------------------------------------ */
  const N = 5;                       // puntos por lado → 4x4 cuadrados
  J.register(board({
    id: "timbiriche", name: "Timbiriche", emoji: "⬜", desc: "Une puntos. El que cierra un cuadrado se lo queda y repite.",
    init: () => ({
      h: Array(N * (N - 1)).fill(0),   // líneas horizontales: fila N, col N-1
      v: Array((N - 1) * N).fill(0),   // líneas verticales: fila N-1, col N
      q: Array((N - 1) * (N - 1)).fill(0),
      sc: { A: 0, V: 0 },
      t: Math.random() < .5 ? "A" : "V"
    }),
    view(api, st) {
      const G = 2 * N - 1;
      let out = `<div class="gmgrid" style="grid-template-columns:repeat(${G},1fr);gap:0;max-width:330px">`;
      for (let r = 0; r < G; r++) for (let c = 0; c < G; c++) {
        const pr = r % 2 === 0, pc = c % 2 === 0;
        if (pr && pc) out += `<div style="aspect-ratio:1;display:grid;place-items:center"><span style="width:7px;height:7px;border-radius:50%;background:#20242a;display:block"></span></div>`;
        else if (pr && !pc) { const i = (r / 2) * (N - 1) + (c - 1) / 2; const v = st.h[i]; out += `<button class="gmcell" data-t="h" data-i="${i}" style="aspect-ratio:1;border:0;background:transparent;padding:0"><span style="display:block;width:100%;height:5px;border-radius:3px;background:${v ? P[v].color : "rgba(0,0,0,.09)"}"></span></button>`; }
        else if (!pr && pc) { const i = ((r - 1) / 2) * N + c / 2; const v = st.v[i]; out += `<button class="gmcell" data-t="v" data-i="${i}" style="aspect-ratio:1;border:0;background:transparent;padding:0"><span style="display:block;height:100%;width:5px;margin:auto;border-radius:3px;background:${v ? P[v].color : "rgba(0,0,0,.09)"}"></span></button>`; }
        else { const i = ((r - 1) / 2) * (N - 1) + (c - 1) / 2; const v = st.q[i]; out += `<div style="aspect-ratio:1;display:grid;place-items:center;background:${v ? P[v].soft : "transparent"};font-weight:900;color:${v ? P[v].color : "transparent"}">${v ? (v === "A" ? "Á" : "V") : ""}</div>`; }
      }
      return out + `</div>`;
    },
    foot(api, st) { return `<div class="gminfo" style="margin-top:14px"><span style="color:${P.A.color}">${P.A.name} ${st.sc.A}</span> · <span style="color:${P.V.color}">${P.V.name} ${st.sc.V}</span></div>`; },
    bind(api) {
      api.host.querySelectorAll(".gmcell").forEach(el => el.addEventListener("click", () => {
        const st = api.st, t = el.dataset.t, i = +el.dataset.i;
        if (!mine(api) || st.over || st[t][i]) return;
        st[t][i] = st.t;
        let got = 0;
        for (let qr = 0; qr < N - 1; qr++) for (let qc = 0; qc < N - 1; qc++) {
          const qi = qr * (N - 1) + qc;
          if (st.q[qi]) continue;
          const top = st.h[qr * (N - 1) + qc], bot = st.h[(qr + 1) * (N - 1) + qc];
          const lef = st.v[qr * N + qc], rig = st.v[qr * N + qc + 1];
          if (top && bot && lef && rig) { st.q[qi] = st.t; st.sc[st.t]++; got++; }
        }
        if (st.q.every(Boolean)) {
          st.over = 1;
          st.w = st.sc.A > st.sc.V ? "A" : st.sc.V > st.sc.A ? "V" : "-";
          st.detail = `${st.sc.A} – ${st.sc.V}`;
        } else if (!got) st.t = swap(st.t);
        commit(api);
      }));
    }
  }));

  /* ------------------------------------------------------------------ */
  /* Reversi                                                             */
  /* ------------------------------------------------------------------ */
  const B = 8;
  const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const flips = (b, r, c, p) => {
    if (b[r * B + c]) return [];
    const foe = swap(p); const out = [];
    DIRS.forEach(([dr, dc]) => {
      const line = [];
      let rr = r + dr, cc = c + dc;
      while (rr >= 0 && rr < B && cc >= 0 && cc < B && b[rr * B + cc] === foe) { line.push(rr * B + cc); rr += dr; cc += dc; }
      if (line.length && rr >= 0 && rr < B && cc >= 0 && cc < B && b[rr * B + cc] === p) out.push(...line);
    });
    return out;
  };
  const anyMove = (b, p) => { for (let i = 0; i < B * B; i++) if (flips(b, Math.floor(i / B), i % B, p).length) return true; return false; };

  J.register(board({
    id: "reversi", name: "Reversi", emoji: "⚫", desc: "Encierra las fichas del otro y cámbialas de color. Gana quien tenga más al final.",
    init() {
      const b = Array(B * B).fill(0);
      b[27] = "V"; b[28] = "A"; b[35] = "A"; b[36] = "V";
      return { b, t: "A", sc: { A: 2, V: 2 } };
    },
    view(api, st) {
      return `<div class="gmgrid" style="grid-template-columns:repeat(${B},1fr);gap:3px;max-width:340px">` +
        st.b.map((v, i) => {
          const ok = !st.over && mine(api) && flips(st.b, Math.floor(i / B), i % B, st.t).length;
          return `<button class="gmcell" data-i="${i}" style="background:${ok ? "#eef6f1" : "#f7f4ef"};border-color:#dcd6cc">${v ? `<span style="width:76%;height:76%;border-radius:50%;background:${P[v].color};display:block"></span>` : ""}</button>`;
        }).join("") + `</div>`;
    },
    foot(api, st) { return `<div class="gminfo" style="margin-top:14px"><span style="color:${P.A.color}">${P.A.name} ${st.sc.A}</span> · <span style="color:${P.V.color}">${P.V.name} ${st.sc.V}</span></div>`; },
    bind(api) {
      api.host.querySelectorAll(".gmcell").forEach(el => el.addEventListener("click", () => {
        const st = api.st, i = +el.dataset.i;
        if (!mine(api) || st.over) return;
        const f = flips(st.b, Math.floor(i / B), i % B, st.t);
        if (!f.length) return;
        st.b[i] = st.t; f.forEach(k => st.b[k] = st.t);
        st.sc = { A: st.b.filter(x => x === "A").length, V: st.b.filter(x => x === "V").length };
        const nxt = swap(st.t);
        if (anyMove(st.b, nxt)) st.t = nxt;
        else if (!anyMove(st.b, st.t)) {
          st.over = 1;
          st.w = st.sc.A > st.sc.V ? "A" : st.sc.V > st.sc.A ? "V" : "-";
          st.detail = `${st.sc.A} – ${st.sc.V}`;
        }
        commit(api);
      }));
    }
  }));

  /* ------------------------------------------------------------------ */
  /* Memoria                                                             */
  /* ------------------------------------------------------------------ */
  const ICONS = ["⛩️", "🍜", "🗻", "🦌", "🚅", "🍣", "🏯", "🧧", "🎎", "🍵"];
  J.register(board({
    id: "memoria", name: "Memoria", emoji: "🧠", desc: "Parejas. Si aciertas repites turno. Pica mucho más de lo que parece.",
    init() {
      const cards = [...ICONS, ...ICONS].map((e, i) => ({ e, i })).sort(() => Math.random() - .5).map(c => c.e);
      return { c: cards, up: [], done: Array(20).fill(0), sc: { A: 0, V: 0 }, t: Math.random() < .5 ? "A" : "V" };
    },
    view(api, st) {
      return `<div class="gmgrid" style="grid-template-columns:repeat(4,1fr);max-width:310px">` +
        st.c.map((e, i) => {
          const shown = st.done[i] || st.up.includes(i);
          const owner = st.done[i];
          return `<button class="gmcell" data-i="${i}" style="font-size:1.5rem;background:${owner ? P[owner].soft : shown ? "#fff" : "#efe9e1"};border-color:${owner ? P[owner].color : "var(--line)"}">${shown ? e : ""}</button>`;
        }).join("") + `</div>`;
    },
    foot(api, st) { return `<div class="gminfo" style="margin-top:14px"><span style="color:${P.A.color}">${P.A.name} ${st.sc.A}</span> · <span style="color:${P.V.color}">${P.V.name} ${st.sc.V}</span></div>`; },
    bind(api) {
      api.host.querySelectorAll(".gmcell").forEach(el => el.addEventListener("click", () => {
        const st = api.st, i = +el.dataset.i;
        if (!mine(api) || st.over || st.done[i] || st.up.includes(i) || st.up.length >= 2) return;
        st.up.push(i);
        api.paint();
        if (st.up.length === 2) {
          const [a, b] = st.up;
          const hit = st.c[a] === st.c[b];
          setTimeout(() => {
            if (hit) { st.done[a] = st.t; st.done[b] = st.t; st.sc[st.t]++; }
            st.up = [];
            if (st.done.every(Boolean)) {
              st.over = 1;
              st.w = st.sc.A > st.sc.V ? "A" : st.sc.V > st.sc.A ? "V" : "-";
              st.detail = `${st.sc.A} – ${st.sc.V} parejas`;
            } else if (!hit) st.t = swap(st.t);
            commit(api);
          }, hit ? 420 : 820);
        } else if (api.mode === "online") api.pushState(st);
      }));
    }
  }));
})();
