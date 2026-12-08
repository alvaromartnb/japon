/* =====================================================================
   DUELO DE MAESTROS · juego abstracto para dos, por turnos
   Tablero de 5×5, cinco cartas de movimiento, toda la información pública.
   Un móvil o dos. Reglas completas + tutorial aparte.
   ===================================================================== */
(() => {
  const J = window.JUEGOS;
  if (!J) return;
  const P = J.P;
  const esc = window.JP.esc;
  const swap = t => (t === "A" ? "V" : "A");

  /* ------------------------------------------------------------------
     Las 16 cartas de movimiento

     Los desplazamientos van como [dr, dc] desde el punto de vista del
     que mueve: dr negativo = hacia delante (hacia el rival), dc negativo
     = a su izquierda. Para el bando de arriba se niegan los dos (giro de
     180°), que es exactamente lo que pasa con la carta física cuando la
     tiene el jugador de enfrente.

     `col` es el color del sello de la carta: el que lleva la carta de
     reserva al principio decide quién empieza. Ocho sellos rojos
     (Álvaro) y ocho azules (Violeta), como en el juego original.
     ------------------------------------------------------------------ */
  const CARDS = [
    { id: "tigre", name: "Tigre", col: "V", d: [[-2, 0], [1, 0]] },
    { id: "dragon", name: "Dragón", col: "A", d: [[-1, -2], [-1, 2], [1, -1], [1, 1]] },
    { id: "rana", name: "Rana", col: "A", d: [[-1, -1], [0, -2], [1, 1]] },
    { id: "conejo", name: "Conejo", col: "V", d: [[-1, 1], [0, 2], [1, -1]] },
    { id: "cangrejo", name: "Cangrejo", col: "V", d: [[-1, 0], [0, -2], [0, 2]] },
    { id: "elefante", name: "Elefante", col: "A", d: [[-1, -1], [-1, 1], [0, -1], [0, 1]] },
    { id: "garza", name: "Garza", col: "V", d: [[-1, -1], [0, -1], [0, 1], [1, 1]] },
    { id: "gallo", name: "Gallo", col: "A", d: [[-1, 1], [0, -1], [0, 1], [1, -1]] },
    { id: "mono", name: "Mono", col: "V", d: [[-1, -1], [-1, 1], [1, -1], [1, 1]] },
    { id: "mantis", name: "Mantis", col: "A", d: [[-1, -1], [-1, 1], [1, 0]] },
    { id: "caballo", name: "Caballo", col: "A", d: [[-1, 0], [0, -1], [1, 0]] },
    { id: "buey", name: "Buey", col: "V", d: [[-1, 0], [0, 1], [1, 0]] },
    { id: "grulla", name: "Grulla", col: "V", d: [[-1, 0], [1, -1], [1, 1]] },
    { id: "jabali", name: "Jabalí", col: "A", d: [[-1, 0], [0, -1], [0, 1]] },
    { id: "anguila", name: "Anguila", col: "V", d: [[-1, -1], [0, 1], [1, -1]] },
    { id: "cobra", name: "Cobra", col: "A", d: [[-1, 1], [0, -1], [1, 1]] }
  ];
  const CARD = id => CARDS.findIndex(c => c.id === id);

  /* Templos: el de Álvaro abajo en el centro, el de Violeta arriba. */
  const TEMPLE = { A: 22, V: 2 };

  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ------------------------------------------------------------------
     Estado

     b[0..24] = null | "Am" | "As" | "Vm" | "Vs"   (bando + maestro/alumno)
     fila 0 = Violeta arriba, fila 4 = Álvaro abajo
     ------------------------------------------------------------------ */
  function newGame() {
    const pick = shuffle([...Array(16).keys()]).slice(0, 5);
    const st = {
      b: Array(25).fill(null),
      hand: { A: [pick[0], pick[1]], V: [pick[2], pick[3]] },
      spare: pick[4],
      t: CARDS[pick[4]].col,             // el sello de la reserva decide quién abre
      cap: { A: 0, V: 0 },
      sel: null, card: null,
      last: null, hint: null,
      msg: "", log: [], over: 0, w: null, detail: ""
    };
    for (let c = 0; c < 5; c++) {
      st.b[c] = c === 2 ? "Vm" : "Vs";
      st.b[20 + c] = c === 2 ? "Am" : "As";
    }
    st.log.unshift(`Abre ${P[st.t].name}: la reserva es ${CARDS[st.spare].name}, de sello ${st.t === "A" ? "rojo" : "azul"}.`);
    return st;
  }

  /* ------------------------------------------------------------------
     Reglas
     ------------------------------------------------------------------ */
  // Destinos legales de la pieza de `from` usando `cardIdx`. Las piezas
  // saltan por encima de todo: solo importa la casilla de llegada.
  function destsFor(st, who, from, cardIdx) {
    if (cardIdx == null || from == null) return [];
    const card = CARDS[cardIdx];
    if (!card) return [];
    const pc = st.b[from];
    if (!pc || pc[0] !== who) return [];
    const s = who === "A" ? 1 : -1;
    const r = Math.floor(from / 5), c = from % 5, out = [];
    for (const [dr, dc] of card.d) {
      const rr = r + s * dr, cc = c + s * dc;
      if (rr < 0 || rr > 4 || cc < 0 || cc > 4) continue;
      const tgt = st.b[rr * 5 + cc];
      if (tgt && tgt[0] === who) continue;      // nunca sobre una pieza propia
      out.push(rr * 5 + cc);
    }
    return out;
  }

  function movers(st, who, cardIdx) {
    const out = [];
    for (let i = 0; i < 25; i++) {
      if (st.b[i] && st.b[i][0] === who && destsFor(st, who, i, cardIdx).length) out.push(i);
    }
    return out;
  }
  const anyMove = (st, who, cardIdx) => movers(st, who, cardIdx).length > 0;
  const stuck = (st, who) => st.hand[who].every(c => !anyMove(st, who, c));

  // Pasa la carta jugada a la reserva y coge la que estaba allí.
  function trade(st, who, cardIdx) {
    const h = st.hand[who];
    const k = h.indexOf(cardIdx);
    if (k < 0) return;
    h[k] = st.spare;
    st.spare = cardIdx;
  }

  // Mueve, resuelve captura y victoria, intercambia carta y cambia el turno.
  function applyMove(st, from, to, cardIdx) {
    const who = st.t;
    const pc = st.b[from];
    if (!pc) return false;
    const eaten = st.b[to];
    st.b[to] = pc;
    st.b[from] = null;
    if (eaten) st.cap[who]++;
    st.last = { from, to, eaten: eaten || null, card: cardIdx, by: who };
    trade(st, who, cardIdx);
    st.sel = null; st.card = null; st.hint = null;

    const nom = pc[1] === "m" ? "el maestro" : "un alumno";
    let line = `${P[who].name} mueve ${nom} con ${CARDS[cardIdx].name}`;
    if (eaten) line += ` y se come ${eaten[1] === "m" ? "al maestro" : "a un alumno"}`;

    if (eaten && eaten[1] === "m") {
      st.over = 1; st.w = who;
      st.detail = "Vía de la Piedra · maestro capturado";
    } else if (pc[1] === "m" && to === TEMPLE[swap(who)]) {
      st.over = 1; st.w = who;
      st.detail = "Vía de la Corriente · maestro en el templo rival";
    } else {
      st.t = swap(who);
      st.msg = "";
    }
    st.log.unshift(line + ".");
    st.log = st.log.slice(0, 6);
    return true;
  }

  // Sin jugada legal con ninguna de las dos cartas: hay que entregar una igual.
  function applyPass(st, cardIdx) {
    const who = st.t;
    trade(st, who, cardIdx);
    st.last = { from: null, to: null, eaten: null, card: cardIdx, by: who, pass: true };
    st.sel = null; st.card = null; st.hint = null;
    st.t = swap(who); st.msg = "";
    st.log.unshift(`${P[who].name} no puede mover: entrega ${CARDS[cardIdx].name}.`);
    st.log = st.log.slice(0, 6);
  }

  /* ------------------------------------------------------------------
     Estilos
     ------------------------------------------------------------------ */
  const CSS = `
  .mk{padding:4px 12px 14px;max-width:430px;margin:auto}
  .mkbar{display:flex;align-items:center;gap:7px;border:1px solid var(--line);background:#fff;border-radius:13px;padding:5px 10px;margin:2px 0}
  .mkbar.on{border-width:2px;box-shadow:0 0 0 3px rgba(0,0,0,.05)}
  .mkbar b{font-size:.86rem;letter-spacing:-.02em}
  .mkbar .tag{font-size:.62rem;font-weight:900;letter-spacing:.07em;text-transform:uppercase;border-radius:999px;padding:2px 7px;background:var(--soft);color:var(--red)}
  .mkbar .pcs{margin-left:auto;display:flex;gap:3px;align-items:center}
  .mkpc{width:11px;height:11px;border-radius:50%}
  .mkpc.m{width:13px;height:13px;border-radius:3px;box-shadow:inset 0 0 0 2px rgba(255,255,255,.85)}
  .mkpc.gone{opacity:.22}
  .mkhand{display:flex;gap:9px;justify-content:center;margin:4px 0}
  .mkcard{flex:0 0 auto;width:102px;border:1.5px solid var(--line);border-radius:15px;background:#fff;padding:6px 6px 8px;display:flex;flex-direction:column;align-items:center;gap:5px;position:relative;color:var(--ink);min-height:44px}
  .mkcard .nm{font-size:.76rem;font-weight:900;letter-spacing:-.01em;line-height:1}
  .mkcard.on{border-width:2.5px}
  .mkcard.dead{opacity:.42}
  .mkcard.ro{background:#fcfaf7;pointer-events:none}
  .mkcard .st{position:absolute;top:7px;right:8px;width:9px;height:9px;border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.16)}
  .mkmini{display:grid;grid-template-columns:repeat(5,1fr);gap:2px;width:62px}
  .mkmini i{aspect-ratio:1;border-radius:2px;background:#efebe3;display:block}
  .mkmini i.d{background:currentColor}
  .mkmini i.c{background:#20242a;border-radius:50%;box-shadow:inset 0 0 0 1.5px #fff}
  .mkres{display:flex;align-items:center;gap:10px;justify-content:center;margin:6px 0 2px}
  .mkres .txt{max-width:152px}
  .mkres .txt b{display:block;font-size:.69rem;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
  .mkres .txt small{display:block;color:var(--muted);font-size:.71rem;line-height:1.3;margin-top:2px}
  .mkboard{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;max-width:282px;margin:5px auto}
  .mkcell{aspect-ratio:1;border:1px solid var(--line);border-radius:10px;background:#fff;padding:0;position:relative;display:grid;place-items:center;overflow:hidden}
  .mkcell.tA{background:#faeef0;border-color:#e3c2c6}
  .mkcell.tV{background:#ecf2f8;border-color:#c2d4e5}
  .mkcell .tor{position:absolute;font-size:1.2rem;line-height:1;opacity:.3;pointer-events:none}
  .mkcell .lt{position:absolute;inset:0;background:rgba(32,36,42,.055);pointer-events:none}
  .mkp{position:relative;width:66%;height:66%;border-radius:50%;box-shadow:inset 0 -2px 0 rgba(0,0,0,.22)}
  .mkp.m{width:78%;height:78%;border-radius:32%;box-shadow:inset 0 0 0 3.5px #fff,inset 0 0 0 5px rgba(0,0,0,.18),inset 0 -2px 0 rgba(0,0,0,.22)}
  .mkp.m::after{content:"";position:absolute;left:50%;top:50%;width:26%;height:26%;margin:-13% 0 0 -13%;border-radius:50%;background:rgba(255,255,255,.95)}
  .mkcell.can{box-shadow:inset 0 0 0 1.5px currentColor;opacity:1}
  .mkcell.dest{box-shadow:inset 0 0 0 2.5px currentColor}
  .mkcell.sel{box-shadow:inset 0 0 0 3px #20242a}
  .mkcell .go{position:absolute;width:30%;height:30%;border-radius:50%;background:currentColor;box-shadow:0 0 0 3px rgba(255,255,255,.7);pointer-events:none}
  .mkcell.eat{box-shadow:inset 0 0 0 3px currentColor}
  .mkcell .xx{position:absolute;font-size:1.3rem;font-weight:900;line-height:1;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.5);pointer-events:none}
  .mkcell.hint,.mkcard.hint{animation:mkpulse 1.1s ease-in-out infinite}
  @keyframes mkpulse{0%,100%{outline:2px solid rgba(168,31,43,.25);outline-offset:1px}50%{outline:3px solid rgba(168,31,43,.95);outline-offset:2px}}
  .mkmsg{text-align:center;font-size:.84rem;font-weight:850;margin:4px 0 1px;min-height:18px;line-height:1.3}
  .mkacts{display:flex;gap:7px;flex-wrap:wrap;justify-content:center;margin:7px 0 2px}
  .mklog{text-align:center;font-size:.71rem;color:var(--muted);margin-top:5px;line-height:1.35}
  .mkwin{text-align:center;border:1.5px solid var(--line);background:#fff;border-radius:14px;padding:8px 12px;margin:7px 0;font-size:.86rem;font-weight:850}
  .mktut{position:fixed;left:10px;right:10px;bottom:10px;z-index:30;background:#20242a;color:#fff;border-radius:18px;padding:14px 16px;box-shadow:0 14px 40px rgba(0,0,0,.3)}
  .mktut > b{display:block;font-size:.95rem;margin-bottom:4px}
  .mktut p{margin:0;font-size:.86rem;line-height:1.45;opacity:.93}
  .mktut p b{display:inline;font-size:inherit;margin:0}
  .mktut .row{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}
  .mktut button{border:0;border-radius:999px;padding:8px 14px;font-weight:850;font-size:.82rem;background:#fff;color:#20242a}
  .mktut button.ghost{background:rgba(255,255,255,.16);color:#fff}
  .mkhelp{text-align:left}
  .mkhelp p{text-align:left;margin:0 0 9px}

  /* Modo compacto: lo enciende el tutorial poniendo la clase en el host,
     para que el tablero y las dos manos quepan por encima de la burbuja. */
  .mkmini-mode .mkboard{max-width:244px;margin:3px auto}
  .mkmini-mode .mkcard{width:94px;padding:5px 5px 7px}
  .mkmini-mode .mkmini{width:56px}
  .mkmini-mode .mkhand{margin:3px 0;gap:8px}
  .mkmini-mode .mkres{margin:2px 0 0}
  .mkmini-mode .mkres .txt{max-width:120px}
  .mkmini-mode .mkres .txt small{display:none}
  .mkmini-mode .mkres .mkcard{width:78px}
  .mkmini-mode .mkres .mkmini{width:46px}
  .mkmini-mode .mkmsg{margin:2px 0 0}
  .mkmini-mode .mklog,.mkmini-mode .mkacts{display:none}
  `;
  (() => {
    if (document.getElementById("mkCSS")) return;
    const s = document.createElement("style"); s.id = "mkCSS"; s.textContent = CSS;
    document.head.appendChild(s);
  })();

  /* ------------------------------------------------------------------
     Pintado
     ------------------------------------------------------------------ */
  // El tablero se gira 180° cuando el que mira es el bando de arriba.
  // 24 - i es justo esa rotación, y es su propia inversa.
  const view = (i, flip) => (flip ? 24 - i : i);

  // Mini-rejilla del patrón, ya orientada a cómo se verá en pantalla.
  function miniHTML(cardIdx, who, flip, tone) {
    const card = CARDS[cardIdx];
    const s = (who === "A" ? 1 : -1) * (flip ? -1 : 1);
    const on = new Set(card.d.map(([dr, dc]) => (2 + s * dr) * 5 + (2 + s * dc)));
    let out = "";
    for (let i = 0; i < 25; i++) out += `<i class="${i === 12 ? "c" : on.has(i) ? "d" : ""}"></i>`;
    return `<div class="mkmini" style="color:${tone}">${out}</div>`;
  }

  function cardHTML(st, cardIdx, who, flip, o) {
    const card = CARDS[cardIdx];
    const tone = P[who].color;
    const cls = ["mkcard"];
    if (o.pick) { if (st.card === cardIdx) cls.push("on"); } else cls.push("ro");
    if (o.dead) cls.push("dead");
    if (st.hint && st.hint.card === cardIdx && o.pick) cls.push("hint");
    // Sin `disabled`: el navegador le aplica su propio gris y se come el
    // color del patrón. Se desactiva con pointer-events desde .mkcard.ro.
    const attrs = o.pick ? ` data-mk="card" data-c="${cardIdx}"` : ` tabindex="-1" aria-disabled="true"`;
    return `<button class="${cls.join(" ")}" style="border-color:${o.pick ? tone : "var(--line)"}"${attrs}>
      <span class="st" style="background:${P[card.col].color}" aria-label="sello ${card.col === "A" ? "rojo" : "azul"}"></span>
      <span class="nm">${esc(card.name)}</span>
      ${miniHTML(cardIdx, who, flip, tone)}
    </button>`;
  }

  function barHTML(st, who, isTurn, isMe) {
    const alive = { m: false, s: 0 };
    for (let i = 0; i < 25; i++) {
      const p = st.b[i];
      if (!p || p[0] !== who) continue;
      if (p[1] === "m") alive.m = true; else alive.s++;
    }
    let pcs = `<span class="mkpc m ${alive.m ? "" : "gone"}" style="background:${P[who].color}"></span>`;
    for (let k = 0; k < 4; k++) pcs += `<span class="mkpc ${k < alive.s ? "" : "gone"}" style="background:${P[who].color}"></span>`;
    return `<div class="mkbar ${isTurn ? "on" : ""}" style="border-color:${isTurn ? P[who].color : "var(--line)"}">
      <b style="color:${P[who].color}">${P[who].name}</b>
      ${isMe ? `<span class="tag">tú</span>` : ""}
      ${isTurn ? `<span class="tag" style="background:${P[who].soft};color:${P[who].color}">mueve</span>` : ""}
      <span class="pcs">${pcs}</span>
    </div>`;
  }

  function paint(api) {
    const st = api.st;

    // Final de partida: se canta una sola vez. El tutorial pone api.noFinish
    // para quedarse en el tablero y explicarlo con su burbuja.
    if (st.over && !api.noFinish) {
      if (api.ended) return;
      api.ended = true;
      if (api.mode === "online") api.clearState();
      api.finish(st.w, st.detail || "");
      return;
    }

    const flip = api.mode === "online" && api.me === "V";
    const bottom = flip ? "V" : "A";
    const top = swap(bottom);
    const canAct = st.over ? false : (api.mode === "online" ? st.t === api.me : true);
    const mover = st.t;

    // destinos y piezas movibles con la carta elegida
    const dests = canAct && st.sel != null ? destsFor(st, mover, st.sel, st.card) : [];
    const able = canAct && st.card != null ? movers(st, mover, st.card) : [];
    const noMove = canAct && stuck(st, mover);

    let cells = "";
    for (let s = 0; s < 25; s++) {
      const i = view(s, flip);
      const pc = st.b[i];
      const cls = ["mkcell"];
      if (i === TEMPLE.A) cls.push("tA");
      if (i === TEMPLE.V) cls.push("tV");
      const isDest = dests.includes(i);
      if (isDest) cls.push(pc ? "eat" : "dest");
      if (st.sel === i) cls.push("sel");
      else if (!isDest && able.includes(i)) cls.push("can");
      if (st.hint && (st.hint.from === i || st.hint.to === i)) cls.push("hint");
      const tone = P[mover].color;
      let inner = "";
      if (i === TEMPLE.A || i === TEMPLE.V) inner += `<span class="tor">⛩</span>`;
      if (st.last && !st.last.pass && (st.last.from === i || st.last.to === i)) inner += `<span class="lt"></span>`;
      if (pc) inner += `<span class="mkp ${pc[1] === "m" ? "m" : ""}" style="background:${P[pc[0]].color}"></span>`;
      if (isDest && pc) inner += `<span class="xx">✕</span>`;
      if (isDest && !pc) inner += `<span class="go"></span>`;
      cells += `<button class="${cls.join(" ")}" style="color:${tone}" data-mk="cell" data-i="${i}">${inner}</button>`;
    }

    // En un solo móvil las cartas del que mueve son las que se tocan, estén
    // arriba o abajo. Con dos móviles solo se tocan las de abajo, que son tuyas.
    const handHTML = who => {
      const pick = canAct && who === mover;
      return `<div class="mkhand">${st.hand[who]
        .map(c => cardHTML(st, c, who, flip, { pick, dead: pick && !anyMove(st, who, c) })).join("")}</div>`;
    };

    const turnTxt = st.over ? ""
      : api.mode === "online"
        ? (st.t === api.me ? (st.card == null ? "Te toca: elige una carta" : "Toca una pieza y luego su destino")
          : `Esperando a ${P[st.t].name}`)
        : `${P[st.t].name}: ${st.card == null ? "elige una carta" : "toca una pieza y su destino"}`;

    api.host.innerHTML = `<div class="mk">
      ${barHTML(st, top, st.t === top, api.mode === "online" && top === api.me)}
      ${handHTML(top)}
      <div class="mkmsg" style="color:${st.over && st.w ? P[st.w].color : P[st.t].color}">${esc(st.msg || turnTxt)}</div>
      <div class="mkboard">${cells}</div>
      ${st.over ? `<div class="mkwin" style="color:${st.w ? P[st.w].color : "var(--ink)"}">🏆 Gana ${st.w ? esc(P[st.w].name) : "nadie"} · ${esc(st.detail)}</div>` : ""}
      <div class="mkres">
        <div class="txt"><b>Reserva</b><small>La coge quien mueva. El sello dice de quién es el primer turno.</small></div>
        ${cardHTML(st, st.spare, mover, flip, { pick: false })}
      </div>
      ${handHTML(bottom)}
      ${barHTML(st, bottom, st.t === bottom, api.mode === "online" && bottom === api.me)}
      <div class="mkacts">
        ${st.sel != null ? `<button class="btn small" data-mk="clear">Quitar selección</button>` : ""}
        ${noMove ? st.hand[mover].map(c => `<button class="btn red small" data-mk="pass" data-c="${c}">Pasar y entregar ${esc(CARDS[c].name)}</button>`).join("") : ""}
        <button class="btn small" data-mk="help">¿Cómo se juega?</button>
      </div>
      <div class="mklog">${esc(st.log[0] || "")}</div>
    </div>`;

    bind(api, mover, canAct);
    api.setScore(st.cap.A, st.cap.V);
  }

  /* ------------------------------------------------------------------
     Interacción
     ------------------------------------------------------------------ */
  function bind(api, mover, canAct) {
    const st = api.st;
    const q = s => api.host.querySelectorAll(s);
    const push = () => { if (api.mode === "online") api.pushState(st); paint(api); };

    q('[data-mk="help"]').forEach(b => b.addEventListener("click", openHelp));
    if (!canAct) return;

    q('[data-mk="card"]').forEach(b => b.addEventListener("click", () => {
      const c = +b.dataset.c;
      if (!anyMove(st, mover, c)) {
        st.msg = stuck(st, mover)
          ? "No tienes ninguna jugada: entrega una carta y pasa."
          : `Con ${CARDS[c].name} no puedes mover nada. Prueba la otra.`;
        paint(api); return;
      }
      st.card = st.card === c ? null : c;
      if (st.sel != null && st.card != null && !destsFor(st, mover, st.sel, st.card).length) st.sel = null;
      st.msg = "";
      paint(api);
    }));

    q('[data-mk="clear"]').forEach(b => b.addEventListener("click", () => {
      st.sel = null; st.msg = ""; paint(api);
    }));

    q('[data-mk="pass"]').forEach(b => b.addEventListener("click", () => {
      applyPass(st, +b.dataset.c);
      push();
    }));

    q('[data-mk="cell"]').forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i;
      const pc = st.b[i];

      // ¿destino legal de la pieza ya elegida?
      if (st.sel != null && st.card != null && destsFor(st, mover, st.sel, st.card).includes(i)) {
        applyMove(st, st.sel, i, st.card);
        push(); return;
      }
      // ¿pieza propia?
      if (pc && pc[0] === mover) {
        if (st.sel === i) { st.sel = null; st.msg = ""; paint(api); return; }
        st.sel = i;
        if (st.card == null) st.msg = "Ahora elige la carta con la que mueves.";
        else if (!destsFor(st, mover, i, st.card).length) st.msg = `Esa pieza no puede moverse con ${CARDS[st.card].name}.`;
        else st.msg = "";
        paint(api); return;
      }
      if (st.card == null) st.msg = "Primero elige una de tus dos cartas.";
      else if (st.sel == null) st.msg = "Toca una de tus piezas.";
      else st.msg = "Ahí no llega con esa carta.";
      paint(api);
    }));
  }

  /* ------------------------------------------------------------------
     Ayuda · los diálogos van sobre el overlay, nunca en api.host
     ------------------------------------------------------------------ */
  let modalOpen = 0;
  const modalRoot = () => document.querySelector(".gmover") || document.body;

  function openHelp() {
    const d = document.createElement("div");
    d.className = "gmend"; d.style.zIndex = 50;
    d.innerHTML = `<div class="box mkhelp" style="max-width:420px;max-height:80vh;overflow:auto">
      <h3>Cómo se juega</h3>
      <p><b>El dojo.</b> Tablero de 5×5. Cada bando empieza con cuatro alumnos y un maestro, y el maestro va en el templo ⛩ del centro de su fila.</p>
      <p><b>Las cartas.</b> Hay cinco en juego: dos para cada uno y una en la reserva. Cada carta dibuja las casillas a las que puedes ir, contadas desde la pieza que mueves y siempre hacia delante desde tu lado.</p>
      <p><b>Tu turno.</b> Eliges una de tus dos cartas, mueves una pieza según su dibujo, y luego <b>esa carta se va a la reserva y tú coges la que había</b>. O sea: la carta que acabas de usar se la estás dando al rival. Si no puedes mover con ninguna de las dos, entregas una igual y pasas.</p>
      <p><b>Capturas.</b> Caes encima de una pieza rival y se la quitas del tablero. Las piezas saltan por encima de todo: solo importa dónde aterrizan. Nunca puedes caer sobre una pieza tuya.</p>
      <p><b>Ganas de dos formas:</b> capturando al maestro rival (<b>Vía de la Piedra</b>) o metiendo tu maestro en el templo ⛩ del rival (<b>Vía de la Corriente</b>).</p>
      <p><b>Quién empieza.</b> El sello de color de la carta de reserva: rojo abre ${esc(P.A.name)}, azul abre ${esc(P.V.name)}.</p>
      <div class="row"><button class="btn red big" data-x="ok">Entendido</button></div>
    </div>`;
    modalOpen++;
    modalRoot().appendChild(d);
    d.querySelector('[data-x="ok"]').addEventListener("click", () => {
      if (!d.isConnected) return;
      d.remove(); modalOpen = Math.max(0, modalOpen - 1);
    });
  }

  /* ------------------------------------------------------------------
     Registro
     ------------------------------------------------------------------ */
  J.register({
    id: "maestros", name: "Duelo de Maestros", emoji: "🥋", kind: "turnos", online: true,
    desc: "Cinco cartas de movimiento y un tablero de 5×5. La carta que usas se la das al rival. 10–15 minutos.",
    onlineNote: "No hay nada oculto, así que vale con un móvil en medio. Con dos móviles cada uno ve el tablero desde su lado y la partida se guarda si la dejáis a medias.",
    start(api) {
      api.ended = false;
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
      if (ex.st.over && !api.st.over) return;        // resto de una partida vieja
      if (JSON.stringify(ex.st) === JSON.stringify(api.st)) return;
      api.st = ex.st;
      paint(api);
    }
  });

  window.MAESTROS = {
    newGame, paint, CARDS, CARD, TEMPLE,
    destsFor, movers, anyMove, stuck, applyMove, applyPass, trade
  };
})();
