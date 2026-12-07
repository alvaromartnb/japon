/* =====================================================================
   JUEGOS · información oculta y preguntas
   Hundir la flota · Dudo · Quién conoce mejor a quién · Trivial de Japón
   ===================================================================== */
(() => {
  const J = window.JUEGOS;
  if (!J) return;
  const P = J.P;
  const esc = window.JP.esc;
  const swap = t => (t === "A" ? "V" : "A");
  const mine = api => api.mode !== "online" || api.st.t === api.me;

  function head(api, txt, color) {
    return `<div class="gminfo"><span class="gmdot" style="background:${color}"></span><span style="color:${color}">${esc(txt)}</span></div>`;
  }
  function push(api) { if (api.mode === "online") api.pushState(api.st); }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  /* ==================================================================
     HUNDIR LA FLOTA
     ================================================================== */
  const G = 8, FLEET = [4, 3, 3, 2, 2];

  function randomFleet() {
    for (let attempt = 0; attempt < 400; attempt++) {
      const occ = Array(G * G).fill(0), ships = [];
      let ok = true;
      for (const len of FLEET) {
        let placed = false;
        for (let tries = 0; tries < 120 && !placed; tries++) {
          const hor = Math.random() < .5;
          const r = Math.floor(Math.random() * (hor ? G : G - len + 1));
          const c = Math.floor(Math.random() * (hor ? G - len + 1 : G));
          const cells = [];
          for (let k = 0; k < len; k++) cells.push((r + (hor ? 0 : k)) * G + (c + (hor ? k : 0)));
          const touches = cells.some(i => {
            const rr = Math.floor(i / G), cc = i % G;
            for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
              const nr = rr + dr, nc = cc + dc;
              if (nr < 0 || nc < 0 || nr >= G || nc >= G) continue;
              if (occ[nr * G + nc]) return true;
            }
            return false;
          });
          if (touches) continue;
          cells.forEach(i => occ[i] = 1);
          ships.push(cells); placed = true;
        }
        if (!placed) { ok = false; break; }
      }
      if (ok) return ships;
    }
    return null;
  }

  const sunkAll = (ships, shots) => ships.every(sh => sh.every(i => shots.includes(i)));
  const isHit = (ships, i) => ships.some(sh => sh.includes(i));

  function gridHTML(cells, opts) {
    return `<div class="gmgrid" style="grid-template-columns:repeat(${G},1fr);gap:3px;max-width:${opts.max || 330}px;margin-bottom:10px">` +
      cells.map((h, i) => `<button class="gmcell" data-i="${i}" ${opts.dead ? "disabled" : ""} style="border-radius:7px;font-size:.8rem;background:${h.bg};border-color:${h.bd || "var(--line)"};color:${h.fg || "var(--ink)"}">${h.t || ""}</button>`).join("") +
      `</div>`;
  }

  J.register({
    id: "flota", name: "Hundir la flota", emoji: "🚢", kind: "turnos", online: true,
    desc: "Cinco barcos cada uno en un tablero de 8×8. Si aciertas, repites tiro.",
    onlineNote: "Con dos móviles cada uno ve su flota en su pantalla y no hay que pasarse nada. Es como mejor está.",
    start(api) {
      const fresh = () => ({
        ph: "place", t: "A", ready: { A: 0, V: 0 },
        ships: { A: null, V: null }, shots: { A: [], V: [] }
      });
      if (api.mode === "online") {
        const ex = api.readState();
        const usable = ex && ex.st && !ex.st.over && Date.now() - (ex.at || 0) < 12 * 3600e3;
        api.st = usable ? ex.st : fresh();
        if (!usable) api.pushState(api.st);   // pisar la partida vieja guardada
      } else api.st = fresh();
      api.tmp = {};
      api.paint = () => paintFlota(api);
      if (api.mode === "online") api.paint();
      else startLocalPlacement(api);
    },
    onData(api) {
      const ex = api.readState();
      if (!ex || !ex.st || same(ex.st, api.st)) return;
      api.st = ex.st;
      api.paint();
    }
  });

  function startLocalPlacement(api) {
    const who = api.st.ready.A ? "V" : "A";
    api.passScreen(who, () => { api.tmp.local = who; paintFlota(api); }, "Vas a colocar tu flota. Que no mire.");
  }

  function paintFlota(api) {
    const st = api.st;
    const who = api.mode === "online" ? api.me : (api.tmp.local || st.t);
    const foe = swap(who);

    if (st.over) { api.finish(st.w, st.detail || ""); return; }

    /* ---- colocación ---- */
    if (st.ph === "place") {
      if (api.mode === "online" && st.ready[api.me]) {
        api.host.innerHTML = head(api, "Flota lista. Esperando a " + P[foe].name + "…", P[who].color) +
          gridHTML(ownCells(st.ships[api.me], []), { max: 330, dead: true });
        return;
      }
      if (!api.tmp.draft) api.tmp.draft = randomFleet();
      api.host.innerHTML = head(api, `${P[who].name}, coloca tu flota`, P[who].color) +
        gridHTML(ownCells(api.tmp.draft, []), { max: 330, dead: true }) +
        `<div class="gminfo" style="gap:10px;margin-top:4px">
          <button class="btn" data-f="shuffle">🎲 Otra colocación</button>
          <button class="btn red" data-f="ready">Listo</button>
        </div>
        <p class="gmnote" style="margin-top:10px;color:var(--muted)">Barcos de 4, 3, 3, 2 y 2. Nunca se tocan entre ellos.</p>`;
      api.host.querySelector('[data-f="shuffle"]').addEventListener("click", () => { api.tmp.draft = randomFleet(); paintFlota(api); });
      api.host.querySelector('[data-f="ready"]').addEventListener("click", () => {
        st.ships[who] = api.tmp.draft; st.ready[who] = 1; api.tmp.draft = null;
        if (st.ready.A && st.ready.V) { st.ph = "play"; st.t = "A"; }
        push(api);
        if (api.mode === "online") paintFlota(api);
        else if (st.ph === "play") { api.tmp.local = null; nextLocalTurn(api); }
        else startLocalPlacement(api);
      });
      return;
    }

    /* ---- disparos ---- */
    const shooter = api.mode === "online" ? api.me : api.tmp.local;
    const target = swap(shooter);
    const canShoot = api.mode === "online" ? st.t === api.me : true;
    const myShots = st.shots[shooter] || [];
    const enemyShips = st.ships[target] || [];

    const enemyCells = Array.from({ length: G * G }, (_, i) => {
      if (!myShots.includes(i)) return { bg: "#f2ede6" };
      return isHit(enemyShips, i)
        ? { bg: P[shooter].color, fg: "#fff", t: "✦", bd: P[shooter].color }
        : { bg: "#fff", fg: "#aaa", t: "·" };
    });

    api.host.innerHTML =
      head(api, canShoot ? "Dispara" : `Espera a ${P[target].name}`, P[shooter].color) +
      gridHTML(enemyCells, { max: 330, dead: !canShoot }) +
      `<p class="gmnote" style="color:var(--muted);text-align:center;margin:2px 0 12px">Barcos de ${P[target].name} por hundir: <b>${enemyShips.filter(sh => !sh.every(i => myShots.includes(i))).length}</b></p>
       <p class="gmnote" style="color:var(--muted);text-align:center;margin-bottom:6px">Tu flota</p>` +
      gridHTML(ownCells(st.ships[shooter] || [], st.shots[target] || []), { max: 210, dead: true });

    if (!canShoot) return;
    api.host.querySelectorAll(".gmgrid")[0].querySelectorAll(".gmcell").forEach(el => el.addEventListener("click", () => {
      const i = +el.dataset.i;
      if (myShots.includes(i)) return;
      myShots.push(i);
      st.shots[shooter] = myShots;
      const hit = isHit(enemyShips, i);
      if (sunkAll(enemyShips, myShots)) {
        st.over = 1; st.w = shooter; st.detail = "Flota hundida";
        push(api); api.finish(shooter, "Flota hundida");
        if (api.mode === "online") api.clearState();
        return;
      }
      if (!hit) st.t = target;
      push(api);
      if (api.mode === "online") paintFlota(api);
      else if (hit) paintFlota(api);
      else { api.tmp.local = null; nextLocalTurn(api); }
    }));
  }

  function ownCells(ships, foeShots) {
    const own = Array.from({ length: G * G }, () => ({ bg: "#f7f4ef" }));
    (ships || []).forEach(sh => sh.forEach(i => { own[i] = { bg: "#cfd6dd", bd: "#aeb8c2" }; }));
    (foeShots || []).forEach(i => {
      const onShip = (ships || []).some(sh => sh.includes(i));
      own[i] = onShip ? { bg: "#b9363f", fg: "#fff", t: "✦", bd: "#b9363f" } : { bg: "#fff", fg: "#bbb", t: "·" };
    });
    return own;
  }

  function nextLocalTurn(api) {
    api.passScreen(api.st.t, () => { api.tmp.local = api.st.t; paintFlota(api); }, "Te toca disparar.");
  }

  /* ==================================================================
     DUDO (dados)
     ================================================================== */
  const DICE = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
  const roll = n => Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 6));

  J.register({
    id: "dudo", name: "Dudo", emoji: "🎲", kind: "turnos", online: true,
    desc: "Cinco dados cada uno, escondidos. Subes la apuesta o cantas dudo. Los unos valen como cualquier cara.",
    onlineNote: "Con dos móviles cada uno ve sus dados en su pantalla y no hay que taparse nada. Es como está pensado.",
    start(api) {
      const fresh = () => {
        const st = { n: { A: 5, V: 5 }, d: { A: roll(5), V: roll(5) }, bid: null, t: Math.random() < .5 ? "A" : "V", log: [], reveal: null };
        return st;
      };
      if (api.mode === "online") {
        const ex = api.readState();
        const usable = ex && ex.st && !ex.st.over && Date.now() - (ex.at || 0) < 12 * 3600e3;
        api.st = usable ? ex.st : fresh();
        if (!usable) api.pushState(api.st);   // pisar la partida vieja guardada
        api.paint = () => paintDudo(api);
        api.paint();
      } else {
        api.st = fresh();
        api.paint = () => paintDudo(api);
        api.tmp = {};
        localDudoTurn(api);
      }
    },
    onData(api) {
      const ex = api.readState();
      if (!ex || !ex.st || same(ex.st, api.st)) return;
      api.st = ex.st; api.paint();
    }
  });

  function localDudoTurn(api) {
    api.passScreen(api.st.t, () => { api.tmp.local = api.st.t; paintDudo(api); }, "Mira tus dados sin que te vea.");
  }

  function paintDudo(api) {
    const st = api.st;
    if (st.over) { api.finish(st.w, st.detail || ""); return; }
    const who = api.mode === "online" ? api.me : api.tmp.local;
    const foe = swap(who);
    const turn = st.t === who;
    const total = st.n.A + st.n.V;

    if (st.reveal) {
      api.host.innerHTML = head(api, st.reveal.txt, P[st.reveal.w].color) +
        `<div style="text-align:center;margin:10px 0 16px">
          <div style="font-size:1.8rem;letter-spacing:4px">${st.d.A.map(d => DICE[d]).join("")}</div>
          <small style="color:${P.A.color};font-weight:900">${P.A.name}</small>
          <div style="font-size:1.8rem;letter-spacing:4px;margin-top:10px">${st.d.V.map(d => DICE[d]).join("")}</div>
          <small style="color:${P.V.color};font-weight:900">${P.V.name}</small>
        </div>
        <div class="gminfo"><button class="btn red big" data-f="next">Siguiente ronda</button></div>`;
      api.host.querySelector('[data-f="next"]').addEventListener("click", () => {
        st.reveal = null;
        st.d = { A: roll(st.n.A), V: roll(st.n.V) };
        st.bid = null;
        push(api);
        if (api.mode === "online") paintDudo(api); else { api.tmp.local = null; localDudoTurn(api); }
      });
      return;
    }

    const bidTxt = st.bid ? `${st.bid.q} × ${DICE[st.bid.f]}` : "nadie ha abierto";
    let html = head(api, turn ? "Te toca" : `Le toca a ${P[foe].name}`, P[who].color);
    html += `<div style="text-align:center;margin-bottom:12px">
      <div style="font-size:2.1rem;letter-spacing:5px">${(st.d[who] || []).map(d => DICE[d]).join("")}</div>
      <small style="color:var(--muted);font-weight:800">tus ${st.n[who]} dados · ${P[foe].name} tiene ${st.n[foe]}</small>
    </div>
    <div style="text-align:center;padding:12px;border:1px solid var(--line);border-radius:16px;background:#fff;margin-bottom:14px">
      <small style="color:var(--muted);font-weight:800;text-transform:uppercase;letter-spacing:.07em;font-size:.68rem">Apuesta en juego</small>
      <div style="font-size:1.5rem;font-weight:900;margin-top:4px">${bidTxt}</div>
    </div>`;

    if (turn) {
      const minQ = st.bid ? st.bid.q : 1;
      html += `<div style="display:grid;gap:10px">
        <div class="gmopts three" style="max-width:none">
          ${[1, 2, 3, 4, 5, 6].map(f => `<button class="gmopt" data-f="face" data-v="${f}" style="color:${P[who].color};font-size:1.5rem">${DICE[f]}</button>`).join("")}
        </div>
        <div class="gminfo" style="gap:10px">
          <button class="btn" data-f="less">−</button>
          <b id="dudoQ" style="min-width:42px;text-align:center;font-size:1.3rem">${minQ}</b>
          <button class="btn" data-f="more">+</button>
        </div>
        <div class="gminfo" style="gap:10px">
          <button class="btn red big" data-f="bid">Apostar</button>
          ${st.bid ? `<button class="btn big" data-f="dudo">¡Dudo!</button>` : ""}
        </div>
        <p class="gmnote" style="color:var(--muted);text-align:center">Hay ${total} dados en la mesa. Los ⚀ cuentan como cualquier cara.</p>
      </div>`;
    } else {
      html += `<p class="gmnote" style="color:var(--muted);text-align:center">Esperando…</p>`;
    }
    api.host.innerHTML = html;
    if (!turn) return;

    let q = st.bid ? st.bid.q : 1;
    let f = st.bid ? Math.min(6, st.bid.f) : 2;
    const qEl = api.host.querySelector("#dudoQ");
    const marks = () => api.host.querySelectorAll('[data-f="face"]').forEach(b => {
      const on = +b.dataset.v === f;
      b.style.background = on ? P[who].color : "#fff";
      b.style.color = on ? "#fff" : P[who].color;
    });
    marks();
    api.host.querySelectorAll('[data-f="face"]').forEach(b => b.addEventListener("click", () => { f = +b.dataset.v; marks(); }));
    api.host.querySelector('[data-f="less"]').addEventListener("click", () => { q = Math.max(1, q - 1); qEl.textContent = q; });
    api.host.querySelector('[data-f="more"]').addEventListener("click", () => { q = Math.min(total, q + 1); qEl.textContent = q; });

    api.host.querySelector('[data-f="bid"]').addEventListener("click", () => {
      if (st.bid && !(q > st.bid.q || (q === st.bid.q && f > st.bid.f))) {
        api.host.querySelector(".gmnote").textContent = "Hay que subir: más dados, o la misma cantidad con una cara mayor.";
        return;
      }
      st.bid = { q, f, by: who };
      st.t = foe;
      push(api);
      if (api.mode === "online") paintDudo(api); else { api.tmp.local = null; localDudoTurn(api); }
    });

    const dudoBtn = api.host.querySelector('[data-f="dudo"]');
    if (dudoBtn) dudoBtn.addEventListener("click", () => {
      const count = [...st.d.A, ...st.d.V].filter(d => d === st.bid.f || d === 1).length;
      const bidder = st.bid.by;
      const caller = who;
      const callerRight = count < st.bid.q;
      const loser = callerRight ? bidder : caller;
      st.n[loser]--;
      st.reveal = {
        w: callerRight ? caller : bidder,
        txt: `Había ${count} · ${callerRight ? `${P[caller].name} acierta` : `${P[bidder].name} tenía razón`} · ${P[loser].name} pierde un dado`
      };
      if (st.n[loser] <= 0) {
        st.over = 1; st.w = swap(loser); st.detail = `${P[loser].name} se queda sin dados`;
        push(api); api.finish(st.w, st.detail);
        if (api.mode === "online") api.clearState();
        return;
      }
      st.t = loser;
      push(api);
      paintDudo(api);
    });
  }

  /* ==================================================================
     QUIÉN CONOCE MEJOR A QUIÉN
     ================================================================== */
  const PREGS = [
    ["Si solo pudiera comer una cosa en Japón, sería…", ["Ramen", "Sushi", "Katsu", "Okonomiyaki"]],
    ["Lo que más ganas tengo de ver del viaje es…", ["Shirakawa-go nevado", "Fushimi Inari", "Tokio de noche", "Los ciervos de Nara"]],
    ["Lo que peor llevo de viajar es…", ["Madrugar", "Las esperas", "Hacer la maleta", "El calor o el frío"]],
    ["Si me pierdo en Tokio, lo primero que hago es…", ["Mirar el móvil", "Preguntar a alguien", "Volver por donde vine", "Esperar quieto"]],
    ["Mi plan ideal de domingo es…", ["No salir de casa", "Comer fuera", "Deporte", "Ver algo nuevo"]],
    ["Lo que más me gusta de un hotel es…", ["La cama", "La ducha", "El desayuno", "Las vistas"]],
    ["En un restaurante japonés pediría primero…", ["Una cerveza", "Té", "Agua", "Sake"]],
    ["El souvenir que me voy a traer seguro es…", ["Algo de comer", "Ropa", "Algo de cocina", "Una tontería"]],
    ["Lo que más miedo me da del viaje es…", ["El idioma", "Perder un tren", "Que cancelen el vuelo", "Nada"]],
    ["Si hay que elegir entre dormir una hora más o desayunar bien…", ["Dormir", "Desayunar", "Depende del día", "Las dos, me levanto"]],
    ["En el avión voy a…", ["Dormir", "Ver películas", "Leer", "No parar quieto"]],
    ["Mi momento favorito del día es…", ["Por la mañana temprano", "La comida", "La tarde", "La noche"]],
    ["Si me dan a elegir templo o barrio raro…", ["Templo", "Barrio raro", "Los dos", "Ninguno, a comer"]],
    ["Lo que más fotos me va a hacer sacar es…", ["La comida", "Los paisajes", "La gente", "Los detalles raros"]],
    ["Cuando me pongo competitivo me pongo…", ["Insoportable", "Callado", "Muy hablador", "Tranquilo igual"]]
  ];

  J.register({
    id: "conocer", name: "Quién conoce mejor a quién", emoji: "💘", kind: "turnos", online: true,
    desc: "Uno responde sobre sí mismo y el otro adivina qué ha contestado. Punto si coincidís.",
    onlineNote: "Con dos móviles cada uno responde en el suyo y no se ve nada. Con uno, os lo vais pasando.",
    start(api) {
      const order = PREGS.map((_, i) => i).sort(() => Math.random() - .5).slice(0, 10);
      const fresh = () => ({ qs: order, i: 0, subj: "A", ans: {}, sc: { A: 0, V: 0 }, t: "A", phase: "subject" });
      if (api.mode === "online") {
        const ex = api.readState();
        const usable = ex && ex.st && !ex.st.over && Date.now() - (ex.at || 0) < 6 * 3600e3;
        api.st = usable ? ex.st : fresh();
        if (!usable) api.pushState(api.st);   // pisar la partida vieja guardada
      } else api.st = fresh();
      api.tmp = {};
      api.paint = () => paintConocer(api);
      if (api.mode === "online") api.paint();
      else api.passScreen(api.st.subj, () => { api.tmp.local = api.st.subj; api.paint(); }, "Te toca responder sobre ti.");
    },
    onData(api) {
      const ex = api.readState();
      if (!ex || !ex.st || same(ex.st, api.st)) return;
      api.st = ex.st; api.paint();
    }
  });

  function paintConocer(api) {
    const st = api.st;
    if (st.over) { api.finish(st.w, st.detail || ""); return; }
    const [q, opts] = PREGS[st.qs[st.i]];
    const guesser = swap(st.subj);
    const who = api.mode === "online" ? api.me : api.tmp.local;

    if (st.phase === "result") {
      const hit = st.ans.subj === st.ans.guess;
      api.host.innerHTML = head(api, hit ? "¡Coincidís!" : "No era eso", hit ? P.A.color : "#747b84") +
        `<div style="text-align:center;padding:16px;border:1px solid var(--line);border-radius:18px;background:#fff">
          <p style="margin:0 0 12px;color:var(--muted)">${esc(q)}</p>
          <p style="margin:0;font-weight:900;color:${P[st.subj].color}">${P[st.subj].name}: ${esc(opts[st.ans.subj])}</p>
          <p style="margin:6px 0 0;font-weight:900;color:${P[guesser].color}">${P[guesser].name} dijo: ${esc(opts[st.ans.guess])}</p>
        </div>
        <div class="gminfo" style="margin-top:14px"><span style="color:${P.A.color}">${P.A.name} ${st.sc.A}</span> · <span style="color:${P.V.color}">${P.V.name} ${st.sc.V}</span></div>
        <div class="gminfo" style="margin-top:10px"><button class="btn red big" data-f="next">Siguiente</button></div>`;
      api.host.querySelector('[data-f="next"]').addEventListener("click", () => {
        st.i++; st.ans = {}; st.subj = swap(st.subj); st.phase = "subject";
        if (st.i >= st.qs.length) {
          st.over = 1;
          st.w = st.sc.A > st.sc.V ? "A" : st.sc.V > st.sc.A ? "V" : "-";
          st.detail = `${st.sc.A} – ${st.sc.V} aciertos`;
          push(api); api.finish(st.w, st.detail);
          if (api.mode === "online") api.clearState();
          return;
        }
        push(api);
        if (api.mode === "online") paintConocer(api);
        else { api.tmp.local = null; api.passScreen(st.subj, () => { api.tmp.local = st.subj; paintConocer(api); }, "Te toca responder sobre ti."); }
      });
      return;
    }

    const asking = st.phase === "subject" ? st.subj : guesser;
    const prompt = st.phase === "subject" ? "Responde sobre ti" : `¿Qué crees que ha puesto ${P[st.subj].name}?`;
    const turnOk = api.mode === "online" ? api.me === asking : who === asking;

    api.host.innerHTML = head(api, turnOk ? prompt : `Esperando a ${P[asking].name}…`, P[asking].color) +
      `<p style="text-align:center;font-size:1.15rem;font-weight:900;letter-spacing:-.02em;margin:4px 0 16px">${esc(q)}</p>` +
      `<div style="display:grid;gap:9px;max-width:420px;margin:auto">` +
      opts.map((o, i) => `<button class="gmopt" data-v="${i}" ${turnOk ? "" : "disabled"} style="color:${P[asking].color};text-align:left;padding:14px 16px">${esc(o)}</button>`).join("") +
      `</div>
      <div class="gminfo" style="margin-top:16px;color:var(--muted)">Pregunta ${st.i + 1} de ${st.qs.length}</div>`;

    if (!turnOk) return;
    api.host.querySelectorAll(".gmopt").forEach(b => b.addEventListener("click", () => {
      const v = +b.dataset.v;
      if (st.phase === "subject") {
        st.ans.subj = v; st.phase = "guess";
        push(api);
        if (api.mode === "online") paintConocer(api);
        else { api.tmp.local = null; api.passScreen(guesser, () => { api.tmp.local = guesser; paintConocer(api); }, "Adivina qué ha puesto."); }
      } else {
        st.ans.guess = v;
        if (v === st.ans.subj) st.sc[guesser]++;
        st.phase = "result";
        push(api); paintConocer(api);
      }
    }));
  }

  /* ==================================================================
     TRIVIAL DE JAPÓN
     ================================================================== */
  const TRIVIA = [
    ["¿Qué se hace antes de entrar en un templo sintoísta?", ["Lavarse manos y boca en la fuente", "Quitarse los zapatos", "Dejar una moneda", "Aplaudir tres veces"], 0],
    ["El shinkansen más rápido entre Tokio y Toyama se llama…", ["Kagayaki", "Nozomi", "Hikari", "Tsubame"], 0],
    ["¿Qué es el takkyubin?", ["Enviar las maletas de hotel a hotel", "Un tipo de fideo", "Un pase de tren", "Una tarjeta de pago"], 0],
    ["Las casas de Shirakawa-go se llaman gassho-zukuri porque el tejado parece…", ["Manos juntas rezando", "Un barco del revés", "Una montaña", "Un abanico"], 0],
    ["¿Para qué sirve la ICOCA?", ["Pagar transporte urbano y tiendas", "Entrar en los templos", "Reservar trenes bala", "Pedir en los restaurantes"], 0],
    ["¿Qué animal anda suelto por el parque de Nara?", ["Ciervos", "Monos", "Gatos", "Zorros"], 0],
    ["El Fushimi Inari es famoso por sus miles de…", ["Torii naranjas", "Faroles de piedra", "Escalones de madera", "Campanas"], 0],
    ["Kappabashi, en Tokio, es la calle de…", ["Menaje y cosas de cocina", "La electrónica", "Los libros antiguos", "La moda joven"], 0],
    ["¿Qué es un onsen?", ["Un baño termal", "Un mercado cubierto", "Un tren regional", "Un templo budista"], 0],
    ["En el metro japonés está muy mal visto…", ["Hablar por teléfono", "Ir de pie", "Llevar mochila", "Comer chicle"], 0],
    ["El Hida es el tren que lleva a…", ["Takayama", "Hiroshima", "Sapporo", "Nagasaki"], 0],
    ["¿Qué es el wasabi de verdad?", ["Una raíz rallada", "Una pasta de soja", "Un alga", "Un pimiento"], 0],
    ["Tsukiji Uogashi es…", ["Un mercado de pescado menos masificado", "Un templo de Kioto", "Una estación de Osaka", "Un barrio de bares"], 0],
    ["¿Qué significa itadakimasu?", ["Se dice antes de comer", "Gracias por la comida", "Buenos días", "Hasta luego"], 0],
    ["El Dotonbori, con los neones gigantes, está en…", ["Osaka", "Tokio", "Kioto", "Nagoya"], 0],
    ["Un ryokan es…", ["Un alojamiento tradicional", "Un restaurante de fideos", "Un tren nocturno", "Un jardín zen"], 0],
    ["En Japón se conduce por…", ["La izquierda", "La derecha", "Depende de la región", "El centro"], 0],
    ["El billete de tren bala se compone de…", ["Billete base más suplemento de expreso", "Un único billete", "Tres billetes", "Solo el suplemento"], 0],
    ["¿Qué es el okonomiyaki?", ["Una tortilla con col a la plancha", "Un pescado crudo", "Un arroz frito", "Una sopa de miso"], 0],
    ["El Paseo de los Filósofos está en…", ["Kioto", "Tokio", "Nara", "Takayama"], 0],
    ["¿Qué hay que hacer antes de meterse en un onsen?", ["Ducharse sentado fuera del agua", "Nadar un poco", "Beber agua", "Quitarse solo los zapatos"], 0],
    ["Los konbini son…", ["Tiendas abiertas 24 horas", "Los taxis", "Los trenes locales", "Las casas de té"], 0],
    ["El monte Fuji se ve mejor desde el tren entre…", ["Tokio y Osaka", "Osaka y Hiroshima", "Tokio y Sapporo", "Kioto y Nara"], 0],
    ["Un yatai es…", ["Un puesto callejero de comida", "Un templo pequeño", "Una moneda antigua", "Un tipo de kimono"], 0],
    ["En los restaurantes japoneses no se suele…", ["Dejar propina", "Pedir agua", "Compartir platos", "Pedir la cuenta"], 0],
    ["El Takayama Jinya era…", ["La antigua oficina del gobierno", "Un castillo", "Un mercado", "Una escuela"], 0],
    ["Hida es famoso por su…", ["Carne de ternera", "Pescado azul", "Té verde", "Cerámica negra"], 0],
    ["¿Qué es el natto?", ["Soja fermentada", "Pulpo a la plancha", "Un dulce de arroz", "Un pescado seco"], 0],
    ["El Todai-ji de Nara guarda…", ["Un Buda gigante de bronce", "Un jardín de piedras", "Una espada imperial", "Un puente rojo"], 0],
    ["El año nuevo japonés se celebra…", ["El 1 de enero", "En febrero", "En marzo", "No se celebra"], 0]
  ];

  J.register({
    id: "trivial", name: "Trivial de Japón", emoji: "🗾", kind: "turnos", online: true,
    desc: "Diez preguntas sobre Japón y sobre sitios del viaje. De paso llegáis sabiendo qué es cada cosa.",
    onlineNote: "Con dos móviles los dos respondéis la misma pregunta desde el vuestro. Con uno, os turnáis.",
    start(api) {
      const order = TRIVIA.map((_, i) => i).sort(() => Math.random() - .5).slice(0, 10);
      const fresh = () => ({ qs: order, i: 0, t: Math.random() < .5 ? "A" : "V", sc: { A: 0, V: 0 }, ans: {}, shown: null });
      if (api.mode === "online") {
        const ex = api.readState();
        const usable = ex && ex.st && !ex.st.over && Date.now() - (ex.at || 0) < 6 * 3600e3;
        api.st = usable ? ex.st : fresh();
        if (!usable) api.pushState(api.st);   // pisar la partida vieja guardada
      } else api.st = fresh();
      api.paint = () => paintTrivial(api);
      api.paint();
    },
    onData(api) {
      const ex = api.readState();
      if (!ex || !ex.st || same(ex.st, api.st)) return;
      api.st = ex.st; api.paint();
    }
  });

  function paintTrivial(api) {
    const st = api.st;
    if (st.over) { api.finish(st.w, st.detail || ""); return; }
    const [q, opts, right] = TRIVIA[st.qs[st.i]];
    const order = st.shuf || (st.shuf = opts.map((_, i) => i).sort(() => Math.random() - .5));
    const online = api.mode === "online";
    const who = online ? api.me : st.t;
    const answered = online ? st.ans[api.me] !== undefined : st.ans.one !== undefined;
    const bothIn = online ? (st.ans.A !== undefined && st.ans.V !== undefined) : answered;

    api.host.innerHTML =
      head(api, online ? (answered ? "Esperando al otro…" : "Responde") : `Responde ${P[st.t].name}`, P[who].color) +
      `<p style="text-align:center;font-size:1.12rem;font-weight:900;letter-spacing:-.02em;margin:4px 0 16px">${esc(q)}</p>
       <div style="display:grid;gap:9px;max-width:420px;margin:auto">` +
      order.map(i => {
        let style = `color:${P[who].color}`;
        if (bothIn) {
          if (i === right) style = "color:#2f8f5b;background:#e8f3ec;border-color:#2f8f5b";
          else style = "color:#999";
        }
        return `<button class="gmopt" data-v="${i}" ${answered || bothIn ? "disabled" : ""} style="${style};text-align:left;padding:14px 16px">${esc(opts[i])}</button>`;
      }).join("") +
      `</div>
      <div class="gminfo" style="margin-top:16px"><span style="color:${P.A.color}">${P.A.name} ${st.sc.A}</span> · <span style="color:${P.V.color}">${P.V.name} ${st.sc.V}</span> · <span style="color:var(--muted)">${st.i + 1}/${st.qs.length}</span></div>` +
      (bothIn ? `<div class="gminfo" style="margin-top:12px"><button class="btn red big" data-f="next">Siguiente</button></div>` : "");

    api.host.querySelectorAll(".gmopt").forEach(b => b.addEventListener("click", () => {
      const v = +b.dataset.v;
      if (online) {
        st.ans[api.me] = v;
        if (v === right) st.sc[api.me]++;
      } else {
        st.ans.one = v;
        if (v === right) st.sc[st.t]++;
      }
      push(api); paintTrivial(api);
    }));

    const nx = api.host.querySelector('[data-f="next"]');
    if (nx) nx.addEventListener("click", () => {
      st.i++; st.ans = {}; st.shuf = null;
      if (!online) st.t = swap(st.t);
      if (st.i >= st.qs.length) {
        st.over = 1;
        st.w = st.sc.A > st.sc.V ? "A" : st.sc.V > st.sc.A ? "V" : "-";
        st.detail = `${st.sc.A} – ${st.sc.V} aciertos`;
        push(api); api.finish(st.w, st.detail);
        if (online) api.clearState();
        return;
      }
      push(api); paintTrivial(api);
    });
  }
})();
