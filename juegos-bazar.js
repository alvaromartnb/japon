/* =====================================================================
   EL BAZAR · comercio de mercancías para dos, por turnos
   Un móvil (pasándoselo) o dos móviles. Reglas completas + tutorial aparte.

   CÓMO SE REPARTE LA INFORMACIÓN (lo delicado de este juego)
   ----------------------------------------------------------
   Las manos son secretas. En modo "online" los dos móviles comparten UN solo
   documento (api.pushState / api.readState), así que todo lo que se escriba ahí
   lo puede leer el rival. Por eso:

     · El estado compartido guarda SOLO información pública: el mercado, las
       pilas de fichas, las fichas de mercancía ya cobradas (se cogen boca
       arriba), los rebaños de camellos (están a la vista), CUÁNTAS cartas tiene
       cada uno en la mano y CUÁNTAS fichas de bonificación, el turno y los sellos.
     · La mano de cada jugador y el valor de sus fichas de bonificación viven
       SOLO en su propio móvil, en api.priv, que nunca se sincroniza. La mano del
       rival no está en el estado compartido: no hay nada que mirar.
     · El reparto inicial también es privado: nadie reparte las cartas del otro.
       Cada móvil se roba a sí mismo sus 5 cartas del mazo compartido (fase
       "deal"). Robar al azar de un mazo barajado es lo mismo que recibir un
       reparto hecho por otro, y así la mano no pasa por el documento común.
     · Las fichas de bonificación son secretas hasta el final de la ronda: al
       acabar, cada móvil publica SUS valores (st.rev) y entonces se suman. Es
       exactamente lo que se hace en la mesa: descubrirlas para contar.
     · Lo único que queda compartido y boca abajo para los dos es el mazo y las
       pilas de bonificación. Eso es inevitable sin un servidor: la composición
       del mazo es justo el complemento de la mano del rival, así que esconderla
       de verdad pediría un protocolo de cartas con compromisos criptográficos.
       Ninguna pantalla la muestra, y ninguna mano se guarda donde el otro la lea.
     · Consecuencia aceptada: en online la partida se juega de una sentada. Si la
       app se recarga, la mano privada se pierde y se ofrece empezar de nuevo
       (no se usa localStorage: lo prohíbe el marco).

   En modo "local" hay un solo móvil y las dos manos viven en api.st, que no se
   sincroniza con nada; entre turnos va api.passScreen para que nadie mire.

   CANTIDADES (verificadas, reglamento de Jaipur)
   ----------------------------------------------
   55 cartas: 6 rubíes, 6 oro, 6 plata, 8 telas, 8 especias, 10 cuero, 11 camellos.
   38 fichas de mercancía:
     rubíes  7 7 5 5 5          telas     5 3 3 2 2 1 1
     oro     6 6 5 5 5          especias  5 3 3 2 2 1 1
     plata   5 5 5 5 5          cuero     4 3 2 1 1 1 1 1 1
   18 fichas de bonificación en tres pilas (1-3, 4-6 y 8-10 rupias):
     3 cartas  3 3 2 2 2 1 1  (7)
     4 cartas  6 6 5 5 4 4    (6)
     5 cartas  10 10 9 8 8    (5)
   1 ficha de camellos (5 rupias) · 3 sellos de excelencia.
   ===================================================================== */
(() => {
  const J = window.JUEGOS;
  if (!J) return;
  const P = J.P;
  const esc = window.JP.esc;
  const swap = t => (t === "A" ? "V" : "A");
  const sum = a => a.reduce((x, y) => x + y, 0);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ------------------------------------------------------------------
     Mercancías
     ------------------------------------------------------------------ */
  const GOODS = ["rubi", "oro", "plata", "tela", "espe", "cuero"];
  const MERC = {
    rubi: { name: "Rubíes", one: "rubí", lbl: "rubíes", em: "◆", n: 6, tok: [7, 7, 5, 5, 5], min: 2, css: "#b9363f", ink: "#fff", ring: "#8e2931" },
    oro: { name: "Oro", one: "oro", lbl: "de oro", em: "★", n: 6, tok: [6, 6, 5, 5, 5], min: 2, css: "#d6a53a", ink: "#45330d", ring: "#b1872b" },
    plata: { name: "Plata", one: "plata", lbl: "de plata", em: "●", n: 6, tok: [5, 5, 5, 5, 5], min: 2, css: "#9aa4ad", ink: "#20242a", ring: "#7a848d" },
    tela: { name: "Telas", one: "tela", lbl: "telas", em: "▦", n: 8, tok: [5, 3, 3, 2, 2, 1, 1], min: 1, css: "#2f6aa8", ink: "#fff", ring: "#24527f" },
    espe: { name: "Especias", one: "especia", lbl: "especias", em: "✿", n: 8, tok: [5, 3, 3, 2, 2, 1, 1], min: 1, css: "#2f8f5b", ink: "#fff", ring: "#236e46" },
    cuero: { name: "Cuero", one: "cuero", lbl: "de cuero", em: "❖", n: 10, tok: [4, 3, 2, 1, 1, 1, 1, 1, 1], min: 1, css: "#8a6334", ink: "#fff", ring: "#6b4c27" }
  };
  const CAM = { name: "Camellos", one: "camello", em: "🐪", n: 11, css: "#f0e4cd", ink: "#6b5420", ring: "#d9c49a" };
  const look = c => (c === "cam" ? CAM : MERC[c]);

  // Fichas de bonificación: 7 + 6 + 5 = 18, como en la caja.
  const BON = { 3: [3, 3, 2, 2, 2, 1, 1], 4: [6, 6, 5, 5, 4, 4], 5: [10, 10, 9, 8, 8] };

  const MANO_MAX = 7;
  const CAM_TOK = 5;
  const SELLOS_GANAR = 2;

  /* ------------------------------------------------------------------
     Estado · solo lo público va a pushState (ver cabecera)
     ------------------------------------------------------------------ */
  function freshRound(st, first) {
    const deck = [];
    GOODS.forEach(g => { for (let i = 0; i < MERC[g].n; i++) deck.push(g); });
    for (let i = 0; i < CAM.n - 3; i++) deck.push("cam");   // 3 camellos salen ya al mercado
    shuffle(deck);
    st.deck = deck;
    st.market = ["cam", "cam", "cam"];
    while (st.market.length < 5) st.market.push(st.deck.pop());
    st.piles = {}; GOODS.forEach(g => st.piles[g] = MERC[g].tok.slice());
    st.bp = { 3: shuffle(BON[3].slice()), 4: shuffle(BON[4].slice()), 5: shuffle(BON[5].slice()) };
    st.hn = { A: 0, V: 0 };
    st.herd = { A: 0, V: 0 };
    st.tok = { A: [], V: [] };
    st.bonN = { A: 0, V: 0 };
    st.dealt = { A: 0, V: 0 };
    st.rev = { A: null, V: null };
    st.first = first;
    st.t = first;
    st.ph = "deal";
    st.endBy = null; st.endTxt = ""; st.camelTok = null;
    st.sealDone = 0; st.roundW = null; st.msg = ""; st.log = [];
    return st;
  }

  function newGame(first) {
    // Ojo: aquí NO se crean st.hand ni st.bon. En modo online este objeto es
    // justo lo que viaja al otro móvil, y no debe tener ni el hueco para una
    // mano. Las crea el modo local, que no sincroniza nada.
    const st = {
      gid: Math.random().toString(36).slice(2) + Date.now().toString(36),
      round: 1, seals: { A: 0, V: 0 }
    };
    return freshRound(st, first || (Math.random() < .5 ? "A" : "V"));
  }

  // La partida se acaba sola cuando alguien junta 2 sellos. No hace falta una
  // bandera "over" en el estado: los dos móviles lo deducen de los sellos, que
  // es lo que viaja. Así el que pierde también ve el final (ver onData).
  const winnerOf = st => (st && st.seals
    ? (st.seals.A >= SELLOS_GANAR ? "A" : st.seals.V >= SELLOS_GANAR ? "V" : null)
    : null);

  /* ---- acceso a lo privado: null = "esto no lo puedo saber" ---- */
  function hand(api, who) {
    if (api.mode === "online") return who === api.me ? api.priv.hand : null;
    return (api.st.hand || {})[who] || null;
  }
  function bons(api, who) {
    if (api.mode === "online") return who === api.me ? api.priv.bon : null;
    return (api.st.bon || {})[who] || null;
  }
  function setHand(api, who, arr) {
    if (api.mode === "online") { if (who === api.me) api.priv.hand = arr; }
    else { api.st.hand = api.st.hand || { A: [], V: [] }; api.st.hand[who] = arr; }
    api.st.hn[who] = arr.length;
  }
  function syncHn(api, who) {
    const h = hand(api, who);
    if (h) api.st.hn[who] = h.length;
  }

  /* ------------------------------------------------------------------
     Reglas
     ------------------------------------------------------------------ */
  function refill(st) {
    while (st.market.length < 5) {
      if (!st.deck.length) { st.endBy = "mazo"; return; }   // la ronda acaba aquí
      st.market.push(st.deck.pop());
    }
  }

  function dealTo(api, who) {
    const st = api.st, h = [];
    for (let k = 0; k < 5; k++) {
      const c = st.deck.pop();
      if (!c) break;
      if (c === "cam") st.herd[who]++; else h.push(c);      // los camellos van al rebaño
    }
    setHand(api, who, h);
    // Ronda nueva, fichas de bonificación nuevas (si no, el móvil que no pulsa
    // «Ronda 2» arrastraría las de la ronda anterior al recuento).
    if (api.mode === "online" && who === api.me) api.priv.bon = [];
    st.dealt[who] = 1;
    // El reparto va por turnos aposta. Los dos móviles escriben en el mismo
    // documento y gana el último que escribe: si se repartieran a la vez, uno
    // de los dos repartos se perdería. Primero el que empieza, luego el otro.
    if (st.dealt.A && st.dealt.V) { st.ph = "play"; st.t = st.first; }
    else st.t = swap(who);
  }

  const depleted = st => GOODS.filter(g => !st.piles[g].length).length;
  const roundEnds = st => st.endBy === "mazo" || depleted(st) >= 3;

  function roundTotal(st, who) {
    const b = st.rev[who] ? sum(st.rev[who]) : 0;
    return sum(st.tok[who]) + b + (st.camelTok === who ? CAM_TOK : 0);
  }

  function closeRound(api) {
    const st = api.st;
    st.ph = "score";
    st.endTxt = st.endBy === "mazo" ? "se acabó el mazo" : "tres pilas de mercancía agotadas";
    st.camelTok = st.herd.A > st.herd.V ? "A" : st.herd.V > st.herd.A ? "V" : "-";
    if (api.mode === "online") st.rev[api.me] = (api.priv.bon || []).slice();
    else { const b = st.bon || { A: [], V: [] }; st.rev = { A: (b.A || []).slice(), V: (b.V || []).slice() }; }
    if (st.rev.A && st.rev.V) awardSeal(st);
  }

  // Desempates del reglamento: más rupias, más fichas de bonificación, más
  // fichas de mercancía. Si todo empata, el sello no es de nadie.
  function awardSeal(st) {
    if (st.sealDone) return;
    st.sealDone = 1;
    const ta = roundTotal(st, "A"), tv = roundTotal(st, "V");
    let w = ta > tv ? "A" : tv > ta ? "V" : null;
    if (!w) {
      const ba = st.rev.A.length, bv = st.rev.V.length;
      w = ba > bv ? "A" : bv > ba ? "V" : null;
      if (!w) {
        const ga = st.tok.A.length, gv = st.tok.V.length;
        w = ga > gv ? "A" : gv > ga ? "V" : null;
      }
    }
    st.roundW = w;
    if (w) st.seals[w]++;
  }

  // El estado compartido sigue estando completo para el otro móvil: solo falta
  // que ese móvil publique SUS fichas de bonificación.
  function ensureReveal(api) {
    const st = api.st;
    if (st.ph !== "score" || api.mode !== "online" || st.rev[api.me]) return false;
    st.rev[api.me] = (api.priv.bon || []).slice();
    if (st.rev.A && st.rev.V) awardSeal(st);
    api.pushState(st);
    return true;
  }

  function nextRound(api) {
    const st = api.st;
    if (st.ph !== "score" || winnerOf(st)) return;
    api.note = "";
    st.round++;
    // Empieza la ronda nueva quien perdió la anterior.
    freshRound(st, st.roundW ? swap(st.roundW) : swap(st.first));
    if (api.mode === "online") { api.priv = { hand: [], bon: [] }; dealTo(api, api.me); api.pushState(st); paint(api); }
    else {
      st.hand = { A: [], V: [] }; st.bon = { A: [], V: [] };
      dealTo(api, "A"); dealTo(api, "V");
      api.note = "";
      startLocalTurn(api);
    }
  }

  /* ------------------------------------------------------------------
     Estilos
     ------------------------------------------------------------------ */
  const CSS = `
  .bz{padding:8px 10px 24px;max-width:560px;margin:auto}
  .bzbar{display:flex;align-items:center;gap:7px;border:1px solid var(--line);background:#fff;border-radius:14px;padding:7px 9px;margin:6px 0;flex-wrap:wrap}
  .bzbar.me{border-width:2px}
  .bzbar .nm{font-weight:900;font-size:.85rem}
  .bzbar .st{font-size:.76rem;font-weight:850;color:var(--muted);white-space:nowrap}
  .bzbar .st b{color:var(--ink);font-size:.92rem}
  .bzlab{font-size:.66rem;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:10px 0 3px;display:flex;align-items:center;gap:6px}
  .bzlab i{font-style:normal;font-weight:800;letter-spacing:0;text-transform:none;color:var(--muted);opacity:.85}
  .bzrow{display:flex;gap:5px;flex-wrap:wrap}
  .bzc{width:56px;min-height:70px;border-radius:12px;border:2px solid;padding:4px 2px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-weight:900;font-size:1.15rem;line-height:1}
  .bzc small{font-size:.54rem;font-weight:850;letter-spacing:.01em;text-align:center;line-height:1.1;opacity:.92}
  .bzc.on{outline:3px solid var(--red);outline-offset:2px}
  .bzc.dead{opacity:.72}
  .bzc.back{background:repeating-linear-gradient(45deg,#cfc6b6,#cfc6b6 5px,#c3b9a7 5px,#c3b9a7 10px);border-color:#b3a894;color:transparent}
  .bzmk .bzc{width:62px}
  .bzpiles{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin-top:3px}
  .bzp{border:1.5px solid var(--line);border-radius:11px;background:#fff;padding:5px 2px;text-align:center}
  .bzp .e{font-size:.95rem;line-height:1.1}
  .bzp .v{font-size:1.1rem;font-weight:900;letter-spacing:-.04em;line-height:1.1}
  .bzp .q{font-size:.56rem;font-weight:850;color:var(--muted);line-height:1.2}
  .bzp.out{opacity:.4;background:#f3efe8}
  .bzp.out .v{font-size:.72rem}
  .bzbons{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:7px 0 0;font-size:.7rem;font-weight:850;color:var(--muted)}
  .bzbons span{border:1.5px solid #ddc99a;background:#fbf6ec;border-radius:9px;padding:3px 7px;color:#6b5420}
  .bzacts{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin:10px 0 2px}
  .bzmsg{text-align:center;font-size:.85rem;font-weight:800;margin:4px 0;min-height:19px}
  .bznote{text-align:center;font-size:.76rem;font-weight:800;color:#6b5420;background:#fbf6ec;border:1.5px solid #ddc99a;border-radius:11px;padding:6px 9px;margin:6px 0}
  .bzherd{display:flex;align-items:center;gap:7px;justify-content:center;font-weight:850;font-size:.82rem;margin:7px 0;flex-wrap:wrap}
  .bzherd .n{font-size:1.25rem;font-weight:900;letter-spacing:-.03em}
  .bzchips{display:flex;gap:4px;flex-wrap:wrap;justify-content:center;margin-top:4px}
  .bzchip{min-width:20px;height:20px;padding:0 4px;border-radius:50%;display:grid;place-items:center;font-size:.64rem;font-weight:900;border:1.5px solid}
  .bzsc{border:1px solid var(--line);background:#fff;border-radius:16px;padding:12px;margin:8px 0}
  .bzsc h4{margin:0 0 8px;font-size:1.05rem;letter-spacing:-.03em}
  .bzsc table{width:100%;border-collapse:collapse;font-size:.82rem}
  .bzsc td,.bzsc th{padding:4px 2px;text-align:right;border-bottom:1px solid var(--line)}
  .bzsc th:first-child,.bzsc td:first-child{text-align:left;font-weight:800}
  .bzsc tr.tot td{font-weight:900;font-size:1rem;border-bottom:0}
  .bzwait{text-align:center;font-size:.82rem;color:var(--muted);font-weight:800;padding:8px 0}
  .bzlog{font-size:.72rem;color:var(--muted);text-align:center;margin-top:10px;line-height:1.5}
  .bztut{position:fixed;left:10px;right:10px;bottom:10px;z-index:30;background:#20242a;color:#fff;border-radius:18px;padding:14px 16px;box-shadow:0 14px 40px rgba(0,0,0,.3)}
  .bztut > b{display:block;font-size:.95rem;margin-bottom:4px}
  .bztut p{margin:0;font-size:.86rem;line-height:1.45;opacity:.94}
  .bztut p b{display:inline;font-size:inherit;font-weight:900;margin:0}
  .bztut .row{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}
  .bztut button{border:0;border-radius:999px;padding:9px 15px;font-weight:850;font-size:.82rem;background:#fff;color:#20242a}
  .bztut button.ghost{background:rgba(255,255,255,.16);color:#fff}
  `;
  (() => {
    if (document.getElementById("bzCSS")) return;
    const s = document.createElement("style"); s.id = "bzCSS"; s.textContent = CSS;
    document.head.appendChild(s);
  })();

  /* ------------------------------------------------------------------
     Pintado
     ------------------------------------------------------------------ */
  function cardHTML(c, cls, data) {
    const L = look(c);
    return `<button class="bzc ${cls || ""}" ${data || ""}
      style="background:${L.css};color:${L.ink};border-color:${L.ring}">${L.em}<small>${esc(L.one)}</small></button>`;
  }
  const backHTML = n => Array(Math.max(0, n)).fill(`<span class="bzc back">·</span>`).join("");

  function chip(v, L) {
    return `<span class="bzchip" style="background:${L.css};color:${L.ink};border-color:${L.ring}">${v}</span>`;
  }

  function barHTML(api, who, isMe) {
    const st = api.st;
    const mine = bons(api, who);
    return `<div class="bzbar ${isMe ? "me" : ""}" style="border-color:${P[who].color}">
      <span class="nm" style="color:${P[who].color}">${esc(P[who].name)}</span>
      <span class="st">🏅 <b>${st.seals[who]}</b></span>
      <span class="st">💰 <b>${sum(st.tok[who])}</b></span>
      <span class="st">🐪 <b>${st.herd[who]}</b></span>
      <span class="st">🃏 <b>${st.hn[who]}</b>/${MANO_MAX}</span>
      <span class="st" style="margin-left:auto">🎁 <b>${st.bonN[who]}</b>${mine && mine.length ? ` (${sum(mine)})` : ""}</span>
    </div>`;
  }

  function pilesHTML(st) {
    return `<div class="bzpiles">${GOODS.map(g => {
      const p = st.piles[g], L = MERC[g];
      return `<div class="bzp ${p.length ? "" : "out"}">
        <div class="e" style="color:${L.ring}">${L.em}</div>
        <div class="v">${p.length ? p[0] : "vacía"}</div>
        <div class="q">${p.length ? `quedan ${p.length}` : "agotada"}</div>
      </div>`;
    }).join("")}</div>`;
  }

  function scoreHTML(api) {
    const st = api.st;
    const line = (lab, fa, fv) => `<tr><td>${lab}</td><td>${fa}</td><td>${fv}</td></tr>`;
    const bon = who => st.rev[who] ? sum(st.rev[who]) : "—";
    const ready = st.rev.A && st.rev.V;
    const w = st.roundW;
    return `<div class="bzsc">
      <h4>Fin de la ronda ${st.round} · ${esc(st.endTxt)}</h4>
      <table>
        <tr><th></th><th style="color:${P.A.color}">${esc(P.A.short)}</th><th style="color:${P.V.color}">${esc(P.V.short)}</th></tr>
        ${line("Fichas de mercancía", sum(st.tok.A), sum(st.tok.V))}
        ${line("Fichas de bonificación", bon("A"), bon("V"))}
        ${line(`Camellos (${st.herd.A}–${st.herd.V})`, st.camelTok === "A" ? CAM_TOK : 0, st.camelTok === "V" ? CAM_TOK : 0)}
        <tr class="tot"><td>Rupias</td><td>${ready ? roundTotal(st, "A") : "—"}</td><td>${ready ? roundTotal(st, "V") : "—"}</td></tr>
      </table>
      ${ready
        ? `<p class="bzwait" style="color:${w ? P[w].color : "var(--muted)"}">${w ? `Sello de excelencia para ${esc(P[w].name)} · ${st.seals.A}–${st.seals.V}` : "Empate absoluto: el sello no es de nadie."}</p>`
        : `<p class="bzwait">Esperando a que ${esc(P[swap(api.me)].name)} descubra sus fichas de bonificación…</p>`}
    </div>`;
  }

  function paint(api) {
    const st = api.st;
    const online = api.mode === "online";

    /* ---- final de partida: se canta una sola vez ---- */
    const win = winnerOf(st);
    if (win) {
      if (api.ended) return;
      api.ended = true;
      // BAZAR_FIX_87: NO se borra el estado. Este móvil puede ser el que acaba de
      // publicar el recuento final, y si lo borra el otro no se entera nunca del
      // final y se queda esperando. Que no resucite ya lo evitan start (crea
      // partida nueva si la guardada está terminada) y onData (api.ended).
      const detail = `Sellos ${st.seals.A}–${st.seals.V} · ${st.round} ronda${st.round === 1 ? "" : "s"}`;
      // Con dos móviles la partida solo se apunta UNA vez en el torneo: lo hace
      // el móvil del que gana. El otro ve el mismo final, sin registrarlo.
      if (!online || win === api.me) api.finish(win, detail);
      else endPanel(api, win, detail);
      return;
    }

    const me = online ? api.me : (st.t || st.first);
    const foe = swap(me);
    const sel = api.sel || (api.sel = { m: [], h: [], c: 0 });

    /* ---- reparto privado: cada móvil se roba sus propias cartas ---- */
    if (st.ph === "deal") {
      if (!online) {
        if (!st.dealt.A) dealTo(api, "A");
        if (!st.dealt.V) dealTo(api, "V");
      } else {
        if (!st.dealt[api.me] && st.t === api.me) { dealTo(api, api.me); api.pushState(st); }
        if (st.ph === "deal") {
          api.host.innerHTML = `<div class="bz">${barHTML(api, foe, false)}
            <p class="bzwait">${st.dealt[api.me]
              ? `Ya tienes tus 5 cartas. Esperando a que ${esc(P[foe].name)} coja las suyas…`
              : `${esc(P[foe].name)} está cogiendo sus cartas. Ahora van las tuyas…`}</p>
            ${st.dealt[api.me] ? `<div class="bzlab">Tu mano</div><div class="bzrow">${handRow(api, me, false)}</div>` : ""}
            ${barHTML(api, me, true)}</div>`;
          api.setScore(st.seals.A, st.seals.V);
          return;
        }
      }
    }

    /* ---- fin de ronda ---- */
    if (st.ph === "score") {
      if (ensureReveal(api)) { paint(api); return; }   // puede cerrar la partida
      const ready = st.rev.A && st.rev.V;
      // El botón de seguir lo tiene quien empieza la ronda siguiente: el que
      // perdió esta. Así nunca lo pulsan los dos a la vez.
      const starter = st.roundW ? swap(st.roundW) : swap(st.first);
      const canGo = ready && (!online || starter === api.me);
      api.host.innerHTML = `<div class="bz">
        ${barHTML(api, foe, false)}
        ${scoreHTML(api)}
        <div class="bzacts">${canGo
          ? `<button class="btn red big" data-bz="next">Ronda ${st.round + 1}</button>`
          : ready ? `<p class="bzwait">Empieza ${esc(P[starter].name)}, que perdió la ronda.</p>` : ""}</div>
        ${barHTML(api, me, true)}
      </div>`;
      api.host.querySelectorAll('[data-bz="next"]').forEach(b => b.addEventListener("click", () => nextRound(api)));
      api.setScore(st.seals.A, st.seals.V);
      return;
    }

    /* ---- turno normal ---- */
    const canAct = online ? st.t === api.me : true;
    const myHand = hand(api, me) || [];
    const hidden = !online && api.tmp && api.tmp.hide;
    const mkSel = sel.m.map(i => st.market[i]);
    const hSel = sel.h.map(i => myHand[i]);
    const cams = st.market.filter(c => c === "cam").length;
    const hn = st.hn[me];

    const acts = legalActions(api, me, sel, mkSel, hSel, cams, hn, canAct);

    const market = st.market.map((c, i) => {
      const on = sel.m.includes(i);
      const cam = c === "cam";
      return cardHTML(c, `${on ? "on" : ""} ${cam ? "dead" : ""}`, `data-bz="mk" data-i="${i}"`);
    }).join("");

    const turnTxt = online
      ? (st.t === api.me ? "Te toca" : `Le toca a ${P[st.t].name}`)
      : `Le toca a ${P[st.t].name}`;

    api.host.innerHTML = `<div class="bz">
      ${barHTML(api, foe, false)}
      <div class="bzlab">Mano de ${esc(P[foe].short)} <i>· ${st.hn[foe]} ${st.hn[foe] === 1 ? "carta, secreta" : "cartas, secretas"}</i></div>
      <div class="bzrow">${backHTML(st.hn[foe]) || `<span class="bzwait">sin cartas</span>`}</div>

      <div class="bzmsg" style="color:${P[st.t].color}">${esc(st.msg || turnTxt)}</div>

      <div class="bzlab">Mercado <i>· 5 cartas · mazo: ${st.deck.length}</i></div>
      <div class="bzrow bzmk">${market}</div>

      <div class="bzlab">Pilas de fichas <i>· cobras siempre las de arriba</i></div>
      ${pilesHTML(st)}
      <div class="bzbons">
        <span>🎁 3 cartas: ${st.bp[3].length}</span>
        <span>🎁 4 cartas: ${st.bp[4].length}</span>
        <span>🎁 5 cartas: ${st.bp[5].length}</span>
      </div>

      <div class="bzacts">${acts.buttons}</div>
      ${acts.hint ? `<div class="bzwait">${esc(acts.hint)}</div>` : ""}
      ${api.note ? `<div class="bznote">${esc(api.note)}</div>` : ""}

      <div class="bzherd">
        <span>Tu rebaño</span><span class="n">${CAM.em} ${st.herd[me]}</span>
        ${canAct && st.herd[me] > 0 ? `<button class="btn small" data-bz="cm" data-d="1">+ camello al cambio</button>` : ""}
        ${sel.c > 0 ? `<button class="btn small soft" data-bz="cm" data-d="-1">− ${sel.c} al cambio</button>` : ""}
      </div>

      <div class="bzlab">Tu mano <i>· ${hn}/${MANO_MAX}${hidden ? " · tapada" : ""}</i></div>
      <div class="bzrow">${hidden
        ? backHTML(hn)
        : (myHand.map((c, i) => cardHTML(c, sel.h.includes(i) ? "on" : "", `data-bz="hd" data-i="${i}"`)).join("") || `<span class="bzwait">sin cartas</span>`)}</div>
      ${myBonHTML(api, me)}
      ${barHTML(api, me, true)}
      <div class="bzacts"><button class="btn small" data-bz="help">¿Cómo se juega?</button></div>
      ${st.log.length ? `<div class="bzlog">${st.log.slice(0, 3).map(esc).join("<br>")}</div>` : ""}
    </div>`;

    bind(api, me, canAct, acts);
    api.setScore(st.seals.A, st.seals.V);
  }

  function handRow(api, who, tappable) {
    const h = hand(api, who);
    if (!h) return backHTML(api.st.hn[who]);
    return h.map((c, i) => cardHTML(c, "", tappable ? `data-bz="hd" data-i="${i}"` : "")).join("") || `<span class="bzwait">sin cartas</span>`;
  }

  function myBonHTML(api, who) {
    const b = bons(api, who);
    if (!b || !b.length) return "";
    return `<div class="bzchips">${b.map(v => chip(v, { css: "#fbf6ec", ink: "#6b5420", ring: "#ddc99a" })).join("")}
      <span class="st" style="font-size:.7rem;font-weight:850;color:var(--muted);align-self:center">tus fichas de bonificación</span></div>`;
  }

  /* ------------------------------------------------------------------
     Qué se puede hacer con lo que hay seleccionado
     ------------------------------------------------------------------ */
  function legalActions(api, me, sel, mkSel, hSel, cams, hn, canAct) {
    const st = api.st;
    const n = sel.m.length, give = sel.h.length + sel.c;
    const out = { buttons: "", hint: "", one: false, swap: false, cam: false, sell: null };
    if (!canAct) { out.hint = "Mirando. Le toca al otro."; return out; }

    // A · coger una sola carta de mercancía
    out.one = n === 1 && !mkSel.includes("cam") && sel.h.length === 0 && sel.c === 0 && hn < MANO_MAX;
    // B · intercambio: n cartas del mercado por n tuyas (mano o camellos del rebaño)
    const overlap = hSel.some(g => mkSel.includes(g));
    out.swap = n >= 2 && n === give && !mkSel.includes("cam") && !overlap
      && sel.c <= st.herd[me] && (hn - sel.h.length + n) <= MANO_MAX;
    // C · todos los camellos del mercado
    out.cam = cams > 0 && n === 0 && sel.h.length === 0 && sel.c === 0;
    // Vender
    const g = hSel.length && hSel.every(x => x === hSel[0]) ? hSel[0] : null;
    if (g && n === 0 && sel.c === 0 && hSel.length >= MERC[g].min) {
      const got = st.piles[g].slice(0, hSel.length);
      const k = hSel.length >= 5 ? 5 : hSel.length;
      out.sell = { g, n: hSel.length, win: sum(got), bonus: hSel.length >= 3 && st.bp[k].length ? k : 0 };
    }

    const b = [];
    if (out.one) b.push(`<button class="btn red" data-bz="one">Coger esta carta</button>`);
    if (out.swap) b.push(`<button class="btn red" data-bz="swap">Intercambiar ${n} por ${n}</button>`);
    if (out.cam) b.push(`<button class="btn" data-bz="cam">Coger los ${cams} camello${cams === 1 ? "" : "s"}</button>`);
    if (out.sell) b.push(`<button class="btn red" data-bz="sell">Vender ${out.sell.n} ${esc(MERC[out.sell.g].lbl)} · ${out.sell.win} 💰${out.sell.bonus ? " + 🎁" : ""}</button>`);
    if (sel.m.length || sel.h.length || sel.c) b.push(`<button class="btn soft" data-bz="clear">Quitar selección</button>`);
    out.buttons = b.join("");

    if (!b.length) out.hint = "Toca cartas del mercado para cogerlas, o cartas de tu mano para venderlas.";
    else if (!out.one && !out.swap && !out.sell && (sel.m.length || sel.h.length)) {
      if (hn >= MANO_MAX && sel.m.length === 1) out.hint = `Tienes ${MANO_MAX} cartas, el máximo. Vende o intercambia.`;
      else if (sel.m.length === 1 && sel.h.length === 1) out.hint = "Una por una no vale: el intercambio es de 2 cartas o más.";
      else if (sel.m.length && sel.h.length) out.hint = "El intercambio pide el mismo número de cartas, y no puedes dar del mismo tipo que coges.";
      else if (hSel.length && hSel.every(x => x === hSel[0]) && hSel.length < MERC[hSel[0]].min) out.hint = "Rubíes, oro y plata solo se venden de dos en adelante.";
      else if (hSel.length) out.hint = "Para vender, todas las cartas tienen que ser del mismo tipo.";
    }
    return out;
  }

  /* ------------------------------------------------------------------
     Acciones
     ------------------------------------------------------------------ */
  function bind(api, me, canAct, acts) {
    const st = api.st, sel = api.sel;
    const q = s => api.host.querySelectorAll(s);
    q('[data-bz="help"]').forEach(b => b.addEventListener("click", openHelp));
    if (!canAct) return;

    q('[data-bz="mk"]').forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i;
      if (st.market[i] === "cam") { st.msg = "Los camellos se cogen todos de golpe, con su botón."; paint(api); return; }
      sel.m = sel.m.includes(i) ? sel.m.filter(x => x !== i) : sel.m.concat(i);
      st.msg = ""; paint(api);
    }));

    q('[data-bz="hd"]').forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i;
      sel.h = sel.h.includes(i) ? sel.h.filter(x => x !== i) : sel.h.concat(i);
      st.msg = ""; paint(api);
    }));

    q('[data-bz="cm"]').forEach(b => b.addEventListener("click", () => {
      const d = +b.dataset.d;
      sel.c = d > 0 ? Math.min(st.herd[me], sel.c + 1) : 0;
      st.msg = ""; paint(api);
    }));

    q('[data-bz="clear"]').forEach(b => b.addEventListener("click", () => {
      sel.m = []; sel.h = []; sel.c = 0; st.msg = ""; paint(api);
    }));

    q('[data-bz="one"]').forEach(b => b.addEventListener("click", () => {
      if (!acts.one) return;
      const h = hand(api, me);
      const [c] = st.market.splice(sel.m[0], 1);
      h.push(c); syncHn(api, me);
      refill(st);
      endTurn(api, `ha cogido ${MERC[c].one} del mercado`);
    }));

    q('[data-bz="swap"]').forEach(b => b.addEventListener("click", () => {
      if (!acts.swap) return;
      const h = hand(api, me);
      const taken = sel.m.map(i => st.market[i]);
      const given = sel.h.map(i => h[i]);
      sel.m.slice().sort((a, b2) => b2 - a).forEach(i => st.market.splice(i, 1));
      sel.h.slice().sort((a, b2) => b2 - a).forEach(i => h.splice(i, 1));
      st.herd[me] -= sel.c;
      h.push(...taken); syncHn(api, me);
      st.market.push(...given, ...Array(sel.c).fill("cam"));
      endTurn(api, `ha intercambiado ${taken.length} carta${taken.length === 1 ? "" : "s"} del mercado`);
    }));

    q('[data-bz="cam"]').forEach(b => b.addEventListener("click", () => {
      if (!acts.cam) return;
      const n = st.market.filter(c => c === "cam").length;
      st.market = st.market.filter(c => c !== "cam");
      st.herd[me] += n;
      refill(st);
      endTurn(api, `se ha llevado ${n} camello${n === 1 ? "" : "s"}`);
    }));

    q('[data-bz="sell"]').forEach(b => b.addEventListener("click", () => {
      const s = acts.sell;
      if (!s) return;
      const h = hand(api, me);
      sel.h.slice().sort((a, b2) => b2 - a).forEach(i => h.splice(i, 1));
      syncHn(api, me);
      const got = st.piles[s.g].splice(0, s.n);
      st.tok[me].push(...got);
      api.note = "";
      if (s.bonus) {
        const v = st.bp[s.bonus].pop();
        if (v !== undefined) {
          const mine = bons(api, me);
          if (mine) mine.push(v);
          st.bonN[me]++;
          // El valor es secreto: se queda en este móvil, nunca en el estado común.
          api.note = `Ficha de bonificación por vender ${s.n} de golpe: ${v} rupias. Es secreta hasta el final de la ronda.`;
        }
      }
      endTurn(api, `ha vendido ${s.n} ${MERC[s.g].lbl} por ${sum(got)} rupias${s.bonus ? " + bonificación" : ""}`);
    }));
  }

  function endTurn(api, line) {
    const st = api.st;
    api.sel = { m: [], h: [], c: 0 };
    st.log.unshift(`${P[st.t].name} ${line}.`);
    st.log = st.log.slice(0, 6);

    if (roundEnds(st)) {
      closeRound(api);
      if (api.mode === "online") api.pushState(st);
      paint(api);
      return;
    }
    if (api.solo) { st.msg = ""; paint(api); return; }      // tutorial: no se pasa el móvil
    st.t = swap(st.t); st.msg = "";
    if (api.mode === "online") { api.pushState(st); paint(api); return; }
    startLocalTurn(api);
  }

  // Un solo móvil: tapamos la mano, pintamos y pedimos el relevo.
  function startLocalTurn(api) {
    api.tmp = api.tmp || {};
    api.tmp.hide = 1;
    api.note = "";
    api.sel = { m: [], h: [], c: 0 };
    paint(api);
    api.passScreen(api.st.t, () => { api.tmp.hide = 0; paint(api); },
      "Tus cartas son secretas: que el otro no mire la pantalla.");
  }

  /* ------------------------------------------------------------------
     Ayuda · los diálogos van sobre .gmover, nunca en api.host
     ------------------------------------------------------------------ */
  let modalOpen = 0;

  function openHelp() {
    modalOpen++;
    const d = document.createElement("div");
    d.className = "gmend"; d.style.zIndex = 50;
    d.innerHTML = `<div class="box" style="max-width:420px;text-align:left;max-height:82vh;overflow:auto">
      <h3>Cómo se juega</h3>
      <p style="text-align:left"><b>En tu turno, o coges cartas o vendes.</b> Nunca las dos cosas.</p>
      <p style="text-align:left"><b>Coger</b> (el mercado tiene 5 cartas):<br>
      · Una sola carta de mercancía.<br>
      · Varias, devolviendo el mismo número de las tuyas (valen camellos del rebaño). Nunca 1 por 1, y no puedes devolver del mismo tipo que coges.<br>
      · Todos los camellos del mercado de golpe.</p>
      <p style="text-align:left"><b>Vender:</b> cartas de un mismo tipo. Cobras las fichas de arriba de esa pila, que son las que más valen. Si vendes 3, 4 o 5 de golpe te llevas además una ficha de bonificación al azar (1–3, 4–6 u 8–10 rupias), secreta hasta el final. <b>Rubíes, oro y plata solo se venden de dos en adelante.</b></p>
      <p style="text-align:left"><b>Mano:</b> 7 cartas como máximo. Los camellos no cuentan: van al rebaño.</p>
      <p style="text-align:left"><b>Fin de ronda:</b> cuando se agotan tres pilas de mercancía o se acaba el mazo. Quien tenga más camellos se lleva la ficha de camellos (5 rupias); si empatan, nadie. Quien más rupias tenga se lleva el sello de excelencia.</p>
      <p style="text-align:left"><b>Gana la partida</b> quien consiga 2 sellos, o sea quien gane dos rondas.</p>
      <div class="row"><button class="btn red big" data-x="ok">Entendido</button></div>
    </div>`;
    (document.querySelector(".gmover") || document.body).appendChild(d);
    d.querySelector('[data-x="ok"]').addEventListener("click", () => {
      if (d.isConnected) { d.remove(); modalOpen = Math.max(0, modalOpen - 1); }
    });
  }

  /* ------------------------------------------------------------------
     Registro
     ------------------------------------------------------------------ */
  J.register({
    id: "bazar", name: "El Bazar", emoji: "🐪", kind: "turnos", online: true,
    desc: "Compra, vende y acapara camellos. Dos rondas ganadas y la partida es tuya: 15–20 minutos.",
    onlineNote: "Las manos son secretas. Con un móvil se va pasando entre turnos; con dos móviles cada uno ve solo sus cartas, que es como mejor está (hay que terminar la partida de una sentada).",
    start(api) {
      api.ended = false;
      api.sel = { m: [], h: [], c: 0 };
      api.tmp = {};
      api.note = "";
      api.paint = () => paint(api);

      if (api.mode === "online") {
        api.priv = { hand: [], bon: [] };
        const ex = api.readState();
        const usable = ex && ex.st && ex.st.gid && !winnerOf(ex.st)
          && Date.now() - (ex.at || 0) < 24 * 3600e3;
        if (usable) {
          api.st = ex.st;
          // La mano privada vive en memoria: si la app se recargó, no hay forma
          // honrada de recuperarla (no se guarda donde el rival pueda leerla).
          if (api.st.dealt[api.me] && (api.st.hn[api.me] > 0 || api.st.bonN[api.me] > 0)) {
            lostHandScreen(api);
            return;
          }
        } else {
          // Partida nueva: hay que PISAR lo que hubiera guardado, aunque exista,
          // o la partida terminada vuelve por sincronización.
          api.st = newGame();
          api.pushState(api.st);
        }
        paint(api);
        return;
      }

      api.st = newGame();
      api.st.hand = { A: [], V: [] };
      api.st.bon = { A: [], V: [] };
      dealTo(api, "A"); dealTo(api, "V");
      startLocalTurn(api);
    },
    onData(api) {
      if (modalOpen || api.ended || api.lost) return;     // diálogo abierto o partida cerrada
      const ex = api.readState();
      if (!ex || !ex.st) return;
      // Regla dura 3 con un matiz: aquí el estado terminado hay que APLICARLO,
      // porque el recuento final de la ronda lo publica siempre el otro móvil y
      // el que pierde se quedaría colgado esperando. Lo que de verdad hay que
      // ignorar son los restos de OTRA partida, y para eso está el gid.
      if (!ex.st.gid) return;
      if (ex.st.gid !== api.st.gid) {
        if (winnerOf(ex.st)) return;
        const virgen = s => s.ph === "deal" && s.round === 1;
        if (virgen(ex.st) && virgen(api.st)) {
          // Los dos han creado partida a la vez. Se queda la del gid más bajo.
          // Si la que hay publicada es la otra, la mía se vuelve a publicar: si
          // no, el documento común se quedaría con la que ya nadie quiere y los
          // dos móviles esperando al otro para siempre.
          if (ex.st.gid > api.st.gid) { api.pushState(api.st); return; }
        } else if (virgen(ex.st)) {
          // El otro ha empezado una partida nueva (no podía seguir esta, por
          // ejemplo porque se le recargó la app): me paso a la suya.
          api.note = `${P[swap(api.me)].name} ha empezado una partida nueva.`;
        } else return;
        api.priv = { hand: [], bon: [] };     // las cartas que me repartí ya no valen
        api.tmp = {};
      }
      if (JSON.stringify(ex.st) === JSON.stringify(api.st)) return;
      api.st = ex.st;
      api.sel = { m: [], h: [], c: 0 };
      paint(api);
    }
  });

  // Final visto desde el móvil que NO apunta el resultado (lo apuntó el otro).
  // Se cuelga del overlay, no de api.host.
  function endPanel(api, win, detail) {
    const d = document.createElement("div");
    d.className = "gmend"; d.style.zIndex = 40;
    d.innerHTML = `<div class="box">
      <div class="em">${win === api.me ? "🏆" : "🐪"}</div>
      <h3>Gana ${esc(P[win].name)}</h3>
      <p>${esc(detail)}</p>
      <div class="row">
        <button class="btn red big" data-gm="again" data-id="bazar">Otra</button>
        <button class="btn big" data-gm="close">Salir</button>
      </div>
    </div>`;
    (document.querySelector(".gmstage") || api.host).appendChild(d);
  }

  function lostHandScreen(api) {
    api.lost = 1;
    api.host.innerHTML = `<div class="bz"><div class="bzsc">
      <h4>No puedo recuperar tu mano</h4>
      <p style="font-size:.86rem;line-height:1.5;margin:0 0 10px">Hay una partida a medias, pero tus cartas eran secretas y vivían solo en este
      móvil: al recargarse la app se han perdido. No se guardan en el estado compartido a propósito, para que ${esc(P[swap(api.me)].name)} no pueda verlas.</p>
      <p style="font-size:.86rem;line-height:1.5;margin:0 0 10px"><b>Si es la primera vez que abres esta partida aquí</b>, seguramente los dos móviles están puestos como <b>${esc(P[api.me].name)}</b>. Sal del juego y, abajo del todo en Juegos, pulsa «Cambiar» en uno de los dos.</p>
      <div class="bzacts"><button class="btn red big" data-bz="fresh">Empezar partida nueva</button></div>
    </div></div>`;
    api.host.querySelector('[data-bz="fresh"]').addEventListener("click", () => {
      api.lost = 0;
      api.priv = { hand: [], bon: [] };
      api.st = newGame();
      api.pushState(api.st);
      paint(api);
    });
  }

  window.BAZAR = { nextRound, winnerOf, newGame, freshRound, paint, endTurn, GOODS, MERC, CAM, BON, MANO_MAX, shuffle };
})();
