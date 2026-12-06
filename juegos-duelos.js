/* =====================================================================
   JUEGOS · duelos a pantalla partida (un móvil, los dos a la vez)
   ===================================================================== */
(() => {
  const J = window.JUEGOS;
  if (!J) return;
  const P = J.P;
  const R = (a, b) => a + Math.random() * (b - a);

  /* ---------------------------------------------------------------- 1 */
  J.register({
    id: "reflejos", name: "Reflejos", emoji: "⚡", kind: "duelo", target: 3,
    desc: "Espera a que la pantalla se ponga verde. El primero en tocar gana. Si tocas antes, pierdes.",
    init(g) {
      g.s = { wait: R(1.3, 4.2), go: false, t: 0 };
    },
    step(g, dt) {
      const s = g.s; s.t += dt;
      if (!s.go && s.t >= s.wait) s.go = true;
      if (!s.go) {
        if (g.in.A.tap) return g.win("V");
        if (g.in.V.tap) return g.win("A");
      } else {
        if (g.in.A.tap) return g.win("A");
        if (g.in.V.tap) return g.win("V");
      }
    },
    draw(g, c) {
      const s = g.s;
      c.fillStyle = s.go ? "#2f8f5b" : "#b9363f";
      c.fillRect(0, 0, g.W, g.H);
      const txt = s.go ? "¡AHORA!" : "Espera…";
      g.text180(c, txt, g.W / 2, g.H * .25, Math.min(46, g.W * .11), "#fff");
      g.label(c, txt, g.W / 2, g.H * .75, Math.min(46, g.W * .11), "#fff");
    }
  });

  /* ---------------------------------------------------------------- 2 */
  J.register({
    id: "pulso", name: "Pulso de pulgares", emoji: "💪", kind: "duelo", target: 3,
    desc: "Machaca el botón. La barra se mueve hacia el que más rápido pulsa.",
    init(g) { g.s = { pos: 0 }; },
    step(g, dt) {
      const s = g.s;
      if (g.in.A.tap) s.pos -= 1;
      if (g.in.V.tap) s.pos += 1;
      s.pos *= (1 - dt * .55);
      if (s.pos < -14) return g.win("A");
      if (s.pos > 14) return g.win("V");
    },
    draw(g, c) {
      const s = g.s, mid = g.H / 2;
      const y = mid + (s.pos / 14) * (g.H * .40);
      c.fillStyle = "rgba(0,0,0,.08)";
      c.fillRect(g.W * .5 - 5, g.H * .08, 10, g.H * .84);
      c.fillStyle = s.pos < 0 ? P.A.color : P.V.color;
      c.beginPath(); c.arc(g.W / 2, y, Math.min(42, g.W * .11), 0, 7); c.fill();
      g.text180(c, "TOCA SIN PARAR", g.W / 2, g.H * .16, Math.min(22, g.W * .055), "rgba(0,0,0,.45)");
      g.label(c, "TOCA SIN PARAR", g.W / 2, g.H * .84, Math.min(22, g.W * .055), "rgba(0,0,0,.45)");
    }
  });

  /* ---------------------------------------------------------------- 3 */
  J.register({
    id: "cronometro", name: "Cronómetro ciego", emoji: "⏱️", kind: "duelo", target: 3,
    desc: "Para justo en los 10,00 segundos. Pero el número se esconde a los 3. Gana el que más se acerque.",
    init(g) { g.s = { t: 0, A: null, V: null }; },
    step(g, dt) {
      const s = g.s; s.t += dt;
      if (g.in.A.tap && s.A === null) s.A = s.t;
      if (g.in.V.tap && s.V === null) s.V = s.t;
      if (s.t > 18) { if (s.A === null) s.A = 99; if (s.V === null) s.V = 99; }
      if (s.A !== null && s.V !== null) {
        const da = Math.abs(s.A - 10), dv = Math.abs(s.V - 10);
        return g.win(Math.abs(da - dv) < .005 ? "-" : (da < dv ? "A" : "V"));
      }
    },
    draw(g, c) {
      const s = g.s;
      const shown = s.t < 3 ? s.t.toFixed(2) : "· · ·";
      const sz = Math.min(64, g.W * .16);
      const info = p => s[p] === null ? "" : (s[p] === 99 ? "fuera" : s[p].toFixed(2) + " s");
      g.text180(c, shown, g.W / 2, g.H * .28, sz, "rgba(0,0,0,.72)");
      g.label(c, shown, g.W / 2, g.H * .72, sz, "rgba(0,0,0,.72)");
      g.text180(c, info("V") || "para en 10,00", g.W / 2, g.H * .40, Math.min(20, g.W * .05), P.V.color);
      g.label(c, info("A") || "para en 10,00", g.W / 2, g.H * .60, Math.min(20, g.W * .05), P.A.color);
    }
  });

  /* ---------------------------------------------------------------- 4 */
  J.register({
    id: "pong", name: "Pong", emoji: "🏓", kind: "duelo", target: 5,
    desc: "Arrastra el dedo para mover tu pala. Al mejor de cinco.",
    init(g) {
      const sp = Math.min(g.W, g.H) * .55;
      const ang = R(-.6, .6) + (Math.random() < .5 ? 0 : Math.PI);
      g.s = { x: g.W / 2, y: g.H / 2, vx: Math.sin(ang) * sp * .6, vy: Math.cos(ang) * sp, pa: g.W / 2, pv: g.W / 2, r: Math.max(7, g.W * .022) };
    },
    step(g, dt) {
      const s = g.s;
      const pw = Math.max(54, g.W * .22), ph = Math.max(10, g.H * .016);
      s.pa += ((g.in.A.down ? g.in.A.x * g.W : s.pa) - s.pa) * Math.min(1, dt * 16);
      s.pv += ((g.in.V.down ? g.in.V.x * g.W : s.pv) - s.pv) * Math.min(1, dt * 16);
      s.pa = Math.max(pw / 2, Math.min(g.W - pw / 2, s.pa));
      s.pv = Math.max(pw / 2, Math.min(g.W - pw / 2, s.pv));
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.x < s.r) { s.x = s.r; s.vx = Math.abs(s.vx); }
      if (s.x > g.W - s.r) { s.x = g.W - s.r; s.vx = -Math.abs(s.vx); }
      const yA = g.H - ph * 2.2, yV = ph * 2.2;
      if (s.vy > 0 && s.y + s.r >= yA && s.y + s.r <= yA + ph + 14) {
        if (Math.abs(s.x - s.pa) < pw / 2 + s.r) { s.vy = -Math.abs(s.vy) * 1.045; s.vx += (s.x - s.pa) * 3.2; s.y = yA - s.r; }
      }
      if (s.vy < 0 && s.y - s.r <= yV + ph && s.y - s.r >= yV - 14) {
        if (Math.abs(s.x - s.pv) < pw / 2 + s.r) { s.vy = Math.abs(s.vy) * 1.045; s.vx += (s.x - s.pv) * 3.2; s.y = yV + ph + s.r; }
      }
      if (s.y > g.H + 40) return g.win("V");
      if (s.y < -40) return g.win("A");
      s.pw = pw; s.ph = ph;
    },
    draw(g, c) {
      const s = g.s;
      const pw = s.pw || Math.max(54, g.W * .22), ph = s.ph || Math.max(10, g.H * .016);
      c.fillStyle = P.V.color; c.fillRect(s.pv - pw / 2, ph * 2.2, pw, ph);
      c.fillStyle = P.A.color; c.fillRect(s.pa - pw / 2, g.H - ph * 2.2, pw, ph);
      c.fillStyle = "#20242a"; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill();
    }
  });

  /* ---------------------------------------------------------------- 5 */
  J.register({
    id: "sumo", name: "Sumo", emoji: "🥋", kind: "duelo", target: 3,
    desc: "Toca para embestir al otro. El que salga del círculo pierde el punto.",
    init(g) {
      const R0 = Math.min(g.W * .46, g.H * .33);
      g.s = {
        cx: g.W / 2, cy: g.H / 2, R: R0, r: Math.max(16, R0 * .19),
        A: { x: g.W / 2, y: g.H / 2 + R0 * .42, vx: 0, vy: 0, cd: 0 },
        V: { x: g.W / 2, y: g.H / 2 - R0 * .42, vx: 0, vy: 0, cd: 0 }
      };
    },
    step(g, dt) {
      const s = g.s;
      const dash = (me, foe) => {
        me.cd = Math.max(0, me.cd - dt);
        if (g.in[me.k].tap && me.cd <= 0) {
          const dx = foe.x - me.x, dy = foe.y - me.y, d = Math.hypot(dx, dy) || 1;
          me.vx += (dx / d) * s.R * 3.4; me.vy += (dy / d) * s.R * 3.4; me.cd = .42;
        }
      };
      s.A.k = "A"; s.V.k = "V";
      dash(s.A, s.V); dash(s.V, s.A);
      [s.A, s.V].forEach(b => {
        b.x += b.vx * dt; b.y += b.vy * dt;
        b.vx *= (1 - dt * 2.1); b.vy *= (1 - dt * 2.1);
      });
      // choque elástico sencillo
      const dx = s.V.x - s.A.x, dy = s.V.y - s.A.y, d = Math.hypot(dx, dy);
      if (d > 0 && d < s.r * 2) {
        const nx = dx / d, ny = dy / d, ov = s.r * 2 - d;
        s.A.x -= nx * ov / 2; s.A.y -= ny * ov / 2;
        s.V.x += nx * ov / 2; s.V.y += ny * ov / 2;
        const rel = (s.V.vx - s.A.vx) * nx + (s.V.vy - s.A.vy) * ny;
        if (rel < 0) {
          const imp = -rel * 1.04;
          s.A.vx -= nx * imp; s.A.vy -= ny * imp;
          s.V.vx += nx * imp; s.V.vy += ny * imp;
        }
      }
      const outA = Math.hypot(s.A.x - s.cx, s.A.y - s.cy) > s.R + s.r * .55;
      const outV = Math.hypot(s.V.x - s.cx, s.V.y - s.cy) > s.R + s.r * .55;
      if (outA && outV) return g.win("-");
      if (outA) return g.win("V");
      if (outV) return g.win("A");
    },
    draw(g, c) {
      const s = g.s;
      c.fillStyle = "#fff"; c.beginPath(); c.arc(s.cx, s.cy, s.R, 0, 7); c.fill();
      c.strokeStyle = "rgba(0,0,0,.18)"; c.lineWidth = 4; c.stroke();
      [["V", s.V], ["A", s.A]].forEach(([k, b]) => {
        c.fillStyle = P[k].color; c.beginPath(); c.arc(b.x, b.y, s.r, 0, 7); c.fill();
        if (b.cd > 0) { c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 3; c.beginPath(); c.arc(b.x, b.y, s.r - 5, 0, 7 * (b.cd / .42)); c.stroke(); }
      });
    }
  });

  /* ---------------------------------------------------------------- 6 */
  J.register({
    id: "tanques", name: "Tanques", emoji: "💥", kind: "duelo", target: 3,
    desc: "Tu tanque se mueve solo de lado a lado. Toca para disparar cuando lo tengas a tiro.",
    init(g) {
      g.s = {
        A: { x: g.W * .5, dir: 1, sp: R(.45, .72), shot: null, cd: 0 },
        V: { x: g.W * .5, dir: -1, sp: R(.45, .72), shot: null, cd: 0 },
        w: Math.max(34, g.W * .14)
      };
    },
    step(g, dt) {
      const s = g.s, half = s.w / 2;
      const yA = g.H - Math.max(26, g.H * .05), yV = Math.max(26, g.H * .05);
      [["A", s.A, yA, -1], ["V", s.V, yV, 1]].forEach(([k, t, y0, dirY]) => {
        t.x += t.dir * t.sp * g.W * dt;
        if (t.x < half) { t.x = half; t.dir = 1; }
        if (t.x > g.W - half) { t.x = g.W - half; t.dir = -1; }
        t.cd = Math.max(0, t.cd - dt);
        if (g.in[k].tap && !t.shot && t.cd <= 0) t.shot = { x: t.x, y: y0, vy: dirY * g.H * .95 };
        if (t.shot) {
          t.shot.y += t.shot.vy * dt;
          if (t.shot.y < -20 || t.shot.y > g.H + 20) { t.shot = null; t.cd = .25; }
        }
      });
      const hit = (shot, foe, fy) => shot && Math.abs(shot.y - fy) < Math.max(14, g.H * .022) && Math.abs(shot.x - foe.x) < half;
      if (hit(s.A.shot, s.V, yV)) return g.win("A");
      if (hit(s.V.shot, s.A, yA)) return g.win("V");
      s.yA = yA; s.yV = yV;
    },
    draw(g, c) {
      const s = g.s, w = s.w, h = Math.max(14, g.H * .022);
      const yA = s.yA || g.H - 30, yV = s.yV || 30;
      const tank = (x, y, col, up) => {
        c.fillStyle = col;
        c.fillRect(x - w / 2, y - h / 2, w, h);
        c.fillRect(x - 5, y + (up ? -h : 0) - (up ? h * .6 : -h * .6) + (up ? 0 : -h * .0), 10, h * .9);
      };
      tank(s.V.x, yV, P.V.color, false);
      tank(s.A.x, yA, P.A.color, true);
      [["A", s.A], ["V", s.V]].forEach(([k, t]) => {
        if (t.shot) { c.fillStyle = P[k].color; c.beginPath(); c.arc(t.shot.x, t.shot.y, Math.max(5, g.W * .014), 0, 7); c.fill(); }
      });
    }
  });

  /* ---------------------------------------------------------------- 7 */
  J.register({
    id: "motos", name: "Motos de luz", emoji: "🏍️", kind: "duelo", target: 3,
    desc: "Tu moto no para. Toca para girar a la derecha. El primero que choca pierde.",
    init(g) {
      const cell = Math.max(9, Math.round(Math.min(g.W, g.H) / 34));
      const cols = Math.floor(g.W / cell), rows = Math.floor(g.H / cell);
      const grid = new Uint8Array(cols * rows);
      g.s = {
        cell, cols, rows, grid, acc: 0, tick: .085,
        A: { x: 2, y: rows - 4, d: 0, alive: true },   // 0 der 1 abajo 2 izq 3 arriba
        V: { x: cols - 3, y: 3, d: 2, alive: true }
      };
      g.s.grid[g.s.A.y * cols + g.s.A.x] = 1;
      g.s.grid[g.s.V.y * cols + g.s.V.x] = 2;
    },
    step(g, dt) {
      const s = g.s;
      if (g.in.A.tap) s.A.d = (s.A.d + 1) % 4;
      if (g.in.V.tap) s.V.d = (s.V.d + 1) % 4;
      s.acc += dt;
      while (s.acc >= s.tick) {
        s.acc -= s.tick;
        const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
        const next = b => ({ x: b.x + DX[b.d], y: b.y + DY[b.d] });
        const na = next(s.A), nv = next(s.V);
        const bad = p => p.x < 0 || p.y < 0 || p.x >= s.cols || p.y >= s.rows || s.grid[p.y * s.cols + p.x];
        const ka = bad(na), kv = bad(nv) || (na.x === nv.x && na.y === nv.y);
        if (ka && kv) return g.win("-");
        if (ka) return g.win("V");
        if (kv) return g.win("A");
        s.A.x = na.x; s.A.y = na.y; s.grid[na.y * s.cols + na.x] = 1;
        s.V.x = nv.x; s.V.y = nv.y; s.grid[nv.y * s.cols + nv.x] = 2;
      }
    },
    draw(g, c) {
      const s = g.s, k = s.cell;
      for (let y = 0; y < s.rows; y++) for (let x = 0; x < s.cols; x++) {
        const v = s.grid[y * s.cols + x];
        if (!v) continue;
        c.fillStyle = v === 1 ? P.A.color : P.V.color;
        c.fillRect(x * k + .5, y * k + .5, k - 1, k - 1);
      }
      c.fillStyle = "#20242a";
      c.fillRect(s.A.x * k + k * .25, s.A.y * k + k * .25, k * .5, k * .5);
      c.fillRect(s.V.x * k + k * .25, s.V.y * k + k * .25, k * .5, k * .5);
    }
  });

  /* ---------------------------------------------------------------- 8 */
  J.register({
    id: "penaltis", name: "Penaltis", emoji: "⚽", kind: "duelo", canvas: false, target: 3,
    desc: "Los dos eligen a la vez: uno tira y el otro para. Si coincidís, parada.",
    start(api) {
      let shooter = "A", picks = {}, round = 0;
      const draw = () => {
        picks = {}; round++;
        ["A", "V"].forEach(k => {
          const isShooter = k === shooter;
          api.halves[k].innerHTML = `<h4>${isShooter ? "Tiras tú" : "Paras tú"}</h4>
            <div class="gmbig" style="font-size:1.05rem">${isShooter ? "¿A qué palo?" : "¿A qué palo te tiras?"}</div>
            <div class="gmopts three">
              <button class="gmopt" data-p="0">1</button>
              <button class="gmopt" data-p="1">2</button>
              <button class="gmopt" data-p="2">3</button>
            </div>
            <div class="gmnote"></div>`;
          api.halves[k].querySelectorAll(".gmopt").forEach(b => b.addEventListener("click", () => {
            if (picks[k] !== undefined) return;
            picks[k] = +b.dataset.p;
            api.halves[k].querySelectorAll(".gmopt").forEach(x => x.disabled = true);
            b.style.background = P[k].color; b.style.color = "#fff";
            api.halves[k].querySelector(".gmnote").textContent = "Esperando al otro…";
            if (picks.A !== undefined && picks.V !== undefined) resolve();
          }));
        });
      };
      const resolve = () => {
        const keeper = shooter === "A" ? "V" : "A";
        const gol = picks[shooter] !== picks[keeper];
        ["A", "V"].forEach(k => {
          api.halves[k].querySelector(".gmnote").textContent = gol
            ? (k === shooter ? "¡GOL!" : "Te la ha colado")
            : (k === shooter ? "Parada…" : "¡PARADÓN!");
        });
        api.after(1200, () => {
          const done = api.point(gol ? shooter : keeper);
          shooter = keeper;
          if (!done) draw();
        });
      };
      draw();
    }
  });

  /* ---------------------------------------------------------------- 9 */
  J.register({
    id: "calculo", name: "Duelo de cálculo", emoji: "🧮", kind: "duelo", canvas: false, target: 5,
    desc: "La misma cuenta para los dos. El primero que acierta se lleva el punto.",
    start(api) {
      let locked = {};
      const next = () => {
        locked = {};
        const ops = ["+", "−", "×"];
        const op = ops[Math.floor(Math.random() * ops.length)];
        let a, b, res;
        if (op === "×") { a = 2 + Math.floor(Math.random() * 11); b = 2 + Math.floor(Math.random() * 11); res = a * b; }
        else if (op === "+") { a = 11 + Math.floor(Math.random() * 78); b = 11 + Math.floor(Math.random() * 78); res = a + b; }
        else { a = 30 + Math.floor(Math.random() * 70); b = 2 + Math.floor(Math.random() * 28); res = a - b; }
        const set = new Set([res]);
        while (set.size < 4) {
          const d = res + (Math.random() < .5 ? -1 : 1) * (1 + Math.floor(Math.random() * 12));
          if (d >= 0) set.add(d);
        }
        const opts = [...set].sort(() => Math.random() - .5);
        ["A", "V"].forEach(k => {
          api.halves[k].innerHTML = `<div class="gmbig">${a} ${op} ${b}</div>
            <div class="gmopts">${opts.map(o => `<button class="gmopt" data-v="${o}">${o}</button>`).join("")}</div>
            <div class="gmnote"></div>`;
          api.halves[k].querySelectorAll(".gmopt").forEach(btn => btn.addEventListener("click", () => {
            if (locked[k] || locked.done) return;
            if (+btn.dataset.v === res) {
              locked.done = true;
              btn.style.background = P[k].color; btn.style.color = "#fff";
              ["A", "V"].forEach(x => api.halves[x].querySelector(".gmnote").textContent = x === k ? "¡Punto!" : `Te ha ganado · era ${res}`);
              api.after(1000, () => { if (!api.point(k)) next(); });
            } else {
              locked[k] = true;
              btn.disabled = true; btn.style.opacity = ".3";
              api.halves[k].querySelector(".gmnote").textContent = "Fallo, esperas a la siguiente";
              api.halves[k].querySelectorAll(".gmopt").forEach(x => x.disabled = true);
              if (locked.A && locked.V) { api.after(800, next); }
            }
          }));
        });
      };
      next();
    }
  });
})();
