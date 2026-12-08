/* =====================================================================
   RETALES · colcha de parches para dos, por turnos
   Un móvil o dos. Reglas completas + tutorial guiado aparte.

   Términos internos: la colcha (9×9), los botones, la pista de tiempo
   (54 casillas, 0–53), los parches, el parche especial de 1×1 y el
   bonus de 7×7.
   ===================================================================== */
(() => {
  const J = window.JUEGOS;
  if (!J) return;
  const P = J.P;
  const esc = window.JP.esc;
  const swap = t => (t === "A" ? "V" : "A");

  /* ------------------------------------------------------------------
     Constantes del tablero
     ------------------------------------------------------------------ */
  const N = 9;                 // lado de la colcha
  const CELLS = N * N;         // 81 casillas
  const END = 53;              // última casilla de la pista de tiempo
  const BTNMARK = [5, 11, 17, 23, 29, 35, 41, 47, 53];   // ingresos de botones
  const SPMARK = [20, 26, 32, 44, 50];                   // parches especiales de 1×1
  const START_BTN = 5;         // botones iniciales
  const SEVEN = 7;             // puntos del bonus de 7×7
  const HOLE = 2;              // penalización por hueco vacío

  /* ------------------------------------------------------------------
     Los 33 parches: b = coste en botones, t = coste en tiempo,
     i = botones de ingreso, g = la forma ("#" ocupado, "." libre)
     ------------------------------------------------------------------ */
  const PATCHES = [
    { b: 2, t: 1, i: 0, g: ["##"] },                                     //  0
    { b: 1, t: 3, i: 0, g: ["#.", "##"] },                               //  1
    { b: 3, t: 1, i: 0, g: ["#.", "##"] },                               //  2
    { b: 2, t: 2, i: 0, g: ["###"] },                                    //  3
    { b: 2, t: 2, i: 0, g: ["##.", "###"] },                             //  4
    { b: 4, t: 2, i: 1, g: ["###", "#.."] },                             //  5
    { b: 4, t: 6, i: 2, g: ["###", "#.."] },                             //  6
    { b: 2, t: 2, i: 0, g: ["###", ".#."] },                             //  7
    { b: 1, t: 2, i: 0, g: ["#.#", "###"] },                             //  8
    { b: 7, t: 6, i: 3, g: ["##.", ".##"] },                             //  9
    { b: 3, t: 2, i: 1, g: ["##.", ".##"] },                             // 10
    { b: 2, t: 3, i: 0, g: ["###", ".#.", "###"] },                      // 11
    { b: 8, t: 6, i: 3, g: ["##.", ".##", ".##"] },                      // 12
    { b: 5, t: 5, i: 2, g: ["###", ".#.", ".#."] },                      // 13
    { b: 10, t: 4, i: 3, g: ["#..", "##.", ".##"] },                     // 14
    { b: 5, t: 4, i: 2, g: [".#.", "###", ".#."] },                      // 15
    { b: 3, t: 6, i: 2, g: [".#.", "###", "#.#"] },                      // 16
    { b: 7, t: 2, i: 2, g: ["###", ".#.", ".#.", ".#."] },               // 17
    { b: 3, t: 3, i: 1, g: ["####"] },                                   // 18
    { b: 10, t: 3, i: 2, g: ["####", "...#"] },                          // 19
    { b: 10, t: 5, i: 3, g: ["####", "..##"] },                          // 20
    { b: 3, t: 4, i: 1, g: [".#..", "####"] },                           // 21
    { b: 7, t: 4, i: 2, g: [".##.", "####"] },                           // 22
    { b: 1, t: 5, i: 1, g: ["####", "#..#"] },                           // 23
    { b: 4, t: 2, i: 0, g: ["###.", ".###"] },                           // 24
    { b: 2, t: 3, i: 1, g: ["##..", ".###"] },                           // 25
    { b: 2, t: 1, i: 0, g: [".#..", "####", "..#."] },                   // 26
    { b: 5, t: 3, i: 1, g: [".##.", "####", ".##."] },                   // 27
    { b: 0, t: 3, i: 1, g: [".#..", "####", ".#.."] },                   // 28
    { b: 1, t: 2, i: 0, g: ["#...", "####", "...#"] },                   // 29
    { b: 7, t: 1, i: 1, g: ["#####"] },                                  // 30
    { b: 1, t: 4, i: 1, g: ["..#..", "#####", "..#.."] },                // 31
    { b: 6, t: 5, i: 2, g: ["##", "##"] }                                // 32
  ];
  const SMALLEST = 0;          // el parche más pequeño: el de 1×2

  const shuffle = a => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  /* ------------------------------------------------------------------
     Geometría de las formas (girar, voltear, recortar, encajar)
     ------------------------------------------------------------------ */
  function gcells(g) {
    const out = [];
    for (let r = 0; r < g.length; r++)
      for (let c = 0; c < g[r].length; c++)
        if (g[r][c] === "#") out.push([r, c]);
    return out;
  }
  const gw = g => Math.max(...g.map(r => r.length));

  function rotCW(g) {
    const w = gw(g), pad = g.map(r => r.padEnd(w, "."));
    const out = [];
    for (let c = 0; c < w; c++) {
      let row = "";
      for (let r = pad.length - 1; r >= 0; r--) row += pad[r][c];
      out.push(row);
    }
    return out;
  }
  function flipH(g) {
    const w = gw(g);
    return g.map(r => r.padEnd(w, ".").split("").reverse().join(""));
  }
  function trim(g) {
    const cs = gcells(g);
    if (!cs.length) return ["#"];
    const r0 = Math.min(...cs.map(x => x[0])), r1 = Math.max(...cs.map(x => x[0]));
    const c0 = Math.min(...cs.map(x => x[1])), c1 = Math.max(...cs.map(x => x[1]));
    const out = [];
    for (let r = r0; r <= r1; r++) {
      let s = "";
      for (let c = c0; c <= c1; c++) s += (g[r] && g[r][c] === "#") ? "#" : ".";
      out.push(s);
    }
    return out;
  }
  // Primero se voltea y después se gira: así los botones de la pantalla
  // hacen siempre lo que el jugador espera ver.
  function orient(g, rot, fl) {
    let o = g.slice();
    if (fl) o = flipH(o);
    const k = ((rot % 4) + 4) % 4;
    for (let n = 0; n < k; n++) o = rotCW(o);
    return trim(o);
  }

  // ¿Cabe la forma con su esquina (de su rectángulo) en r0,c0?
  function fits(b, g, r0, c0) {
    for (const [r, c] of gcells(g)) {
      const rr = r0 + r, cc = c0 + c;
      if (rr < 0 || rr >= N || cc < 0 || cc >= N) return false;
      if (b[rr * N + cc]) return false;
    }
    return true;
  }
  // ¿Cabe de alguna manera, girándola y volteándola?
  function fitsAnywhere(b, g) {
    for (let fl = 0; fl < 2; fl++)
      for (let k = 0; k < 4; k++) {
        const s = orient(g, k, !!fl);
        for (let r = 0; r + s.length <= N; r++)
          for (let c = 0; c + gw(s) <= N; c++)
            if (fits(b, s, r, c)) return true;
      }
    return false;
  }
  function place(pl, g, r0, c0, mark) {
    gcells(g).forEach(([r, c]) => { pl.b[(r0 + r) * N + (c0 + c)] = mark; });
  }
  // Bonus: el primero que llene un cuadrado de 7×7 entero
  function has7x7(b) {
    for (let r = 0; r + 7 <= N; r++)
      for (let c = 0; c + 7 <= N; c++) {
        let ok = true;
        for (let i = 0; i < 7 && ok; i++)
          for (let j = 0; j < 7; j++) if (!b[(r + i) * N + c + j]) { ok = false; break; }
        if (ok) return true;
      }
    return false;
  }
  const filledCount = b => b.reduce((a, v) => a + (v ? 1 : 0), 0);

  /* ------------------------------------------------------------------
     Estado
     ------------------------------------------------------------------ */
  const emptyPlayer = () => ({
    b: Array(CELLS).fill(0),   // 0 vacío · n>0 el n-ésimo parche · -1 parche especial
    btn: START_BTN,            // botones en la mano
    time: 0,                   // casilla en la pista de tiempo
    inc: 0,                    // ingreso de botones al cruzar una marca
    sp: 0,                     // parches especiales de 1×1 pendientes de coser
    serial: 0                  // cuántos parches ha cosido
  });

  function newGame() {
    // Los 33 parches en círculo. El peón del mercado arranca justo antes
    // del parche más pequeño, así que ese es el primero de los tres.
    const ring = shuffle(PATCHES.map((_, i) => i));
    const k = ring.indexOf(SMALLEST);
    const head = ring.splice(0, k);
    ring.push(...head);
    const first = Math.random() < .5 ? "A" : "V";
    return {
      ring,
      pl: { A: emptyPlayer(), V: emptyPlayer() },
      top: first,              // quién está encima cuando coinciden de casilla
      claimed: [],             // marcas de 1×1 ya recogidas
      arrived: [],             // orden en que llegaron al final
      seven: null,             // quién se llevó el bonus de 7×7
      acts: 0, last: "",
      msg: `Empieza ${P[first].name}`,
      over: 0, w: null, detail: ""
    };
  }

  /* ------------------------------------------------------------------
     Reglas
     ------------------------------------------------------------------ */
  // No se alternan los turnos: juega siempre quien va más atrás en la
  // pista de tiempo y, si coinciden, el que tiene el peón encima.
  // Un parche especial pendiente se cose antes de nada.
  function turn(st) {
    const a = st.pl.A, v = st.pl.V;
    if (a.sp > 0 && v.sp > 0) return a.time <= v.time ? "A" : "V";
    if (a.sp > 0) return "A";
    if (v.sp > 0) return "V";
    if (a.time !== v.time) return a.time < v.time ? "A" : "V";
    return st.top;
  }

  function moveToken(st, who, steps) {
    const pl = st.pl[who], from = pl.time;
    const to = Math.min(END, from + Math.max(0, steps));
    for (let p = from + 1; p <= to; p++) {
      if (BTNMARK.indexOf(p) >= 0) pl.btn += pl.inc;        // ingreso de botones
      if (SPMARK.indexOf(p) >= 0 && st.claimed.indexOf(p) < 0) {
        st.claimed.push(p); pl.sp++;                        // parche especial de 1×1
      }
    }
    pl.time = to;
    if (to === END && st.arrived.indexOf(who) < 0) st.arrived.push(who);
    if (st.pl[swap(who)].time === to) st.top = who;         // el que llega se pone encima
    return to - from;
  }

  function scoreOf(st, who) {
    const pl = st.pl[who];
    return pl.btn + (st.seven === who ? SEVEN : 0) - HOLE * (CELLS - filledCount(pl.b));
  }

  const avail = st => st.ring.slice(0, 3);
  const advSteps = (st, who) =>
    Math.max(1, Math.min(END, st.pl[swap(who)].time + 1) - st.pl[who].time);

  /* ------------------------------------------------------------------
     Estilos
     ------------------------------------------------------------------ */
  const CSS = `
  .rt{padding:8px 10px 26px;max-width:430px;margin:auto}
  .rtstrip{display:flex;align-items:center;gap:9px;border:1px solid var(--line);background:#fff;border-radius:14px;padding:7px 9px}
  .rtstrip.me{border-width:2px}
  .rtstrip .info{flex:1;min-width:0;display:flex;align-items:center;gap:4px 7px;flex-wrap:wrap}
  .rtstrip .nm{font-weight:900;font-size:.84rem;letter-spacing:-.02em}
  .rtstrip .st{font-size:.72rem;font-weight:850;color:var(--muted);white-space:nowrap}
  .rtstrip .st b{color:var(--ink);font-size:.9rem}
  .rtstrip .go{margin-left:auto;font-size:.62rem;font-weight:900;text-transform:uppercase;letter-spacing:.06em;border-radius:999px;padding:3px 8px;background:var(--soft);color:var(--red)}
  .rtmini{display:grid;grid-template-columns:repeat(9,9px);gap:1px}
  .rtmini i{width:9px;height:9px;border-radius:2px;background:#f1eee8;box-shadow:inset 0 0 0 1px #e6e0d6}
  .rttrack{display:grid;grid-template-columns:repeat(18,1fr);gap:2px;margin:8px 0 4px}
  .rtsq{position:relative;aspect-ratio:1;border-radius:4px;background:#f4f1ec;box-shadow:inset 0 0 0 1px #e8e2d8;display:grid;place-items:center;font-size:.46rem;line-height:1;color:#b3a894}
  .rtsq.b{background:#f7ecd1;box-shadow:inset 0 0 0 1px #ddc99a;color:#8a6520}
  .rtsq.s{background:#eadfd3;box-shadow:inset 0 0 0 1px #c9b19c;color:#7d6450}
  .rtsq.gone{opacity:.35}
  .rtsq .pin{position:absolute;width:64%;height:64%;border-radius:50%;box-shadow:0 0 0 1.5px #fff}
  .rtsq .pin.l{left:3%;width:44%;height:44%}
  .rtsq .pin.r{right:3%;width:44%;height:44%}
  .rtsq .pin.up{box-shadow:0 0 0 1.5px #fff,0 0 0 3px rgba(0,0,0,.18)}
  .rtleg{font-size:.64rem;color:var(--muted);text-align:center;font-weight:800}
  .rthint{text-align:center;font-size:.82rem;font-weight:850;margin:9px 0 3px;min-height:19px}
  .rtmsg{text-align:center;font-size:.72rem;color:var(--muted);font-weight:800;min-height:16px;margin-bottom:4px}
  .rtmkt{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:4px 0 8px}
  .rtcard{border:1.5px solid var(--line);background:#fff;border-radius:14px;padding:7px 4px 6px;display:flex;flex-direction:column;align-items:center;gap:5px;min-height:118px;color:var(--ink)}
  .rtcard.on{border-color:var(--red);box-shadow:0 0 0 2px rgba(168,31,43,.2)}
  .rtcard.no{opacity:.42}
  .rtcard .wh{font-size:.58rem;font-weight:900;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;min-height:12px}
  .rtshape{display:grid;gap:1px;margin:auto 0}
  .rtshape i{width:9px;height:9px;border-radius:2px}
  .rtshape i.on{background:#7a6d5f}
  .rtstats{display:flex;gap:4px;align-items:center}
  .rtb,.rtt{display:inline-grid;place-items:center;width:18px;height:18px;font-size:.6rem;font-weight:900}
  .rtb{border-radius:50%;background:#f3e2b8;border:1.5px solid #c9a94f;color:#6b5420}
  .rtt{border-radius:5px;background:#e6e1f0;border:1.5px solid #a79ec4;color:#443d5d}
  .rtinc{font-size:.6rem;font-weight:900;color:#2f7a48}
  .rtacts{display:flex;gap:7px;flex-wrap:wrap;justify-content:center;margin:8px 0}
  /* dedos, no ratones: nada por debajo de 44 px de alto */
  .rt .btn{min-height:44px;justify-content:center}
  .rt .btn.small{min-height:44px;padding:8px 13px;font-size:.8rem}
  .rttool{border:2px dashed #d9d2c6;border-radius:16px;padding:9px;margin:8px 0;background:#fffdf8}
  .rttool .hd{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
  .rttool .tx{font-size:.74rem;font-weight:900;flex:1;min-width:110px;line-height:1.3}
  .rttool .rowb{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
  .rtq{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:2px;max-width:324px;margin:8px auto;touch-action:manipulation}
  .rtcell{aspect-ratio:1;border-radius:5px;border:1px solid #e8e2d8;background:#fcfaf7;padding:0}
  .rtcell:disabled{opacity:1}
  .rtcell.full{border-color:transparent}
  .rtcell.sp{box-shadow:inset 0 0 0 2px rgba(255,255,255,.85)}
  .rtcell.fit{background:#e4f1e8;border-color:#93c7a5}
  .rtcell.nofit{background:#faecec;border-color:#e8bcbc}
  .rtcell.ghost{background:#3f8f57;border-color:#2c6b40}
  .rtcell.bad{background:#c25151;border-color:#9b3636}
  .rtsum{text-align:center;font-size:.72rem;font-weight:850;color:var(--muted);margin-top:6px}
  .rtsum b{color:var(--ink)}
  .rttut{position:fixed;left:10px;right:10px;bottom:10px;z-index:30;background:#20242a;color:#fff;border-radius:18px;padding:14px 16px;box-shadow:0 14px 40px rgba(0,0,0,.3)}
  .rttut > b{display:block;font-size:.95rem;margin-bottom:4px}
  .rttut p{margin:0;font-size:.86rem;line-height:1.45;opacity:.93}
  .rttut p b{display:inline;font-size:inherit}
  .rttut .row{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}
  .rttut button{border:0;border-radius:999px;padding:9px 16px;min-height:44px;font-weight:850;font-size:.82rem;background:#fff;color:#20242a}
  .rttut button.ghost{background:rgba(255,255,255,.16);color:#fff}
  `;
  (() => {
    if (document.getElementById("rtCSS")) return;
    const s = document.createElement("style");
    s.id = "rtCSS"; s.textContent = CSS;
    document.head.appendChild(s);
  })();

  /* ------------------------------------------------------------------
     Pintado
     ------------------------------------------------------------------ */
  function tint(hex, a) {
    const h = hex.replace("#", "");
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${a})`;
  }
  const cellBG = (who, v) =>
    v === -1 ? tint(P[who].color, .95) : tint(P[who].color, v % 2 ? .78 : .52);

  function shapeHTML(g, cls) {
    const w = gw(g);
    const out = [];
    for (let r = 0; r < g.length; r++)
      for (let c = 0; c < w; c++)
        out.push(`<i class="${g[r][c] === "#" ? "on" : ""}"></i>`);
    return `<div class="rtshape ${cls || ""}" style="grid-template-columns:repeat(${w},9px)">${out.join("")}</div>`;
  }

  function miniHTML(st, who) {
    const pl = st.pl[who], out = [];
    for (let i = 0; i < CELLS; i++)
      out.push(`<i style="${pl.b[i] ? `background:${cellBG(who, pl.b[i])};box-shadow:none` : ""}"></i>`);
    return `<div class="rtmini">${out.join("")}</div>`;
  }

  function stripHTML(st, who, isMe, isTurn, mini) {
    const pl = st.pl[who];
    return `<div class="rtstrip ${isMe ? "me" : ""}" style="border-color:${P[who].color}">
      <div class="info">
        <span class="nm" style="color:${P[who].color}">${P[who].name}</span>
        <span class="st"><span class="rtb">${pl.btn}</span></span>
        <span class="st">ingreso <b>+${pl.inc}</b></span>
        <span class="st">tiempo <b>${pl.time}</b>/${END}</span>
        <span class="st">puntos <b>${scoreOf(st, who)}</b></span>
        ${st.seven === who ? `<span class="st">🏅 7×7</span>` : ""}
        ${isTurn ? `<span class="go">juega</span>` : ""}
      </div>
      ${mini ? miniHTML(st, who) : ""}
    </div>`;
  }

  function trackHTML(st) {
    const out = [];
    for (let i = 0; i <= END; i++) {
      let cls = "rtsq", lab = "";
      if (BTNMARK.indexOf(i) >= 0) { cls += " b"; lab = "●"; }
      if (SPMARK.indexOf(i) >= 0) {
        cls += " s"; lab = "▪";
        if (st.claimed.indexOf(i) >= 0) cls += " gone";
      }
      const here = ["A", "V"].filter(k => st.pl[k].time === i);
      let inner = lab;
      if (here.length === 2) {
        const up = st.top, dn = swap(up);
        inner = `<span class="pin l up" style="background:${P[up].color}"></span>`
          + `<span class="pin r" style="background:${P[dn].color}"></span>`;
      } else if (here.length === 1) {
        inner = `<span class="pin" style="background:${P[here[0]].color}"></span>`;
      }
      out.push(`<div class="${cls}">${inner}</div>`);
    }
    return out.join("");
  }

  function curShape(st, ui) {
    if (ui.pick === "sp") return ["#"];
    const id = st.ring[ui.pick];
    if (id === undefined) return null;
    return orient(PATCHES[id].g, ui.rot | 0, !!ui.fl);
  }

  function paint(api) {
    const st = api.st;
    if (st.over) {
      if (api.ended) return;                        // el final se canta una sola vez
      api.ended = true;
      if (api.mode === "online") api.clearState();  // que no resucite por sincronización
      api.finish(st.w, st.detail || "");
      return;
    }
    const t = turn(st);
    const mine = api.mode === "online" ? api.me : t;
    const foe = swap(mine);
    const canAct = api.mode === "online" ? t === api.me : true;

    if (!api.ui || api.ui.for !== t) api.ui = { for: t };
    const ui = api.ui;
    const pl = st.pl[t];

    // Un parche especial pendiente se cose antes de cualquier otra cosa
    if (pl.sp > 0) { if (ui.pick !== "sp") { ui.pick = "sp"; ui.rot = 0; ui.fl = false; ui.anchor = null; } }
    else if (ui.pick === "sp") ui.pick = null;

    const sel = ui.pick === "sp" || (typeof ui.pick === "number" && st.ring[ui.pick] !== undefined);
    const shape = sel ? curShape(st, ui) : null;
    const myB = st.pl[mine].b;

    // Fantasma de la pieza puesta donde el jugador tocó
    const ghost = {};
    let ghostOK = false, ghostAll = true;
    if (sel && ui.anchor && t === mine) {
      const [r0, c0] = ui.anchor;
      ghostOK = fits(pl.b, shape, r0, c0);
      gcells(shape).forEach(([r, c]) => {
        const rr = r0 + r, cc = c0 + c;
        if (rr >= 0 && rr < N && cc >= 0 && cc < N) ghost[rr * N + cc] = 1;
        else ghostAll = false;
      });
    }

    // Colcha grande: la mía
    const cells = [];
    for (let i = 0; i < CELLS; i++) {
      const v = myB[i];
      let cls = "rtcell", style = "";
      if (v) {
        cls += " full" + (v === -1 ? " sp" : "");
        style = `background:${cellBG(mine, v)}`;
      }
      if (ghost[i]) cls += (ghostOK && ghostAll) ? " ghost" : " bad";
      else if (sel && !ui.anchor && t === mine && canAct) {
        if (!v) cls += fits(pl.b, shape, Math.floor(i / N), i % N) ? " fit" : " nofit";
      }
      const live = canAct && sel && t === mine;
      cells.push(`<button class="${cls}" style="${style}" data-rt="cell" data-i="${i}"${live ? "" : " disabled"}></button>`);
    }

    // Mercado: solo los tres parches siguientes al peón
    const mk = avail(st).map((id, j) => {
      const pc = PATCHES[id];
      const poor = pc.b > pl.btn;
      const tight = !fitsAnywhere(pl.b, pc.g);
      const no = poor || tight || !canAct || pl.sp > 0;
      const why = poor ? "no te llega" : tight ? "no cabe" : "";
      return `<button class="rtcard ${ui.pick === j ? "on" : ""} ${no ? "no" : ""}" data-rt="pick" data-j="${j}"${no ? " disabled" : ""}>
        <span class="wh">${why}</span>
        ${shapeHTML(pc.g)}
        <span class="rtstats"><span class="rtb">${pc.b}</span><span class="rtt">${pc.t}</span></span>
        <span class="rtinc">${pc.i ? `ingreso +${pc.i}` : "sin ingreso"}</span>
      </button>`;
    }).join("");

    // Barra de herramientas de colocación
    let tool = "";
    if (sel && t === mine) {
      const esSp = ui.pick === "sp";
      const pc = esSp ? null : PATCHES[st.ring[ui.pick]];
      tool = `<div class="rttool">
        <div class="hd">
          ${shapeHTML(shape)}
          <span class="tx">${esSp
          ? `Parche especial de <b>1×1</b>: gratis y sin tiempo.`
          : `<span class="rtb">${pc.b}</span> botones · <span class="rtt">${pc.t}</span> de tiempo${pc.i ? ` · ingreso +${pc.i}` : ""}`}
            <br>${ui.anchor ? (ghostOK && ghostAll ? "Cabe aquí. Confirma o muévelo." : "Aquí no cabe. Prueba otra casilla.") : "Toca la casilla donde quieres su esquina."}</span>
        </div>
        <div class="rowb">
          ${esSp ? "" : `<button class="btn small" data-rt="rot">↻ Girar</button>
          <button class="btn small" data-rt="flip">⇄ Voltear</button>`}
          ${ui.anchor ? `<button class="btn small" data-rt="undo">Deshacer</button>` : ""}
          ${ui.anchor && ghostOK && ghostAll ? `<button class="btn red small" data-rt="ok">Confirmar</button>` : ""}
          ${esSp ? "" : `<button class="btn soft small" data-rt="cancel">Cancelar</button>`}
        </div>
      </div>`;
    }

    const hint = pl.sp > 0
      ? (t === mine ? "Cose tu parche especial de 1×1" : `${P[t].name} cose su parche especial`)
      : !canAct ? `Le toca a ${P[t].name}: va más atrás en el tiempo`
        : sel ? "Coloca el parche en tu colcha"
          : `${api.mode === "online" ? "Te toca" : `Le toca a ${P[t].name}`}: compra un parche o avanza`;

    const steps = advSteps(st, t);
    const acts = (canAct && !sel && pl.sp === 0)
      ? `<div class="rtacts">
          <button class="btn red" data-rt="adv">Avanzar ${steps} y cobrar ${steps}</button>
        </div>` : `<div class="rtacts"></div>`;

    const holes = CELLS - filledCount(st.pl[mine].b);

    api.host.innerHTML = `<div class="rt">
      ${stripHTML(st, foe, false, t === foe, true)}
      <div class="rttrack">${trackHTML(st)}</div>
      <div class="rtleg">● ingreso de botones · ▪ parche especial de 1×1 · quedan ${st.ring.length} parches</div>
      <div class="rthint" style="color:${P[t].color}">${esc(hint)}</div>
      <div class="rtmsg">${esc(st.msg || "")}</div>
      <div class="rtmkt">${mk || `<div class="rtleg" style="grid-column:1/-1">No queda ningún parche en el mercado.</div>`}</div>
      ${acts}
      ${tool}
      <div class="rtq">${cells.join("")}</div>
      ${stripHTML(st, mine, true, t === mine, false)}
      <div class="rtsum">Tu colcha: <b>${holes}</b> ${holes === 1 ? "hueco" : "huecos"} · −${holes * HOLE} al final</div>
      <div class="rtacts"><button class="btn small" data-rt="help">¿Cómo se juega?</button></div>
    </div>`;

    bind(api, t, mine, canAct, sel, shape);
    api.setScore(st.pl.A.btn, st.pl.V.btn);
  }

  /* ------------------------------------------------------------------
     Acciones
     ------------------------------------------------------------------ */
  function bind(api, t, mine, canAct, sel, shape) {
    const st = api.st, ui = api.ui;
    const q = s => api.host.querySelectorAll(s);
    const re = () => paint(api);

    q('[data-rt="help"]').forEach(b => b.addEventListener("click", openHelp));
    if (!canAct) return;

    q('[data-rt="pick"]').forEach(b => b.addEventListener("click", () => {
      const j = +b.dataset.j;
      ui.pick = ui.pick === j ? null : j;
      ui.rot = 0; ui.fl = false; ui.anchor = null;
      st.msg = ""; re();
    }));
    q('[data-rt="rot"]').forEach(b => b.addEventListener("click", () => {
      ui.rot = ((ui.rot | 0) + 1) % 4; re();
    }));
    q('[data-rt="flip"]').forEach(b => b.addEventListener("click", () => {
      ui.fl = !ui.fl; re();
    }));
    q('[data-rt="undo"]').forEach(b => b.addEventListener("click", () => {
      ui.anchor = null; re();
    }));
    q('[data-rt="cancel"]').forEach(b => b.addEventListener("click", () => {
      ui.pick = null; ui.anchor = null; re();
    }));
    q('[data-rt="cell"]').forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i;
      ui.anchor = [Math.floor(i / N), i % N];
      re();
    }));
    q('[data-rt="ok"]').forEach(b => b.addEventListener("click", () => doPlace(api, t)));
    q('[data-rt="adv"]').forEach(b => b.addEventListener("click", () => doAdvance(api, t)));
  }

  function doPlace(api, t) {
    const st = api.st, ui = api.ui, pl = st.pl[t];
    if (!ui.anchor) return;
    const shape = curShape(st, ui);
    if (!shape) return;
    const [r0, c0] = ui.anchor;
    if (!fits(pl.b, shape, r0, c0)) return;

    if (ui.pick === "sp") {
      if (pl.sp <= 0) return;
      place(pl, shape, r0, c0, -1);
      pl.sp--;
      return after(api, t, `${P[t].name} cose el parche especial de 1×1`, "sp");
    }
    const id = st.ring[ui.pick];
    if (id === undefined) return;
    const pc = PATCHES[id];
    if (pl.btn < pc.b) return;

    pl.btn -= pc.b;
    pl.serial++;
    place(pl, shape, r0, c0, pl.serial);
    pl.inc += pc.i;
    // El peón del mercado se queda donde estaba el parche elegido: los
    // que te has saltado pasan al final del círculo.
    const skipped = st.ring.splice(0, ui.pick + 1);
    skipped.pop();
    st.ring.push(...skipped);
    moveToken(st, t, pc.t);
    after(api, t, `${P[t].name} cose un parche de ${pc.b} ${pc.b === 1 ? "botón" : "botones"}`, "buy");
  }

  function doAdvance(api, t) {
    const st = api.st, pl = st.pl[t];
    const moved = moveToken(st, t, advSteps(st, t));
    pl.btn += moved;
    after(api, t, `${P[t].name} avanza ${moved} y cobra ${moved} ${moved === 1 ? "botón" : "botones"}`, "adv");
  }

  // Si a alguien le toca un parche especial y no le queda ni un hueco,
  // el parche se descarta: si no, la partida se quedaría bloqueada.
  function normalize(st) {
    ["A", "V"].forEach(k => {
      const pl = st.pl[k];
      while (pl.sp > 0 && pl.b.indexOf(0) < 0) pl.sp--;
    });
  }

  function after(api, who, log, kind) {
    const st = api.st;
    if (st.seven === null && has7x7(st.pl[who].b)) st.seven = who;   // bonus de 7×7
    normalize(st);
    st.acts++; st.last = kind || "";
    st.msg = log || "";
    api.ui = {};
    if (st.pl.A.time >= END && st.pl.V.time >= END && !st.pl.A.sp && !st.pl.V.sp) {
      const sa = scoreOf(st, "A"), sv = scoreOf(st, "V");
      st.over = 1;
      st.w = sa > sv ? "A" : sv > sa ? "V" : (st.arrived[0] || "-");
      st.detail = `${P.A.name} ${sa} – ${sv} ${P.V.name}`
        + (sa === sv ? " · empate a puntos, gana quien llegó antes al final" : "");
    }
    if (api.mode === "online") api.pushState(st);
    paint(api);
  }

  /* ------------------------------------------------------------------
     Ayuda · va colgada del overlay, nunca de api.host
     ------------------------------------------------------------------ */
  let modalOpen = 0;
  function openHelp() {
    const root = document.querySelector(".gmstage") || document.body;
    const d = document.createElement("div");
    d.className = "gmend"; d.style.zIndex = 50;
    modalOpen++;
    d.innerHTML = `<div class="box" style="max-width:420px;text-align:left;max-height:80vh;overflow:auto">
      <h3>Cómo se juega</h3>
      <p style="text-align:left"><b>La colcha</b> es tu tablero de 9×9. Al final sumas tus botones y
      <b>restas 2 por cada hueco vacío</b>, así que llenarla es casi todo el juego.</p>
      <p style="text-align:left"><b>No se alternan los turnos.</b> Juega siempre quien va más atrás en la
      pista de tiempo. Si coincidís de casilla, juega el que tiene el peón encima. Si avanzas poco,
      encadenas varios turnos seguidos.</p>
      <p style="text-align:left"><b>En tu turno</b> haces una de dos cosas:<br>
      · <b>Comprar un parche</b>: solo los tres que hay delante del peón del mercado. Pagas sus botones,
      lo giras y lo volteas como quieras, lo coses en tu colcha y avanzas su coste en tiempo.<br>
      · <b>Avanzar y cobrar</b>: pones tu peón justo delante del rival y cobras 1 botón por casilla.</p>
      <p style="text-align:left"><b>Las marcas ●</b> de la pista pagan tu ingreso de botones cada vez que
      las cruzas. El ingreso es la suma de los botones dibujados en tus parches.</p>
      <p style="text-align:left"><b>Las marcas ▪</b> son los cinco <b>parches especiales de 1×1</b>: se los
      queda el primero que pase por encima y se cosen al momento, gratis. Son la única forma de tapar
      un hueco suelto.</p>
      <p style="text-align:left"><b>Bonus de 7×7:</b> 7 puntos para el primero que llene un cuadrado de
      7×7 entero.</p>
      <p style="text-align:left"><b>Fin:</b> cuando los dos peones llegan a la última casilla.</p>
      <div class="row"><button class="btn red big" data-x="ok">Entendido</button></div>
    </div>`;
    root.appendChild(d);
    d.querySelector('[data-x="ok"]').addEventListener("click", () => {
      d.remove(); modalOpen = Math.max(0, modalOpen - 1);
    });
  }

  /* ------------------------------------------------------------------
     Registro
     ------------------------------------------------------------------ */
  J.register({
    id: "retales", name: "Retales", emoji: "🧵", kind: "turnos", online: true,
    desc: "Cose parches en tu colcha de 9×9 sin dejar huecos. Táctico y rápido de entender: 20 minutos.",
    onlineNote: "Aquí no hay nada oculto, así que vale con un móvil para los dos. Con dos móviles cada uno ve su colcha grande y la del rival pequeña, y la partida se guarda si la dejáis a medias.",
    start(api) {
      api.ended = false;
      api.ui = {};
      if (api.mode === "online") {
        const ex = api.readState();
        const usable = ex && ex.st && !ex.st.over && Date.now() - (ex.at || 0) < 24 * 3600e3;
        if (usable) api.st = ex.st;
        else {
          // Partida nueva: hay que PISAR lo guardado aunque exista, o la
          // partida terminada vuelve por sincronización y se repite el final.
          api.st = newGame();
          api.pushState(api.st);
        }
      } else api.st = newGame();
      api.paint = () => paint(api);
      api.paint();
    },
    onData(api) {
      if (modalOpen || api.ended) return;            // diálogo abierto o partida cerrada
      const ex = api.readState();
      if (!ex || !ex.st) return;
      if (ex.st.over && !api.st.over) return;        // resto de una partida vieja: ignorar
      if (JSON.stringify(ex.st) === JSON.stringify(api.st)) return;
      api.st = ex.st; api.ui = {};
      paint(api);
    }
  });

  window.RETALES = {
    newGame, paint, turn, moveToken, scoreOf, after, avail, advSteps,
    orient, fits, fitsAnywhere, place, gcells, has7x7, emptyPlayer,
    PATCHES, END, BTNMARK, SPMARK, N, CELLS, START_BTN
  };
})();
