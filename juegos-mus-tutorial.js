/* =====================================================================
   MUS · tutorial guiado e interactivo
   No enseña el mus (los dos saben jugar): enseña ESTA implementación.
   Reparto fijo, mano de verdad y las jugadas las hace el usuario.
   Reutiliza el motor de juegos-mus.js a través de window.MUS.

   El reparto está preparado para que se vean los cuatro lances contados:
     Álvaro  R R R As  → medias de reyes y 31 (la una)
     Violeta As S C R  → 31 también, sin pares
   Así salen: deje en grande, chica en paso para Violeta, pares de uno solo
   y un órdago a la una. Y el empate a 31 lo ganaría la mano.
   ===================================================================== */
(() => {
  const J = window.JUEGOS;
  if (!J) return;
  const P = J.P;
  const M = () => window.MUS;

  (() => {
    if (document.getElementById("msTutCSS")) return;
    const s = document.createElement("style");
    s.id = "msTutCSS";
    s.textContent = `
    .mstut{position:fixed;left:10px;right:10px;bottom:10px;z-index:30;background:#20242a;color:#fff;border-radius:18px;padding:14px 16px;box-shadow:0 14px 40px rgba(0,0,0,.3);max-width:540px;margin:auto}
    .mstut > b{display:block;font-size:.95rem;margin-bottom:4px}
    .mstut p{margin:0;font-size:.86rem;line-height:1.45;opacity:.94}
    .mstut p b{display:inline;font-size:inherit;font-weight:900;margin:0}
    .mstut .row{display:flex;gap:8px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap}
    .mstut button{border:0;border-radius:999px;padding:9px 15px;font-weight:850;font-size:.82rem;background:#fff;color:#20242a}
    .mstut button.ghost{background:rgba(255,255,255,.16);color:#fff}`;
    document.head.appendChild(s);
  })();

  /* ------------------------------------------------------------------
     El reparto fijo
     ------------------------------------------------------------------ */
  const c = (n, p) => ({ n, p });
  const MANO_A = [c(12, "o"), c(12, "c"), c(7, "b"), c(1, "e")];   // R R 7 As
  const MANO_V = [c(1, "o"), c(10, "c"), c(11, "e"), c(4, "b")];   // As S C 4
  const ROBO_A = c(12, "e");   // el rey que completa las medias y la 31
  const ROBO_V = c(12, "b");   // el rey que le da a Violeta su 31

  function mazoFijo() {
    const key = x => x.n + x.p;
    const fuera = new Set([...MANO_A, ...MANO_V, ROBO_A, ROBO_V].map(key));
    const resto = M().newDeck().filter(x => !fuera.has(key(x)));
    // pop() saca del final: primero roba Álvaro y después Violeta
    return resto.concat([ROBO_V, ROBO_A]);
  }

  function prepara(api) {
    api.mode = "local";
    api.solo = 1;                 // nada de pasarse el móvil dentro del tutorial
    api.ended = false;
    api.sel = [];
    api.tmp = {};
    api.st = M().newGame("A");    // es mano Álvaro, y se anuncia como en la partida
    M().startHand(api);           // monta la mano entera (y reparte al azar)
    const st = api.st;            // ...y ahora le pongo el reparto preparado
    st.hand = { A: MANO_A.map(x => ({ ...x })), V: MANO_V.map(x => ({ ...x })) };
    st.deck = mazoFijo();
    st.pile = [];
    st.hn = { A: 4, V: 4 };
    st.log = [];
    st.msg = "🎲 Sorteo: es mano Álvaro";
    M().paint(api);
  }

  /* ------------------------------------------------------------------
     Violeta juega sola, con guion
     ------------------------------------------------------------------ */
  const leToca = st => st.t === "V" && (st.ph === "mus" || st.ph === "descarte" || st.ph === "lance");

  function violeta(api) {
    const st = api.st;
    if (!leToca(st)) return;
    if (st.ph === "mus") { M().act(api, "V", "mus"); return; }
    if (st.ph === "descarte") { M().act(api, "V", "descarte", [3]); return; }   // tira el cuatro
    if (st.ph === "lance") {
      if (st.bet.ofer) M().act(api, "V", "no");      // nunca quiere: así la mano llega al recuento
      else M().act(api, "V", "paso");
    }
  }

  /* ------------------------------------------------------------------
     Los pasos
     ------------------------------------------------------------------ */
  const STEPS = [
    {
      title: "El reparto y el marcador",
      body: "Cuatro cartas para cada uno de una baraja de 40, a <b>ocho reyes y ocho ases</b>. La mano se sortea y se anuncia arriba: hoy eres tú. En cada barra tienes las <b>piedras</b> y los ocho amarrakos: la partida es un juego a <b>40</b>. Debajo de tus cartas te canto tu jugada, para no contar con los dedos.",
      msg: "Es mano Álvaro",
      look: ".msbar",
      note: "Aquí verás también las cartas de Violeta cuando hable: es el tutorial. En la partida de verdad solo ves las tuyas."
    },
    {
      title: "¿Mus?",
      body: "Para cambiar cartas los <b>dos</b> tenéis que decir mus; si uno corta, no se cambia nada. Habla la mano, o sea tú. Dale a <b>Mus</b>.",
      msg: "Habla la mano: ¿mus?",
      look: ".mspanel",
      allow: ["mus"],
      need: st => st.ph === "descarte" || st.vueltas > 0 || st.ph === "lance",
      done: "Violeta también ha querido mus, así que toca descartarse.",
      skip(api) { M().act(api, "A", "mus"); }
    },
    {
      title: "El descarte",
      body: "Tocas las cartas que tiras y confirmas: de 1 a 4, y robas otras tantas. Tienes dos reyes y un as; el <b>siete</b> ahí no te sirve. Tócalo y dale a <b>Cambiar 1</b>.",
      msg: "Toca el siete y confirma",
      look: ".mscds",
      allow: ["desc"], cards: [2],
      need: st => st.vueltas > 0,
      done: "Ahora tienes <b>tres reyes y un as</b>: medias de reyes y 31, la una. Violeta ha cambiado una también.",
      skip(api) { M().act(api, "A", "descarte", [2]); }
    },
    {
      title: "Cortar el mus",
      body: "Con esta mano no se cambia nada más. Dale a <b>No hay mus</b> y empiezan los lances: grande, chica, pares y juego, en ese orden. La tira de debajo del mensaje te dice en cuál estás y cómo quedó cada uno.",
      msg: "Estás servido: corta el mus",
      look: ".mspanel",
      allow: ["nomus"],
      need: st => st.ph === "lance",
      done: "Ya estás en grande. Fíjate en la tira de los cuatro lances.",
      skip(api) { M().act(api, "A", "nomus"); }
    },
    {
      title: "Grande: envidar",
      body: "Con tres reyes la grande es tuya. Envidar es decir «esto vale más»: <b>Envido 2</b> es el mínimo, y tienes también 5 y 10. Envida.",
      msg: "Grande: habla la mano",
      look: ".mspanel",
      allow: ["env"],
      need: st => !!st.res.grande,
      done: "Violeta no ha querido, así que cobras el <b>deje</b> de 1 piedra <b>en el acto</b>: míralo ya en tu marcador. Los dejes son lo único que no espera al recuento.",
      skip(api) { M().act(api, "A", "envido", 2); }
    },
    {
      title: "Chica: pasar",
      body: "La chica mira las cartas <b>más bajas</b>. Tú llevas un as y tres reyes; Violeta, as, sota, caballo y rey: su segunda es más baja. No regales piedras: dale a <b>Paso</b>.",
      msg: "Chica: ¿paso o envido?",
      look: ".mspanel",
      allow: ["paso"],
      need: st => !!st.res.chica,
      done: "Los dos en paso: el lance vale <b>1</b> y se lo lleva el mejor en el recuento, no ahora.",
      skip(api) { M().act(api, "A", "paso"); }
    },
    {
      title: "Pares, sin hablar",
      body: "En pares y en juego primero se canta si se tiene. Violeta no tiene pares, así que <b>no hay envite</b> y tú te llevas tu jugada: medias son <b>2</b> piedras (par 1, medias 2, duples 3). Lo verás en el recuento; la tira ya dice «solo Álv.».",
      msg: "Pares: solo los tienes tú",
      look: ".msstrip"
    },
    {
      title: "El órdago",
      body: "Al juego los dos vais a 31. Un <b>órdago</b> se apuesta la partida entera: si te lo quieren, cartas sobre la mesa y el que gane ese lance gana el juego. Cántalo: <b>Órdago</b>.",
      msg: "Juego: los dos tenéis",
      look: ".mspanel",
      allow: ["ordago"],
      need: st => !!st.res.juego,
      done: "No te lo ha querido: cobras otro <b>deje</b> de 1 y la mano sigue. Si lo hubiera querido, los dos ibais a 31 y <b>el empate lo gana la mano</b>: habrías ganado la partida de golpe.",
      skip(api) { M().act(api, "A", "ordago"); }
    },
    {
      title: "El recuento",
      body: "Se cuenta en el orden de los lances y en cuanto alguien llega a 40 se corta ahí. Lee la tabla: el deje de grande ya estaba apuntado, la chica en paso se la lleva Violeta, los pares son tuyos y, además del deje, el juego te paga <b>3 por la una</b>. Cada cinco piedras es un amarrako.",
      msg: "Cartas a la vista",
      look: ".mstab"
    },
    {
      title: "Y el móvil se pasa",
      body: "Con un móvil, entre turnos sale una pantalla de relevo y tu mano se tapa antes. Pruébala si quieres. Con dos móviles no hace falta nada: cada uno ve solo sus cuatro cartas.",
      look: ".mspanel",
      demo: 1, last: 1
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
      bubble.className = "mstut";
      host.appendChild(bubble);
    }
    bubble.innerHTML = html;
  }

  /* ------------------------------------------------------------------
     Motor del tutorial
     ------------------------------------------------------------------ */
  function run(api) {
    let idx = 0, phase = "ask", lock = 0, vlock = 0;
    const step = () => STEPS[idx];

    function repaint() { lock++; try { M().paint(api); } finally { lock--; } constrain(); }

    function bubbleAsk() {
      const s = step();
      showBubble(`<b>${idx + 1}/${STEPS.length} · ${s.title}</b><p>${s.body}</p>
        ${s.note ? `<p style="margin-top:6px;opacity:.72">${s.note}</p>` : ""}
        <div class="row">
          ${s.demo ? `<button class="ghost" data-tt="demo">Probar el relevo</button>` : ""}
          ${s.need ? `<button class="ghost" data-tt="skip">Hazlo tú</button>`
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
        if (s.skip) { try { s.skip(api); } catch (e) { } }
        setTimeout(() => { if (leToca(api.st)) violeta(api); }, 120);
      });
      const nx = bubble.querySelector('[data-tt="next"]');
      if (nx) nx.addEventListener("click", () => {
        if (step().last) { killBubble(); api.finish("-", "Tutorial completado"); return; }
        advance();
      });
      const dm = bubble.querySelector('[data-tt="demo"]');
      if (dm) dm.addEventListener("click", () => {
        api.tmp.hide = 1; repaint();
        api.passScreen("V", () => { api.tmp.hide = 0; repaint(); },
          "Así se tapa tu mano antes de pasarlo. Tus cuatro cartas son secretas.");
      });
    }

    function advance() {
      idx++; phase = "ask";
      if (idx >= STEPS.length) { killBubble(); api.finish("-", "Tutorial completado"); return; }
      enter();
    }

    // Lleva la vista a lo que toca mirar: la burbuja tapa la parte de abajo.
    function lookAt(sel) {
      if (!sel) { api.host.scrollTop = 0; return; }
      const el = api.host.querySelector(sel);
      if (!el) return;
      api.host.scrollTo({ top: Math.max(0, el.offsetTop - 80), behavior: "smooth" });
    }

    // Solo se puede pulsar lo que pide el paso: ni correr por delante de la
    // lección ni saltarse el «Hecho» de la jugada que se acaba de hacer.
    function constrain() {
      const s = step();
      // Mientras piensa Violeta no se puede tocar nada: si no, el botón que
      // hay en pantalla hablaría por ella (en un solo móvil habla quien tiene
      // el turno, sea quien sea el que pulsa).
      const vivo = phase === "ask" && s.allow && !leToca(api.st);
      api.host.querySelectorAll("[data-ms]").forEach(b => {
        const k = b.dataset.ms;
        if (k === "help") return;
        const ok = vivo && (k === "card"
          ? (!s.cards || s.cards.includes(+b.dataset.i))
          : s.allow.indexOf(k) >= 0);
        if (!ok) { b.disabled = true; b.style.opacity = ".35"; }
      });
    }

    function enter() {
      const s = step();
      if (s.msg !== undefined) api.st.msg = s.msg;
      repaint();
      constrain();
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
      if (!st || !bubble || api.ended) return;
      if (leToca(st)) {                       // le toca a Violeta: juega ella
        constrain();
        if (vlock) return;
        vlock = 1;
        setTimeout(() => { vlock = 0; violeta(api); }, 620);
        return;
      }
      if (phase === "ask" && step().need && step().need(st)) {
        phase = "done";
        constrain();
        bubbleDone();
        return;
      }
      if (phase === "ask") { constrain(); bubbleAsk(); }
    }

    api.host.style.paddingBottom = "215px";
    enter();
  }

  /* ------------------------------------------------------------------
     Registro
     ------------------------------------------------------------------ */
  J.register({
    id: "mus-tutorial", name: "Mus · tutorial", emoji: "🃏", kind: "turnos",
    desc: "Cómo se descarta, se envida y se canta órdago en esta app. Una mano de verdad, en cinco minutos.",
    start(api) {
      if (!window.MUS) {
        api.host.innerHTML = `<div class="empty">El juego todavía se está cargando. Cierra y vuelve a entrar.</div>`;
        return;
      }
      prepara(api);
      run(api);
    },
    destroy() { killBubble(); }
  });
})();
