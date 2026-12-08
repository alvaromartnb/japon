/* =====================================================================
   MUS · a dos jugadores, baraja española de 40 cartas
   Un móvil (pasándoselo) o dos móviles. Reglas completas + tutorial aparte.

   VARIANTE ELEGIDA (las fuentes se contradicen por zonas; va todo también
   en la ayuda del juego, botón «¿Cómo se juega?»)
   ---------------------------------------------------------------------
   · Baraja española de 40 cartas, sin ochos ni nueves, y a OCHO REYES Y
     OCHO ASES: los treses valen como reyes y los doses como ases, en los
     cuatro lances. Es la variante más extendida hoy (la de Fournier y la
     de los campeonatos). Por eso NO vale la 31 real: va con los cuatro
     reyes, no con los ocho.
   · Lances: grande, chica, pares y juego. Sin juego, se juega al punto.
   · Juego, de mejor a peor: 31, 32, 40, 39, 38, 37, 36, 35, 34, 33. El 38
     y el 39 no pueden salir con cuatro cartas, pero el orden es ese.
   · Punto: del 30 para abajo, gana el más alto.
   · Pares: duples > medias > par. Entre iguales, la carta más alta; en
     duples, primero el par mayor y luego el menor. Cuatro iguales son
     duples de ese valor.
   · Empates: gana la mano, siempre.
   · Piedras: grande 1, chica 1, par 1, medias 2, duples 3, juego 2,
     la una (31) 3, punto 1. A dos no hay compañero: cada uno cobra solo
     el valor de SU jugada.
   · Envites: envido de 2 como mínimo, subidas libres, órdago. Si alguien
     dice «no quiero», el que envidó cobra en el acto el deje: 1 piedra si
     era el primer envite, o lo que ya estaba querido antes de la última
     subida. En pares, juego y punto, además se lleva el valor de su
     jugada en el recuento (el clásico «pares y miedo»).
   · Órdago querido: se enseñan las cartas y quien gane ese lance gana el
     juego entero. Órdago no querido: deje y la mano sigue.
   · Mus: los dos tienen que decir mus. Entonces cada uno se descarta de 1
     a 4 cartas y roba otras tantas; se repite hasta que alguien corte. Si
     se acaba el mazo, se barajan los descartes y se sigue.
   · Partida: un juego a 40 piedras (8 amarrakos de 5). Se cuenta al
     acabar la mano en el orden de los lances —grande, chica, pares,
     juego o punto— y en cuanto alguien llega a 40 se corta ahí. Los dejes
     se apuntan en el momento. En la mesa una vaca son 3 juegos: aquí cada
     partida es un juego y la vaca la lleva el torneo del viaje.
   · La mano se sortea al empezar (se anuncia en pantalla) y cambia en
     cada mano. Sin mus corrido y sin señas: a dos no hay compañero.

   CÓMO SE REPARTE LA INFORMACIÓN (copiado de juegos-bazar.js)
   ---------------------------------------------------------------------
   En modo "online" los dos móviles comparten UN documento (api.pushState /
   api.readState), así que todo lo que se escriba ahí lo puede leer el
   rival. Por eso:

     · El estado compartido guarda SOLO información pública: las piedras,
       quién es mano, el lance en curso, los envites, lo que ha dicho cada
       uno, cuántas cartas tiene cada uno y el mazo y el descarte boca
       abajo. NUNCA una mano.
     · Las cuatro cartas de cada jugador viven solo en su propio móvil, en
       api.priv.hand, que no se sincroniza. La mano del rival no está en el
       estado compartido: no hay nada que mirar.
     · El reparto también es privado: nadie reparte las cartas del otro.
       Cada móvil se roba a sí mismo sus cuatro cartas del mazo compartido
       (fase "deal", por turnos para que no se pisen los dos al escribir).
       Robar al azar de un mazo barajado es lo mismo que recibir un reparto
       hecho por otro, y así la mano no pasa por el documento común.
     · Cantar pares o juego es público: en la mesa se canta en voz alta. Lo
       publica cada móvil del suyo (fase "decl"), porque solo él sabe lo
       que tiene.
     · Al llegar el recuento, cada móvil publica SU mano (st.shown) y
       entonces los dos cuentan. Es exactamente lo que se hace en la mesa:
       descubrir las cartas para contar. Los dos móviles hacen la misma
       cuenta, que es determinista, así que el que pierde también ve el
       final sin depender de que el otro le mande nada.
     · Lo único compartido y boca abajo para los dos es el mazo y el
       descarte. Eso es inevitable sin un servidor: la composición del mazo
       es justo el complemento de la mano del rival, así que esconderla de
       verdad pediría un protocolo con compromisos criptográficos. Ninguna
       pantalla la muestra, y ninguna mano se guarda donde el otro la lea.
     · Consecuencia aceptada: en online la partida se juega de una sentada.
       Si la app se recarga, la mano privada se pierde y se ofrece empezar
       de nuevo (no se usa localStorage: lo prohíbe el marco).

   En modo "local" hay un solo móvil y las dos manos viven en api.st, que no
   se sincroniza con nada; entre turnos va api.passScreen.
   ===================================================================== */
(() => {
  const J = window.JUEGOS;
  if (!J) return;
  const P = J.P;
  const esc = window.JP.esc;
  const swap = t => (t === "A" ? "V" : "A");
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const META = 40;          // piedras de un juego
  const AMARRAKO = 5;       // piedras por amarrako

  /* ------------------------------------------------------------------
     La baraja · 40 cartas, ocho reyes y ocho ases
     ------------------------------------------------------------------ */
  const PALO = {
    o: { name: "oros", em: "◆", css: "#b8860b", soft: "#fdf6e3" },
    c: { name: "copas", em: "♥", css: "#b9363f", soft: "#fdeced" },
    e: { name: "espadas", em: "♠", css: "#2f5f8f", soft: "#eaf1f8" },
    b: { name: "bastos", em: "♣", css: "#3f7a4f", soft: "#eaf4ec" }
  };
  const PALOS = ["o", "c", "e", "b"];
  const NUMS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];

  // Rango para grande y chica: el tres sube con el rey y el dos baja con el as.
  const RANK = { 1: 0, 2: 0, 4: 1, 5: 2, 6: 3, 7: 4, 10: 5, 11: 6, 12: 7, 3: 7 };
  // Valor para juego y punto.
  const VAL = { 1: 1, 2: 1, 3: 10, 4: 4, 5: 5, 6: 6, 7: 7, 10: 10, 11: 10, 12: 10 };
  // Lo que se pinta en la carta.
  const FACE = { 1: "As", 2: "2", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7", 10: "S", 11: "C", 12: "R" };
  const SHORT = { 1: "A", 2: "2", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7", 10: "S", 11: "C", 12: "R" };
  // Nombre del rango (0..7) en singular y plural, para cantar las jugadas.
  const RSING = ["ases", "cuatros", "cincos", "seises", "sietes", "sotas", "caballos", "reyes"];

  const newDeck = () => {
    const d = [];
    PALOS.forEach(p => NUMS.forEach(n => d.push({ n, p })));
    return d;
  };

  /* ------------------------------------------------------------------
     Valoración de una mano de cuatro cartas
     ------------------------------------------------------------------ */
  function evalHand(h) {
    const r = h.map(c => RANK[c.n]);
    const gr = r.slice().sort((a, b) => b - a);          // grande: de mayor a menor
    const ch = r.slice().sort((a, b) => a - b);          // chica: de menor a mayor
    const cnt = {};
    r.forEach(x => { cnt[x] = (cnt[x] || 0) + 1; });
    const keys = Object.keys(cnt).map(Number);
    const four = keys.find(x => cnt[x] === 4);
    const three = keys.find(x => cnt[x] === 3);
    const twos = keys.filter(x => cnt[x] === 2).sort((a, b) => b - a);

    let pares = null;
    if (four !== undefined) pares = { cat: 3, key: [four, four], val: 3, txt: `duples de ${RSING[four]}` };
    else if (twos.length === 2) pares = { cat: 3, key: [twos[0], twos[1]], val: 3, txt: `duples de ${RSING[twos[0]]} y ${RSING[twos[1]]}` };
    else if (three !== undefined) pares = { cat: 2, key: [three], val: 2, txt: `medias de ${RSING[three]}` };
    else if (twos.length === 1) pares = { cat: 1, key: [twos[0]], val: 1, txt: `par de ${RSING[twos[0]]}` };

    const sum = h.reduce((a, c) => a + VAL[c.n], 0);
    const juego = sum >= 31;
    return {
      gr, ch, pares, sum, juego,
      // orden del juego: 31 la mejor, luego 32, y después de 40 hacia abajo
      jkey: sum === 31 ? 1000 : sum === 32 ? 999 : sum,
      jval: sum === 31 ? 3 : 2,
      faces: h.slice().sort((a, b) => RANK[b.n] - RANK[a.n]).map(c => SHORT[c.n]).join(" "),
      facesLow: h.slice().sort((a, b) => RANK[a.n] - RANK[b.n]).map(c => SHORT[c.n]).join(" ")
    };
  }

  const cmpArr = (a, b) => { for (let i = 0; i < a.length && i < b.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
  const CMP = {
    grande: (a, b) => cmpArr(a.gr, b.gr),
    chica: (a, b) => -cmpArr(a.ch, b.ch),
    pares: (a, b) => (a.pares.cat - b.pares.cat) || cmpArr(a.pares.key, b.pares.key),
    juego: (a, b) => a.jkey - b.jkey,
    punto: (a, b) => a.sum - b.sum
  };

  // Empate: gana la mano. Siempre.
  function lanceWinner(st, lance, ea, ev) {
    const d = CMP[lance](ea, ev);
    return d > 0 ? "A" : d < 0 ? "V" : st.mano;
  }

  const LANCES = ["grande", "chica", "pares", "juego"];
  const LNAME = { grande: "Grande", chica: "Chica", pares: "Pares", juego: "Juego", punto: "Punto" };
  const LAL = { grande: "a la grande", chica: "a la chica", pares: "a pares", juego: "al juego", punto: "al punto" };

  function descr(e, lance) {
    if (lance === "grande") return e.faces;
    if (lance === "chica") return e.facesLow;
    if (lance === "pares") return e.pares ? e.pares.txt : "sin pares";
    if (lance === "juego") return e.sum === 31 ? "31, la una" : String(e.sum);
    return `${e.sum} al punto`;
  }
  const lanceVal = (lance, e) => lance === "pares" ? (e.pares ? e.pares.val : 0)
    : lance === "juego" ? e.jval : 1;

  /* ------------------------------------------------------------------
     Estado · solo lo público va a pushState (ver cabecera)
     ------------------------------------------------------------------ */
  function newGame(mano) {
    // Ojo: aquí NO se crea st.hand. En modo online este objeto es justo lo
    // que viaja al otro móvil y no debe tener ni el hueco para una mano.
    const st = {
      gid: Math.random().toString(36).slice(2) + Date.now().toString(36),
      pie: { A: 0, V: 0 },
      mano: mano || (Math.random() < .5 ? "A" : "V"),
      n: 0, log: [], sorteo: 1
    };
    return st;
  }

  const winnerOfGame = st => (st && st.pie
    ? (st.pie.A >= META ? "A" : st.pie.V >= META ? "V" : null) : null);

  /* ---- acceso a lo privado: null = "esto no lo puedo saber" ---- */
  function handOf(api, who) {
    if (api.mode === "online") return who === api.me ? api.priv.hand : null;
    return (api.st.hand || {})[who] || null;
  }
  function evalOf(api, who) {
    const h = handOf(api, who);
    return h && h.length === 4 ? evalHand(h) : null;
  }

  /* ------------------------------------------------------------------
     Reparto y descarte
     ------------------------------------------------------------------ */
  function drawFor(api, who, n) {
    const st = api.st, h = handOf(api, who);
    for (let k = 0; k < n; k++) {
      if (!st.deck.length) st.deck = shuffle(st.pile.splice(0));   // se acabó el mazo: se barajan los descartes
      if (!st.deck.length) break;
      h.push(st.deck.pop());
    }
    st.hn[who] = h.length;
  }

  function startHand(api) {
    const st = api.st;
    st.n++;
    st.deck = shuffle(newDeck());
    st.pile = [];
    st.hn = { A: 0, V: 0 };
    st.dealt = { A: 0, V: 0 };
    st.ph = "deal";
    st.t = st.mano;
    st.mus = { A: null, V: null };
    st.desc = { A: 0, V: 0 };
    st.vueltas = 0;
    st.li = 0; st.lance = null;
    st.bet = { ofer: 0, acc: 0, by: null, pasado: null };
    st.res = {};
    st.decl = { pares: { A: null, V: null }, juego: { A: null, V: null } };
    st.shown = { A: null, V: null };
    st.cuenta = null; st.ordago = null;
    st.msg = st.sorteo
      ? `🎲 Sorteo: es mano ${P[st.mano].name}`
      : `Mano ${st.n} · es mano ${P[st.mano].name}`;

    if (api.mode === "online") {
      api.priv = { hand: [] };
      api.pushState(st);
      paint(api);
      return;
    }
    st.hand = { A: [], V: [] };
    dealStep(api);                       // en un solo móvil se reparte de una vez
    if (api.solo) { paint(api); return; }
    localPass(api, `Es mano ${P[st.mano].name}. Tus cuatro cartas son secretas.`);
  }

  function dealStep(api) {
    const st = api.st;
    if (api.mode !== "online") {
      if (!st.dealt.A) { drawFor(api, "A", 4); st.dealt.A = 1; }
      if (!st.dealt.V) { drawFor(api, "V", 4); st.dealt.V = 1; }
    } else if (!st.dealt[api.me]) {
      // Mano nueva: lo que tuviera guardado de la anterior ya no vale, y no
      // debe verse ni un segundo en pantalla.
      if (api.priv.hand.length) api.priv.hand = [];
      if (st.t !== api.me) return;
      // Me robo yo mis cuatro cartas: así no pasan por el estado compartido.
      drawFor(api, api.me, 4);
      st.dealt[api.me] = 1;
      st.t = swap(api.me);
      api.pushState(st);
    }
    if (st.dealt.A && st.dealt.V) {
      st.ph = "mus"; st.t = st.mano;
      st.mus = { A: null, V: null };
      if (api.mode === "online") api.pushState(st);
    }
  }

  function sayMus(api, who, yes) {
    const st = api.st;
    st.mus[who] = !!yes;
    if (!yes) {                                   // corta el mus: nadie se descarta
      st.msg = `${P[who].name} corta el mus`;
      st.li = 0; openLance(api);
      return;
    }
    if (st.mus.A === true && st.mus.V === true) {
      st.ph = "descarte"; st.t = st.mano;
      st.desc = { A: 0, V: 0 };
      st.msg = "Mus corrido: descartaos";
      return;
    }
    st.msg = `${P[who].name} dice mus`;
    st.t = swap(who);
  }

  function doDiscard(api, who, idxs) {
    const st = api.st, h = handOf(api, who);
    if (!h || !idxs.length) return;
    const out = idxs.slice().sort((a, b) => b - a).map(i => h.splice(i, 1)[0]).filter(Boolean);
    st.hn[who] = h.length;
    drawFor(api, who, out.length);        // primero robo, para no recuperar mis propias cartas
    st.pile.push(...out);                 // y luego mi descarte va al montón
    st.desc[who] = out.length;
    st.msg = `${P[who].name} cambia ${out.length}`;
    if (st.desc.A && st.desc.V) {
      st.vueltas++;
      st.ph = "mus"; st.t = st.mano;
      st.mus = { A: null, V: null };
      st.desc = { A: 0, V: 0 };
    } else st.t = swap(who);
  }

  /* ------------------------------------------------------------------
     Lances
     ------------------------------------------------------------------ */
  function openLance(api) {
    const st = api.st;
    if (winnerOfGame(st)) { st.ph = "fin"; return; }
    if (st.li >= LANCES.length) { st.ph = "recuento"; showHands(api); return; }
    const L = LANCES[st.li];
    st.lance = L;
    st.bet = { ofer: 0, acc: 0, by: null, pasado: null };
    if (L === "pares" || L === "juego") { st.ph = "decl"; declStep(api); }
    else { st.ph = "lance"; st.t = st.mano; }
  }

  const hasJugada = (e, L) => L === "pares" ? !!e.pares : !!e.juego;

  // Cantar pares o juego es público: cada móvil canta lo suyo, que es lo
  // único que sabe. En un solo móvil se canta por los dos de golpe.
  function declStep(api) {
    const st = api.st, L = st.lance, d = st.decl[L];
    if (api.mode === "online") {
      if (d[api.me] === null) {
        const e = evalOf(api, api.me);
        if (e) { d[api.me] = hasJugada(e, L); api.pushState(st); }
      }
    } else {
      ["A", "V"].forEach(w => {
        if (d[w] === null) { const e = evalOf(api, w); if (e) d[w] = hasJugada(e, L); }
      });
    }
    if (d.A === null || d.V === null) return;      // falta que cante el otro móvil
    resolveDecl(api);
  }

  function resolveDecl(api) {
    const st = api.st, L = st.lance, d = st.decl[L];
    if (d.A && d.V) { st.ph = "lance"; st.t = st.mano; return; }
    if (d.A || d.V) {
      const w = d.A ? "A" : "V";
      st.res[L] = { kind: "solo", who: w };
      st.msg = `Solo ${P[w].name} tiene ${L}: se lleva su jugada sin envidar`;
      st.li++; openLance(api);
      return;
    }
    if (L === "pares") {
      st.res.pares = { kind: "nadie" };
      st.msg = "Pares, nadie";
      st.li++; openLance(api);
      return;
    }
    // Nadie tiene juego: se juega al punto, y al punto siempre llegan los dos.
    st.lance = "punto"; st.ph = "lance"; st.t = st.mano;
    st.bet = { ofer: 0, acc: 0, by: null, pasado: null };
    st.msg = "Juego, nadie: al punto";
  }

  function score(api, who, n, why) {
    const st = api.st;
    st.pie[who] = Math.min(META, st.pie[who] + n);
    st.log.unshift(`${P[who].name} +${n} · ${why}`);
    st.log = st.log.slice(0, 8);
  }

  function nextLance(api) {
    const st = api.st;
    st.li++;
    openLance(api);
  }

  // paso · envido(n) · ordago · quiero · no
  function speak(api, who, kind, amt) {
    const st = api.st, b = st.bet, L = st.lance;
    if (st.ph !== "lance" || st.t !== who) return;

    if (kind === "paso") {
      if (b.ofer) return;                                  // con un envite encima no se puede pasar
      if (b.pasado && b.pasado !== who) {
        st.res[L] = { kind: "paso" };
        st.msg = `${LNAME[L]} en paso`;
        nextLance(api); return;
      }
      b.pasado = who; st.t = swap(who);
      st.msg = `${P[who].name} pasa`;
      return;
    }
    if (kind === "envido") {
      // No se puede envidar más de lo que te falta para los 40: a partir de
      // ahí lo único que queda es el órdago.
      const tope = Math.max(2, META - st.pie[who]);
      const prev = b.ofer || 0;
      const total = Math.min(prev + Math.max(2, amt || 2), tope);
      if (total <= prev) return;
      b.acc = prev;
      b.ofer = total;
      b.by = who; st.t = swap(who);
      st.msg = b.acc ? `${P[who].name} sube: ${b.ofer - b.acc} más (van ${b.ofer})` : `${P[who].name} envida ${b.ofer}`;
      return;
    }
    if (kind === "ordago") {
      b.acc = b.ofer || 0;
      b.ofer = "O"; b.by = who; st.t = swap(who);
      st.msg = `¡Órdago ${LAL[L]}!`;
      return;
    }
    if (kind === "quiero") {
      if (!b.ofer || b.by === who) return;
      if (b.ofer === "O") {
        st.res[L] = { kind: "ordago", by: b.by };
        st.ordago = L;
        st.msg = "Órdago querido: cartas sobre la mesa";
        st.ph = "recuento";
        showHands(api);
        return;
      }
      st.res[L] = { kind: "visto", n: b.ofer };
      st.msg = `${LNAME[L]}: ${b.ofer} queridas`;
      nextLance(api); return;
    }
    if (kind === "no") {
      if (!b.ofer || b.by === who) return;
      const deje = b.acc > 0 ? b.acc : 1;
      st.res[L] = { kind: "no", who: b.by, deje };
      score(api, b.by, deje, `deje en ${L}`);
      st.msg = `${P[who].name} no quiere · ${deje} de deje para ${P[b.by].name}`;
      if (winnerOfGame(st)) { st.ph = "fin"; return; }
      nextLance(api); return;
    }
  }

  /* ------------------------------------------------------------------
     Recuento · los dos móviles hacen la misma cuenta, que es determinista
     ------------------------------------------------------------------ */
  function showHands(api) {
    const st = api.st;
    if (api.mode === "online") {
      if (!st.shown[api.me]) {
        const h = handOf(api, api.me);
        if (h && h.length === 4) { st.shown[api.me] = h.slice(); api.pushState(st); }
      }
    } else if (!st.shown.A || !st.shown.V) {
      st.shown = { A: (st.hand.A || []).slice(), V: (st.hand.V || []).slice() };
    }
    if (st.shown.A && st.shown.V && !st.cuenta) {
      doCuenta(api);
      if (api.mode === "online") api.pushState(st);
    }
  }

  function doCuenta(api) {
    const st = api.st;
    const E = { A: evalHand(st.shown.A), V: evalHand(st.shown.V) };
    const pie = { A: st.pie.A, V: st.pie.V };
    const lines = [];
    let fin = pie.A >= META ? "A" : pie.V >= META ? "V" : null;

    const give = (who, n, lance, txt) => {
      if (fin) { lines.push({ lance, txt: `${txt} · ya no se cuenta, la partida estaba ganada`, A: "", V: "", mute: 1 }); return; }
      const before = pie[who];
      pie[who] = Math.min(META, before + n);
      const got = pie[who] - before;
      lines.push({ lance, txt, A: who === "A" ? `+${got}` : "", V: who === "V" ? `+${got}` : "" });
      if (pie[who] >= META) fin = who;
    };

    if (st.ordago) {
      const L = st.ordago;
      const w = lanceWinner(st, L, E.A, E.V);
      lines.push({
        lance: LNAME[L],
        txt: `órdago querido · ${descr(E[w], L)} de ${P[w].name} contra ${descr(E[swap(w)], L)}`,
        A: w === "A" ? "gana el juego" : "", V: w === "V" ? "gana el juego" : ""
      });
      pie[w] = META; fin = w;
      st.pie = pie; st.cuenta = lines; st.finBy = fin;
      return;
    }

    for (const L of ["grande", "chica", "pares", "juego", "punto"]) {
      const r = st.res[L];
      if (!r) continue;
      const nm = LNAME[L];
      if (r.kind === "nadie") { lines.push({ lance: nm, txt: "nadie tenía pares", A: "", V: "", mute: 1 }); continue; }
      if (r.kind === "solo") {
        give(r.who, lanceVal(L, E[r.who]), nm, `solo ${P[r.who].name}: ${descr(E[r.who], L)}`);
        continue;
      }
      if (r.kind === "no") {
        lines.push({
          lance: nm, mute: 1, A: "", V: "",
          txt: `${P[r.who].name} envidó y ${P[swap(r.who)].name} no quiso · ${r.deje} de deje, ya apuntado`
        });
        if (L === "pares" || L === "juego" || L === "punto") {
          give(r.who, lanceVal(L, E[r.who]), nm, `y la jugada de ${P[r.who].name}: ${descr(E[r.who], L)}`);
        }
        continue;
      }
      const w = lanceWinner(st, L, E.A, E.V);
      const dup = CMP[L](E.A, E.V) === 0 ? " (empate: gana la mano)" : "";
      if (r.kind === "paso") {
        give(w, lanceVal(L, E[w]), nm, `en paso · ${descr(E[w], L)} de ${P[w].name}${dup}`);
      } else if (r.kind === "visto") {
        give(w, r.n, nm, `${r.n} queridas · ${descr(E[w], L)} de ${P[w].name}${dup}`);
        if (L === "pares" || L === "juego" || L === "punto") {
          give(w, lanceVal(L, E[w]), nm, `y la jugada: ${descr(E[w], L)}`);
        }
      }
    }
    st.pie = pie;
    st.cuenta = lines;
    st.finBy = fin;
  }

  function nextHand(api) {
    const st = api.st;
    if (winnerOfGame(st)) return;
    st.sorteo = 0;
    st.mano = swap(st.mano);        // la mano cambia en cada mano
    startHand(api);
  }

  /* ------------------------------------------------------------------
     Un solo móvil: tapar y pasar
     ------------------------------------------------------------------ */
  const needsPrivacy = st => st.ph === "mus" || st.ph === "descarte" || st.ph === "lance";

  function localPass(api, note) {
    api.tmp = api.tmp || {};
    api.tmp.hide = 1;
    api.sel = [];
    paint(api);
    api.passScreen(api.st.t, () => { api.tmp.hide = 0; paint(api); },
      note || "Tus cuatro cartas son secretas: que el otro no mire la pantalla.");
  }

  function after(api, prevT) {
    const st = api.st;
    api.sel = [];
    if (api.mode === "online") { api.pushState(st); paint(api); return; }
    if (api.solo) { paint(api); return; }                 // tutorial: no se pasa el móvil
    if (needsPrivacy(st) && st.t !== prevT) { localPass(api); return; }
    paint(api);
  }

  /* ------------------------------------------------------------------
     Única puerta de entrada de las acciones (la usa también el tutorial)
     ------------------------------------------------------------------ */
  function act(api, who, kind, data) {
    const st = api.st;
    if (!st || st.ph === "fin" || winnerOfGame(st)) return;
    const prevT = st.t;
    if (kind === "next") { if (st.ph === "recuento" && st.cuenta) nextHand(api); return; }
    if (st.ph === "mus") {
      if (st.t !== who) return;
      if (kind === "mus") sayMus(api, who, true);
      else if (kind === "nomus") sayMus(api, who, false);
      else return;
    } else if (st.ph === "descarte") {
      if (st.t !== who || kind !== "descarte") return;
      doDiscard(api, who, data || []);
    } else if (st.ph === "lance") {
      speak(api, who, kind, data);
    } else return;
    after(api, prevT);
  }

  /* ------------------------------------------------------------------
     Estilos · todo prefijado con .ms
     ------------------------------------------------------------------ */
  const CSS = `
  .ms{padding:8px 10px 26px;max-width:560px;margin:auto}
  .msbar{display:flex;align-items:center;gap:8px;border:1px solid var(--line);background:#fff;border-radius:14px;padding:7px 10px;margin:6px 0;flex-wrap:wrap}
  .msbar.me{border-width:2px}
  .msbar .nm{font-weight:900;font-size:.88rem}
  .msbar .tg{font-size:.7rem;font-weight:900;letter-spacing:.06em;text-transform:uppercase;border-radius:999px;padding:2px 7px;background:var(--soft);color:var(--red)}
  .msbar .pz{margin-left:auto;display:flex;align-items:center;gap:6px}
  .msbar .pz .n{font-size:1.25rem;font-weight:900;letter-spacing:-.04em;line-height:1}
  .msbar .pz .u{font-size:.62rem;font-weight:850;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
  .msam{display:flex;gap:3px;align-items:center}
  .msam .am{width:9px;height:9px;border-radius:50%;border:1.5px solid currentColor;opacity:.4}
  .msam .am.on{background:currentColor;opacity:1}
  .msam .rs{font-size:.66rem;font-weight:900;margin-left:2px}
  .mslab{font-size:.66rem;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:10px 0 4px;display:flex;align-items:center;gap:6px}
  .mslab .i{font-weight:800;letter-spacing:0;text-transform:none;opacity:.85}
  .mscds{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
  .mscd{width:62px;min-height:86px;border:2px solid;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:5px 2px;position:relative;font-family:inherit}
  .mscd .rk{font-size:1.25rem;font-weight:900;line-height:1;letter-spacing:-.03em}
  .mscd .pl{font-size:1.2rem;line-height:1}
  .mscd .nb{font-size:.5rem;font-weight:900;text-transform:uppercase;letter-spacing:.05em;opacity:.78}
  .mscd .eq{position:absolute;top:3px;right:4px;font-size:.48rem;font-weight:900;text-transform:uppercase;opacity:.7}
  .mscd.on{outline:3px solid var(--red);outline-offset:2px}
  .mscd.sm{width:46px;min-height:62px}
  .mscd.sm .rk{font-size:.95rem}
  .mscd.sm .pl{font-size:.9rem}
  .mscd.sm .nb{display:none}
  .mscd.back{background:repeating-linear-gradient(45deg,#cfc6b6,#cfc6b6 5px,#c3b9a7 5px,#c3b9a7 10px);border-color:#b3a894;color:transparent}
  .msmsg{text-align:center;font-size:.88rem;font-weight:850;margin:6px 0 2px;min-height:20px}
  .msstrip{display:flex;gap:4px;justify-content:center;flex-wrap:wrap;margin:6px 0}
  .msst{border:1.5px solid var(--line);background:#fff;border-radius:10px;padding:4px 7px;font-size:.66rem;font-weight:850;color:var(--muted);text-align:center;line-height:1.25}
  .msst b{display:block;font-size:.68rem;color:var(--ink);letter-spacing:.02em}
  .msst.now{border-color:var(--red);color:var(--red)}
  .msst.now b{color:var(--red)}
  .msst.off{opacity:.45}
  .mspanel{border:1px solid var(--line);background:#fff;border-radius:16px;padding:12px 10px;margin:8px 0}
  .mspanel h4{margin:0 0 4px;font-size:1.05rem;letter-spacing:-.03em}
  .mspanel p{margin:0 0 8px;font-size:.82rem;color:var(--muted);line-height:1.4}
  .mspanel p.big{font-size:.92rem;color:var(--ink);font-weight:800}
  .msmine{text-align:center;font-size:.8rem;font-weight:800;color:var(--muted);margin:6px 0 0;line-height:1.45}
  .msmine b{color:var(--ink)}
  .mswait{text-align:center;font-size:.82rem;color:var(--muted);font-weight:800;padding:10px 0}
  .mscta{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin:10px 0 2px}
  .mstab{width:100%;border-collapse:collapse;font-size:.78rem;margin-top:4px}
  .mstab td,.mstab th{padding:5px 3px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
  .mstab th{font-size:.64rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
  .mstab td.n,.mstab th.n{text-align:right;white-space:nowrap;font-weight:900}
  .mstab td.l{font-weight:900;white-space:nowrap}
  .mstab tr.mute td{color:var(--muted);font-weight:700}
  .mstab tr.tot td{font-weight:900;font-size:.95rem;border-bottom:0}
  .mslog{font-size:.72rem;color:var(--muted);text-align:center;margin-top:12px;line-height:1.5}
  `;
  (() => {
    if (document.getElementById("msCSS")) return;
    const s = document.createElement("style"); s.id = "msCSS"; s.textContent = CSS;
    document.head.appendChild(s);
  })();

  /* ------------------------------------------------------------------
     Pintado
     ------------------------------------------------------------------ */
  function cardHTML(c, cls, data) {
    const L = PALO[c.p];
    const eq = c.n === 3 ? "rey" : c.n === 2 ? "as" : "";
    const tag = data ? "button" : "span";
    return `<${tag} class="mscd ${cls || ""}" ${data || ""} style="color:${L.css};border-color:${L.css};background:${L.soft}">
      <span class="rk">${FACE[c.n]}</span><span class="pl">${L.em}</span><span class="nb">${L.name}</span>
      ${eq ? `<span class="eq">${eq}</span>` : ""}</${tag}>`;
  }
  const backs = (n, sm) => Array(Math.max(0, n)).fill(`<span class="mscd back ${sm ? "sm" : ""}">·</span>`).join("");

  function pieHTML(n) {
    const am = Math.floor(n / AMARRAKO), rs = n % AMARRAKO;
    let d = "";
    for (let i = 0; i < META / AMARRAKO; i++) d += `<span class="am ${i < am ? "on" : ""}"></span>`;
    return `<span class="pz"><span><span class="n">${n}</span> <span class="u">piedras</span></span>
      <span class="msam">${d}${rs ? `<span class="rs">+${rs}</span>` : ""}</span></span>`;
  }

  function barHTML(api, who, isMe) {
    const st = api.st;
    return `<div class="msbar ${isMe ? "me" : ""}" style="border-color:${P[who].color};color:${P[who].color}">
      <span class="nm">${esc(P[who].name)}</span>
      <span class="tg">${st.mano === who ? "mano" : "postre"}</span>
      ${pieHTML(st.pie[who])}
    </div>`;
  }

  function stripHTML(st) {
    const list = ["grande", "chica", "pares"];
    list.push(st.res.punto || st.lance === "punto" ? "punto" : "juego");
    return `<div class="msstrip">${list.map(L => {
      const r = st.res[L];
      const now = st.lance === L && !r;
      let txt = "·";
      if (r) {
        txt = r.kind === "paso" ? "paso"
          : r.kind === "visto" ? `${r.n} quer.`
            : r.kind === "no" ? `no quiso (${r.deje})`
              : r.kind === "solo" ? `solo ${esc(P[r.who].name.slice(0, 3))}.`
                : r.kind === "ordago" ? "órdago"
                  : "nadie";
      } else if (now) txt = "ahora";
      return `<div class="msst ${now ? "now" : r ? "" : "off"}"><b>${LNAME[L]}</b>${esc(txt)}</div>`;
    }).join("")}</div>`;
  }

  function jugadaHTML(e, lead) {
    if (!e) return "";
    const bits = [`grande <b>${esc(e.faces)}</b>`];
    bits.push(e.pares ? `<b>${esc(e.pares.txt)}</b>` : "sin pares");
    bits.push(e.juego ? `juego de <b>${e.sum}${e.sum === 31 ? ", la una" : ""}</b>` : `sin juego · punto <b>${e.sum}</b>`);
    return `<p class="msmine">${lead || "Tienes"}: ${bits.join(" · ")}</p>`;
  }
  const mineHTML = (api, who, lead) => jugadaHTML(evalOf(api, who), lead);

  /* ---- paneles por fase ---- */
  function musPanel(api, canAct) {
    const st = api.st;
    const dicho = st.mus[swap(st.t)] === true ? `${P[swap(st.t)].name} ha dicho mus. ` : "";
    return `<div class="mspanel">
      <h4>¿Mus?</h4>
      <p>${esc(dicho)}${st.vueltas ? `Van ${st.vueltas} ${st.vueltas === 1 ? "vuelta" : "vueltas"} de descarte. ` : ""}Los dos tenéis que decir mus para cambiar cartas.</p>
      <div class="mscta">${canAct
        ? `<button class="btn red big" data-ms="mus">Mus</button>
           <button class="btn big" data-ms="nomus">No hay mus</button>`
        : `<p class="mswait">Esperando a ${esc(P[st.t].name)}…</p>`}</div>
    </div>`;
  }

  function descPanel(api, canAct, nsel) {
    return `<div class="mspanel">
      <h4>Descarte</h4>
      <p>Toca las cartas que tiras (de 1 a 4) y confirma. Robas otras tantas.</p>
      <div class="mscta">${canAct
        ? `<button class="btn red big" data-ms="desc" ${nsel ? "" : "disabled"}>${nsel ? `Cambiar ${nsel}` : "Elige cartas"}</button>
           <button class="btn big" data-ms="desc4">Las cuatro</button>`
        : `<p class="mswait">Esperando a ${esc(P[api.st.t].name)}…</p>`}</div>
    </div>`;
  }

  function lancePanel(api, canAct) {
    const st = api.st, b = st.bet, L = st.lance;
    let estado = "Nadie ha envidado todavía.";
    if (b.ofer === "O") estado = `¡Órdago de ${P[b.by].name}! Si lo quieres, cartas sobre la mesa y el que gane el lance gana la partida.`;
    else if (b.ofer) estado = `${P[b.by].name} tiene envidadas <b>${b.ofer}</b>${b.acc ? ` (antes había ${b.acc} queridas)` : ""}.`;
    else if (b.pasado) estado = `${P[b.pasado].name} ha pasado.`;

    let bot = "";
    if (canAct) {
      const tope = Math.max(2, META - st.pie[st.t]);          // más que eso es órdago
      const prev = b.ofer === "O" ? tope : (b.ofer || 0);
      const sube = (n, txt) => (prev + n <= tope ? `<button class="btn ${b.ofer ? "" : "red"}" data-ms="env" data-n="${n}">${txt}</button>` : "");
      if (!b.ofer) {
        bot = `<button class="btn big" data-ms="paso">Paso</button>
          ${sube(2, "Envido 2")}${sube(5, "Envido 5")}${sube(10, "Envido 10")}
          <button class="btn red" data-ms="ordago">Órdago</button>`;
      } else if (b.ofer === "O") {
        bot = `<button class="btn red big" data-ms="quiero">Quiero el órdago</button>
          <button class="btn big" data-ms="no">No quiero</button>`;
      } else {
        bot = `<button class="btn red big" data-ms="quiero">Quiero (${b.ofer})</button>
          <button class="btn big" data-ms="no">No quiero</button>
          ${sube(2, "2 más")}${sube(5, "5 más")}
          <button class="btn red" data-ms="ordago">Órdago</button>`;
      }
    } else bot = `<p class="mswait">Habla ${esc(P[st.t].name)}…</p>`;

    const extra = L === "pares" ? "Los dos tenéis pares." : L === "juego" ? "Los dos tenéis juego." : "";
    return `<div class="mspanel">
      <h4>${LNAME[L]}</h4>
      <p class="big">${estado}</p>
      ${extra ? `<p>${extra}</p>` : ""}
      <div class="mscta">${bot}</div>
    </div>`;
  }

  function cuentaPanel(api) {
    const st = api.st;
    const rows = (st.cuenta || []).map(l => `<tr class="${l.mute ? "mute" : ""}">
      <td class="l">${esc(l.lance)}</td><td>${esc(l.txt)}</td>
      <td class="n" style="color:${P.A.color}">${esc(l.A)}</td>
      <td class="n" style="color:${P.V.color}">${esc(l.V)}</td></tr>`).join("");
    const w = winnerOfGame(st);
    const siguiente = swap(st.mano);
    const puedo = api.mode !== "online" || api.me === siguiente;
    return `<div class="mspanel">
      <h4>Recuento de la mano ${st.n}</h4>
      <p>${st.ordago ? "Órdago querido." : "En el orden de los lances, y en cuanto alguien llega a 40 se corta."}</p>
      <table class="mstab">
        <tr><th>Lance</th><th>Qué pasó</th><th class="n" style="color:${P.A.color}">${esc(P.A.short)}</th><th class="n" style="color:${P.V.color}">${esc(P.V.short)}</th></tr>
        ${rows || `<tr><td colspan="4">Nada que contar.</td></tr>`}
        <tr class="tot"><td>Piedras</td><td></td><td class="n">${st.pie.A}</td><td class="n">${st.pie.V}</td></tr>
      </table>
      <div class="mscta">${w ? "" : puedo
        ? `<button class="btn red big" data-ms="next">Mano ${st.n + 1} · es mano ${esc(P[siguiente].name)}</button>`
        : `<p class="mswait">Reparte ${esc(P[siguiente].name)}, que es mano.</p>`}</div>
    </div>`;
  }

  function paint(api) {
    const st = api.st;
    if (!st || !st.ph) return;              // estado a medio hacer: no se pinta
    const online = api.mode === "online";

    /* ---- fases en las que cada móvil tiene que hacer lo suyo ---- */
    if (st.ph === "deal") dealStep(api);
    if (st.ph === "decl") declStep(api);
    if (st.ph === "recuento") showHands(api);

    /* ---- final de partida: se canta una sola vez ---- */
    const win = winnerOfGame(st);
    if (win) {
      if (online) {
        // El estado compartido NO se borra hasta que los dos móviles han visto
        // el final. Si se borrara al cantarlo, el que pierde se quedaría
        // esperando para siempre las cartas del otro, que es lo que le falta
        // para hacer la cuenta. Mientras no se borre no resucita nada: en
        // start() un estado con ganador nunca se reaprovecha, y api.ended
        // impide que la partida se apunte dos veces.
        st.visto = st.visto || { A: 0, V: 0 };
        if (!st.visto[api.me]) { st.visto[api.me] = 1; api.pushState(st); }
        if (st.visto.A && st.visto.V) api.clearState();
      }
      if (api.ended) return;
      api.ended = true;
      const detail = `${st.pie.A}–${st.pie.V} piedras en ${st.n} ${st.n === 1 ? "mano" : "manos"}${st.ordago ? " · órdago" : ""}`;
      // Con dos móviles la partida se apunta UNA vez: lo hace el que gana.
      if (!online || win === api.me) api.finish(win, detail);
      else endPanel(api, win, detail);
      return;
    }

    // En un solo móvil manda quien tiene el turno, salvo en el recuento: ahí
    // las cartas están sobre la mesa y se enseñan siempre igual, la mano abajo.
    const me = online ? api.me : (st.ph === "recuento" ? st.mano : (st.t || st.mano));
    const foe = swap(me);
    const canAct = online ? st.t === api.me : true;
    const hidden = !online && api.tmp && api.tmp.hide;
    const sel = api.sel || (api.sel = []);
    const myHand = handOf(api, me) || [];

    /* ---- esperas del modo online ---- */
    if (st.ph === "deal" || st.ph === "decl") {
      const espera = st.ph === "deal"
        ? (st.dealt[api.me] ? `Ya tienes tus cuatro cartas. Esperando a que ${esc(P[foe].name)} coja las suyas…`
          : `${esc(P[foe].name)} está cogiendo cartas. Ahora van las tuyas…`)
        : `Esperando a que ${esc(P[foe].name)} cante ${st.lance === "pares" ? "pares" : "juego"}…`;
      api.host.innerHTML = `<div class="ms">${barHTML(api, foe, false)}
        <div class="msmsg">${esc(st.msg || "")}</div>
        <p class="mswait">${espera}</p>
        <div class="mslab">Tu mano</div>
        <div class="mscds">${st.dealt[me] && myHand.length === 4 ? myHand.map(c => cardHTML(c, "")).join("") : backs(4)}</div>
        ${st.dealt[me] ? mineHTML(api, me) : ""}
        ${barHTML(api, me, true)}</div>`;
      api.setScore(st.pie.A, st.pie.V);
      return;
    }

    /* ---- panel central según la fase ---- */
    let panel = "";
    if (st.ph === "mus") panel = musPanel(api, canAct);
    else if (st.ph === "descarte") panel = descPanel(api, canAct, sel.length);
    else if (st.ph === "lance") panel = lancePanel(api, canAct);
    else if (st.ph === "recuento") panel = st.cuenta ? cuentaPanel(api)
      : `<div class="mspanel"><h4>Recuento</h4><p class="mswait">Esperando a que ${esc(P[foe].name)} descubra sus cartas…</p></div>`;

    const verRival = st.ph === "recuento" && st.shown[foe];
    const tappable = st.ph === "descarte" && canAct && !hidden;

    api.host.innerHTML = `<div class="ms">
      ${barHTML(api, foe, false)}
      <div class="mslab">Mano de ${esc(P[foe].short)} <span class="i">· ${verRival ? "descubierta" : "cuatro cartas, secretas"}</span></div>
      <div class="mscds">${verRival
        ? st.shown[foe].map(c => cardHTML(c, "sm")).join("")
        : backs(st.hn[foe] || 0, true)}</div>
      ${verRival ? jugadaHTML(evalHand(st.shown[foe]), "Lleva") : ""}

      <div class="msmsg" style="color:${P[st.t] ? P[st.t].color : "var(--ink)"}">${esc(st.msg || "")}</div>
      ${stripHTML(st)}
      ${panel}

      <div class="mslab">${st.ph === "recuento" && !online ? `Mano de ${esc(P[me].short)}` : "Tu mano"} <span class="i">· ${esc(P[me].name)}${hidden ? " · tapada" : ""}${st.mano === me ? " · mano" : " · postre"}</span></div>
      <div class="mscds">${hidden
        ? backs(myHand.length || 4)
        : myHand.map((c, i) => cardHTML(c, sel.includes(i) ? "on" : "", tappable ? `data-ms="card" data-i="${i}"` : "")).join("")}</div>
      ${hidden ? "" : mineHTML(api, me, st.ph === "recuento" && !online ? "Lleva" : "Tienes")}
      ${barHTML(api, me, true)}
      <div class="mscta"><button class="btn small" data-ms="help">¿Cómo se juega?</button></div>
      ${st.log.length ? `<div class="mslog">${st.log.slice(0, 3).map(esc).join("<br>")}</div>` : ""}
    </div>`;

    bind(api, me, canAct);
    api.setScore(st.pie.A, st.pie.V);
  }

  function bind(api, me, canAct) {
    const st = api.st;
    const q = s => api.host.querySelectorAll(s);
    q('[data-ms="help"]').forEach(b => b.addEventListener("click", openHelp));
    q('[data-ms="next"]').forEach(b => b.addEventListener("click", () => act(api, me, "next")));
    if (!canAct || (api.tmp && api.tmp.hide)) return;

    q('[data-ms="card"]').forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i;
      api.sel = api.sel.includes(i) ? api.sel.filter(x => x !== i) : api.sel.concat(i);
      paint(api);
    }));
    q('[data-ms="mus"]').forEach(b => b.addEventListener("click", () => act(api, st.t, "mus")));
    q('[data-ms="nomus"]').forEach(b => b.addEventListener("click", () => act(api, st.t, "nomus")));
    q('[data-ms="desc"]').forEach(b => b.addEventListener("click", () => act(api, st.t, "descarte", api.sel.slice())));
    q('[data-ms="desc4"]').forEach(b => b.addEventListener("click", () => act(api, st.t, "descarte", [0, 1, 2, 3])));
    q('[data-ms="paso"]').forEach(b => b.addEventListener("click", () => act(api, st.t, "paso")));
    q('[data-ms="env"]').forEach(b => b.addEventListener("click", () => act(api, st.t, "envido", +b.dataset.n)));
    q('[data-ms="ordago"]').forEach(b => b.addEventListener("click", () => act(api, st.t, "ordago")));
    q('[data-ms="quiero"]').forEach(b => b.addEventListener("click", () => act(api, st.t, "quiero")));
    q('[data-ms="no"]').forEach(b => b.addEventListener("click", () => act(api, st.t, "no")));
  }

  /* ------------------------------------------------------------------
     Ayuda · los diálogos van sobre .gmover, nunca en api.host
     ------------------------------------------------------------------ */
  let modalOpen = 0;

  function openHelp() {
    modalOpen++;
    const d = document.createElement("div");
    d.className = "gmend"; d.style.zIndex = 50;
    d.innerHTML = `<div class="box" style="max-width:430px;text-align:left;max-height:82vh;overflow:auto">
      <h3>Mus a dos · la variante de esta app</h3>
      <p style="text-align:left"><b>Baraja:</b> 40 cartas, sin ochos ni nueves, a <b>ocho reyes y ocho ases</b>: los treses valen como reyes y los doses como ases en los cuatro lances. Es la variante más extendida. Por eso <b>no vale la 31 real</b>, que va con los cuatro reyes.</p>
      <p style="text-align:left"><b>Juego:</b> 31, 32, 40, 39, 38, 37, 36, 35, 34, 33, de mejor a peor (38 y 39 no pueden salir con cuatro cartas). Figuras y treses valen 10, ases y doses 1. Sin juego se va al <b>punto</b>: del 30 para abajo.</p>
      <p style="text-align:left"><b>Pares:</b> duples &gt; medias &gt; par. Entre iguales, la carta más alta; en duples manda el par mayor. Cuatro iguales son duples.</p>
      <p style="text-align:left"><b>Empates:</b> gana la mano, en todos los lances. La mano se sortea al empezar y cambia en cada mano.</p>
      <p style="text-align:left"><b>Piedras:</b> grande 1, chica 1, par 1, medias 2, duples 3, juego 2, la una 3, punto 1. A dos no hay compañero: cada uno cobra solo su jugada. En pares y juego, el que gana el lance se lleva <b>lo envidado más el valor de su jugada</b>.</p>
      <p style="text-align:left"><b>Envites:</b> envido de 2 o más, subidas libres y órdago. Si no se quiere, el que envidó cobra <b>1 de deje</b>, o lo que ya estuviera querido antes de la última subida; en pares, juego y punto se lleva además su jugada. El órdago querido enseña las cartas y se lleva el juego entero; no querido, deje y la mano sigue.</p>
      <p style="text-align:left"><b>Mus:</b> los dos tenéis que decirlo. Se tiran de 1 a 4 cartas y se roban otras tantas, tantas vueltas como queráis. Si se acaba el mazo, se barajan los descartes.</p>
      <p style="text-align:left"><b>Partida:</b> un juego a <b>40 piedras</b> (8 amarrakos de 5). Se cuenta al acabar la mano en el orden de los lances y en cuanto alguien llega a 40 se corta. Los dejes se apuntan en el acto. En la mesa una vaca son tres juegos: aquí cada partida es un juego y la vaca la lleva el marcador del torneo.</p>
      <p style="text-align:left"><b>Sin señas:</b> a dos no hay compañero a quien hacérselas.</p>
      <div class="row"><button class="btn red big" data-x="ok">Entendido</button></div>
    </div>`;
    (document.querySelector(".gmover") || document.body).appendChild(d);
    d.querySelector('[data-x="ok"]').addEventListener("click", () => {
      if (d.isConnected) { d.remove(); modalOpen = Math.max(0, modalOpen - 1); }
    });
  }

  // Final visto desde el móvil que NO apunta el resultado (lo apuntó el otro).
  function endPanel(api, win, detail) {
    const d = document.createElement("div");
    d.className = "gmend"; d.style.zIndex = 40;
    d.innerHTML = `<div class="box">
      <div class="em">${win === api.me ? "🏆" : "🃏"}</div>
      <h3>Gana ${esc(P[win].name)}</h3>
      <p>${esc(detail)}</p>
      <div class="row">
        <button class="btn red big" data-gm="again" data-id="mus">Otra</button>
        <button class="btn big" data-gm="close">Salir</button>
      </div>
    </div>`;
    (document.querySelector(".gmstage") || api.host).appendChild(d);
  }

  function lostHandScreen(api) {
    api.lost = 1;
    api.host.innerHTML = `<div class="ms"><div class="mspanel">
      <h4>No puedo recuperar tus cartas</h4>
      <p>Hay una partida a medias, pero tus cuatro cartas eran secretas y vivían solo en este móvil: al recargarse la app se han perdido. No se guardan en el estado compartido a propósito, para que ${esc(P[swap(api.me)].name)} no pueda verlas.</p>
      <div class="mscta"><button class="btn red big" data-ms="fresh">Empezar partida nueva</button></div>
    </div></div>`;
    api.host.querySelector('[data-ms="fresh"]').addEventListener("click", () => {
      api.lost = 0;
      api.priv = { hand: [] };
      api.st = newGame();
      api.pushState(api.st);
      startHand(api);
    });
  }

  /* ------------------------------------------------------------------
     Registro
     ------------------------------------------------------------------ */
  J.register({
    id: "mus", name: "Mus", emoji: "🃏", kind: "turnos", online: true,
    desc: "El mus de siempre, a dos, con baraja española. Un juego a 40 piedras: 15–25 minutos.",
    onlineNote: "Las cuatro cartas son secretas. Con un móvil se va pasando y la mano se tapa antes; con dos móviles cada uno ve solo sus cartas, que es como mejor está (hay que terminar la partida de una sentada).",
    start(api) {
      api.ended = false;
      api.sel = [];
      api.tmp = {};
      api.paint = () => paint(api);

      if (api.mode === "online") {
        api.priv = { hand: [] };
        const ex = api.readState();
        const usable = ex && ex.st && ex.st.gid && ex.st.ph && !winnerOfGame(ex.st)
          && Date.now() - (ex.at || 0) < 24 * 3600e3;
        if (usable) {
          api.st = ex.st;
          // La mano privada vive en memoria: si la app se recargó no hay forma
          // honrada de recuperarla (no se guarda donde el rival la lea).
          if (api.st.dealt && api.st.dealt[api.me]) { lostHandScreen(api); return; }
          paint(api);
          return;
        }
        // Partida nueva: hay que PISAR lo que hubiera guardado, aunque exista,
        // o la partida terminada vuelve por sincronización y se apunta otra
        // vez. startHand publica el estado completo nada más crearlo.
        api.st = newGame();
        startHand(api);
        return;
      }

      api.st = newGame();
      startHand(api);
    },
    onData(api) {
      if (modalOpen || api.lost || !api.st) return;
      const ex = api.readState();
      if (!ex || !ex.st || !ex.st.gid) return;
      if (api.ended) {
        // Partida ya cantada en este móvil: lo único que queda por hacer es
        // enterarse de que el otro también la ha visto, y borrar el estado.
        if (ex.st.gid === api.st.gid && winnerOfGame(ex.st)
          && ex.st.visto && ex.st.visto.A && ex.st.visto.V) api.clearState();
        return;
      }
      // Regla dura 3 con el matiz del bazar: lo que hay que ignorar de verdad
      // son los restos de OTRA partida, y para eso está el gid. El estado
      // terminado sí se aplica, porque el recuento lo publican los dos.
      if (ex.st.gid !== api.st.gid) {
        const virgen = api.st.ph === "deal" && ex.st.ph === "deal";
        if (!virgen || winnerOfGame(ex.st) || ex.st.gid >= api.st.gid) return;
        api.priv = { hand: [] };          // las cartas que me repartí ya no valen
      }
      if (JSON.stringify(ex.st) === JSON.stringify(api.st)) return;
      api.st = ex.st;
      api.sel = [];
      paint(api);
    },
    destroy(api) { api.sel = []; }
  });

  window.MUS = {
    newGame, startHand, paint, act, evalHand, handOf, doCuenta, newDeck, shuffle,
    PALO, PALOS, NUMS, RANK, VAL, FACE, LANCES, META, winnerOfGame, cardHTML
  };
})();
