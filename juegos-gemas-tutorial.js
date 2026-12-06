/* =====================================================================
   DUELO DE GEMAS · tutorial guiado e interactivo
   Reutiliza el motor de juegos-gemas.js a través de window.GEMAS.
   ===================================================================== */
(() => {
  const J = window.JUEGOS;
  if (!J) return;

  const G = () => window.GEMAS;          // el motor, ya cargado cuando se juega
  const COLS = ["d", "s", "e", "r", "o"];
  const ALLT = [...COLS, "p", "g"];

  /* El CSS del motor pone display:block a todos los <b> de la burbuja, que
     parte en dos las negritas del texto. Lo acotamos solo al título. */
  (() => {
    if (document.getElementById("gqTutCSS")) return;
    const s = document.createElement("style");
    s.id = "gqTutCSS";
    s.textContent = `.gqtut p b{display:inline;font-size:inherit;margin:0}
      .gqtut p{margin:0}
      .gqtut > b{display:block}`;
    document.head.appendChild(s);
  })();

  /* ---- mínimos duplicados del motor (no exportados) ---- */
  const totalTok = p => ALLT.reduce((a, c) => a + (p.tok[c] || 0), 0);
  const emptyPlayer = () => ({
    tok: { d: 0, s: 0, e: 0, r: 0, o: 0, p: 0, g: 0 },
    bon: { d: 0, s: 0, e: 0, r: 0, o: 0 },
    cards: [], res: [], pts: 0, cr: 0,
    ptsC: { d: 0, s: 0, e: 0, r: 0, o: 0 },
    priv: 0, royals: 0
  });
  function payFor(st, who, card) {               // misma lógica que el motor
    const pl = st.pl[who];
    for (const [c, n] of Object.entries(card.cost)) {
      let need = n - (c === "p" ? 0 : (pl.bon[c] || 0));
      if (need <= 0) continue;
      const use = Math.min(need, pl.tok[c] || 0);
      pl.tok[c] -= use; need -= use;
      if (need > 0) { pl.tok.g -= need; need = 0; }
      st.bag.push(...Array(use).fill(c));
    }
  }
  function takeCard(st, who, card, lv, i) {      // compra "a mano" para los saltos
    const pl = st.pl[who];
    payFor(st, who, card);
    pl.cards.push(card);
    if (card.bon && card.bon !== "*") pl.bon[card.bon] += card.bn;
    pl.pts += card.pts; pl.cr += card.cr;
    if (card.bon && card.bon !== "*" && card.pts) pl.ptsC[card.bon] += card.pts;
    st.rows[lv][i] = st.decks[lv].pop() || null;
  }

  /* ------------------------------------------------------------------
     Partida preparada · siempre la misma, para que las lecciones salgan
     ------------------------------------------------------------------ */
  //  0:r  1:r  2:r  3:s  4:e
  //  5:d  6:g  7:s  8:o  9:e
  // 10:o 11:e 12:d 13:p 14:s
  // 15:s 16:d 17:o 18:r 19:g
  // 20:e 21:p 22:g 23:d 24:o
  const BOARD = "r,r,r,s,e,d,g,s,o,e,o,e,d,p,s,s,d,o,r,g,e,p,g,d,o".split(",");

  const ROW1 = [
    { lv: 1, cost: { r: 3 }, bon: "s", bn: 1, pts: 0, cr: 1, ab: null },
    { lv: 1, cost: { s: 2, d: 1 }, bon: "r", bn: 1, pts: 1, cr: 1, ab: null },
    { lv: 1, cost: { e: 2 }, bon: "d", bn: 1, pts: 0, cr: 0, ab: "token" },
    { lv: 1, cost: { o: 1, d: 1, e: 1 }, bon: "r", bn: 1, pts: 0, cr: 0, ab: "priv" },
    { lv: 1, cost: { s: 2, e: 2 }, bon: "o", bn: 2, pts: 0, cr: 0, ab: null }
  ];
  const ROW2 = [
    { lv: 2, cost: { d: 4, s: 1 }, bon: "e", bn: 1, pts: 1, cr: 1, ab: "steal" },
    { lv: 2, cost: { e: 3, r: 3 }, bon: "o", bn: 1, pts: 2, cr: 0, ab: null },
    { lv: 2, cost: { o: 5 }, bon: "d", bn: 2, pts: 1, cr: 0, ab: "token" },
    { lv: 2, cost: { s: 2, e: 2, p: 1 }, bon: "r", bn: 1, pts: 0, cr: 2, ab: null }
  ];
  const ROW3 = [
    { lv: 3, cost: { s: 6, p: 2 }, bon: "e", bn: 1, pts: 4, cr: 0, ab: null },
    { lv: 3, cost: { e: 5, r: 3, p: 1 }, bon: "o", bn: 1, pts: 3, cr: 2, ab: "steal" },
    { lv: 3, cost: { d: 4, s: 4, p: 2 }, bon: null, bn: 0, pts: 6, cr: 0, ab: null }
  ];
  const SPARE1 = [
    { lv: 1, cost: { o: 2, r: 1 }, bon: "e", bn: 1, pts: 0, cr: 0, ab: "again" },
    { lv: 1, cost: { d: 3 }, bon: "o", bn: 1, pts: 0, cr: 1, ab: null },
    { lv: 1, cost: { e: 2, o: 2 }, bon: "s", bn: 2, pts: 0, cr: 0, ab: null },
    { lv: 1, cost: { r: 1, s: 1, e: 1 }, bon: "d", bn: 1, pts: 0, cr: 0, ab: "priv" }
  ];

  function tutorialGame() {
    return {
      bag: ["d", "s", "e", "r", "o", "d", "s"],
      board: BOARD.slice(),
      decks: { 1: SPARE1.slice(), 2: [], 3: [] },
      rows: { 1: ROW1.map(c => ({ ...c })), 2: ROW2.map(c => ({ ...c })), 3: ROW3.map(c => ({ ...c })) },
      privPool: 3,
      royals: [
        { pts: 3, ab: "again", txt: "Juegas otro turno", by: null },
        { pts: 3, ab: "steal", txt: "Robas una ficha al rival", by: null },
        { pts: 3, ab: "priv", txt: "Te llevas un privilegio", by: null },
        { pts: 3, ab: null, txt: "Solo prestigio", by: null }
      ],
      pl: { A: emptyPlayer(), V: emptyPlayer() },
      t: "A",
      sel: [], pend: null, log: [], over: 0, w: null, msg: ""
    };
  }

  /* ------------------------------------------------------------------
     Los pasos
     ------------------------------------------------------------------ */
  const STEPS = [
    {
      title: "Cómo se gana",
      body: "Tres formas, la que llegue antes: <b>20 de prestigio</b>, <b>10 de prestigio de un mismo color</b>, o <b>10 coronas</b>. Casi todas las partidas se deciden por la segunda o la tercera.",
      msg: "Mira la fila de la realeza y los contadores de arriba y abajo."
    },
    {
      title: "Coger fichas",
      body: "Hasta <b>3 fichas</b>, pegadas y en línea recta: horizontal, vertical o diagonal. Coge las tres de la cuarta fila: <b>zafiro, diamante y ónix</b>. Luego dale a «Coger 3 fichas».",
      msg: "Toca tres fichas seguidas en línea y confirma.",
      need: st => totalTok(st.pl.A) >= 3,
      done: "Eso es. El tablero se queda con huecos; se rellena cuando alguien quiere.",
      skip(st) {
        [15, 16, 17].forEach(i => { if (st.board[i]) { st.pl.A.tok[st.board[i]]++; st.board[i] = null; } });
      }
    },
    {
      title: "Tres del mismo color",
      body: "Puedes coger 3 iguales, pero tiene precio: <b>el rival se lleva un privilegio</b>. Coge los <b>tres rubíes</b> de la fila de arriba y fíjate en el contador 📜 de Violeta.",
      msg: "Los tres rubíes de arriba del todo.",
      need: st => st.pl.V.priv >= 1,
      done: "Ahí está: Violeta tiene un privilegio. Cógelos igualmente cuando te compense.",
      skip(st) {
        [0, 1, 2].forEach(i => { if (st.board[i]) { st.pl.A.tok[st.board[i]]++; st.board[i] = null; } });
        if (st.privPool > 0) { st.privPool--; st.pl.V.priv++; }
      }
    },
    {
      title: "Comprar una carta",
      body: "Las cartas se pagan con fichas. Tienes 3 rubíes: compra la del <b>nivel 1 que cuesta 3 rubíes</b> y da una corona. Tócala y dale a «Comprar».",
      msg: "Busca en el nivel 1 la carta con tres círculos rojos.",
      look: "lv1",
      need: st => st.pl.A.cards.length >= 1,
      done: "Las fichas que pagas vuelven a la bolsa. Te has llevado tu primera corona 👑.",
      skip(st) {
        const i = st.rows[1].findIndex(c => c && c.cost.r === 3);
        if (i >= 0) takeCard(st, "A", st.rows[1][i], 1, i);
      }
    },
    {
      title: "Las bonificaciones mandan",
      body: "Esa carta te dio una <b>bonificación de zafiro</b>: cuenta como un zafiro fijo en cada compra, para siempre. Ahora compra la de <b>2 zafiros y 1 diamante</b>: solo tienes 1 zafiro, y aun así te llega.",
      msg: "La bonificación te descuenta un zafiro del precio.",
      look: "lv1",
      need: st => st.pl.A.cards.length >= 2,
      done: "Esa es la bola de nieve del juego: cada carta abarata las siguientes.",
      skip(st) {
        const i = st.rows[1].findIndex(c => c && c.cost.s === 2 && c.cost.d === 1);
        if (i >= 0) takeCard(st, "A", st.rows[1][i], 1, i);
      }
    },
    {
      title: "El oro y las reservas",
      body: "Si una carta se te escapa, <b>resérvala</b>: coges una ficha de oro y la guardas para ti. El oro vale por <b>cualquier gema</b>. Toca una carta del nivel 3 y dale a «Reservar + oro».",
      msg: "Nivel 3, la fila de arriba de las cartas.",
      look: "lv3",
      need: st => st.pl.A.res.length >= 1,
      done: "Ya es tuya: nadie te la puede quitar. Puedes tener 3 reservadas como mucho.",
      skip(st) {
        const gi = st.board.findIndex(c => c === "g");
        if (gi >= 0) { st.board[gi] = null; st.pl.A.tok.g++; }
        const c = st.rows[3][0];
        if (c) { st.pl.A.res.push(c); st.rows[3][0] = st.decks[3].pop() || null; }
      }
    },
    {
      title: "Gastar un privilegio",
      body: "Te he dado uno para que lo pruebes. Un privilegio es <b>una ficha gratis</b> fuera de turno. Dale a «Gastar privilegio» y toca la ficha que quieras.",
      msg: "El botón está debajo del tablero.",
      look: "priv",
      setup(st) { if (st.privPool > 0) { st.privPool--; st.pl.A.priv++; } else st.pl.A.priv++; },
      need: st => st.pl.A.priv === 0,
      done: "Gratis y sin gastar el turno. El privilegio vuelve al montón central."
    },
    {
      title: "Coronas y realeza",
      body: "Cada corona 👑 cuenta. Al llegar a <b>3 coronas</b> te llevas una carta de realeza, y otra al llegar a <b>6</b>. Son 3 de prestigio cada una, más su habilidad.",
      msg: "Las cuatro cartas de realeza son las del recuadro beige.",
      look: "royal"
    },
    {
      title: "Ya sabes jugar",
      body: "Recuerda: ganas con <b>20 de prestigio</b>, <b>10 de un color</b> o <b>10 coronas</b>. Sal de aquí y abre «Duelo de Gemas» para jugar de verdad.",
      last: true
    }
  ];

  /* ------------------------------------------------------------------
     Burbuja
     ------------------------------------------------------------------ */
  let bubble = null;

  function killBubble() { if (bubble) { bubble.remove(); bubble = null; } }

  function showBubble(api, html) {
    const host = document.querySelector(".gmover") || document.body;
    if (!bubble || !bubble.isConnected) {
      bubble = document.createElement("div");
      bubble.className = "gqtut";
      host.appendChild(bubble);
    }
    bubble.innerHTML = html;
  }

  /* ------------------------------------------------------------------
     Motor del tutorial
     ------------------------------------------------------------------ */
  function run(api) {
    let idx = 0, phase = "ask", lock = 0;

    const step = () => STEPS[idx];

    function repaint() { lock++; try { G().paint(api); } finally { lock--; } }

    function bubbleAsk() {
      const s = step();
      const n = `${idx + 1}/${STEPS.length}`;
      showBubble(api, `<b>${n} · ${s.title}</b><p>${s.body}</p>
        <div class="row">
          ${s.need ? `<button class="ghost" data-tt="skip">Saltar</button>`
          : `<button data-tt="next">${s.last ? "Terminar" : "Siguiente"}</button>`}
        </div>`);
      wire(api);
    }

    function bubbleDone() {
      const s = step();
      showBubble(api, `<b>Hecho</b><p>${s.done || "Perfecto."}</p>
        <div class="row"><button data-tt="next">Siguiente</button></div>`);
      wire(api);
    }

    function wire() {
      if (!bubble) return;
      const sk = bubble.querySelector('[data-tt="skip"]');
      if (sk) sk.addEventListener("click", () => {
        const s = step();
        if (s.skip) { s.skip(api.st); }
        api.st.sel = []; api.st.pend = null; api.st.t = "A";
        advance();
      });
      const nx = bubble.querySelector('[data-tt="next"]');
      if (nx) nx.addEventListener("click", () => {
        if (step().last) { killBubble(); api.finish("-", "Tutorial completado"); return; }
        advance();
      });
    }

    function advance() {
      idx++; phase = "ask";
      if (idx >= STEPS.length) { killBubble(); api.finish("-", "Tutorial completado"); return; }
      enter();
    }

    // Lleva la vista a lo que toca mirar: las cartas quedan debajo de la burbuja.
    function lookAt(where) {
      if (!where) { api.host.scrollTop = 0; return; }
      const rows = api.host.querySelectorAll(".gqrow");   // se pintan 3, 2 y 1
      const target = where === "lv3" ? rows[0]
        : where === "lv1" ? rows[2]
          : where === "priv" ? api.host.querySelector(".gqpriv")
            : where === "royal" ? api.host.querySelector(".gqroy") : null;
      if (!target) return;
      const top = target.offsetTop - 90;
      api.host.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }

    function enter() {
      const s = step();
      if (s.setup) s.setup(api.st);
      api.st.sel = []; api.st.pend = null; api.st.t = "A";
      api.st.msg = s.msg || "";
      repaint();
      lookAt(s.look);
      bubbleAsk();
    }

    // Se engancha al final de cada repintado del motor: paint() termina
    // siempre llamando a api.setScore.
    const origScore = api.setScore.bind(api);
    api.setScore = (a, v) => {
      origScore(a, v);
      if (lock) return;
      setTimeout(() => tick(), 0);
    };

    function tick() {
      const st = api.st;
      if (!st || st.over || !bubble) return;
      if (st.t !== "A") { st.t = "A"; st.msg = step().msg || ""; repaint(); }
      if (phase === "ask" && step().need && step().need(st)) {
        phase = "done";
        bubbleDone();
        return;
      }
      if (phase === "ask") bubbleAsk();
    }

    api.host.style.paddingBottom = "190px";
    enter();
  }

  /* ------------------------------------------------------------------
     Registro
     ------------------------------------------------------------------ */
  J.register({
    id: "gemas-tutorial", name: "Duelo de Gemas · tutorial", emoji: "💎", kind: "turnos",
    desc: "Aprende a jugar en cinco minutos, haciendo las jugadas tú mismo sobre un tablero de verdad.",
    start(api) {
      if (!window.GEMAS) {
        api.host.innerHTML = `<div class="empty">El juego todavía se está cargando. Cierra y vuelve a entrar.</div>`;
        return;
      }
      api.st = tutorialGame();
      api.paint = () => window.GEMAS.paint(api);
      run(api);
    },
    destroy() { killBubble(); }
  });
})();
