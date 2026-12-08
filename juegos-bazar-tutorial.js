/* =====================================================================
   EL BAZAR · tutorial guiado e interactivo
   Partida de verdad con reparto fijo. El usuario hace todas las jugadas;
   la burbuja de abajo le dice qué hacer y por qué.
   Reutiliza el motor de juegos-bazar.js a través de window.BAZAR.
   ===================================================================== */
(() => {
  const J = window.JUEGOS;
  if (!J) return;

  const B = () => window.BAZAR;      // el motor, ya cargado cuando se juega

  /* ------------------------------------------------------------------
     Reparto fijo · siempre el mismo, para que las lecciones salgan
     ------------------------------------------------------------------ */
  // Orden de robo del mazo (se roba del final del array, así que va al revés).
  const ROBO = [
    "cuero",   // rellena el mercado al coger la especia (paso 2)
    "tela", "plata",            // rellenan los dos camellos (paso 3)
    "espe", "oro", "cuero", "tela", "rubi", "plata", "cam",
    "cuero", "espe", "tela", "oro", "cuero", "rubi", "espe", "plata"
  ];

  function tutorialGame() {
    const st = {
      gid: "tutorial",
      round: 1, seals: { A: 0, V: 0 }, first: "A", t: "A", ph: "play",
      market: ["cam", "cam", "espe", "rubi", "rubi"],
      deck: ROBO.slice().reverse(),
      // Las mismas fichas de bonificación que en la caja, pero sin barajar:
      // así la que se coge en el paso 6 es siempre la misma (2 rupias).
      piles: {}, bp: { 3: [3, 1, 1, 2, 2, 3, 2], 4: [6, 5, 4, 4, 6, 5], 5: [10, 8, 8, 10, 9] },
      hand: { A: ["tela", "tela", "espe", "espe", "cuero", "cuero"], V: [] },
      bon: { A: [], V: [] },
      hn: { A: 6, V: 5 }, herd: { A: 0, V: 3 },
      tok: { A: [], V: [] }, bonN: { A: 0, V: 0 },
      dealt: { A: 1, V: 1 }, rev: { A: null, V: null },
      endBy: null, endTxt: "", camelTok: null,
      sealDone: 0, roundW: null, msg: "", log: []
    };
    B().GOODS.forEach(g => st.piles[g] = B().MERC[g].tok.slice());
    return st;
  }

  const myHand = st => st.hand.A;
  const cuenta = (st, g) => myHand(st).filter(x => x === g).length;

  /* ------------------------------------------------------------------
     Los pasos
     ------------------------------------------------------------------ */
  const STEPS = [
    {
      title: "El mercado y tu mano",
      body: "El <b>mercado</b> son siempre 5 cartas. Tú tienes 6 y el máximo son <b>7</b>; los <b>camellos no cuentan</b>, se van a tu rebaño. En cada turno <b>o coges cartas o vendes</b>, nunca las dos cosas.",
      msg: "Mira el mercado, tus cartas y las pilas de fichas.",
      look: "mk"
    },
    {
      title: "Coger una sola carta",
      body: "Lo más sencillo: coges <b>una carta</b> del mercado y se repone del mazo. Toca la <b>especia</b> del mercado y dale a «Coger esta carta».",
      msg: "Toca la especia ✿ del mercado.",
      look: "mk",
      need: st => st.hn.A === 7,
      done: "Ya tienes 7 cartas: la mano está llena y no puedes coger ninguna más. Fíjate en que el mercado se ha repuesto solo.",
      skip(st) {
        const i = st.market.indexOf("espe");
        if (i >= 0) { st.hand.A.push(st.market.splice(i, 1)[0]); st.hn.A = st.hand.A.length; st.market.push(st.deck.pop()); }
      }
    },
    {
      title: "Los camellos van aparte",
      body: "Con la mano llena todavía puedes coger <b>camellos</b>: van al rebaño y no ocupan sitio. Se cogen <b>todos los del mercado de golpe</b>, nunca de uno en uno. Dale a «Coger los 2 camellos».",
      msg: "Los camellos son todos o ninguno.",
      look: "acts",
      need: st => st.herd.A >= 2,
      done: "Sirven para dos cosas: cambiarlos por mercancía, y los 5 puntos del rebaño al final de la ronda. Violeta tiene 3, así que de momento va ganando ese pulso.",
      skip(st) {
        const n = st.market.filter(c => c === "cam").length;
        st.market = st.market.filter(c => c !== "cam");
        st.herd.A += n;
        while (st.market.length < 5 && st.deck.length) st.market.push(st.deck.pop());
      }
    },
    {
      title: "Vender: cobras las de arriba",
      body: "Al vender coges las fichas <b>de arriba</b> de esa pila, que son las que más valen. La pila de telas está en <b>5 3 3 2 2 1 1</b>. Toca tus <b>dos telas</b> y véndelas.",
      msg: "Toca las dos telas ▦ de tu mano y dale a vender.",
      look: "hand",
      need: st => st.tok.A.length >= 2,
      done: "Te has llevado el 5 y el 3: 8 rupias. Mira ahora la pila de telas.",
      skip(st) {
        const h = st.hand.A, idx = [];
        h.forEach((c, i) => { if (c === "tela" && idx.length < 2) idx.push(i); });
        idx.reverse().forEach(i => h.splice(i, 1));
        st.hn.A = h.length;
        st.tok.A.push(...st.piles.tela.splice(0, 2));
      }
    },
    {
      title: "Esto es el juego entero",
      body: "La pila de telas empieza ahora en <b>3</b>, y la siguiente vez valdrá 2. <b>Cada pila paga menos cuanto más vacía está</b>, así que el que vende primero se lleva lo bueno. Pero acumular tiene premio: ahora lo ves.",
      msg: "Las pilas solo bajan. Nunca vuelven a subir.",
      look: "piles"
    },
    {
      title: "Vender 3 de golpe: bonificación",
      body: "Si vendes <b>3, 4 o 5 cartas iguales de una vez</b>, además de las fichas te llevas una <b>ficha de bonificación</b> al azar: 1–3 rupias si vendes 3, 4–6 si vendes 4 y 8–10 si vendes 5. Vende tus <b>3 especias</b>.",
      msg: "Toca las tres especias ✿ y dale a vender.",
      look: "hand",
      need: st => st.bonN.A >= 1,
      done: "11 rupias por las especias <b>y</b> una ficha de bonificación, que es secreta hasta el final de la ronda. Ahí está la tensión: vender ya y asegurar las fichas buenas, o aguantar cartas para cobrar la bonificación mientras el otro vacía las pilas.",
      skip(st) {
        const h = st.hand.A, idx = [];
        h.forEach((c, i) => { if (c === "espe") idx.push(i); });
        idx.reverse().forEach(i => h.splice(i, 1));
        st.hn.A = h.length;
        st.tok.A.push(...st.piles.espe.splice(0, 3));
        const v = st.bp[3].pop();
        if (v !== undefined) { st.bon.A.push(v); st.bonN.A++; }
      }
    },
    {
      title: "Intercambiar varias cartas",
      body: "La jugada buena: coges <b>varias</b> cartas del mercado y devuelves <b>el mismo número</b> de las tuyas (o camellos del rebaño). Nunca 1 por 1, y no puedes devolver del mismo tipo que coges. Coge los <b>2 rubíes</b> dando tus <b>2 cueros</b>.",
      msg: "Toca los 2 rubíes ◆ del mercado y tus 2 cueros ❖.",
      look: "mk",
      need: st => cuenta(st, "rubi") >= 2,
      done: "Lo que devuelves se queda en el mercado, a la vista: cuidado con dejarle ahí justo lo que el otro necesita.",
      skip(st) {
        const h = st.hand.A;
        const mi = []; st.market.forEach((c, i) => { if (c === "rubi") mi.push(i); });
        const hi = []; h.forEach((c, i) => { if (c === "cuero" && hi.length < mi.length) hi.push(i); });
        if (mi.length !== hi.length || !mi.length) return;
        const taken = mi.map(i => st.market[i]), given = hi.map(i => h[i]);
        mi.slice().reverse().forEach(i => st.market.splice(i, 1));
        hi.slice().reverse().forEach(i => h.splice(i, 1));
        h.push(...taken); st.market.push(...given);
        st.hn.A = h.length;
      }
    },
    {
      title: "Rubíes, oro y plata: de dos en adelante",
      body: "Son las tres mercancías caras y tienen una regla propia: <b>no se puede vender una sola</b>, mínimo dos. Los rubíes pagan <b>7 7 5 5 5</b>. Vende tus dos rubíes.",
      msg: "Toca los dos rubíes ◆ de tu mano y véndelos.",
      look: "hand",
      need: st => st.piles.rubi.length <= 3,
      done: "14 rupias de un golpe, lo que tres ventas de cuero. Por eso todo el mundo mira los rubíes del mercado.",
      skip(st) {
        const h = st.hand.A, idx = [];
        h.forEach((c, i) => { if (c === "rubi" && idx.length < 2) idx.push(i); });
        idx.reverse().forEach(i => h.splice(i, 1));
        st.hn.A = h.length;
        st.tok.A.push(...st.piles.rubi.splice(0, 2));
      }
    },
    {
      title: "Cómo se acaba la ronda",
      body: "La ronda acaba en seco cuando se <b>agotan tres pilas</b> de mercancía o cuando se <b>acaba el mazo</b> y hay que reponer el mercado. Entonces quien tenga <b>más camellos</b> se lleva 5 rupias, y quien tenga más rupias se lleva el <b>sello de excelencia</b>.",
      msg: "Las cartas que te queden en la mano no valen nada.",
      look: "piles"
    },
    {
      title: "Ya sabes jugar",
      body: "Dos sellos y la partida es tuya. Lo único que hay que decidir en cada turno es esto: <b>¿vendo ahora lo poco que tengo, o aguanto a juntar 3 y arriesgo que me vacíen la pila?</b> Sal y abre «El Bazar» para jugar de verdad.",
      last: true
    }
  ];

  /* ------------------------------------------------------------------
     Burbuja
     ------------------------------------------------------------------ */
  let bubble = null;
  function killBubble() { if (bubble) { bubble.remove(); bubble = null; } }
  function showBubble(html) {
    const host = document.querySelector(".gmover") || document.body;
    if (!bubble || !bubble.isConnected) {
      bubble = document.createElement("div");
      bubble.className = "bztut";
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

    function repaint() { lock++; try { B().paint(api); } finally { lock--; } }

    function bubbleAsk() {
      const s = step();
      showBubble(`<b>${idx + 1}/${STEPS.length} · ${s.title}</b><p>${s.body}</p>
        <div class="row">${s.need
          ? `<button class="ghost" data-tt="skip">Saltar</button>`
          : `<button data-tt="next">${s.last ? "Terminar" : "Siguiente"}</button>`}</div>`);
      wire();
    }

    function bubbleDone() {
      showBubble(`<b>Hecho</b><p>${step().done || "Perfecto."}</p>
        <div class="row"><button data-tt="next">Siguiente</button></div>`);
      wire();
    }

    function wire() {
      if (!bubble) return;
      const sk = bubble.querySelector('[data-tt="skip"]');
      if (sk) sk.addEventListener("click", () => {
        const s = step();
        if (s.skip) { try { s.skip(api.st); } catch (e) { } }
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

    // Lleva la vista a lo que toca mirar: lo de abajo queda tapado por la burbuja.
    function lookAt(where) {
      if (!where) { api.host.scrollTop = 0; return; }
      const sel = { mk: ".bzmk", piles: ".bzpiles", acts: ".bzacts" };
      const target = where === "hand"
        ? api.host.querySelectorAll(".bzrow")[api.host.querySelectorAll(".bzrow").length - 1]
        : api.host.querySelector(sel[where]);
      if (!target) { api.host.scrollTop = 0; return; }
      api.host.scrollTo({ top: Math.max(0, target.offsetTop - 120), behavior: "smooth" });
    }

    function enter() {
      const s = step();
      if (s.setup) s.setup(api.st);
      api.sel = { m: [], h: [], c: 0 };
      api.st.t = "A";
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
      setTimeout(tick, 0);
    };

    function tick() {
      const st = api.st;
      if (!st || !bubble) return;
      if (st.t !== "A" || st.ph !== "play") { st.t = "A"; st.ph = "play"; st.msg = step().msg || ""; repaint(); }
      if (phase === "ask" && step().need && step().need(st)) { phase = "done"; bubbleDone(); return; }
      if (phase === "ask") bubbleAsk();
    }

    api.host.style.paddingBottom = "210px";
    enter();
  }

  /* ------------------------------------------------------------------
     Registro
     ------------------------------------------------------------------ */
  J.register({
    id: "bazar-tutorial", name: "El Bazar · tutorial", emoji: "🐪", kind: "turnos",
    desc: "Aprende a jugar en cinco minutos, haciendo las jugadas tú mismo sobre una partida de verdad.",
    start(api) {
      if (!window.BAZAR) {
        api.host.innerHTML = `<div class="empty">El juego todavía se está cargando. Cierra y vuelve a entrar.</div>`;
        return;
      }
      api.ended = false;
      api.solo = true;            // el motor no pasa el móvil ni cambia de turno
      api.note = "";
      api.tmp = {};
      api.sel = { m: [], h: [], c: 0 };
      api.st = tutorialGame();
      api.paint = () => window.BAZAR.paint(api);
      run(api);
    },
    destroy() { killBubble(); }
  });
})();
