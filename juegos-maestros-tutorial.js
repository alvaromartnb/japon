/* =====================================================================
   DUELO DE MAESTROS · tutorial guiado e interactivo
   Partida real con reparto fijo. Reutiliza el motor de juegos-maestros.js
   a través de window.MAESTROS: aquí no se duplica ni el pintado ni las reglas.
   ===================================================================== */
(() => {
  const J = window.JUEGOS;
  if (!J) return;

  const M = () => window.MAESTROS;
  const C = id => M().CARD(id);
  const nm = i => M().CARDS[i].name;

  /* ------------------------------------------------------------------
     Reparto fijo

     En juego: Tigre, Cangrejo, Mono, Grulla y Jabalí. La reserva inicial
     es el Jabalí, de sello rojo, así que abre Álvaro (el que juega).
     ------------------------------------------------------------------ */
  function base() {
    return {
      b: Array(25).fill(null),
      hand: { A: [], V: [] }, spare: 0, t: "A",
      cap: { A: 0, V: 0 },
      sel: null, card: null, last: null, hint: null,
      msg: "", log: [], over: 0, w: null, detail: ""
    };
  }

  function place(st, pieces) {
    st.b = Array(25).fill(null);
    for (const [i, v] of pieces) st.b[i] = v;
  }

  function tutorialGame() {
    const st = base();
    for (let c = 0; c < 5; c++) {
      st.b[c] = c === 2 ? "Vm" : "Vs";
      st.b[20 + c] = c === 2 ? "Am" : "As";
    }
    st.hand.A = [C("tigre"), C("cangrejo")];
    st.hand.V = [C("mono"), C("grulla")];
    st.spare = C("jabali");
    st.t = "A";
    st.log = ["Abre Álvaro: la reserva es Jabalí, de sello rojo."];
    return st;
  }

  /* ------------------------------------------------------------------
     Los pasos

     want  → la jugada que tiene que hacer el usuario. Si hace otra, se
             deshace y se le vuelve a pedir: así el guion nunca se rompe.
     reply → jugada de Violeta, que se aplica sola al entrar en el paso.
     setup → salto de posición, para los dos finales.
     ------------------------------------------------------------------ */
  const STEPS = [
    {
      title: "El dojo",
      body: "Cinco por cinco. Abajo eres tú, <b>Álvaro</b>; arriba, Violeta. Cada bando tiene <b>cuatro alumnos</b> (redondos) y un <b>maestro</b> (el cuadrado con el aro blanco), que empieza en su <b>templo ⛩</b>, en el centro de su fila.",
      msg: "Dos templos: el tuyo abajo, el suyo arriba."
    },
    {
      title: "Cinco cartas y nada más",
      body: "De las dieciséis salen cinco: <b>dos para ti</b> (abajo), <b>dos para Violeta</b> (arriba) y <b>una en la reserva</b>. En el dibujo, el punto negro es tu pieza y los cuadrados de color, los destinos. Nada está oculto.",
      msg: "El sello de la reserva es rojo, así que empiezas tú."
    },
    {
      title: "Tu primera jugada",
      body: "Son tres toques: <b>la carta</b>, <b>la pieza</b> y <b>el destino</b>. Toca el <b>Cangrejo</b>, luego el alumno marcado, y llévalo <b>una casilla adelante</b>.",
      msg: "Cangrejo · el alumno marcado · una adelante.",
      want: { card: "cangrejo", from: 21, to: 16 },
      hint: true,
      done: "Hecho. Y ahora pasa lo importante: mira la reserva."
    },
    {
      title: "La carta se la das al rival",
      body: "El <b>Cangrejo que acabas de usar está en la reserva</b> y en tu mano ha entrado el Jabalí que había allí. Esa es toda la gracia: <b>la carta que juegas se la regalas al rival</b>, porque el siguiente en mover la coge. Mira a Violeta.",
      msg: "Violeta mueve, y de paso recoge tu Cangrejo.",
      reply: { card: "grulla", from: 1, to: 6 }
    },
    {
      title: "Capturar",
      body: "Caes encima de una pieza rival y se la quitas; las capturas salen marcadas con una ✕. Las piezas <b>saltan por encima de todo</b>: solo importa dónde aterrizan. Coge el <b>Tigre</b>, que salta <b>dos adelante</b>, y cómete ese alumno azul.",
      msg: "Tigre · tu alumno adelantado · salto de dos.",
      want: { card: "tigre", from: 16, to: 6 },
      hint: true,
      done: "Primera pieza fuera. Pero acabas de dejar el Tigre en la reserva…"
    },
    {
      title: "Lo que regalas, lo pagas",
      body: "Violeta se come tu alumno con el Mono <b>y además recoge tu Tigre</b>: ahora tiene la carta que a ti te acababa de salir bien. Antes de mover, mira qué haría el rival con la carta que sueltas. <b>Ese es el juego.</b>",
      msg: "Estáis uno a uno… y tu Tigre está en su mano.",
      reply: { card: "mono", from: 0, to: 6 }
    },
    {
      title: "Elige con cabeza",
      body: "Tienes Grulla y Jabalí. Si mueves con la Grulla se la regalas, y a ella le viene de perlas; mejor suelta el <b>Jabalí</b>, que desde su fondo le sirve de poco. Juega <b>Jabalí</b> y adelanta el alumno de la derecha.",
      msg: "Jabalí · el alumno de la derecha · una adelante.",
      want: { card: "jabali", from: 23, to: 18 },
      hint: true,
      done: "Y te llevas el Mono. Elegir qué sueltas vale tanto como elegir adónde vas."
    },
    {
      title: "Vía de la Piedra",
      body: "Unas jugadas después. Tu alumno ha subido y el <b>maestro de Violeta</b> está en diagonal, a un paso. Cómetelo con el <b>Mono</b>: capturar al maestro rival es la <b>Vía de la Piedra</b>, la primera forma de ganar.",
      msg: "Mono · diagonal hacia el maestro azul.",
      setup(st) {
        place(st, [[22, "Am"], [20, "As"], [24, "As"], [8, "As"],
          [2, "Vm"], [3, "Vs"], [4, "Vs"]]);
        st.hand.A = [C("mono"), C("jabali")];
        st.hand.V = [C("cangrejo"), C("grulla")];
        st.spare = C("tigre");
        st.cap = { A: 2, V: 1 };
        st.log = ["Vas dos piezas a una."];
      },
      want: { card: "mono", from: 8, to: 2 },
      hint: true,
      done: "Maestro fuera, partida acabada. No hace falta nada más."
    },
    {
      title: "Vía de la Corriente",
      body: "Otra partida, otro final. Tu <b>maestro</b> está a una casilla del <b>templo ⛩ de Violeta</b>, que lo ha dejado libre. Entra con la <b>Grulla</b>: es la <b>Vía de la Corriente</b>, la segunda forma de ganar.",
      msg: "Grulla · tu maestro · una adelante, al templo.",
      setup(st) {
        place(st, [[7, "Am"], [20, "As"], [24, "As"],
          [1, "Vm"], [4, "Vs"], [19, "Vs"]]);
        st.hand.A = [C("grulla"), C("tigre")];
        st.hand.V = [C("cangrejo"), C("jabali")];
        st.spare = C("mono");
        st.cap = { A: 2, V: 2 };
        st.log = ["Tu maestro se ha colado por el centro."];
      },
      want: { card: "grulla", from: 7, to: 2 },
      hint: true,
      done: "Ganada sin capturar a nadie. Dos vías, y las dos valen igual."
    },
    {
      title: "Ya sabes jugar",
      body: "Resumen entero: <b>eliges una de tus dos cartas, mueves, y esa carta pasa a la reserva para que la coja el rival</b>. Ganas comiéndote su maestro o metiendo el tuyo en su templo. Sal de aquí y abre «Duelo de Maestros» para jugar de verdad.",
      msg: "La carta que usas se la das al rival.",
      last: true
    }
  ];

  /* ------------------------------------------------------------------
     Burbuja · vive sobre el overlay, se limpia en destroy
     ------------------------------------------------------------------ */
  let bubble = null;

  function killBubble() { if (bubble) { bubble.remove(); bubble = null; } }

  function showBubble(html) {
    const host = document.querySelector(".gmover") || document.body;
    if (!bubble || !bubble.isConnected) {
      bubble = document.createElement("div");
      bubble.className = "mktut";
      host.appendChild(bubble);
    }
    bubble.innerHTML = html;
  }

  /* ------------------------------------------------------------------
     Motor del tutorial
     ------------------------------------------------------------------ */
  let timers = [];
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

  function run(api) {
    let idx = 0, phase = "ask", lock = 0, nudge = "", snap = null, snapLast = "null";

    const step = () => STEPS[idx];
    const after = (ms, fn) => timers.push(setTimeout(fn, ms));

    // El tablero del tutorial se queda siempre arriba: si no, el navegador
    // desplaza la vista al pulsar un botón y la burbuja tapa lo que importa.
    function repaint() {
      lock++;
      try { M().paint(api); } finally { lock--; }
      api.host.scrollTop = 0;
    }

    // Deshacer sin cambiar la identidad de api.st: los manejadores del
    // motor guardan una referencia al objeto, no al api.
    function takeSnap() {
      snap = JSON.stringify(api.st);
      snapLast = JSON.stringify(api.st.last || null);
    }
    function restore() {
      if (!snap) return;
      const o = JSON.parse(snap);
      Object.keys(api.st).forEach(k => { if (!(k in o)) delete api.st[k]; });
      Object.keys(o).forEach(k => { api.st[k] = o[k]; });
    }

    function bubbleAsk() {
      const s = step();
      showBubble(`<b>${idx + 1}/${STEPS.length} · ${s.title}</b>
        <p>${nudge ? `<b>${nudge}</b> ` : ""}${s.body}</p>
        <div class="row">
          ${s.want ? `<button class="ghost" data-tt="skip">Saltar</button>`
          : `<button data-tt="next">${s.last ? "Terminar" : "Siguiente"}</button>`}
        </div>`);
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
        if (s.want) {
          const ci = C(s.want.card);
          api.st.t = "A";
          if (!api.st.hand.A.includes(ci)) api.st.hand.A[0] = ci;
          M().applyMove(api.st, s.want.from, s.want.to, ci);
        }
        advance();
      });
      const nx = bubble.querySelector('[data-tt="next"]');
      if (nx) nx.addEventListener("click", () => {
        if (step().last) { killBubble(); api.finish("-", "Tutorial completado"); return; }
        advance();
      });
    }

    function advance() {
      clearTimers();
      idx++; phase = "ask"; nudge = "";
      if (idx >= STEPS.length) { killBubble(); api.finish("-", "Tutorial completado"); return; }
      enter();
    }

    function enter() {
      clearTimers();
      const s = step();
      if (s.setup) {
        api.st.over = 0; api.st.w = null; api.st.detail = "";
        s.setup(api.st);
      }
      api.st.sel = null; api.st.card = null;
      if (!s.reply && !api.st.over) api.st.t = "A";
      api.st.msg = s.msg || "";
      api.st.hint = s.hint && s.want
        ? { card: C(s.want.card), from: s.want.from, to: s.want.to } : null;
      repaint();
      bubbleAsk();

      // Jugada de Violeta: se ve llegar, no aparece de golpe.
      if (s.reply) {
        api.st.hint = null;
        after(750, () => {
          const r = s.reply, ci = C(r.card);
          api.st.t = "V";
          if (!api.st.hand.V.includes(ci)) api.st.hand.V[0] = ci;
          M().applyMove(api.st, r.from, r.to, ci);
          api.st.t = "A";
          api.st.msg = s.msg || "";
          repaint();
          takeSnap();
        });
      } else {
        takeSnap();
      }
    }

    // Se engancha al final de cada repintado del motor: paint() termina
    // siempre llamando a api.setScore.
    const origScore = api.setScore.bind(api);
    api.setScore = (a, v) => {
      origScore(a, v);
      if (lock) return;
      after(0, tick);
    };

    function tick() {
      const st = api.st;
      if (!st || !bubble) return;
      api.host.scrollTop = 0;
      const s = step();

      if (phase !== "ask" || !s.want) {
        // Fuera de los pasos con jugada, el tablero se queda de tu lado.
        if (!st.over && st.t !== "A") { st.t = "A"; st.msg = s.msg || ""; repaint(); }
        return;
      }

      const want = { card: C(s.want.card), from: s.want.from, to: s.want.to };
      const l = st.last;
      // ¿ha hecho algo desde que entramos en el paso?
      if (JSON.stringify(l || null) === snapLast) {
        if (!st.over && st.t !== "A") { st.t = "A"; st.msg = s.msg || ""; repaint(); }
        return;
      }

      if (!l.pass && l.card === want.card && l.from === want.from && l.to === want.to) {
        phase = "done"; nudge = "";
        if (!st.over) st.t = "A";
        st.hint = null; st.msg = s.done ? "" : s.msg || "";
        repaint();
        bubbleDone();
        return;
      }

      // Jugada distinta a la del guion: se deshace y se vuelve a pedir.
      restore();
      nudge = "Esa no era.";
      api.st.t = "A";
      api.st.sel = null; api.st.card = null;
      api.st.msg = s.msg || "";
      api.st.hint = s.hint ? { card: want.card, from: want.from, to: want.to } : null;
      repaint();
      bubbleAsk();
    }

    api.host.classList.add("mkmini-mode");
    api.host.style.paddingBottom = "185px";
    enter();
  }

  /* ------------------------------------------------------------------
     Registro
     ------------------------------------------------------------------ */
  J.register({
    id: "maestros-tutorial", name: "Duelo de Maestros · tutorial", emoji: "🥋", kind: "turnos",
    desc: "Aprende a jugar en cinco minutos, haciendo las jugadas tú mismo sobre un tablero de verdad.",
    start(api) {
      if (!window.MAESTROS) {
        api.host.innerHTML = `<div class="empty">El juego todavía se está cargando. Cierra y vuelve a entrar.</div>`;
        return;
      }
      api.st = tutorialGame();
      api.noFinish = true;              // los dos finales se explican, no cierran
      api.paint = () => window.MAESTROS.paint(api);
      run(api);
    },
    destroy() { clearTimers(); killBubble(); }
  });
})();
