/* =====================================================================
   DUELO DE GEMAS · juego de desarrollo para dos, por turnos
   Un móvil o dos. Reglas completas + tutorial guiado.
   ===================================================================== */
(() => {
  const J = window.JUEGOS;
  if (!J) return;
  const P = J.P;
  const esc = window.JP.esc;
  const swap = t => (t === "A" ? "V" : "A");

  /* ------------------------------------------------------------------
     Gemas
     ------------------------------------------------------------------ */
  const COLS = ["d", "s", "e", "r", "o"];                 // los cinco colores
  const GEM = {
    d: { name: "Diamante", css: "#f2f0ea", ink: "#5c5750", ring: "#cfc9bd" },
    s: { name: "Zafiro", css: "#2f6aa8", ink: "#fff", ring: "#24527f" },
    e: { name: "Esmeralda", css: "#2f8f5b", ink: "#fff", ring: "#236e46" },
    r: { name: "Rubí", css: "#b9363f", ink: "#fff", ring: "#8e2931" },
    o: { name: "Ónix", css: "#33373d", ink: "#fff", ring: "#1d2024" },
    p: { name: "Perla", css: "#e9d7df", ink: "#6b4a57", ring: "#d3b6c2" },
    g: { name: "Oro", css: "#d6a53a", ink: "#45330d", ring: "#b1872b" }
  };
  const ALLT = [...COLS, "p", "g"];
  const nextCols = c => { const i = COLS.indexOf(c); return [1, 2, 3, 4].map(k => COLS[(i + k) % 5]); };

  /* ------------------------------------------------------------------
     Mazos
     ------------------------------------------------------------------ */
  // carta: {lv, cost:{}, bon:color|"*", bn:nº de bonificaciones, pts, cr, ab}
  // ab: "again" | "token" | "steal" | "priv" | null
  function buildDecks() {
    const d1 = [], d2 = [], d3 = [];
    COLS.forEach(c => {
      const [n1, n2, n3, n4] = nextCols(c);
      d1.push(
        { lv: 1, cost: { [n1]: 2 }, bon: c, bn: 1, pts: 0, cr: 0, ab: "token" },
        { lv: 1, cost: { [n2]: 3 }, bon: c, bn: 1, pts: 0, cr: 1, ab: null },
        { lv: 1, cost: { [n1]: 1, [n2]: 1, [n3]: 1 }, bon: c, bn: 1, pts: 0, cr: 0, ab: "priv" },
        { lv: 1, cost: { [n3]: 2, [n4]: 1 }, bon: c, bn: 1, pts: 0, cr: 0, ab: "again" },
        { lv: 1, cost: { [n4]: 3, [n1]: 1 }, bon: c, bn: 1, pts: 1, cr: 0, ab: null },
        { lv: 1, cost: { [n2]: 2, [n3]: 2 }, bon: c, bn: 2, pts: 0, cr: 0, ab: null }
      );
      d2.push(
        { lv: 2, cost: { [n1]: 4, [n2]: 1 }, bon: c, bn: 1, pts: 1, cr: 1, ab: "steal" },
        { lv: 2, cost: { [n2]: 3, [n3]: 3 }, bon: c, bn: 1, pts: 2, cr: 0, ab: null },
        { lv: 2, cost: { [n3]: 5 }, bon: c, bn: 2, pts: 1, cr: 0, ab: "token" },
        { lv: 2, cost: { [n1]: 2, [n4]: 2, p: 1 }, bon: c, bn: 1, pts: 0, cr: 2, ab: null }
      );
      d3.push(
        { lv: 3, cost: { [n1]: 6, p: 2 }, bon: c, bn: 1, pts: 4, cr: 0, ab: null },
        { lv: 3, cost: { [n2]: 5, [n3]: 3, p: 1 }, bon: c, bn: 1, pts: 3, cr: 2, ab: "steal" }
      );
    });
    // cuatro cartas de bonificación libre en el nivel 2
    [["d", "s"], ["e", "r"], ["o", "d"], ["s", "e"]].forEach(([x, y]) =>
      d2.push({ lv: 2, cost: { [x]: 3, [y]: 2, p: 2 }, bon: "*", bn: 1, pts: 1, cr: 1, ab: null }));
    // tres cartas de puntos puros en el nivel 3
    [["d", "s"], ["e", "r"], ["o", "s"]].forEach(([x, y]) =>
      d3.push({ lv: 3, cost: { [x]: 4, [y]: 4, p: 2 }, bon: null, bn: 0, pts: 6, cr: 0, ab: null }));
    return { 1: d1, 2: d2, 3: d3 };
  }

  const ROYALS = [
    { pts: 3, ab: "again", txt: "Juegas otro turno" },
    { pts: 3, ab: "steal", txt: "Robas una ficha al rival" },
    { pts: 3, ab: "priv", txt: "Te llevas un privilegio" },
    { pts: 3, ab: null, txt: "Solo prestigio" }
  ];

  const ABTXT = {
    again: "Juegas otro turno",
    token: "Coges una ficha del color de la carta",
    steal: "Robas una ficha al rival",
    priv: "Te llevas un privilegio"
  };

  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ------------------------------------------------------------------
     Tablero 5×5 · orden de relleno en espiral desde el centro
     ------------------------------------------------------------------ */
  const SPIRAL = (() => {
    const out = [], seen = new Set();
    let r = 2, c = 2, len = 1, dir = 0;
    const DR = [0, -1, 0, 1], DC = [1, 0, -1, 0];   // der, arriba, izq, abajo
    const push = (rr, cc) => { const i = rr * 5 + cc; if (rr >= 0 && rr < 5 && cc >= 0 && cc < 5 && !seen.has(i)) { seen.add(i); out.push(i); } };
    push(r, c);
    while (out.length < 25) {
      for (let k = 0; k < 2 && out.length < 25; k++) {
        for (let s = 0; s < len && out.length < 25; s++) { r += DR[dir]; c += DC[dir]; push(r, c); }
        dir = (dir + 1) % 4;
      }
      len++;
    }
    return out;
  })();

  function newBag() {
    const b = [];
    COLS.forEach(c => { for (let i = 0; i < 4; i++) b.push(c); });
    b.push("p", "p", "g", "g", "g");
    return shuffle(b);
  }

  function fillBoard(st) {
    for (const i of SPIRAL) {
      if (st.board[i]) continue;
      if (!st.bag.length) break;
      st.board[i] = st.bag.pop();
    }
  }

  const emptyPlayer = () => ({
    tok: { d: 0, s: 0, e: 0, r: 0, o: 0, p: 0, g: 0 },
    bon: { d: 0, s: 0, e: 0, r: 0, o: 0 },
    cards: [], res: [], pts: 0, cr: 0,
    ptsC: { d: 0, s: 0, e: 0, r: 0, o: 0 },
    priv: 0, royals: 0
  });

  function newGame() {
    const decks = buildDecks();
    Object.values(decks).forEach(shuffle);
    const st = {
      bag: newBag(), board: Array(25).fill(null),
      decks: { 1: decks[1], 2: decks[2], 3: decks[3] },
      rows: { 1: [], 2: [], 3: [] },
      privPool: 3,
      royals: shuffle([...ROYALS]).slice(0, 4).map(r => ({ ...r, by: null })),
      pl: { A: emptyPlayer(), V: emptyPlayer() },
      t: Math.random() < .5 ? "A" : "V",
      sel: [], pend: null, log: [], over: 0, w: null
    };
    // Regla del reglamento que faltaba: el primer jugador sale a cara o cruz, y
    // el segundo recibe 1 privilegio de compensación por salir después.
    const segundo = swap(st.t);
    st.pl[segundo].priv = 1;
    st.privPool = 2;
    st.msg = `🎲 Empieza ${P[st.t].name}. ${P[segundo].name} recibe 1 privilegio de compensación.`;
    fillBoard(st);
    for (let k = 0; k < 5; k++) st.rows[1].push(st.decks[1].pop() || null);
    for (let k = 0; k < 4; k++) st.rows[2].push(st.decks[2].pop() || null);
    for (let k = 0; k < 3; k++) st.rows[3].push(st.decks[3].pop() || null);
    return st;
  }

  /* ------------------------------------------------------------------
     Reglas auxiliares
     ------------------------------------------------------------------ */
  const totalTok = p => ALLT.reduce((a, c) => a + (p.tok[c] || 0), 0);

  // Las fichas tienen que estar pegadas y en línea recta, en cualquiera de las
  // 8 direcciones. Se ordenan por casilla antes de comprobar: a lo largo de una
  // línea el índice siempre crece o decrece de forma constante, así que ordenar
  // deja los puntos en orden geométrico sea cual sea el orden en que los toques.
  function inLine(sel, extra) {
    const all = [...sel, extra].sort((a, b) => a - b);
    if (all.length < 2) return true;
    const rc = all.map(i => [Math.floor(i / 5), i % 5]);
    const dr = rc[1][0] - rc[0][0], dc = rc[1][1] - rc[0][1];
    if (Math.abs(dr) > 1 || Math.abs(dc) > 1 || (dr === 0 && dc === 0)) return false;
    for (let k = 1; k < rc.length; k++) {
      if (rc[k][0] - rc[k - 1][0] !== dr || rc[k][1] - rc[k - 1][1] !== dc) return false;
    }
    return true;
  }

  function canPay(pl, card) {
    let gold = pl.tok.g, short = 0;
    for (const [c, n] of Object.entries(card.cost)) {
      const have = (pl.tok[c] || 0) + (c === "p" ? 0 : (pl.bon[c] || 0));
      if (have < n) short += n - have;
    }
    return short <= gold;
  }

  function payFor(st, who, card) {
    const pl = st.pl[who];
    for (const [c, n] of Object.entries(card.cost)) {
      let need = n - (c === "p" ? 0 : (pl.bon[c] || 0));
      if (need <= 0) continue;
      const use = Math.min(need, pl.tok[c] || 0);
      pl.tok[c] -= use; need -= use;
      if (need > 0) { pl.tok.g -= need; st.bag.push(...Array(need).fill("g")); need = 0; }
      st.bag.push(...Array(use).fill(c));
    }
    shuffle(st.bag);
  }

  function givePriv(st, who) {
    if (st.privPool > 0) { st.privPool--; st.pl[who].priv++; }
    else if (st.pl[swap(who)].priv > 0) { st.pl[swap(who)].priv--; st.pl[who].priv++; }
  }

  function checkRoyals(st, who) {
    const pl = st.pl[who];
    const owed = (pl.cr >= 6 ? 2 : pl.cr >= 3 ? 1 : 0) - pl.royals;
    return owed > 0;
  }

  function checkWin(st, who) {
    const pl = st.pl[who];
    if (pl.pts >= 20) return "20 puntos de prestigio";
    if (Object.values(pl.ptsC).some(v => v >= 10)) return "10 puntos de un mismo color";
    if (pl.cr >= 10) return "10 coronas";
    return null;
  }

  /* ------------------------------------------------------------------
     Estilos
     ------------------------------------------------------------------ */
  const CSS = `
  .gq{padding:10px 12px 20px;max-width:560px;margin:auto}
  .gqbar{display:flex;align-items:center;gap:8px;border:1px solid var(--line);background:#fff;border-radius:14px;padding:8px 10px;margin-bottom:8px;flex-wrap:wrap}
  .gqbar.me{border-width:2px}
  .gqname{font-weight:900;font-size:.85rem}
  .gqstat{font-size:.78rem;font-weight:850;color:var(--muted);white-space:nowrap}
  .gqstat b{color:var(--ink);font-size:.95rem}
  .gqtoks{display:flex;gap:3px;flex-wrap:wrap;width:100%}
  .gqt{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:.64rem;font-weight:900;border:1.5px solid}
  .gqboard{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:10px auto;max-width:290px}
  .gqcell{aspect-ratio:1;border-radius:50%;border:2px dashed #ddd6ca;background:#faf7f2;padding:0;display:grid;place-items:center;font-weight:900;font-size:.72rem}
  .gqcell.has{border-style:solid}
  .gqcell.sel{outline:3px solid var(--red);outline-offset:2px}
  .gqcell.ok{box-shadow:0 0 0 2px rgba(168,31,43,.35)}
  .gqpriv{display:flex;gap:6px;align-items:center;justify-content:center;margin:8px 0;font-size:.8rem;font-weight:850;color:var(--muted);flex-wrap:wrap}
  .gqscroll{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:7px;background:#f3ead8;border:1.5px solid #ddc99a;font-size:.8rem}
  .gqrow{display:flex;gap:7px;overflow-x:auto;padding:3px 0 7px;scrollbar-width:thin}
  .gqlab{font-size:.68rem;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:7px 0 2px}
  .gqcard{flex:0 0 auto;width:94px;border:1.5px solid var(--line);border-radius:13px;background:#fff;padding:7px;text-align:left;position:relative;display:flex;flex-direction:column;gap:5px;min-height:122px}
  .gqcard.buy{border-color:var(--green);box-shadow:0 0 0 2px rgba(47,143,91,.18)}
  .gqcard.res{border-style:dashed}
  .gqtop{display:flex;align-items:center;justify-content:space-between}
  .gqpts{font-size:1.15rem;font-weight:900;letter-spacing:-.04em;line-height:1}
  .gqbon{width:24px;height:24px;border-radius:7px;border:1.5px solid;display:grid;place-items:center;font-size:.7rem;font-weight:900}
  .gqcr{font-size:.68rem;font-weight:900;color:#8a6520}
  .gqab{font-size:.6rem;line-height:1.25;color:var(--muted);font-weight:700}
  .gqcost{display:flex;gap:3px;flex-wrap:wrap;margin-top:auto}
  .gqc{width:19px;height:19px;border-radius:50%;display:grid;place-items:center;font-size:.6rem;font-weight:900;border:1.5px solid}
  .gqacts{display:flex;gap:7px;flex-wrap:wrap;justify-content:center;margin:10px 0}
  .gqmsg{text-align:center;font-size:.85rem;font-weight:800;margin:6px 0;min-height:20px}
  .gqroy{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:6px 0 2px}
  .gqr{border:1.5px solid #ddc99a;background:#fbf6ec;border-radius:11px;padding:5px 8px;font-size:.66rem;font-weight:800;color:#6b5420;max-width:124px}
  .gqr.taken{opacity:.35;text-decoration:line-through}
  .gqtut{position:fixed;left:10px;right:10px;bottom:10px;z-index:30;background:#20242a;color:#fff;border-radius:18px;padding:14px 16px;box-shadow:0 14px 40px rgba(0,0,0,.3)}
  .gqtut b{display:block;font-size:.95rem;margin-bottom:4px}
  .gqtut p{margin:0;font-size:.86rem;line-height:1.45;opacity:.92}
  .gqtut .row{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}
  .gqtut button{border:0;border-radius:999px;padding:8px 14px;font-weight:850;font-size:.82rem;background:#fff;color:#20242a}
  .gqtut button.ghost{background:rgba(255,255,255,.16);color:#fff}
  .gqdim{position:fixed;inset:0;z-index:25;pointer-events:none}
  `;
  (() => { if (document.getElementById("gqCSS")) return; const s = document.createElement("style"); s.id = "gqCSS"; s.textContent = CSS; document.head.appendChild(s); })();

  /* ------------------------------------------------------------------
     Pintado
     ------------------------------------------------------------------ */
  const GLYPH = { g: "★", p: "◍", d: "◆", s: "", e: "", r: "", o: "" };
  const tokHTML = (c, cls = "gqt") => `<span class="${cls}" style="background:${GEM[c].css};color:${GEM[c].ink};border-color:${GEM[c].ring}">${GLYPH[c]}</span>`;

  function barHTML(st, who, isMe) {
    const pl = st.pl[who], toks = [];
    ALLT.forEach(c => { for (let i = 0; i < pl.tok[c]; i++) toks.push(tokHTML(c)); });
    const bons = COLS.filter(c => pl.bon[c]).map(c => `<span class="gqt" style="background:${GEM[c].css};color:${GEM[c].ink};border-color:${GEM[c].ring};border-radius:6px">${pl.bon[c]}</span>`).join("");
    return `<div class="gqbar ${isMe ? "me" : ""}" style="border-color:${P[who].color}">
      <span class="gqname" style="color:${P[who].color}">${P[who].name}</span>
      <span class="gqstat">★ <b>${pl.pts}</b></span>
      <span class="gqstat">👑 <b>${pl.cr}</b></span>
      <span class="gqstat">📜 <b>${pl.priv}</b></span>
      <span class="gqstat" style="margin-left:auto">${totalTok(pl)}/10</span>
      <div class="gqtoks">${toks.join("") || `<span class="gqstat">sin fichas</span>`}${bons ? `<span style="width:8px"></span>${bons}` : ""}</div>
    </div>`;
  }

  function cardHTML(st, card, idx, lv, who, canAct) {
    if (!card) return `<div class="gqcard" style="opacity:.3"></div>`;
    const pl = st.pl[who];
    const buy = canAct && canPay(pl, card);
    const cost = Object.entries(card.cost).map(([c, n]) =>
      Array(n).fill(`<span class="gqc" style="background:${GEM[c].css};color:${GEM[c].ink};border-color:${GEM[c].ring}"></span>`).join("")).join("");
    const bon = card.bon === "*"
      ? `<span class="gqbon" style="background:linear-gradient(135deg,#f2f0ea,#2f6aa8,#2f8f5b,#b9363f,#33373d);color:#fff;border-color:#999">?</span>`
      : card.bon ? `<span class="gqbon" style="background:${GEM[card.bon].css};color:${GEM[card.bon].ink};border-color:${GEM[card.bon].ring}">${card.bn > 1 ? card.bn : ""}</span>` : "";
    return `<button class="gqcard ${buy ? "buy" : ""}" data-gq="card" data-lv="${lv}" data-i="${idx}">
      <div class="gqtop"><span class="gqpts">${card.pts || ""}</span>${bon}</div>
      ${card.cr ? `<span class="gqcr">👑 ${card.cr}</span>` : ""}
      ${card.ab ? `<span class="gqab">${ABTXT[card.ab]}</span>` : ""}
      <div class="gqcost">${cost}</div>
    </button>`;
  }

  function paint(api) {
    const st = api.st;
    if (st.over) {
      if (api.ended) return;                 // el final se canta una sola vez
      api.ended = true;
      if (api.mode === "online") api.clearState();   // que no resucite por sincronización
      api.finish(st.w, st.detail || "");
      return;
    }
    const me = api.mode === "online" ? api.me : st.t;
    const foe = swap(me);
    const canAct = api.mode === "online" ? st.t === api.me : true;

    const cells = st.board.map((c, i) => {
      if (!c) return `<button class="gqcell" disabled></button>`;
      const sel = st.sel.includes(i);
      const ok = canAct && !sel && c !== "g" && (st.sel.length === 0 || (st.sel.length < 3 && inLine(st.sel, i)));
      return `<button class="gqcell has ${sel ? "sel" : ""} ${ok ? "ok" : ""}" data-gq="tok" data-i="${i}"
        style="background:${GEM[c].css};color:${GEM[c].ink};border-color:${GEM[c].ring}">${GLYPH[c]}</button>`;
    }).join("");

    const roy = st.royals.map((r, i) => `<div class="gqr ${r.by ? "taken" : ""}">★3 · ${esc(r.txt)}${r.by ? ` · ${P[r.by].name}` : ""}</div>`).join("");

    const rows = [3, 2, 1].map(lv => `<div class="gqlab">Nivel ${lv}</div>
      <div class="gqrow">${st.rows[lv].map((c, i) => cardHTML(st, c, i, lv, me, canAct)).join("")}</div>`).join("");

    const myRes = st.pl[me].res;
    const resHTML = myRes.length ? `<div class="gqlab">Tus reservas</div><div class="gqrow">${myRes.map((c, i) => cardHTML(st, c, i, "res", me, canAct)).join("")}</div>` : "";

    const turnTxt = api.mode === "online"
      ? (st.t === api.me ? "Te toca" : `Le toca a ${P[st.t].name}`)
      : `Le toca a ${P[st.t].name}`;

    api.host.innerHTML = `<div class="gq">
      ${barHTML(st, foe, false)}
      <div class="gqmsg" style="color:${P[st.t].color}">${esc(st.msg || turnTxt)}</div>
      <div class="gqboard">${cells}</div>
      <div class="gqpriv">
        <span class="gqscroll">📜</span> libres: <b>${st.privPool}</b>
        ${canAct && st.pl[me].priv > 0 && !st.sel.length ? `<button class="btn small" data-gq="usepriv">Gastar privilegio</button>` : ""}
        <button class="btn small" data-gq="refill">Rellenar tablero</button>
      </div>
      <div class="gqacts">
        ${st.sel.length ? `<button class="btn red" data-gq="take">Coger ${st.sel.length} ficha${st.sel.length > 1 ? "s" : ""}</button>
        <button class="btn" data-gq="clear">Quitar selección</button>` : ""}
      </div>
      <div class="gqlab" style="text-align:center">Realeza · una a las 3 coronas y otra a las 6, la eliges tú</div>
      <div class="gqroy">${roy}</div>
      ${rows}
      ${resHTML}
      ${barHTML(st, me, true)}
      <div class="gqacts"><button class="btn small" data-gq="help">¿Cómo se juega?</button></div>
    </div>`;

    bind(api, me, canAct);
    api.setScore(st.pl.A.pts, st.pl.V.pts);
  }

  /* ------------------------------------------------------------------
     Acciones
     ------------------------------------------------------------------ */
  function bind(api, me, canAct) {
    const st = api.st;
    const q = s => api.host.querySelectorAll(s);
    const push = () => { if (api.mode === "online") api.pushState(st); paint(api); };

    q('[data-gq="help"]').forEach(b => b.addEventListener("click", () => openHelp()));
    if (!canAct) return;

    q('[data-gq="tok"]').forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i, c = st.board[i];
      if (st.pend) return;
      if (st.sel.includes(i)) { st.sel = st.sel.filter(x => x !== i); paint(api); return; }
      if (c === "g") { st.msg = "El oro solo se coge al reservar una carta."; paint(api); return; }
      if (st.sel.length >= 3) { st.msg = "Tres fichas como máximo."; paint(api); return; }
      if (st.sel.length && !inLine(st.sel, i)) { st.msg = "Tienen que estar en línea y pegadas."; paint(api); return; }
      st.sel.push(i); st.sel.sort((a, b2) => a - b2); st.msg = ""; paint(api);
    }));

    q('[data-gq="clear"]').forEach(b => b.addEventListener("click", () => { st.sel = []; st.msg = ""; paint(api); }));

    q('[data-gq="take"]').forEach(b => b.addEventListener("click", () => {
      const pl = st.pl[st.t];
      const got = st.sel.map(i => st.board[i]);
      st.sel.forEach(i => st.board[i] = null);
      got.forEach(c => pl.tok[c]++);
      if (got.length === 3 && got.every(c => c === got[0])) givePriv(st, swap(st.t));
      st.sel = [];
      endAction(api, "Ha cogido " + got.length + " ficha" + (got.length > 1 ? "s" : ""));
    }));

    q('[data-gq="usepriv"]').forEach(b => b.addEventListener("click", () => {
      st.msg = "Toca una ficha del tablero (oro no) para gastar el privilegio.";
      st.pend = { kind: "priv" };
      paint(api);
      api.host.querySelectorAll('[data-gq="tok"]').forEach(x => x.addEventListener("click", () => {
        const i = +x.dataset.i, c = st.board[i];
        if (!c || c === "g") return;
        st.board[i] = null; st.pl[st.t].tok[c]++; st.pl[st.t].priv--; st.privPool++;
        st.pend = null; st.msg = "";
        if (totalTok(st.pl[st.t]) > 10) st.msg = "Pasas de 10 fichas: devuelve alguna al final del turno.";
        push();
      }));
    }));

    q('[data-gq="refill"]').forEach(b => b.addEventListener("click", () => {
      fillBoard(st); givePriv(st, swap(st.t));
      st.msg = "Tablero rellenado · el rival se lleva un privilegio";
      push();
    }));

    q('[data-gq="card"]').forEach(b => b.addEventListener("click", () => {
      const lv = b.dataset.lv, i = +b.dataset.i;
      const card = lv === "res" ? st.pl[st.t].res[i] : st.rows[lv][i];
      if (!card) return;
      openCard(api, card, lv, i);
    }));
  }

  // Los diálogos se cuelgan del overlay, nunca de api.host: paint() reescribe
  // host entero y se llevaría el diálogo por delante dejando la partida colgada.
  let modalOpen = 0;
  const modalRoot = host => document.querySelector(".gmover") || host;

  function ask(host, title, opts) {
    if (!opts.length) return Promise.resolve(null);
    return new Promise(res => {
      modalOpen++;
      const d = document.createElement("div");
      d.className = "gmend"; d.style.zIndex = 45;
      d.innerHTML = `<div class="box"><h3 style="font-size:1.1rem">${esc(title)}</h3>
        <div class="row">${opts.map((o, i) => `<button class="btn big" data-i="${i}" style="${o.style || ""}">${o.label}</button>`).join("")}</div></div>`;
      modalRoot(host).appendChild(d);
      d.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
        if (!d.isConnected) return;
        d.remove(); modalOpen = Math.max(0, modalOpen - 1);
        res(opts[+b.dataset.i].value);
      }));
    });
  }

  const colourOpts = (filter = () => true) => COLS.filter(filter).map(c => ({
    label: GEM[c].name, value: c,
    style: `background:${GEM[c].css};color:${GEM[c].ink};border-color:${GEM[c].ring}`
  }));

  async function endAction(api, logline) {
    const st = api.st;
    const who = st.t;
    const pl = st.pl[who];
    // límite de 10 fichas: las elige el jugador
    while (totalTok(pl) > 10) {
      const opts = ALLT.filter(c => pl.tok[c] > 0).map(c => ({
        label: `${GEM[c].name} (${pl.tok[c]})`, value: c,
        style: `background:${GEM[c].css};color:${GEM[c].ink};border-color:${GEM[c].ring}`
      }));
      const c = await ask(api.host, `Tienes ${totalTok(pl)} fichas y el máximo son 10. ¿Cuál devuelves?`, opts);
      pl.tok[c]--; st.bag.push(c);
    }
    shuffle(st.bag);
    // realeza: una al llegar a 3 coronas y otra al llegar a 6. La eliges tú.
    const ganadas = [];
    while (checkRoyals(st, who)) {
      const libres = st.royals.map((r, i) => ({ r, i })).filter(x => !x.r.by);
      if (!libres.length) break;
      let pick = libres[0].i;
      if (libres.length > 1) {
        pick = await ask(api.host,
          `${P[who].name}, has llegado a ${pl.cr} coronas. Elige carta de realeza:`,
          libres.map(x => ({ label: `★3 · ${x.r.txt}`, value: x.i })));
      }
      const r = st.royals[pick];
      r.by = who; pl.royals++; pl.pts += r.pts;
      ganadas.push(r);
      if (r.ab === "priv") givePriv(st, who);
      if (r.ab === "steal") await stealAny(api.host, st, who);
      if (r.ab === "again") st.extra = true;
    }
    if (ganadas.length) {
      st.royalMsg = `Realeza para ${P[who].name}: +${ganadas.length * 3} de prestigio`
        + (ganadas.some(r => r.ab) ? ` · ${ganadas.filter(r => r.ab).map(r => r.txt.toLowerCase()).join(" y ")}` : "");
    }
    const win = checkWin(st, who);
    if (win) { st.over = 1; st.w = who; st.detail = win; }
    else if (st.extra) { st.extra = false; st.msg = st.royalMsg || "Juegas otro turno"; }
    else { st.t = swap(who); st.msg = st.royalMsg || ""; }
    st.royalMsg = "";
    st.log.unshift(`${P[who].name}: ${logline}`);
    if (api.mode === "online") api.pushState(st);
    paint(api);
  }

  async function stealAny(host, st, who) {
    const foe = st.pl[swap(who)];
    const has = COLS.concat("p").filter(x => foe.tok[x] > 0);
    if (!has.length) return;
    let c = has[0];
    if (has.length > 1) {
      c = await ask(host, `Robas una ficha a ${P[swap(who)].name}. ¿Cuál?`, has.map(x => ({
        label: `${GEM[x].name} (${foe.tok[x]})`, value: x,
        style: `background:${GEM[x].css};color:${GEM[x].ink};border-color:${GEM[x].ring}`
      })));
    }
    foe.tok[c]--; st.pl[who].tok[c]++;
  }

  /* ------------------------------------------------------------------
     Diálogo de carta
     ------------------------------------------------------------------ */
  function openCard(api, card, lv, i) {
    const st = api.st, who = st.t, pl = st.pl[who];
    const buyable = canPay(pl, card);
    const goldIdx = st.board.findIndex(c => c === "g");
    const canRes = lv !== "res" && pl.res.length < 3 && goldIdx >= 0;
    const d = document.createElement("div");
    d.className = "gmend";
    d.style.zIndex = 40;
    d.innerHTML = `<div class="box">
      <h3 style="font-size:1.2rem">Carta de nivel ${lv === "res" ? "reservada" : lv}</h3>
      <p>${card.pts ? `<b>${card.pts} de prestigio</b> · ` : ""}${card.cr ? `${card.cr} corona${card.cr > 1 ? "s" : ""} · ` : ""}${card.bon ? `bonificación ${card.bon === "*" ? "a elegir" : GEM[card.bon].name.toLowerCase()}${card.bn > 1 ? " ×" + card.bn : ""}` : "sin bonificación"}${card.ab ? ` · ${ABTXT[card.ab].toLowerCase()}` : ""}</p>
      <div class="row">
        ${buyable ? `<button class="btn red big" data-x="buy">Comprar</button>` : `<button class="btn big" disabled>No te llega</button>`}
        ${canRes ? `<button class="btn big" data-x="res">Reservar + oro</button>` : ""}
        <button class="btn big" data-x="no">Cerrar</button>
      </div>
    </div>`;
    modalOpen++;
    modalRoot(api.host).appendChild(d);
    const close = () => { if (d.isConnected) { d.remove(); modalOpen = Math.max(0, modalOpen - 1); } };
    d.querySelector('[data-x="no"]').addEventListener("click", close);
    const bb = d.querySelector('[data-x="buy"]');
    if (bb) bb.addEventListener("click", async () => {
      close();
      payFor(st, who, card);
      let bon = card.bon;
      if (bon === "*") bon = await ask(api.host, "Esta carta vale como el color que elijas. ¿Cuál?", colourOpts());
      pl.cards.push(card);
      if (bon) pl.bon[bon] += card.bn;
      pl.pts += card.pts; pl.cr += card.cr;
      if (bon && card.pts) pl.ptsC[bon] += card.pts;
      if (lv === "res") pl.res.splice(i, 1);
      else { st.rows[lv][i] = st.decks[lv].pop() || null; }
      if (card.ab === "priv") givePriv(st, who);
      if (card.ab === "steal") await stealAny(api.host, st, who);
      if (card.ab === "again") st.extra = true;
      if (card.ab === "token" && bon) {
        const idx = st.board.findIndex(c => c === bon);
        if (idx >= 0) { st.board[idx] = null; pl.tok[bon]++; }
      }
      endAction(api, "ha comprado una carta");
    });
    const rb = d.querySelector('[data-x="res"]');
    if (rb) rb.addEventListener("click", () => {
      close();
      st.board[goldIdx] = null; pl.tok.g++;
      pl.res.push(card);
      st.rows[lv][i] = st.decks[lv].pop() || null;
      endAction(api, "ha reservado una carta");
    });
  }

  /* ------------------------------------------------------------------
     Ayuda
     ------------------------------------------------------------------ */
  function openHelp() {
    const d = document.createElement("div");
    d.className = "gmend"; d.style.zIndex = 50;
    d.innerHTML = `<div class="box" style="max-width:420px;text-align:left;max-height:80vh;overflow:auto">
      <h3>Cómo se juega</h3>
      <p style="text-align:left"><b>Ganas</b> si llegas a 20 de prestigio, a 10 de prestigio de un mismo color, o a 10 coronas.</p>
      <p style="text-align:left"><b>En tu turno haces una cosa:</b><br>
      · Coger hasta 3 fichas del tablero, en línea recta y pegadas.<br>
      · Coger 1 oro y reservar una carta.<br>
      · Comprar una carta.</p>
      <p style="text-align:left"><b>Las bonificaciones</b> de las cartas que compras descuentan del coste de las siguientes. El oro vale por cualquier gema.</p>
      <p style="text-align:left"><b>Privilegios:</b> gastas uno y coges una ficha extra. El rival gana uno si coges 3 fichas del mismo color o si rellenas el tablero.</p>
      <p style="text-align:left"><b>Realeza:</b> a 3 coronas y a 6 coronas te llevas una carta de realeza.</p>
      <div class="row"><button class="btn red big" data-x="ok">Entendido</button></div>
    </div>`;
    document.querySelector(".gmstage").appendChild(d);
    d.querySelector('[data-x="ok"]').addEventListener("click", () => d.remove());
  }

  /* ------------------------------------------------------------------
     Registro
     ------------------------------------------------------------------ */
  J.register({
    id: "gemas", name: "Duelo de Gemas", emoji: "💎", kind: "turnos", online: true,
    desc: "Fichas, cartas, coronas y realeza. El más largo y el más estratégico de todos: 20–30 minutos.",
    onlineNote: "Se ve todo, así que vale igual con un móvil mirando los dos o con dos móviles. Con dos, la partida se guarda si la dejáis a medias.",
    start(api) {
      api.ended = false;
      if (api.mode === "online") {
        const ex = api.readState();
        const usable = ex && ex.st && !ex.st.over && Date.now() - (ex.at || 0) < 24 * 3600e3;
        if (usable) api.st = ex.st;
        else {
          // partida nueva: hay que PISAR lo que hubiera guardado, aunque exista.
          // Si no, la partida terminada vuelve por sincronización y se repite el final.
          api.st = newGame();
          api.pushState(api.st);
        }
      } else api.st = newGame();
      api.paint = () => paint(api);
      api.paint();
    },
    onData(api) {
      if (modalOpen || api.ended) return;          // diálogo abierto o partida ya cerrada
      const ex = api.readState();
      if (!ex || !ex.st) return;
      if (ex.st.over && !api.st.over) return;      // resto de una partida vieja: ignorar
      if (JSON.stringify(ex.st) === JSON.stringify(api.st)) return;
      api.st = ex.st; paint(api);
    }
  });

  window.GEMAS = { newGame, paint, SPIRAL, GEM, COLS };
})();
