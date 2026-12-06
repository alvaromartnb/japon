/* =====================================================================
   JUEGOS · marco común, torneo del viaje y motor de duelos
   Depende de window.JP (puente expuesto por index.html)
   ===================================================================== */
(() => {
  const JP = window.JP;
  if (!JP) return;
  const { $, esc, uid } = JP;

  /* ------------------------------------------------------------------
     Jugadores
     ------------------------------------------------------------------ */
  const P = {
    A: { k: "A", name: "Álvaro", short: "Álvaro", color: "#a81f2b", soft: "#f6e7e8" },
    V: { k: "V", name: "Violeta", short: "Violeta", color: "#355d82", soft: "#e4edf5" }
  };
  const other = k => (k === "A" ? "V" : "A");
  let me = localStorage.getItem("jp3_me") || "";
  const setMe = k => { me = k; localStorage.setItem("jp3_me", k); };

  /* ------------------------------------------------------------------
     Registro de juegos
     ------------------------------------------------------------------ */
  const GAMES = [];
  const byId = id => GAMES.find(g => g.id === id);

  /* ------------------------------------------------------------------
     Torneo: un documento por partida terminada
     games/m-xxxx = { g:<id>, w:"A"|"V"|"-", at:<ts> }
     ------------------------------------------------------------------ */
  const allGames = () => JP.cols().games || {};
  const matches = () => Object.entries(allGames())
    .filter(([k]) => k.startsWith("m-"))
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => (b.at || 0) - (a.at || 0));

  function recordWin(gameId, winner) {
    JP.store.put("games", "m-" + uid(), { g: gameId, w: winner, at: Date.now() });
  }

  function tally() {
    const t = { A: 0, V: 0, draws: 0, total: 0, perGame: {} };
    matches().forEach(m => {
      t.total++;
      if (m.w === "A" || m.w === "V") t[m.w]++; else t.draws++;
      const g = (t.perGame[m.g] = t.perGame[m.g] || { A: 0, V: 0 });
      if (m.w === "A" || m.w === "V") g[m.w]++;
    });
    return t;
  }

  function streak() {
    const ms = matches().filter(m => m.w === "A" || m.w === "V");
    if (!ms.length) return null;
    const who = ms[0].w; let n = 0;
    for (const m of ms) { if (m.w === who) n++; else break; }
    return n > 1 ? { who, n } : null;
  }

  /* ------------------------------------------------------------------
     Estilos
     ------------------------------------------------------------------ */
  const CSS = `
  .gmwrap{max-width:1180px}
  .gmhero{background:linear-gradient(135deg,#fff,#fbf7f3);border:1px solid var(--line);border-radius:26px;padding:20px;box-shadow:var(--shadow);margin-bottom:14px}
  .gmhero h2{margin:.1rem 0 .3rem;font-size:clamp(1.5rem,4vw,2.3rem);letter-spacing:-.045em}
  .gmhero p{margin:0;color:var(--muted)}
  .gmboard{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;margin-top:18px}
  .gmside{text-align:center;border-radius:18px;padding:14px 10px;border:1px solid var(--line);background:#fff}
  .gmside.lead{border-color:currentColor}
  .gmside b{display:block;font-size:2.4rem;line-height:1;letter-spacing:-.04em}
  .gmside span{display:block;font-size:.8rem;font-weight:850;text-transform:uppercase;letter-spacing:.07em;margin-top:6px;color:var(--muted)}
  .gmvs{font-weight:900;color:var(--muted);font-size:.85rem}
  .gmstreak{margin-top:12px;text-align:center;font-size:.85rem;color:var(--muted)}
  .gmstreak b{color:var(--ink)}
  .gmfilters{display:flex;gap:8px;overflow:auto;padding:2px 0 10px;margin-bottom:4px}
  .gmfilters button{flex:0 0 auto;border:1px solid var(--line);background:#fff;border-radius:999px;padding:8px 13px;font-weight:800;font-size:.82rem;color:var(--ink)}
  .gmfilters button.on{background:var(--red);border-color:var(--red);color:#fff}
  .gmlist{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:10px}
  .gmcard{text-align:left;border:1px solid var(--line);background:var(--paper);border-radius:20px;padding:14px;box-shadow:var(--shadow);color:var(--ink);display:flex;flex-direction:column;gap:5px;min-height:118px}
  .gmcard .em{font-size:1.6rem;line-height:1}
  .gmcard b{font-size:.98rem;letter-spacing:-.02em}
  .gmcard small{color:var(--muted);font-size:.78rem;line-height:1.3}
  .gmcard .tags{margin-top:auto;display:flex;gap:5px;flex-wrap:wrap;padding-top:7px}
  .gmtag{font-size:.65rem;font-weight:900;letter-spacing:.05em;text-transform:uppercase;border-radius:999px;padding:3px 7px;background:var(--soft);color:var(--red)}
  .gmtag.b{background:#e4edf5;color:#355d82}
  .gmtag.g{background:#e3efe9;color:#39715b}
  .gmwho{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}
  .gmwho button{flex:1 1 140px;border-radius:18px;border:2px solid var(--line);background:#fff;padding:16px;font-weight:900;font-size:1.05rem;color:var(--ink)}

  /* ---- superficie de juego ---- */
  .gmover{position:fixed;inset:0;z-index:9000;background:var(--bg);display:flex;flex-direction:column;overscroll-behavior:none}
  .gmbar{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--line);background:#fff}
  .gmbar b{font-size:.95rem;letter-spacing:-.02em}
  .gmbar .sc{margin-left:auto;display:flex;align-items:center;gap:8px;font-weight:900}
  .gmbar .sc i{font-style:normal;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:.9rem}
  .gmx{border:1px solid var(--line);background:#fff;border-radius:999px;width:34px;height:34px;font-size:1.1rem;line-height:1;color:var(--ink)}
  .gmstage{flex:1;position:relative;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
  .gmstage canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
  .gmzone{position:absolute;left:0;right:0;height:50%;background:transparent;border:0;padding:0;touch-action:none}
  .gmzone.top{top:0}.gmzone.bot{bottom:0}
  .gmmsg{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none}
  .gmmsg div{background:rgba(255,255,255,.94);border:1px solid var(--line);border-radius:20px;padding:16px 20px;text-align:center;box-shadow:var(--shadow);max-width:80%}
  .gmmsg b{display:block;font-size:1.25rem;letter-spacing:-.03em}
  .gmmsg small{display:block;color:var(--muted);margin-top:5px}
  .gmend{position:absolute;inset:0;display:grid;place-items:center;background:rgba(244,241,236,.96);padding:20px}
  .gmend .box{text-align:center;max-width:380px}
  .gmend .em{font-size:3.2rem}
  .gmend h3{margin:.4rem 0 .2rem;font-size:1.7rem;letter-spacing:-.04em}
  .gmend p{color:var(--muted);margin:0 0 16px}
  .gmend .row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}

  /* ---- mitades DOM (juegos sin canvas) ---- */
  .gmsplit{position:absolute;inset:0;display:grid;grid-template-rows:1fr 1fr}
  .gmhalf{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:14px;gap:12px;overflow:hidden}
  .gmhalf.v{transform:rotate(180deg)}
  .gmhalf.sep{border-bottom:2px dashed var(--line)}
  .gmhalf h4{margin:0;font-size:.72rem;font-weight:900;letter-spacing:.09em;text-transform:uppercase;opacity:.75}
  .gmbig{font-size:clamp(1.8rem,8vw,3rem);font-weight:900;letter-spacing:-.04em;text-align:center;line-height:1.05}
  .gmopts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;width:100%;max-width:330px}
  .gmopts.three{grid-template-columns:repeat(3,minmax(0,1fr))}
  .gmopt{border:2px solid currentColor;background:#fff;border-radius:16px;padding:14px 6px;font-weight:900;font-size:1.05rem}
  .gmopt:disabled{opacity:.45}
  .gmnote{font-size:.8rem;opacity:.75;text-align:center}

  /* ---- tableros por turnos ---- */
  .gmturn{padding:14px;overflow:auto;height:100%}
  .gminfo{display:flex;align-items:center;gap:8px;justify-content:center;font-weight:850;margin-bottom:12px;font-size:.92rem}
  .gmdot{width:12px;height:12px;border-radius:50%;display:inline-block}
  .gmgrid{display:grid;gap:5px;margin:0 auto;touch-action:manipulation}
  .gmcell{aspect-ratio:1;border:1px solid var(--line);background:#fff;border-radius:10px;display:grid;place-items:center;font-weight:900;padding:0;font-size:1rem;color:var(--ink)}
  .gmcell:disabled{opacity:1}
  .gmpass{position:absolute;inset:0;background:var(--bg);display:grid;place-items:center;text-align:center;padding:24px;z-index:5}
  .gmpass b{display:block;font-size:1.5rem;letter-spacing:-.03em;margin-bottom:6px}
  .gmpass small{display:block;color:var(--muted);margin-bottom:18px}
  `;

  function injectCSS() {
    if (document.getElementById("gmCSS")) return;
    const st = document.createElement("style");
    st.id = "gmCSS"; st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ------------------------------------------------------------------
     Menú
     ------------------------------------------------------------------ */
  let filter = "todos";

  function whoScreen() {
    return `<section class="gmhero">
      <h2>Juegos</h2>
      <p>Antes de nada: ¿quién usa este móvil? Hace falta para llevar el marcador y para jugar con los dos móviles.</p>
      <div class="gmwho">
        <button data-gm="me" data-k="A" style="color:${P.A.color}">${P.A.name}</button>
        <button data-gm="me" data-k="V" style="color:${P.V.color}">${P.V.name}</button>
      </div>
    </section>`;
  }

  function scoreboard() {
    const t = tally(), st = streak();
    const lead = t.A === t.V ? "" : (t.A > t.V ? "A" : "V");
    return `<section class="gmhero">
      <h2>Torneo del viaje</h2>
      <p>${t.total ? `${t.total} ${t.total === 1 ? "partida jugada" : "partidas jugadas"}${t.draws ? ` · ${t.draws} en tablas` : ""}` : "Todavía no habéis jugado nada. El marcador empieza en cuanto termine la primera partida."}</p>
      <div class="gmboard">
        <div class="gmside ${lead === "A" ? "lead" : ""}" style="color:${P.A.color}"><b>${t.A}</b><span>${P.A.name}</span></div>
        <div class="gmvs">—</div>
        <div class="gmside ${lead === "V" ? "lead" : ""}" style="color:${P.V.color}"><b>${t.V}</b><span>${P.V.name}</span></div>
      </div>
      ${st ? `<p class="gmstreak"><b>${P[st.who].name}</b> lleva ${st.n} seguidas.</p>` : ""}
    </section>`;
  }

  const FILTERS = [
    ["todos", "Todos"],
    ["duelo", "A la vez"],
    ["turnos", "Por turnos"],
    ["dos", "Dos móviles"]
  ];

  function matchesFilter(g) {
    if (filter === "todos") return true;
    if (filter === "dos") return !!g.online;
    return g.kind === filter;
  }

  function gameCard(g) {
    const t = tally().perGame[g.id];
    const tags = [];
    if (g.kind === "duelo") tags.push(`<span class="gmtag">A la vez</span>`);
    if (g.kind === "turnos") tags.push(`<span class="gmtag g">Por turnos</span>`);
    if (g.online) tags.push(`<span class="gmtag b">2 móviles</span>`);
    return `<button class="gmcard" data-gm="play" data-id="${g.id}">
      <span class="em">${g.emoji}</span>
      <b>${esc(g.name)}</b>
      <small>${esc(g.desc)}</small>
      <span class="tags">${tags.join("")}${t ? `<span class="gmtag" style="background:#eee;color:#555">${t.A}–${t.V}</span>` : ""}</span>
    </button>`;
  }

  function render() {
    injectCSS();
    const host = $("#gamesView");
    if (!host) return;
    if (!me) { host.innerHTML = `<div class="gmwrap">${whoScreen()}</div>`; return; }
    const list = GAMES.filter(matchesFilter);
    host.innerHTML = `<div class="gmwrap">
      ${scoreboard()}
      <div class="gmfilters">${FILTERS.map(([k, l]) => `<button data-gm="filter" data-k="${k}" class="${filter === k ? "on" : ""}">${l}</button>`).join("")}</div>
      <div class="gmlist">${list.map(gameCard).join("") || `<div class="empty">Nada por aquí.</div>`}</div>
      <p class="gmstreak" style="margin-top:16px">Este móvil es el de <b>${P[me].name}</b>. <button class="btn small" data-gm="swap" style="margin-left:6px">Cambiar</button></p>
    </div>`;
  }

  function onData() { if (!document.querySelector(".gmover")) render(); }

  /* ------------------------------------------------------------------
     Superficie de juego (overlay)
     ------------------------------------------------------------------ */
  let live = null;   // { game, destroy }

  function closeOverlay() {
    if (live && live.destroy) { try { live.destroy(); } catch (e) { } }
    live = null;
    const o = document.querySelector(".gmover");
    if (o) o.remove();
    document.body.style.overflow = "";
    render();
  }

  function openOverlay(game, body) {
    injectCSS();
    document.body.style.overflow = "hidden";
    const o = document.createElement("div");
    o.className = "gmover";
    o.innerHTML = `<div class="gmbar">
        <button class="gmx" data-gm="close" aria-label="Salir">✕</button>
        <b>${game.emoji} ${esc(game.name)}</b>
        <span class="sc"><i style="background:${P.A.color}">0</i><i style="background:${P.V.color}">0</i></span>
      </div>
      <div class="gmstage"></div>`;
    document.body.appendChild(o);
    o.querySelector(".gmstage").appendChild(body);
    return o;
  }

  function setScore(o, a, v) {
    const is = o.querySelectorAll(".gmbar .sc i");
    if (is[0]) is[0].textContent = a;
    if (is[1]) is[1].textContent = v;
  }

  function endScreen(o, game, winner, detail) {
    if (o.dataset.ended) return;      // una partida se apunta una sola vez
    o.dataset.ended = "1";
    const box = document.createElement("div");
    box.className = "gmend";
    const won = winner === "-" ? null : P[winner];
    box.innerHTML = `<div class="box">
      <div class="em">${won ? "🏆" : "🤝"}</div>
      <h3>${won ? `Gana ${won.name}` : "Empate"}</h3>
      <p>${esc(detail || "")}</p>
      <div class="row">
        <button class="btn red big" data-gm="again" data-id="${game.id}">Otra</button>
        <button class="btn big" data-gm="close">Salir</button>
      </div>
    </div>`;
    o.querySelector(".gmstage").appendChild(box);
    if (winner) recordWin(game.id, winner);
  }

  /* ------------------------------------------------------------------
     Motor de duelos a pantalla partida
     ------------------------------------------------------------------ */
  function runDuel(game) {
    const stage = document.createElement("div");
    stage.style.position = "absolute"; stage.style.inset = "0";
    const cv = document.createElement("canvas");
    const zt = document.createElement("button"); zt.className = "gmzone top"; zt.setAttribute("aria-label", "Violeta");
    const zb = document.createElement("button"); zb.className = "gmzone bot"; zb.setAttribute("aria-label", "Álvaro");
    const msg = document.createElement("div"); msg.className = "gmmsg";
    stage.append(cv, zt, zb, msg);
    const o = openOverlay(game, stage);

    const ctx = cv.getContext("2d");
    const g = {
      W: 0, H: 0, t: 0,
      score: { A: 0, V: 0 },
      target: game.target || 3,
      in: { A: { down: false, x: .5, y: .5, tap: false }, V: { down: false, x: .5, y: .5, tap: false } },
      round: 0,
      say(title, sub) { msg.innerHTML = title ? `<div><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</div>` : ""; },
      win(p) { if (!phase.live) return; phase.live = false; phase.winner = p; phase.wait = p === "-" ? .9 : 1.1; },
      text180(c, txt, x, y, size, color, align) {
        c.save(); c.translate(x, y); c.rotate(Math.PI);
        c.fillStyle = color; c.font = `900 ${size}px Inter, system-ui, sans-serif`;
        c.textAlign = align || "center"; c.textBaseline = "middle";
        c.fillText(txt, 0, 0); c.restore();
      },
      label(c, txt, x, y, size, color, align) {
        c.save(); c.fillStyle = color; c.font = `900 ${size}px Inter, system-ui, sans-serif`;
        c.textAlign = align || "center"; c.textBaseline = "middle";
        c.fillText(txt, x, y); c.restore();
      },
      col: { A: P.A.color, V: P.V.color, line: "#e4ded5", ink: "#20242a", muted: "#747b84", paper: "#ffffff" }
    };

    const phase = { live: false, winner: null, wait: .8, over: false };

    function resize() {
      const r = stage.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      g.W = Math.round(r.width); g.H = Math.round(r.height);
      cv.width = Math.round(g.W * dpr); cv.height = Math.round(g.H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    const ro = new ResizeObserver(resize); ro.observe(stage);

    function bind(zone, who) {
      const rel = e => {
        const r = zone.getBoundingClientRect();
        const t = e.touches ? e.touches[0] : e;
        g.in[who].x = Math.min(1, Math.max(0, (t.clientX - r.left) / r.width));
        g.in[who].y = Math.min(1, Math.max(0, (t.clientY - r.top) / r.height));
      };
      const down = e => { e.preventDefault(); rel(e); g.in[who].down = true; g.in[who].tap = true; };
      const move = e => { if (g.in[who].down) { e.preventDefault(); rel(e); } };
      const up = e => { e.preventDefault(); g.in[who].down = false; };
      zone.addEventListener("pointerdown", down);
      zone.addEventListener("pointermove", move);
      zone.addEventListener("pointerup", up);
      zone.addEventListener("pointercancel", up);
      zone.addEventListener("pointerleave", up);
      zone.addEventListener("contextmenu", e => e.preventDefault());
    }
    bind(zt, "V"); bind(zb, "A");

    function newRound() {
      g.round++;
      phase.live = true; phase.winner = null;
      g.say("");
      if (game.init) game.init(g);
    }

    let raf = 0, last = performance.now();
    function frame(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      g.t += dt;
      if (!phase.over) {
        if (phase.live) {
          if (game.step) game.step(g, dt);
        } else {
          phase.wait -= dt;
          if (phase.wait <= 0) {
            if (phase.winner && phase.winner !== "-") g.score[phase.winner]++;
            setScore(o, g.score.A, g.score.V);
            if (g.score.A >= g.target || g.score.V >= g.target) {
              phase.over = true;
              const w = g.score.A > g.score.V ? "A" : g.score.V > g.score.A ? "V" : "-";
              endScreen(o, game, w, `${g.score.A} – ${g.score.V}`);
            } else {
              newRound();
            }
          }
        }
      }
      ctx.clearRect(0, 0, g.W, g.H);
      // fondo de las dos mitades
      ctx.fillStyle = P.V.soft; ctx.fillRect(0, 0, g.W, g.H / 2);
      ctx.fillStyle = P.A.soft; ctx.fillRect(0, g.H / 2, g.W, g.H / 2);
      if (game.draw) game.draw(g, ctx);
      ctx.strokeStyle = "rgba(0,0,0,.14)"; ctx.setLineDash([7, 7]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, g.H / 2); ctx.lineTo(g.W, g.H / 2); ctx.stroke(); ctx.setLineDash([]);
      if (!phase.live && !phase.over && phase.winner) {
        const w = phase.winner;
        g.say(w === "-" ? "Empate" : `Punto para ${P[w].name}`);
      }
      g.in.A.tap = false; g.in.V.tap = false;
      raf = requestAnimationFrame(frame);
    }

    live = { destroy() { cancelAnimationFrame(raf); ro.disconnect(); } };
    if (game.init) game.init(g);          // para que el primer dibujo ya tenga estado
    g.say("¿Listos?", "Cada uno su mitad de la pantalla");
    setTimeout(newRound, 900);
    raf = requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------
     Motor de duelos DOM (mitades con botones)
     ------------------------------------------------------------------ */
  function runSplitDOM(game) {
    const stage = document.createElement("div");
    stage.style.position = "absolute"; stage.style.inset = "0";
    stage.innerHTML = `<div class="gmsplit">
      <div class="gmhalf v sep" data-h="V" style="color:${P.V.color}"></div>
      <div class="gmhalf" data-h="A" style="color:${P.A.color}"></div>
    </div>`;
    const o = openOverlay(game, stage);
    const halves = { A: stage.querySelector('[data-h="A"]'), V: stage.querySelector('[data-h="V"]') };
    const api = {
      halves,
      score: { A: 0, V: 0 },
      target: game.target || 3,
      P,
      point(p) {
        if (p === "A" || p === "V") api.score[p]++;
        setScore(o, api.score.A, api.score.V);
        if (api.score.A >= api.target || api.score.V >= api.target) {
          const w = api.score.A > api.score.V ? "A" : api.score.V > api.score.A ? "V" : "-";
          endScreen(o, game, w, `${api.score.A} – ${api.score.V}`);
          return true;
        }
        return false;
      },
      timers: [],
      after(ms, fn) { const t = setTimeout(fn, ms); api.timers.push(t); return t; }
    };
    live = { destroy() { api.timers.forEach(clearTimeout); if (game.destroy) game.destroy(api); } };
    game.start(api);
  }

  /* ------------------------------------------------------------------
     Motor por turnos (un móvil o dos)
     ------------------------------------------------------------------ */
  function runTurns(game, mode) {
    const stage = document.createElement("div");
    stage.style.position = "absolute"; stage.style.inset = "0";
    stage.innerHTML = `<div class="gmturn"></div>`;
    const o = openOverlay(game, stage);
    const host = stage.querySelector(".gmturn");
    const api = {
      host, o, mode, me, P, esc,
      score: { A: 0, V: 0 },
      finish(winner, detail) { endScreen(o, game, winner, detail || ""); },
      setScore(a, v) { setScore(o, a, v); },
      // sincronización para el modo de dos móviles
      pushState(st) { JP.store.put("games", "live-" + game.id, { g: game.id, at: Date.now(), st }); JP.soon(400); },
      readState() { return (JP.cols().games || {})["live-" + game.id]; },
      clearState() { JP.store.del("games", "live-" + game.id); },
      passScreen(nextPlayer, onReady, note) {
        const el = document.createElement("div");
        el.className = "gmpass";
        el.innerHTML = `<div><b style="color:${P[nextPlayer].color}">Pásale el móvil a ${P[nextPlayer].name}</b>
          <small>${esc(note || "Sin mirar, que es trampa.")}</small>
          <button class="btn red big">Ya lo tengo</button></div>`;
        el.querySelector("button").addEventListener("click", () => { el.remove(); onReady(); });
        stage.appendChild(el);
      }
    };
    let poll = 0;
    if (mode === "online") poll = setInterval(() => JP.sync(), 4000);
    live = { destroy() { clearInterval(poll); if (game.destroy) game.destroy(api); } };
    game.start(api);
    if (mode === "online") {
      api._onData = () => game.onData && game.onData(api);
      liveOnData = api._onData;
    }
  }
  let liveOnData = null;

  /* ------------------------------------------------------------------
     Lanzador
     ------------------------------------------------------------------ */
  function play(id, mode) {
    const game = byId(id);
    if (!game) return;
    if (game.online && !mode) return chooseMode(game);
    if (game.kind === "duelo" && game.canvas !== false) return runDuel(game);
    if (game.kind === "duelo") return runSplitDOM(game);
    return runTurns(game, mode || "local");
  }

  function chooseMode(game) {
    injectCSS();
    const o = document.createElement("div");
    o.className = "gmover";
    o.innerHTML = `<div class="gmbar"><button class="gmx" data-gm="close">✕</button><b>${game.emoji} ${esc(game.name)}</b></div>
      <div class="gmstage"><div class="gmend"><div class="box">
        <div class="em">${game.emoji}</div>
        <h3>¿Cómo jugáis?</h3>
        <p>${esc(game.onlineNote || "Con dos móviles cada uno ve solo lo suyo.")}</p>
        <div class="row">
          <button class="btn red big" data-gm="mode" data-id="${game.id}" data-mode="local">Un móvil</button>
          <button class="btn big" data-gm="mode" data-id="${game.id}" data-mode="online">Dos móviles</button>
        </div>
        <p style="margin-top:14px;font-size:.8rem">Con dos móviles hacen falta datos y que los dos tengáis la app conectada.</p>
      </div></div></div>`;
    document.body.appendChild(o);
    document.body.style.overflow = "hidden";
  }

  /* ------------------------------------------------------------------
     Eventos
     ------------------------------------------------------------------ */
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-gm]");
    if (!el) return;
    const a = el.dataset.gm;
    if (a === "me") { setMe(el.dataset.k); render(); }
    else if (a === "swap") { setMe(other(me)); render(); }
    else if (a === "filter") { filter = el.dataset.k; render(); }
    else if (a === "play") { play(el.dataset.id); }
    else if (a === "mode") { const id = el.dataset.id, m = el.dataset.mode; closeOverlayQuiet(); play(id, m); }
    else if (a === "close") { closeOverlay(); }
    else if (a === "again") { const id = el.dataset.id; closeOverlayQuiet(); play(id); }
  });

  function closeOverlayQuiet() {
    if (live && live.destroy) { try { live.destroy(); } catch (err) { } }
    live = null; liveOnData = null;
    const o = document.querySelector(".gmover");
    if (o) o.remove();
  }

  /* ------------------------------------------------------------------
     API pública
     ------------------------------------------------------------------ */
  window.JUEGOS = {
    register(g) { GAMES.push(g); if (JP.view() === "games") render(); },
    render,
    onData() { if (liveOnData) liveOnData(); else render(); },
    P, me: () => me, other,
    recordWin
  };
})();
