/* =====================================================================
   DUELO DE MARAVILLAS · tutorial guiado e interactivo
   Reutiliza el motor de juegos-maravillas.js a través de window.MARAVILLAS.
   Partida real con reparto fijo: el usuario hace todas las jugadas.
   ===================================================================== */
(() => {
  const J = window.JUEGOS;
  if (!J) return;

  const M = () => window.MARAVILLAS;      // el motor, ya cargado cuando se juega

  /* El <b> del CSS del motor y de la burbuja ya viene acotado en dmCSS,
     pero el tutorial añade su propio estilo para la lista de pasos. */
  (() => {
    if (document.getElementById("dmTutCSS")) return;
    const s = document.createElement("style");
    s.id = "dmTutCSS";
    s.textContent = `.dmtut p b{display:inline;font-size:inherit;margin:0}
      .dmtut p{margin:0}
      .dmtut > b{display:block}
      .dmtut .tag{display:inline-block;background:rgba(255,255,255,.18);border-radius:999px;padding:1px 7px;font-size:.68rem;font-weight:900;margin-bottom:5px}`;
    document.head.appendChild(s);
  })();

  /* ------------------------------------------------------------------
     Reparto fijo · siempre el mismo, para que las lecciones salgan
     ------------------------------------------------------------------ */

  // Edad I · la fila de abajo (14-19) es la accesible al empezar
  const EDAD1 = [
    /* 0 */ "reserva-madera", /* 1 */ "cristaleria",
    /* 2 */ "prensa", /* 3 */ "guarnicion", /* 4 */ "taller",
    /* 5 */ "botica", /* 6 */ "reserva-arcilla", /* 7 */ "establos", /* 8 */ "mina-arcilla",
    /* 9 */ "campamento", /* 10 */ "farmaceutico", /* 11 */ "deposito-arcilla", /* 12 */ "empalizada", /* 13 */ "reserva-piedra",
    /* 14 */ "aserradero", /* 15 */ "banos", /* 16 */ "pedrera", /* 17 */ "altar", /* 18 */ "taberna", /* 19 */ "torre-vigilancia"
  ];

  // Edad II · solo 18 y 19 están accesibles al empezar.
  // 18 → destapa 15 · 19 → destapa 17 · con los dos cogidos se destapa 16
  const EDAD2 = [
    /* 0 */ "serreria", /* 1 */ "tejar", /* 2 */ "cantera-terrazas", /* 3 */ "soplador", /* 4 */ "secadero", /* 5 */ "aduana",
    /* 6 */ "foro", /* 7 */ "caravanserai", /* 8 */ "cerveceria", /* 9 */ "muralla", /* 10 */ "campo-tiro",
    /* 11 */ "campo-maniobras", /* 12 */ "dispensario", /* 13 */ "escuela", /* 14 */ "laboratorio",
    /* 15 */ "tribunal", /* 16 */ "biblioteca", /* 17 */ "cuartel",
    /* 18 */ "templo", /* 19 */ "criadores"
  ];

  function piramide(st, edad, reparto) {
    const m = M();
    st.age = edad;
    st.huecos = m.HUECOS[edad].map(h => ({
      i: h.i, fila: h.fila, col: h.col, req: h.req.slice(),
      card: reparto[h.i], vista: !h.tapada, ida: false
    }));
    m.destapar(st);
  }

  function partida() {
    const m = M();
    const st = {
      fase: "juego",
      age: 1,
      huecos: [],
      descarte: [],
      fichas: ["derecho", "agricultura", "urbanismo", "filosofia", "estrategia"],
      fichasFuera: ["arquitectura", "economia", "albanileria", "matematicas", "teologia"],
      pawn: 2,                                  // ya hay algo de tensión militar
      marTotal: 0,
      pl: { A: m.jugadorVacio(), V: m.jugadorVacio() },
      t: "A",
      first: "A",
      ultimo: "A",
      extra: false,
      draft: { pool: [], oferta: [], paso: 8, seq: [] },
      chooser: null,
      log: [],
      msg: "",
      over: 0, w: null, detail: ""
    };
    // Lo que ya tiene cada uno. Álvaro arranca con un Escritorio (escritura)
    // para que la pareja científica llegue a tiempo, y con monedas de sobra.
    st.pl.A.city = ["escritorio"];
    st.pl.A.sci = { esc: 1 };
    st.pl.A.coins = 20;
    st.pl.A.maxZona = 1;
    st.pl.A.mano = ["artemisa", "piramides", "coloso", "esfinge"];
    // Violeta ya produce piedra: eso encarece la piedra que compre Álvaro
    st.pl.V.city = ["cantera", "teatro"];
    st.pl.V.coins = 7;
    st.pl.V.mano = ["apia", "circo-max", "jardines-colgantes", "gran-biblioteca"];
    piramide(st, 1, EDAD1);
    return st;
  }

  /* ------------------------------------------------------------------
     Jugadas "a mano" para el botón Saltar
     ------------------------------------------------------------------ */
  function tomar(st, idx) {
    const h = st.huecos[idx];
    if (!h || h.ida) return null;
    h.ida = true;
    M().destapar(st);
    return h.card;
  }

  function construir(st, idx, gratis) {
    const m = M();
    const id = tomar(st, idx);
    if (!id) return;
    const c = m.CARD[id];
    if (!gratis) {
      const p = m.plan(st, "A", c, c.t === "civ" ? "civ" : "otra");
      st.pl.A.coins = Math.max(0, st.pl.A.coins - p.total);
    }
    st.pl.A.city.push(id);
    if (c.$i) st.pl.A.coins += c.$i;
    if (c.$f) st.pl.A.coins += m.bonif(st, "A", c.$f.b) * c.$f.n;
    if (c.sh) m.avanza(st, "A", c.sh);
    if (c.sc) st.pl.A.sci[c.sc] = (st.pl.A.sci[c.sc] || 0) + 1;
  }

  /* ------------------------------------------------------------------
     Los pasos
     ------------------------------------------------------------------ */
  const STEPS = [
    {
      title: "Tres formas de ganar",
      body: "Las dos primeras cortan la partida en seco: <b>supremacía militar</b> (llevas el peón a la capital del rival) y <b>supremacía científica</b> (reúnes seis símbolos científicos distintos). Si no pasa ninguna, al acabar la Edad III gana quien más puntos tenga: <b>victoria civil</b>. Mira la pista militar de arriba y el contador <b>🔬</b> de cada barra.",
      msg: "Arriba, la pista militar. En las barras, las monedas, los puntos y las ciencias.",
      look: "track"
    },
    {
      title: "La pirámide",
      body: "Cada edad son 20 cartas solapadas. Solo puedes coger una carta <b>que no esté tapada</b> por otra: aquí, las seis de la fila de abajo. Las demás están atenuadas, y las que ves con el dorso beige están <b>boca abajo</b>: se destapan cuando dejan de estar tapadas. Toca el <b>Aserradero</b> y dale a «Construir»: es gratis y te produce madera.",
      msg: "Fila de abajo, el Aserradero. Es gratis.",
      look: "pyr",
      need: st => st.pl.A.city.includes("aserradero"),
      done: "La madera no se gasta: ese símbolo te vale para todas tus compras, toda la partida.",
      skip: st => construir(st, 14, true)
    },
    {
      title: "Comprar al banco",
      body: "Lo que no produces lo compras al banco: <b>2 monedas + 1 por cada símbolo de ese recurso que produzca el rival</b>. Violeta tiene una Cantera, así que la piedra te cuesta <b>3</b> y no 2. Construye los <b>Baños</b>: valen 1 piedra, no la tienes, y el diálogo te dirá lo que pagas.",
      msg: "Baños: 1 piedra. Fíjate en el precio antes de pagar.",
      look: "pyr",
      need: st => st.pl.A.city.includes("banos"),
      done: "Por eso hay que mirar lo que construye el rival: cada carta marrón o gris suya te sube un precio.",
      skip: st => construir(st, 15, false)
    },
    {
      title: "Descartar por monedas",
      body: "Si una carta no te sirve, no la dejes para el rival: cógela y <b>descártala</b>. Te da <b>2 monedas + 1 por cada carta amarilla</b> de tu ciudad. Es media jugada, pero a veces lo importante es que el otro no se lleve esa carta. Toca la <b>Pedrera</b> y dale a «Descartar».",
      msg: "La Pedrera no te hace falta: quítala de en medio.",
      look: "pyr",
      need: st => st.descarte.length >= 1,
      done: "Las cartas descartadas se quedan en el montón: el Mausoleo las puede rescatar más tarde.",
      skip(st) { const id = tomar(st, 16); if (id) { st.descarte.push(id); st.pl.A.coins += 2; } }
    },
    {
      title: "Encadenamientos",
      body: "Esta es la clave del juego. Muchas cartas llevan el símbolo <b>🔗</b>: dejan construir <b>gratis</b> otra carta de una edad posterior. El <b>Altar</b> es gratis, da 3 PV y abre el Templo de la Edad II. Constrúyelo.",
      msg: "El Altar: gratis, 3 PV y abre el Templo.",
      look: "pyr",
      need: st => st.pl.A.city.includes("altar"),
      done: "Guarda esa cadena en la cabeza: Altar → Templo → Panteón son 13 PV por casi nada.",
      skip: st => construir(st, 17, true)
    },
    {
      title: "Construir gratis",
      body: "Me salto el resto de la Edad I para que veas la cadena funcionando. Ahí está el <b>Templo</b>: 4 PV, cuesta 1 madera y 1 papiro… pero tienes el Altar, así que te sale por <b>cero</b>. Constrúyelo y mira el aro verde grueso: así se marcan las cartas que te salen gratis.",
      msg: "Edad II. El Templo es gratis porque tienes el Altar.",
      look: "pyr",
      setup(st) { piramide(st, 2, EDAD2); },
      need: st => st.pl.A.city.includes("templo"),
      done: "Al cogerla se ha destapado otra carta que estaba boca abajo. La pirámide se abre sola.",
      skip: st => construir(st, 18, true)
    },
    {
      title: "La pista militar",
      body: "Cada <b>🗡</b> empuja el peón una casilla hacia el rival. Al cruzar el primer umbral el rival pierde <b>2 monedas</b>; en el segundo pierde <b>5</b>; y si llegas a su capital ganas al momento. Construye los <b>Criadores de caballos</b> (1 escudo) y mira la pista y las monedas de Violeta.",
      msg: "Criadores de caballos: 1 escudo. El peón está a una casilla del umbral.",
      look: "pyr",
      setup(st) { if (st.pawn >= 3) { st.pawn = 2; st.pl.A.maxZona = 1; } },
      need: st => st.pl.A.city.includes("criadores"),
      done: "Violeta ha pagado el saqueo. Si la partida llega al final, la posición del peón da 0, 2, 5 o 10 PV.",
      skip: st => construir(st, 19, false)
    },
    {
      title: "Ciencia y fichas de progreso",
      body: "Las cartas verdes traen uno de seis símbolos. Cada <b>pareja de símbolos iguales</b> te deja coger una de las cinco <b>fichas de progreso</b> del tablero. Ya tienes un Escritorio con el símbolo de escritura 🖋️: construye la <b>Biblioteca</b>, que trae el mismo, y elige ficha. Si coges <b>Derecho</b>, cuenta como un séptimo símbolo y te acerca a la victoria científica.",
      msg: "Biblioteca: mismo símbolo que tu Escritorio. Pareja = ficha.",
      look: "pyr",
      need: st => st.pl.A.fic.length >= 1,
      done: "Con seis símbolos distintos se gana al momento. Dos verdes del mismo símbolo no suman al sexto, pero te dan ficha.",
      skip(st) {
        construir(st, 16, false);
        const f = st.fichas[0];
        if (f) { st.fichas = st.fichas.slice(1); st.pl.A.fic.push(f); if (M().TOK[f].$i) st.pl.A.coins += M().TOK[f].$i; }
      }
    },
    {
      title: "Levantar una maravilla",
      body: "Las maravillas no están en la pirámide: cada uno tiene cuatro desde el reparto del principio. Para construir una, <b>tocas una carta accesible cualquiera</b> y eliges «Construir maravilla»: pagas el coste de la maravilla y <b>esa carta se mete debajo boca abajo y se pierde</b>. Hazlo con una carta que no te interese y elige el <b>Templo de Artemisa</b>: te da 12 monedas y <b>otro turno</b>.",
      msg: "Toca una carta accesible y busca «Construir maravilla».",
      look: "pyr",
      setup(st) { if (st.pl.A.coins < 12) st.pl.A.coins = 12; },
      need: st => st.pl.A.mar.length >= 1,
      done: "Entre los dos solo se pueden levantar siete maravillas: la octava se queda sin construir. Las que dan otro turno son las mejores jugadas del juego.",
      skip(st) {
        const m = M();
        const libre = st.huecos.find(h => !h.ida && m.accesible(st, h.i));
        if (!libre) return;
        libre.ida = true; m.destapar(st);
        st.pl.A.mar.push({ id: "artemisa", card: libre.card });
        st.marTotal++;
        st.pl.A.mano = st.pl.A.mano;
        st.pl.A.coins = Math.max(0, st.pl.A.coins - 7) + 12;
      }
    },
    {
      title: "El reparto de maravillas",
      body: "En una partida de verdad lo primero es el reparto: salen cuatro maravillas, el primero coge una, el segundo coge dos y el primero se queda la última; luego se invierte el orden. Cada uno acaba con cuatro. <b>Mira siempre lo que coge el rival</b>: si se lleva las de escudos, vas a tener que defenderte; si se lleva las de monedas, te va a comprar los recursos a mejor precio.",
      msg: "Abre «Ciudad de Violeta» y mira sus maravillas y sus cartas.",
      look: "rival"
    },
    {
      title: "Ya sabes jugar",
      body: "Recuerda las tres formas de ganar: <b>supremacía militar</b>, <b>supremacía científica</b> con seis símbolos distintos, y <b>victoria civil</b> por puntos al final de la Edad III. Y la regla que lo decide todo: no mires solo lo tuyo, mira lo que deja la pirámide al rival. Sal y abre «Duelo de Maravillas» para jugar de verdad.",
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
      bubble.className = "dmtut";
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

    function repaint() { lock++; try { M().paint(api); } finally { lock--; } }

    function bubbleAsk() {
      const s = step();
      showBubble(`<span class="tag">${idx + 1} / ${STEPS.length}</span>
        <b>${s.title}</b><p>${s.body}</p>
        <div class="row">
          ${s.need ? `<button class="ghost" data-tt="skip">Saltar</button>`
          : `<button data-tt="next">${s.last ? "Terminar" : "Siguiente"}</button>`}
        </div>`);
      wire();
    }

    function bubbleDone() {
      const s = step();
      showBubble(`<span class="tag">Hecho</span>
        <b>${s.title}</b><p>${s.done || "Perfecto."}</p>
        <div class="row"><button data-tt="next">Siguiente</button></div>`);
      wire();
    }

    function wire() {
      if (!bubble) return;
      const sk = bubble.querySelector('[data-tt="skip"]');
      if (sk) sk.addEventListener("click", () => {
        const s = step();
        try { if (s.skip) s.skip(api.st); } catch (e) { }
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

    // Lleva la vista a lo que toca mirar: con la burbuja abajo, la pirámide
    // y las ciudades se quedan tapadas si no se hace scroll.
    function lookAt(where) {
      if (!where) { api.host.scrollTop = 0; return; }
      const dets = api.host.querySelectorAll(".dmdet");
      const target = where === "pyr" ? api.host.querySelector(".dmpyr")
        : where === "track" ? api.host.querySelector(".dmtrackwrap")
          : where === "fic" ? api.host.querySelector(".dmficrow")
            : where === "rival" ? dets[0]
              : where === "mia" ? dets[dets.length - 1] : null;
      if (!target) return;
      if (where === "rival" && target.tagName === "DETAILS" && !target.open) target.open = true;
      const top = target.offsetTop - 80;
      api.host.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }

    function enter() {
      const s = step();
      if (s.setup) s.setup(api.st);
      api.st.t = "A";
      api.st.fase = "juego";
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
      if (!st || st.over || !bubble) return;
      if (st.t !== "A" || st.fase !== "juego") {
        st.t = "A"; st.fase = "juego"; st.msg = step().msg || "";
        repaint();
      }
      if (phase === "ask" && step().need && step().need(st)) {
        phase = "done";
        bubbleDone();
        return;
      }
      if (phase === "ask") bubbleAsk();
    }

    api.host.style.paddingBottom = "210px";
    enter();
  }

  /* ------------------------------------------------------------------
     Registro
     ------------------------------------------------------------------ */
  J.register({
    id: "maravillas-tutorial", name: "Duelo de Maravillas · tutorial", emoji: "🏛️", kind: "turnos",
    desc: "Aprende a jugar en cinco minutos, haciendo las jugadas tú mismo sobre una partida de verdad.",
    start(api) {
      if (!window.MARAVILLAS) {
        api.host.innerHTML = `<div class="empty">El juego todavía se está cargando. Cierra y vuelve a entrar.</div>`;
        return;
      }
      api.ended = false;
      api.st = partida();
      api.paint = () => M().paint(api);
      run(api);
    },
    destroy() { killBubble(); }
  });
})();
