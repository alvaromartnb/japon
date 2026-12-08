/* =====================================================================
   RETALES · tutorial guiado e interactivo
   Reutiliza el motor de juegos-retales.js a través de window.RETALES.
   Partida real con reparto fijo: las jugadas las hace el usuario.
   ===================================================================== */
(() => {
  const J = window.JUEGOS;
  if (!J) return;
  const P = J.P;
  const R = () => window.RETALES;          // el motor, ya cargado cuando se juega

  /* ------------------------------------------------------------------
     Reparto fijo: siempre el mismo círculo de parches, para que las
     lecciones salgan igual todas las veces.
     ------------------------------------------------------------------ */
  const TUTRING = [
    0, 2, 26, 10, 32, 18, 15, 3, 4, 8, 28, 11, 24, 30, 21,
    1, 5, 7, 9, 12, 13, 14, 16, 17, 19, 20, 22, 23, 25, 27, 29, 31, 6
  ];

  function tutorialGame() {
    const r = R();
    return {
      ring: TUTRING.slice(),
      pl: { A: r.emptyPlayer(), V: r.emptyPlayer() },
      top: "A",
      claimed: [], arrived: [], seven: null,
      acts: 0, last: "",
      msg: "", over: 0, w: null, detail: ""
    };
  }

  /* ------------------------------------------------------------------
     Pequeñas ayudas para preparar cada paso
     ------------------------------------------------------------------ */
  // Pone un parche concreto delante del peón del mercado.
  function bring(st, id) {
    const i = st.ring.indexOf(id);
    if (i < 0) return;
    const head = st.ring.splice(0, i);
    st.ring.push(...head);
  }
  // Compra automática (para el botón «Saltar»): primera colocación legal.
  function autoBuy(st, who, j) {
    const r = R(), pl = st.pl[who], id = st.ring[j];
    if (id === undefined) return false;
    const pc = r.PATCHES[id];
    if (pl.btn < pc.b) pl.btn = pc.b;
    for (let fl = 0; fl < 2; fl++)
      for (let k = 0; k < 4; k++) {
        const s = r.orient(pc.g, k, !!fl);
        for (let row = 0; row + s.length <= r.N; row++)
          for (let col = 0; col + Math.max(...s.map(x => x.length)) <= r.N; col++)
            if (r.fits(pl.b, s, row, col)) {
              pl.btn -= pc.b; pl.serial++;
              r.place(pl, s, row, col, pl.serial);
              pl.inc += pc.i;
              const sk = st.ring.splice(0, j + 1); sk.pop(); st.ring.push(...sk);
              r.moveToken(st, who, pc.t);
              st.acts++; st.last = "buy";
              st.msg = `${P[who].name} cose un parche`;
              return true;
            }
      }
    return false;
  }
  function autoAdvance(st, who) {
    const r = R(), pl = st.pl[who];
    const moved = r.moveToken(st, who, r.advSteps(st, who));
    pl.btn += moved;
    st.acts++; st.last = "adv";
    st.msg = `${P[who].name} avanza ${moved} y cobra ${moved}`;
    return true;
  }
  function autoSpecial(st, who) {
    const r = R(), pl = st.pl[who];
    const i = pl.b.indexOf(0);
    if (i < 0 || pl.sp <= 0) return false;
    pl.b[i] = -1; pl.sp--;
    st.acts++; st.last = "sp";
    st.msg = `${P[who].name} cose el parche especial`;
    return true;
  }

  /* ------------------------------------------------------------------
     Los pasos
     ------------------------------------------------------------------ */
  const STEPS = [
    {
      title: "Tu colcha y los botones",
      who: "A",
      body: "Abajo tienes <b>tu colcha</b>: 9×9, 81 casillas. Al final sumas los botones que te queden "
        + "y <b>restas 2 por cada hueco vacío</b>, así que la partida es casi solo esto: llenarla. "
        + "Empiezas con <b>5 botones</b> y en la casilla 0 de la pista de tiempo.",
      msg: "Mira la colcha de abajo y la pista de tiempo de arriba.",
      look: "q",
      setup(st) { st.pl.A.time = 0; st.pl.V.time = 0; st.top = "A"; }
    },
    {
      title: "Tu primer parche",
      who: "A",
      body: "Solo puedes comprar <b>uno de los tres parches</b> que hay delante del peón del mercado. "
        + "Toca el <b>primero</b> (2 botones ⬤ y 1 de tiempo ▣), toca la casilla de tu colcha donde "
        + "quieres su esquina y dale a <b>Confirmar</b>. Cómpralo pegado a una esquina: los huecos sueltos cuestan caro.",
      msg: "Elige el parche de la izquierda y colócalo.",
      look: "mkt",
      setup(st) { bring(st, 0); st.pl.A.time = 0; st.pl.V.time = 0; st.top = "A"; },
      need: st => st.pl.A.serial >= 1,
      done: "Ya está cosido. Has pagado 2 botones y tu peón ha avanzado 1 casilla de tiempo.",
      skip(st) { autoBuy(st, "A", 0); }
    },
    {
      title: "Aquí no se alternan los turnos",
      who: "V",
      body: "Esto es lo más raro del juego y lo más importante: <b>juega siempre quien va más atrás "
        + "en la pista de tiempo</b>. Tú avanzaste a la casilla 1 y Violeta sigue en la 0, así que "
        + "<b>le toca a ella</b>. Juega su turno: cómprale el <b>primer parche</b> (3 ⬤, 1 ▣) y gíralo con ↻ antes de coserlo.",
      msg: "Ahora juega Violeta. Su colcha es la grande.",
      look: "mkt",
      setup(st) { bring(st, 2); st.pl.A.time = 1; st.pl.V.time = 0; },
      need: st => st.pl.V.serial >= 1,
      done: "Fíjate en el botón ↻: giras y volteas el parche todo lo que quieras antes de confirmar.",
      skip(st) { autoBuy(st, "V", 0); }
    },
    {
      title: "Dos turnos seguidos",
      who: "V",
      body: "Violeta también gastó 1 de tiempo, así que ahora <b>los dos peones están en la casilla 1</b>. "
        + "Cuando coincidís juega el que tiene <b>el peón encima</b>, y es el que acaba de llegar: ella. "
        + "<b>Violeta juega otra vez.</b> Cómprale otro parche (2 ⬤, 1 ▣).",
      msg: "Violeta repite turno: no has hecho nada mal.",
      look: "mkt",
      setup(st) { bring(st, 26); st.pl.A.time = 1; st.pl.V.time = 1; st.top = "V"; },
      need: st => st.pl.V.serial >= 2,
      done: "Ahí está la clave del juego: gastar poco tiempo te deja encadenar turnos. Dos parches por uno.",
      skip(st) { autoBuy(st, "V", 0); }
    },
    {
      title: "Girar y voltear",
      who: "A",
      body: "Te vuelve a tocar. Este parche es una <b>Z</b>: hay huecos donde solo entra girada y "
        + "huecos donde solo entra <b>volteada</b>, que no es lo mismo. Toca el primer parche y "
        + "prueba <b>↻ Girar</b> y <b>⇄ Voltear</b>: las casillas verdes son donde cabe y las rojas donde no. "
        + "Si te equivocas, <b>Deshacer</b> antes de confirmar.",
      msg: "Verde cabe, rojo no cabe. Nada es definitivo hasta Confirmar.",
      look: "mkt",
      setup(st) {
        bring(st, 10);
        st.pl.A.time = 1; st.pl.V.time = 2;
        if (st.pl.A.btn < 4) st.pl.A.btn = 4;
      },
      need: st => st.pl.A.serial >= 2,
      done: "Ese parche lleva un botón dibujado: te sube el ingreso a +1. Ahora cobrarás cada vez que cruces una marca ●.",
      skip(st) { autoBuy(st, "A", 0); }
    },
    {
      title: "Avanzar y cobrar",
      who: "V",
      body: "A Violeta <b>no le queda ni un botón</b>: los tres parches del mercado le salen en gris. "
        + "Cuando no puedes o no quieres comprar, la otra acción es <b>avanzar y cobrar</b>: pones tu peón "
        + "justo delante del rival y te llevas <b>1 botón por casilla</b>. Dale al botón rojo.",
      msg: "Sin botones solo queda avanzar. Es una jugada normal, no un castigo.",
      look: "mkt",
      setup(st) {
        st.pl.V.btn = 0;
        st.pl.A.time = 3; st.pl.V.time = 2;
      },
      need: st => st.last === "adv" && st.pl.V.btn > 0,
      done: "Dos casillas, dos botones. Y ahora Violeta va delante, así que te toca a ti.",
      skip(st) { autoAdvance(st, "V"); }
    },
    {
      title: "Los parches que dan ingreso",
      who: "A",
      body: "El <b>cuadrado de 2×2</b> del mercado cuesta 6 botones y 5 de tiempo, pero lleva <b>2 botones "
        + "dibujados</b>: suben tu ingreso para el resto de la partida. Y al avanzar 5 casillas cruzarás "
        + "la marca <b>●</b> de la casilla 5 y cobrarás el ingreso <b>ya</b>. Cómpralo.",
      msg: "Las marcas ● de la pista pagan tu ingreso cada vez que las cruzas.",
      look: "mkt",
      setup(st) {
        bring(st, 32);
        st.pl.A.time = 3; st.pl.V.time = 4;
        if (st.pl.A.btn < 6) st.pl.A.btn = 6;
      },
      need: st => st.pl.A.inc >= 3,
      done: "Has cobrado 3 botones de golpe al cruzar el ●. Hay nueve marcas: un parche con ingreso comprado pronto se paga varias veces.",
      skip(st) { autoBuy(st, "A", 0); }
    },
    {
      title: "Las marcas ▪ de la pista",
      who: "A",
      body: "Te adelanto la partida: estás en la <b>casilla 19</b> y Violeta en la 22. Las cinco marcas "
        + "<b>▪</b> son los <b>parches especiales de 1×1</b>, y se los queda el <b>primero</b> que pase por "
        + "encima. Dale a avanzar: pasarás por el ▪ del 20 y por el ● del 23.",
      msg: "Avanza y mira lo que recoges por el camino.",
      look: "track",
      setup(st) {
        st.pl.A.time = 19; st.pl.V.time = 22;
        st.pl.A.btn = 2;
        if (st.pl.A.inc < 3) st.pl.A.inc = 3;
        st.claimed = [];
      },
      need: st => st.pl.A.sp >= 1,
      done: "Cuatro botones por avanzar, tu ingreso al cruzar el ● y un parche especial de 1×1.",
      skip(st) { autoAdvance(st, "A"); }
    },
    {
      title: "El parche especial de 1×1",
      who: "A",
      body: "Es gratis, no cuesta tiempo y <b>se cose al momento</b>: hasta que no lo coloques no puedes "
        + "hacer nada más. Es la <b>única</b> forma de tapar un hueco de una sola casilla, así que "
        + "guárdalo para el peor agujero que tengas. Colócalo.",
      msg: "Toca una casilla libre de tu colcha y confirma.",
      look: "q",
      need: st => st.pl.A.sp === 0 && st.pl.A.b.indexOf(-1) >= 0,
      done: "Solo hay cinco en toda la partida y van para quien llega antes. Vale la pena ir a por ellos.",
      skip(st) { autoSpecial(st, "A"); }
    },
    {
      title: "Ya sabes jugar",
      body: "Para terminar: <b>7 puntos</b> para el primero que llene un cuadrado de <b>7×7</b> entero, "
        + "la partida acaba cuando los <b>dos</b> peones llegan a la casilla 53, y se cuenta "
        + "<b>botones − 2 por hueco</b> (+7 si tienes el bonus). Recuerda lo único que se olvida: "
        + "<b>juega quien va más atrás</b>. Sal y abre «Retales» para jugar de verdad.",
      msg: "Botones menos dos por cada hueco. Nada más.",
      look: "q",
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
      bubble.className = "rttut";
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

    function repaint() { lock++; try { R().paint(api); } finally { lock--; } }

    function bubbleAsk() {
      const s = step();
      showBubble(`<b>${idx + 1}/${STEPS.length} · ${s.title}</b><p>${s.body}</p>
        <div class="row">
          ${s.need ? `<button class="ghost" data-tt="skip">Saltar</button>`
          : `<button data-tt="next">${s.last ? "Terminar" : "Siguiente"}</button>`}
        </div>`);
      wire();
    }
    function bubbleDone() {
      const s = step();
      showBubble(`<b>Hecho</b><p>${s.done || "Perfecto."}</p>
        <div class="row"><button data-tt="next">Siguiente</button></div>`);
      wire();
    }
    function wire() {
      if (!bubble) return;
      const sk = bubble.querySelector('[data-tt="skip"]');
      if (sk) sk.addEventListener("click", () => {
        const s = step();
        if (s.skip) { try { s.skip(api.st); } catch (e) { } }
        api.ui = {};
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

    // Lleva la vista a lo que toca mirar: la burbuja tapa la parte de abajo.
    function lookAt(where) {
      const sel = where === "q" ? ".rtq" : where === "mkt" ? ".rtmkt" : where === "track" ? ".rttrack" : null;
      if (!sel) { api.host.scrollTop = 0; return; }
      const el = api.host.querySelector(sel);
      if (!el) return;
      api.host.scrollTo({ top: Math.max(0, el.offsetTop - 120), behavior: "smooth" });
    }

    // Deja la partida como el paso necesita y comprueba que le toca a quien debe.
    function prepare() {
      const s = step(), st = api.st;
      if (s.setup) s.setup(st);
      st.msg = s.msg || "";
      // Red de seguridad: si por lo que haya hecho el usuario le tocase a
      // otro, se empuja al rival a tu casilla y te quedas tú encima.
      if (s.who && R().turn(st) !== s.who) {
        const me = st.pl[s.who], op = st.pl[s.who === "A" ? "V" : "A"];
        op.sp = 0;
        if (me.time > op.time) op.time = me.time;
        if (me.time === op.time) st.top = s.who;
      }
    }

    function enter() {
      api.ui = {};
      prepare();
      repaint();
      lookAt(step().look);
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
      if (!st || st.over || !bubble) return;
      const s = step();
      if (phase === "ask" && s.need && s.need(st)) {
        phase = "done";
        st.msg = "";
        prepare();
        repaint();
        bubbleDone();
        return;
      }
      if (phase === "ask" && s.who && R().turn(st) !== s.who) {
        prepare();
        repaint();
      }
    }

    api.host.style.paddingBottom = "210px";
    enter();
  }

  /* ------------------------------------------------------------------
     Registro
     ------------------------------------------------------------------ */
  J.register({
    id: "retales-tutorial", name: "Retales · tutorial", emoji: "🧵", kind: "turnos",
    desc: "Aprende a jugar en cinco minutos, haciendo las jugadas tú mismo sobre una colcha de verdad.",
    start(api) {
      if (!window.RETALES) {
        api.host.innerHTML = `<div class="empty">El juego todavía se está cargando. Cierra y vuelve a entrar.</div>`;
        return;
      }
      api.ended = false;
      api.st = tutorialGame();
      api.paint = () => window.RETALES.paint(api);
      run(api);
    },
    destroy() { killBubble(); }
  });
})();
