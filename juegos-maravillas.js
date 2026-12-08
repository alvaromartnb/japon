/* =====================================================================
   DUELO DE MARAVILLAS · juego de civilización para dos, por turnos
   Un móvil o dos. Reglas completas de las tres edades + tutorial aparte.

   Datos verificados contra el reglamento (es/en) y la tabla de cartas:
   23 cartas en la Edad I, 23 en la II, 20 en la III + 7 gremios (se usan 3),
   12 maravillas (se reparten 8), 10 fichas de progreso (salen 5),
   pista militar de 19 casillas con capitales en ±9 y umbrales en ±3 y ±6.
   ===================================================================== */
(() => {
  const J = window.JUEGOS;
  if (!J) return;
  const P = J.P;
  const esc = window.JP.esc;
  const swap = t => (t === "A" ? "V" : "A");
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ==================================================================
     Recursos, símbolos y colores de carta
     ================================================================== */
  const RES = ["ma", "ar", "pi", "cr", "pa"];
  const RINFO = {
    ma: { n: "Madera", g: "🪵", c: "#8a5a2b", s: "#efe3d4" },
    ar: { n: "Arcilla", g: "🧱", c: "#b05334", s: "#f7e2d8" },
    pi: { n: "Piedra", g: "🪨", c: "#6f7378", s: "#e7e8ea" },
    cr: { n: "Cristal", g: "🔹", c: "#2f80a8", s: "#dcecf4" },
    pa: { n: "Papiro", g: "📜", c: "#9a7d2a", s: "#f4ecd4" }
  };
  // Los seis símbolos científicos de las cartas verdes + Ley (ficha de progreso).
  // Con seis símbolos DISTINTOS se gana por supremacía científica.
  const SCI = {
    com: { n: "Compás", g: "📐" },
    rue: { n: "Rueda", g: "⚙️" },
    esc: { n: "Escritura", g: "🖋️" },
    mor: { n: "Mortero", g: "⚗️" },
    sol: { n: "Reloj de sol", g: "🌞" },
    ast: { n: "Astronomía", g: "🔭" },
    ley: { n: "Ley", g: "⚖️" }
  };
  const SCIORD = ["com", "rue", "esc", "mor", "sol", "ast", "ley"];

  // t: mp materia prima (marrón) · pm producto manufacturado (gris)
  //    civ civil (azul) · sci científica (verde) · com comercial (amarilla)
  //    mil militar (roja) · gre gremio (morada)
  const TIPO = {
    mp: { n: "Materia prima", c: "#8a5f3c", b: "#f0e4d6" },
    pm: { n: "Producto manufacturado", c: "#6a6f76", b: "#e8eaec" },
    civ: { n: "Estructura civil", c: "#355d82", b: "#e2edf6" },
    sci: { n: "Estructura científica", c: "#2f7a52", b: "#e2f0e8" },
    com: { n: "Estructura comercial", c: "#a8862b", b: "#f7eed2" },
    mil: { n: "Estructura militar", c: "#a81f2b", b: "#f7e2e3" },
    gre: { n: "Gremio", c: "#6b3f8c", b: "#eee3f6" }
  };

  /* ==================================================================
     Las 73 cartas
     co = coste en recursos · $ = coste en monedas · p = produce (cuenta
     para el precio de compra del rival) · d = descuento "1 a elegir
     entre" (caravanas y foros: no cuentan para el precio del rival)
     v = PV · sh = escudos · sc = símbolo científico · $i = monedas al
     construir · $f = monedas por cada carta de un tipo · fix = recursos
     cuyo precio pasa a 1 · ch = carta que esta deja encadenar gratis
     vp/$p = puntuación de gremio
     ================================================================== */
  const LISTA = [
    /* ---------------------------- Edad I (23) ---------------------------- */
    { id: "aserradero", n: "Aserradero", a: 1, t: "mp", p: { ma: 1 } },
    { id: "campamento", n: "Campamento de leñadores", a: 1, t: "mp", $: 1, p: { ma: 1 } },
    { id: "deposito-arcilla", n: "Depósito de arcilla", a: 1, t: "mp", p: { ar: 1 } },
    { id: "mina-arcilla", n: "Mina de arcilla", a: 1, t: "mp", $: 1, p: { ar: 1 } },
    { id: "cantera", n: "Cantera", a: 1, t: "mp", p: { pi: 1 } },
    { id: "pedrera", n: "Pedrera", a: 1, t: "mp", $: 1, p: { pi: 1 } },
    { id: "cristaleria", n: "Cristalería", a: 1, t: "pm", $: 1, p: { cr: 1 } },
    { id: "prensa", n: "Prensa", a: 1, t: "pm", $: 1, p: { pa: 1 } },
    { id: "torre-vigilancia", n: "Torre de vigilancia", a: 1, t: "mil", sh: 1 },
    { id: "establos", n: "Establos", a: 1, t: "mil", co: { ma: 1 }, sh: 1, ch: "criadores" },
    { id: "guarnicion", n: "Guarnición", a: 1, t: "mil", co: { ar: 1 }, sh: 1, ch: "cuartel" },
    { id: "empalizada", n: "Empalizada", a: 1, t: "mil", $: 2, sh: 1, ch: "fortificaciones" },
    { id: "taller", n: "Taller", a: 1, t: "sci", co: { pa: 1 }, v: 1, sc: "com" },
    { id: "botica", n: "Botica", a: 1, t: "sci", co: { cr: 1 }, v: 1, sc: "rue" },
    { id: "escritorio", n: "Escritorio", a: 1, t: "sci", $: 2, sc: "esc", ch: "biblioteca" },
    { id: "farmaceutico", n: "Farmacéutico", a: 1, t: "sci", $: 2, sc: "mor", ch: "dispensario" },
    { id: "teatro", n: "Teatro", a: 1, t: "civ", v: 3, ch: "estatua" },
    { id: "altar", n: "Altar", a: 1, t: "civ", v: 3, ch: "templo" },
    { id: "banos", n: "Baños", a: 1, t: "civ", co: { pi: 1 }, v: 3, ch: "acueducto" },
    { id: "taberna", n: "Taberna", a: 1, t: "com", $i: 4, ch: "faro-c" },
    { id: "reserva-piedra", n: "Reserva de piedra", a: 1, t: "com", $: 3, fix: ["pi"] },
    { id: "reserva-arcilla", n: "Reserva de arcilla", a: 1, t: "com", $: 3, fix: ["ar"] },
    { id: "reserva-madera", n: "Reserva de madera", a: 1, t: "com", $: 3, fix: ["ma"] },

    /* ---------------------------- Edad II (23) ---------------------------- */
    { id: "serreria", n: "Serrería", a: 2, t: "mp", $: 2, p: { ma: 2 } },
    { id: "tejar", n: "Tejar", a: 2, t: "mp", $: 2, p: { ar: 2 } },
    { id: "cantera-terrazas", n: "Cantera en terrazas", a: 2, t: "mp", $: 2, p: { pi: 2 } },
    { id: "soplador", n: "Soplador de vidrio", a: 2, t: "pm", p: { cr: 1 } },
    { id: "secadero", n: "Secadero", a: 2, t: "pm", p: { pa: 1 } },
    { id: "muralla", n: "Muralla", a: 2, t: "mil", co: { pi: 2 }, sh: 2 },
    { id: "criadores", n: "Criadores de caballos", a: 2, t: "mil", co: { ar: 1, ma: 1 }, sh: 1 },
    { id: "cuartel", n: "Cuartel", a: 2, t: "mil", $: 3, sh: 1 },
    { id: "campo-tiro", n: "Campo de tiro", a: 2, t: "mil", co: { pi: 1, ma: 1, pa: 1 }, sh: 2, ch: "taller-asedio" },
    { id: "campo-maniobras", n: "Campo de maniobras", a: 2, t: "mil", co: { ar: 2, cr: 1 }, sh: 2, ch: "circo" },
    { id: "biblioteca", n: "Biblioteca", a: 2, t: "sci", co: { pi: 1, ma: 1, cr: 1 }, v: 2, sc: "esc" },
    { id: "dispensario", n: "Dispensario", a: 2, t: "sci", co: { ar: 2, pi: 1 }, v: 2, sc: "mor" },
    { id: "escuela", n: "Escuela", a: 2, t: "sci", co: { ma: 1, pa: 2 }, v: 1, sc: "rue", ch: "universidad" },
    { id: "laboratorio", n: "Laboratorio", a: 2, t: "sci", co: { ma: 1, cr: 2 }, v: 1, sc: "com", ch: "observatorio" },
    { id: "tribunal", n: "Tribunal", a: 2, t: "civ", co: { ma: 2, cr: 1 }, v: 5 },
    { id: "estatua", n: "Estatua", a: 2, t: "civ", co: { ar: 2 }, v: 4, ch: "jardines" },
    { id: "templo", n: "Templo", a: 2, t: "civ", co: { ma: 1, pa: 1 }, v: 4, ch: "panteon" },
    { id: "acueducto", n: "Acueducto", a: 2, t: "civ", co: { pi: 3 }, v: 5 },
    { id: "tribuna", n: "Tribuna", a: 2, t: "civ", co: { pi: 1, ma: 1 }, v: 4, ch: "senado" },
    { id: "foro", n: "Foro", a: 2, t: "com", $: 3, co: { ar: 1 }, d: { n: 1, r: ["cr", "pa"] } },
    { id: "caravanserai", n: "Caravanserai", a: 2, t: "com", $: 2, co: { cr: 1, pa: 1 }, d: { n: 1, r: ["ma", "ar", "pi"] } },
    { id: "aduana", n: "Aduana", a: 2, t: "com", $: 4, fix: ["cr", "pa"] },
    { id: "cerveceria", n: "Cervecería", a: 2, t: "com", $i: 6, ch: "arena" },

    /* ---------------------------- Edad III (20) ---------------------------- */
    { id: "arsenal", n: "Arsenal", a: 3, t: "mil", co: { ar: 3, ma: 2 }, sh: 3 },
    { id: "pretorio", n: "Pretorio", a: 3, t: "mil", $: 8, sh: 3 },
    { id: "fortificaciones", n: "Fortificaciones", a: 3, t: "mil", co: { pi: 2, ar: 1, pa: 1 }, sh: 2 },
    { id: "taller-asedio", n: "Taller de asedio", a: 3, t: "mil", co: { ma: 3, cr: 1 }, sh: 2 },
    { id: "circo", n: "Circo", a: 3, t: "mil", co: { ar: 2, pi: 2 }, sh: 2 },
    { id: "academia", n: "Academia", a: 3, t: "sci", co: { pi: 1, ma: 1, cr: 2 }, v: 3, sc: "sol" },
    { id: "estudio", n: "Estudio", a: 3, t: "sci", co: { ma: 2, cr: 1, pa: 1 }, v: 3, sc: "sol" },
    { id: "universidad", n: "Universidad", a: 3, t: "sci", co: { ar: 1, cr: 1, pa: 1 }, v: 2, sc: "ast" },
    { id: "observatorio", n: "Observatorio", a: 3, t: "sci", co: { pi: 1, pa: 2 }, v: 2, sc: "ast" },
    { id: "palacio", n: "Palacio", a: 3, t: "civ", co: { ar: 1, pi: 1, ma: 1, cr: 2 }, v: 7 },
    { id: "ayuntamiento", n: "Ayuntamiento", a: 3, t: "civ", co: { pi: 3, ma: 2 }, v: 7 },
    { id: "obelisco", n: "Obelisco", a: 3, t: "civ", co: { pi: 2, cr: 1 }, v: 5 },
    { id: "jardines", n: "Jardines", a: 3, t: "civ", co: { ar: 2, ma: 2 }, v: 6 },
    { id: "panteon", n: "Panteón", a: 3, t: "civ", co: { ar: 1, ma: 1, pa: 2 }, v: 6 },
    { id: "senado", n: "Senado", a: 3, t: "civ", co: { ar: 2, pi: 1, pa: 1 }, v: 5 },
    { id: "camara-comercio", n: "Cámara de comercio", a: 3, t: "com", co: { pa: 2 }, v: 3, $f: { b: "pm", n: 3 } },
    { id: "puerto", n: "Puerto", a: 3, t: "com", co: { ma: 1, cr: 1, pa: 1 }, v: 3, $f: { b: "mp", n: 2 } },
    { id: "armeria", n: "Armería", a: 3, t: "com", co: { pi: 2, cr: 1 }, v: 3, $f: { b: "mil", n: 1 } },
    { id: "faro-c", n: "Faro", a: 3, t: "com", co: { ar: 2, cr: 1 }, v: 3, $f: { b: "com", n: 1 } },
    { id: "arena", n: "Arena", a: 3, t: "com", co: { ar: 1, pi: 1, ma: 1 }, v: 3, $f: { b: "mar", n: 2 } },

    /* ---------------------------- Gremios (7) ---------------------------- */
    { id: "g-comerciantes", n: "Gremio de los Comerciantes", a: 3, t: "gre", co: { ar: 1, ma: 1, cr: 1, pa: 1 }, vp: { b: "com", n: 1 }, $p: { b: "com", n: 1 } },
    { id: "g-armadores", n: "Gremio de los Armadores", a: 3, t: "gre", co: { ar: 1, pi: 1, cr: 1, pa: 1 }, vp: { b: "rec", n: 1 }, $p: { b: "rec", n: 1 } },
    { id: "g-constructores", n: "Gremio de los Constructores", a: 3, t: "gre", co: { pi: 2, ar: 1, ma: 1, cr: 1 }, vp: { b: "mar", n: 2 } },
    { id: "g-magistrados", n: "Gremio de los Magistrados", a: 3, t: "gre", co: { ma: 2, ar: 1, pa: 1 }, vp: { b: "civ", n: 1 }, $p: { b: "civ", n: 1 } },
    { id: "g-cientificos", n: "Gremio de los Científicos", a: 3, t: "gre", co: { ar: 2, ma: 2 }, vp: { b: "sci", n: 1 }, $p: { b: "sci", n: 1 } },
    { id: "g-prestamistas", n: "Gremio de los Prestamistas", a: 3, t: "gre", co: { pi: 2, ma: 2 }, vp: { b: "mon", n: 1 } },
    { id: "g-tacticos", n: "Gremio de los Tácticos", a: 3, t: "gre", co: { pi: 2, ar: 1, pa: 1 }, vp: { b: "mil", n: 1 }, $p: { b: "mil", n: 1 } }
  ];

  const CARD = {};
  LISTA.forEach(c => { CARD[c.id] = c; });
  // Mapa inverso del encadenamiento: qué carta hace gratis a cuál.
  const LIBRE = {};
  LISTA.forEach(c => { if (c.ch) LIBRE[c.ch] = c.id; });

  const edadCartas = a => LISTA.filter(c => c.a === a && c.t !== "gre").map(c => c.id);
  const gremios = () => LISTA.filter(c => c.t === "gre").map(c => c.id);

  /* ==================================================================
     Las 12 maravillas
     ================================================================== */
  const MAR = [
    { id: "apia", n: "Vía Apia", co: { pi: 2, ar: 2, pa: 1 }, $i: 3, multa: 3, again: 1, v: 3 },
    { id: "circo-max", n: "Circo Máximo", co: { pi: 2, ma: 1, cr: 1 }, quema: "pm", sh: 1, v: 3 },
    { id: "coloso", n: "Coloso", co: { ar: 3, cr: 1 }, sh: 2, v: 3 },
    { id: "gran-biblioteca", n: "Gran Biblioteca", co: { ma: 3, pa: 1, cr: 1 }, ficha3: 1, v: 4 },
    { id: "gran-faro", n: "Gran Faro", co: { ma: 1, pi: 1, pa: 2 }, d: { n: 1, r: ["ma", "ar", "pi"] }, v: 4 },
    { id: "jardines-colgantes", n: "Jardines Colgantes", co: { ma: 2, pa: 1, cr: 1 }, $i: 6, again: 1, v: 3 },
    { id: "mausoleo", n: "Mausoleo", co: { ar: 2, cr: 2, pa: 1 }, descarte: 1, v: 2 },
    { id: "pireo", n: "Pireo", co: { ma: 2, pi: 1, ar: 1 }, d: { n: 1, r: ["cr", "pa"] }, again: 1, v: 2 },
    { id: "piramides", n: "Pirámides", co: { pi: 3, pa: 1 }, v: 9 },
    { id: "esfinge", n: "Esfinge", co: { pi: 1, ar: 1, cr: 2 }, again: 1, v: 6 },
    { id: "zeus", n: "Estatua de Zeus", co: { ma: 1, pi: 1, ar: 1, pa: 2 }, quema: "mp", sh: 1, v: 3 },
    { id: "artemisa", n: "Templo de Artemisa", co: { ma: 1, pi: 1, cr: 1, pa: 1 }, $i: 12, again: 1 }
  ];
  const WON = {};
  MAR.forEach(w => { WON[w.id] = w; });

  const MARTXT = w => {
    const p = [];
    if (w.$i) p.push(`coges ${w.$i} monedas`);
    if (w.multa) p.push(`el rival pierde ${w.multa} monedas`);
    if (w.sh) p.push(`${w.sh} escudo${w.sh > 1 ? "s" : ""}`);
    if (w.quema) p.push(`destruyes una carta ${w.quema === "pm" ? "gris" : "marrón"} del rival`);
    if (w.ficha3) p.push("coges 3 fichas de progreso descartadas al azar y te quedas una");
    if (w.descarte) p.push("construyes gratis una carta del descarte");
    if (w.d) p.push(`produce 1 ${w.d.r.map(r => RINFO[r].n.toLowerCase()).join(" / ")} cada turno`);
    if (w.again) p.push("juegas otro turno");
    if (w.v) p.push(`${w.v} PV`);
    return p.join(" · ");
  };

  /* ==================================================================
     Las 10 fichas de progreso
     ================================================================== */
  const FICHAS = [
    { id: "agricultura", n: "Agricultura", g: "🌾", $i: 6, v: 4, txt: "Coges 6 monedas. Vale 4 PV al final." },
    { id: "arquitectura", n: "Arquitectura", g: "📐", d: { ctx: "mar", n: 2 }, txt: "Las maravillas que construyas a partir de ahora cuestan 2 recursos menos." },
    { id: "economia", n: "Economía", g: "💱", txt: "Te quedas con las monedas que el rival pague al banco por comprar recursos." },
    { id: "derecho", n: "Derecho", g: "⚖️", sc: "ley", txt: "Cuenta como un símbolo científico más (el séptimo)." },
    { id: "albanileria", n: "Albañilería", g: "🧱", d: { ctx: "civ", n: 2 }, txt: "Las cartas azules que construyas a partir de ahora cuestan 2 recursos menos." },
    { id: "matematicas", n: "Matemáticas", g: "➗", txt: "3 PV por cada ficha de progreso que tengas al final, esta incluida." },
    { id: "filosofia", n: "Filosofía", g: "🏺", v: 7, txt: "Vale 7 PV al final." },
    { id: "estrategia", n: "Estrategia", g: "🛡️", txt: "Cada carta roja que construyas a partir de ahora da 1 escudo más (las maravillas no)." },
    { id: "teologia", n: "Teología", g: "🕊️", txt: "Todas las maravillas que construyas a partir de ahora te dan otro turno." },
    { id: "urbanismo", n: "Urbanismo", g: "🏘️", $i: 6, txt: "Coges 6 monedas. Cada construcción gratis por encadenamiento te da 4 monedas más." }
  ];
  const TOK = {};
  FICHAS.forEach(f => { TOK[f.id] = f; });

  /* ==================================================================
     Pirámides de cada edad (el dibujo del reglamento)
     Una carta se puede coger solo si ya se han cogido las que la tapan.
     Las filas impares (la 2ª y la 4ª contando desde arriba) van tapadas.
     ================================================================== */
  const PIRAMIDES = {
    1: [
      "    [][]",
      "   [][][]",
      "  [][][][]",
      " [][][][][]",
      "[][][][][][]"
    ],
    2: [
      "[][][][][][]",
      " [][][][][]",
      "  [][][][]",
      "   [][][]",
      "    [][]"
    ],
    3: [
      "  [][]",
      " [][][]",
      "[][][][]",
      " []  []",
      "[][][][]",
      " [][][]",
      "  [][]"
    ]
  };

  function construirHuecos(a) {
    const lineas = PIRAMIDES[a];
    const out = [];
    let prev = new Map();
    let k = 0;
    lineas.forEach((linea, fila) => {
      const cur = new Map();
      for (let col = 0; col < linea.length; col++) {
        if (linea[col] !== "[") continue;
        const i = k++;
        cur.set(col, i);
        out.push({ i, fila, col, tapada: fila % 2 === 1, req: [] });
      }
      cur.forEach((i, col) => {
        const izq = prev.get(col + 1);
        if (izq !== undefined) out[izq].req.push(i);
        const der = prev.get(col - 1);
        if (der !== undefined) out[der].req.push(i);
      });
      prev = cur;
    });
    return out;
  }
  const HUECOS = { 1: construirHuecos(1), 2: construirHuecos(2), 3: construirHuecos(3) };
  const ANCHO = { 1: 12, 2: 12, 3: 8 };

  /* ==================================================================
     Pista militar
     ================================================================== */
  const CAPITAL = 9;
  const ZPTS = [0, 2, 5, 10];
  const ZMULTA = [0, 0, 2, 5];
  const zonaDe = pos => (pos >= 6 ? 3 : pos >= 3 ? 2 : pos >= 1 ? 1 : 0);

  /* ==================================================================
     Estado inicial
     ================================================================== */
  const jugadorVacio = () => ({
    city: [], mar: [], mano: [], coins: 7, sci: {}, fic: [], maxZona: 0
  });

  function montarEdad(st, a) {
    let mazo;
    if (a === 3) {
      const base = shuffle(edadCartas(3)).slice(0, 17);
      mazo = shuffle(base.concat(shuffle(gremios()).slice(0, 3)));
    } else {
      mazo = shuffle(edadCartas(a)).slice(0, 20);
    }
    st.age = a;
    st.huecos = HUECOS[a].map(h => ({
      i: h.i, fila: h.fila, col: h.col, req: h.req.slice(),
      card: mazo[h.i], vista: !h.tapada, ida: false
    }));
    destapar(st);
  }

  function newGame() {
    const first = Math.random() < .5 ? "A" : "V";
    const otro = swap(first);
    const bolsa = shuffle(FICHAS.map(f => f.id));
    const pool = shuffle(MAR.map(w => w.id));
    const st = {
      fase: "draft",
      age: 1,
      huecos: [],
      descarte: [],
      fichas: bolsa.slice(0, 5),
      fichasFuera: bolsa.slice(5),
      pawn: 0,
      marTotal: 0,
      pl: { A: jugadorVacio(), V: jugadorVacio() },
      t: first,
      first,
      ultimo: first,
      extra: false,
      draft: { pool, oferta: pool.slice(0, 4), paso: 0, seq: [first, otro, otro, first, otro, first, first, otro] },
      chooser: null,
      log: [],
      msg: "",
      over: 0, w: null, detail: ""
    };
    return st;
  }

  /* ==================================================================
     Reglas auxiliares
     ================================================================== */
  const cartas = (st, who) => st.pl[who].city.map(id => CARD[id]).filter(Boolean);
  const cuenta = (st, who, t) => cartas(st, who).filter(c => c.t === t).length;

  function produccion(st, who) {
    const out = { ma: 0, ar: 0, pi: 0, cr: 0, pa: 0 };
    cartas(st, who).forEach(c => { if (c.p) for (const r in c.p) out[r] += c.p[r]; });
    return out;
  }

  function fijos(st, who) {
    const s = [];
    cartas(st, who).forEach(c => (c.fix || []).forEach(r => { if (!s.includes(r)) s.push(r); }));
    return s;
  }

  function precio(st, who, r) {
    if (fijos(st, who).includes(r)) return 1;
    return 2 + produccion(st, swap(who))[r];
  }

  function precios(st, who) {
    const out = {};
    RES.forEach(r => { out[r] = precio(st, who, r); });
    return out;
  }

  // ctx: "mar" (maravilla) | "civ" (carta azul) | "otra"
  function descuentos(st, who, ctx) {
    const out = [];
    cartas(st, who).forEach(c => { if (c.d) out.push({ n: c.d.n, r: c.d.r.slice() }); });
    st.pl[who].mar.forEach(m => { const W = WON[m.id]; if (W && W.d) out.push({ n: W.d.n, r: W.d.r.slice() }); });
    st.pl[who].fic.forEach(f => {
      const T = TOK[f];
      if (T && T.d && T.d.ctx === ctx) out.push({ n: T.d.n, r: RES.slice() });
    });
    return out;
  }

  function gratisPorCadena(st, who, cardId) {
    const previa = LIBRE[cardId];
    if (!previa) return false;
    return st.pl[who].city.includes(previa);
  }

  function plan(st, who, unidad, ctx) {
    const need = {};
    RES.forEach(r => { need[r] = (unidad.co && unidad.co[r]) || 0; });
    const prod = produccion(st, who);
    RES.forEach(r => { need[r] = Math.max(0, need[r] - prod[r]); });
    const pr = precios(st, who);
    descuentos(st, who, ctx).forEach(d => {
      let queda = d.n;
      const orden = d.r.slice().sort((a, b) => pr[b] - pr[a]);
      for (const r of orden) {
        if (!queda) break;
        const usa = Math.min(queda, need[r]);
        need[r] -= usa; queda -= usa;
      }
    });
    const compra = {};
    let gasto = 0;
    RES.forEach(r => { if (need[r] > 0) { compra[r] = need[r]; gasto += need[r] * pr[r]; } });
    const mon = unidad.$ || 0;
    return { compra, gasto, mon, total: mon + gasto, pr, prod };
  }

  const puedePagar = (st, who, total) => st.pl[who].coins >= total;

  function destapar(st) {
    st.huecos.forEach(h => {
      if (h.ida || h.vista) return;
      if (h.req.every(r => st.huecos[r].ida)) h.vista = true;
    });
  }

  const accesible = (st, i) => {
    const h = st.huecos[i];
    return !!h && !h.ida && h.req.every(r => st.huecos[r].ida);
  };

  const quedanCartas = st => st.huecos.some(h => !h.ida);

  /* ------------------- monedas, escudos, ciencia ------------------- */
  function daMonedas(st, who, n) { st.pl[who].coins += n; }
  function quitaMonedas(st, who, n) {
    const q = Math.min(n, st.pl[who].coins);
    st.pl[who].coins -= q;
    return q;
  }

  function avanza(st, who, escudos) {
    if (escudos <= 0) return;
    const signo = who === "A" ? 1 : -1;
    st.pawn = clamp(st.pawn + signo * escudos, -CAPITAL, CAPITAL);
    const propio = Math.max(0, signo * st.pawn);
    const z = zonaDe(propio);
    if (z > st.pl[who].maxZona) {
      st.pl[who].maxZona = z;
      const multa = ZMULTA[z];
      if (multa) {
        const q = quitaMonedas(st, swap(who), multa);
        st.msg = `${st.msg ? st.msg + " " : ""}Zona de saqueo: ${P[swap(who)].name} pierde ${q} moneda${q === 1 ? "" : "s"}.`;
      }
    }
    if (Math.abs(st.pawn) >= CAPITAL) {
      st.over = 1; st.w = who; st.detail = "Supremacía militar: el peón llegó a la capital rival";
    }
  }

  const simbolos = (st, who) => {
    const s = Object.assign({}, st.pl[who].sci);
    st.pl[who].fic.forEach(f => { const T = TOK[f]; if (T && T.sc) s[T.sc] = (s[T.sc] || 0) + 1; });
    return s;
  };
  const distintos = (st, who) => Object.keys(simbolos(st, who)).length;

  /* ------------------------- puntuación ------------------------- */
  function bonif(st, who, b) {
    switch (b) {
      case "mp": return cuenta(st, who, "mp");
      case "pm": return cuenta(st, who, "pm");
      case "rec": return cuenta(st, who, "mp") + cuenta(st, who, "pm");
      case "mil": return cuenta(st, who, "mil");
      case "com": return cuenta(st, who, "com");
      case "civ": return cuenta(st, who, "civ");
      case "sci": return cuenta(st, who, "sci");
      case "mar": return st.pl[who].mar.length;
      case "mon": return Math.floor(st.pl[who].coins / 3);
      default: return 0;
    }
  }
  const bonifMax = (st, who, b) => Math.max(bonif(st, who, b), bonif(st, swap(who), b));

  function marcador(st, who) {
    const pl = st.pl[who];
    const signo = who === "A" ? 1 : -1;
    const mil = ZPTS[zonaDe(Math.max(0, signo * st.pawn))];
    let civ = 0, sci = 0, com = 0, gre = 0;
    cartas(st, who).forEach(c => {
      let v = c.v || 0;
      if (c.vp) v += bonifMax(st, who, c.vp.b) * c.vp.n;
      if (c.t === "civ") civ += v;
      else if (c.t === "sci") sci += v;
      else if (c.t === "com") com += v;
      else if (c.t === "gre") gre += v;
    });
    const mar = pl.mar.reduce((s, m) => s + ((WON[m.id] && WON[m.id].v) || 0), 0);
    let fic = 0;
    pl.fic.forEach(f => {
      const T = TOK[f];
      if (!T) return;
      fic += T.v || 0;
      if (T.id === "matematicas") fic += pl.fic.length * 3;
    });
    const mon = Math.floor(pl.coins / 3);
    return { mil, civ, sci, com, gre, mar, fic, mon, tot: mil + civ + sci + com + gre + mar + fic + mon };
  }

  /* ==================================================================
     Diálogos — SIEMPRE sobre .gmover, nunca sobre api.host:
     paint() reescribe host entero y se llevaría el diálogo por delante,
     dejando una promesa colgada y la partida congelada.
     ================================================================== */
  let modalOpen = 0;
  const raiz = host => document.querySelector(".gmover") || host;

  function ask(api, titulo, opts, sub) {
    if (!opts.length) return Promise.resolve(null);
    return new Promise(res => {
      modalOpen++;
      const d = document.createElement("div");
      d.className = "gmend"; d.style.zIndex = 45;
      d.innerHTML = `<div class="box" style="max-width:360px">
        <h3 style="font-size:1.05rem">${esc(titulo)}</h3>
        ${sub ? `<p style="font-size:.82rem">${sub}</p>` : ""}
        <div class="dmopts">${opts.map((o, i) => `<button class="btn ${o.red ? "red" : ""}" data-i="${i}" ${o.off ? "disabled" : ""}>${o.label}</button>`).join("")}</div>
      </div>`;
      raiz(api.host).appendChild(d);
      d.querySelectorAll("button[data-i]").forEach(b => b.addEventListener("click", () => {
        if (!d.isConnected) return;
        d.remove(); modalOpen = Math.max(0, modalOpen - 1);
        res(opts[+b.dataset.i].value);
      }));
    });
  }

  function info(api, titulo, html) {
    modalOpen++;
    const d = document.createElement("div");
    d.className = "gmend"; d.style.zIndex = 50;
    d.innerHTML = `<div class="box dmbox"><h3>${esc(titulo)}</h3>${html}
      <div class="row" style="margin-top:12px"><button class="btn red big" data-x="ok">Cerrar</button></div></div>`;
    raiz(api.host).appendChild(d);
    d.querySelector('[data-x="ok"]').addEventListener("click", () => {
      d.remove(); modalOpen = Math.max(0, modalOpen - 1);
    });
  }

  /* ==================================================================
     Pintado
     ================================================================== */
  const UI = { mia: true, rival: false };

  const chip = (r, n) => `<span class="dmchip" style="background:${RINFO[r].s};border-color:${RINFO[r].c};color:${RINFO[r].c}">${RINFO[r].g}${n > 1 ? n : ""}</span>`;
  const costeHTML = c => {
    const out = [];
    RES.forEach(r => { if (c.co && c.co[r]) out.push(chip(r, c.co[r])); });
    if (c.$) out.push(`<span class="dmchip dmcoin">${c.$}💰</span>`);
    return out.join("") || `<span class="dmchip dmfree">gratis</span>`;
  };

  function iconosHTML(c) {
    const out = [];
    if (c.sh) out.push(`<span class="dmic" style="color:#a81f2b">${"🗡".repeat(Math.min(c.sh, 3))}</span>`);
    if (c.sc) out.push(`<span class="dmic">${SCI[c.sc].g}</span>`);
    if (c.p) { for (const r in c.p) for (let k = 0; k < c.p[r]; k++) out.push(`<span class="dmic">${RINFO[r].g}</span>`); }
    if (c.d) out.push(`<span class="dmic">${c.d.r.map(r => RINFO[r].g).join("")}</span>`);
    if (c.$i) out.push(`<span class="dmic">${c.$i}💰</span>`);
    if (c.$f) out.push(`<span class="dmic">+${c.$f.n}💰</span>`);
    if (c.fix) out.push(`<span class="dmic">🏷️</span>`);
    if (c.vp) out.push(`<span class="dmic">🏅</span>`);
    return out.join("");
  }

  function huecoHTML(st, h, who, canAct) {
    const span = `grid-column:${h.col + 1}/span 2;grid-row:${h.fila + 1}`;
    if (h.ida) return `<div class="dmslot gone" style="${span}"></div>`;
    if (!h.vista) return `<div class="dmslot back" style="${span}"><span>${"I".repeat(st.age)}</span></div>`;
    const c = CARD[h.card];
    if (!c) return `<div class="dmslot gone" style="${span}"></div>`;
    const acc = accesible(st, h.i);
    const T = TIPO[c.t];
    let marca = "";
    if (acc && canAct) {
      const libre = gratisPorCadena(st, who, c.id);
      const p = plan(st, who, c, c.t === "civ" ? "civ" : "otra");
      marca = libre ? "ok free" : (puedePagar(st, who, p.total) ? "ok" : "caro");
    }
    const cad = LIBRE[c.id] ? `<span class="dmcad">⛓</span>` : "";
    return `<button class="dmslot card ${marca} ${acc ? "" : "tap"}" style="${span};border-color:${T.c};background:${T.b}"
      data-dm="hueco" data-i="${h.i}">
      <span class="dmband" style="background:${T.c}"></span>
      <span class="dmline"><b>${c.v || ""}</b><span class="dmics">${iconosHTML(c)}</span></span>
      <span class="dmname">${esc(c.n)}</span>
      <span class="dmcost">${costeHTML(c)}</span>${cad}${c.ch ? `<span class="dmda">🔗</span>` : ""}
    </button>`;
  }

  function pistaHTML(st) {
    const cells = [];
    for (let i = 0; i <= 18; i++) {
      const pos = i - 9;
      const z = zonaDe(Math.abs(pos));
      const lado = pos > 0 ? "a" : pos < 0 ? "v" : "n";
      let dentro = "";
      if (Math.abs(pos) === CAPITAL) dentro = "🏛";
      else if (pos === 3 && st.pl.A.maxZona < 2) dentro = "2";
      else if (pos === 6 && st.pl.A.maxZona < 3) dentro = "5";
      else if (pos === -3 && st.pl.V.maxZona < 2) dentro = "2";
      else if (pos === -6 && st.pl.V.maxZona < 3) dentro = "5";
      const peon = st.pawn === pos
        ? `<i style="background:${st.pawn > 0 ? P.A.color : st.pawn < 0 ? P.V.color : "#4a4a4a"}"></i>` : "";
      cells.push(`<span class="dmcell z${z} l${lado}">${dentro}${peon}</span>`);
    }
    const pa = ZPTS[zonaDe(Math.max(0, st.pawn))];
    const pv = ZPTS[zonaDe(Math.max(0, -st.pawn))];
    return `<div class="dmtrackwrap">
      <div class="dmtrack">${cells.join("")}</div>
      <div class="dmtlab"><span style="color:${P.V.color}">${P.V.name} ${pv} PV</span>
        <span>pista militar</span>
        <span style="color:${P.A.color}">${P.A.name} ${pa} PV</span></div>
    </div>`;
  }

  function fichasHTML(st) {
    return `<div class="dmficrow">${st.fichas.map(f =>
      `<button class="dmfic" data-dm="fichainfo" data-id="${f}">${TOK[f].g} ${esc(TOK[f].n)}</button>`).join("")
      || `<span class="dmnote">No quedan fichas en el tablero.</span>`}</div>`;
  }

  function barraHTML(st, who, mia) {
    const pl = st.pl[who];
    const m = marcador(st, who);
    const sim = simbolos(st, who);
    const simH = SCIORD.filter(s => sim[s]).map(s => `<span class="dmsim" title="${SCI[s].n}">${SCI[s].g}${sim[s] > 1 ? `<i>${sim[s]}</i>` : ""}</span>`).join("");
    const prod = produccion(st, who);
    const prodH = RES.filter(r => prod[r]).map(r => chip(r, prod[r])).join("");
    const signo = who === "A" ? 1 : -1;
    return `<div class="dmbar ${mia ? "mia" : ""}" style="border-color:${P[who].color}">
      <span class="dmwho" style="color:${P[who].color}">${P[who].name}</span>
      <span class="dmst">💰<b>${pl.coins}</b></span>
      <span class="dmst">★<b>${m.tot}</b></span>
      <span class="dmst">🏛<b>${pl.mar.length}</b></span>
      <span class="dmst">🗡<b>${Math.max(0, signo * st.pawn)}</b></span>
      <span class="dmst" style="margin-left:auto">${distintos(st, who)}/6 🔬</span>
      <div class="dmsims">${simH || `<span class="dmnote">sin ciencias</span>`}${prodH ? `<span class="dmsep"></span>${prodH}` : ""}</div>
    </div>`;
  }

  function ciudadHTML(st, who, abierta, canAct, soyYo) {
    const pl = st.pl[who];
    const porTipo = {};
    cartas(st, who).forEach(c => { (porTipo[c.t] = porTipo[c.t] || []).push(c); });
    const bloques = ["mp", "pm", "civ", "sci", "com", "mil", "gre"].filter(t => porTipo[t]).map(t =>
      `<div class="dmgrp"><span class="dmgl" style="color:${TIPO[t].c}">${TIPO[t].n}</span>
        ${porTipo[t].map(c => `<span class="dmmini" style="border-color:${TIPO[t].c};background:${TIPO[t].b}">${esc(c.n)}${c.v ? ` ·${c.v}` : ""}</span>`).join("")}</div>`).join("");
    const marH = pl.mar.map(m => `<span class="dmmini dmmar">🏛 ${esc(WON[m.id].n)}</span>`).join("");
    const pend = pl.mano.filter(id => !pl.mar.some(m => m.id === id));
    const pendH = pend.map(id => {
      const W = WON[id];
      const p = plan(st, who, W, "mar");
      const ok = canAct && soyYo && puedePagar(st, who, p.total) && st.marTotal < 7;
      return `<button class="dmmini dmpend ${ok ? "ok" : ""}" data-dm="marinfo" data-id="${id}" data-w="${who}">🏗 ${esc(W.n)} · ${p.total}💰</button>`;
    }).join("");
    const ficH = pl.fic.map(f => `<button class="dmmini dmfi" data-dm="fichainfo" data-id="${f}">${TOK[f].g} ${esc(TOK[f].n)}</button>`).join("");
    const m = marcador(st, who);
    return `<details class="dmdet" ${abierta ? "open" : ""} data-dm="det" data-k="${soyYo ? "mia" : "rival"}">
      <summary>Ciudad de ${P[who].name} · ${pl.city.length} cartas · ${m.tot} PV</summary>
      <div class="dmcity">
        ${marH || pendH ? `<div class="dmgrp"><span class="dmgl">Maravillas</span>${marH}${pendH}</div>` : ""}
        ${ficH ? `<div class="dmgrp"><span class="dmgl">Fichas de progreso</span>${ficH}</div>` : ""}
        ${bloques || `<span class="dmnote">Todavía no ha construido nada.</span>`}
        <div class="dmscore">★ ${m.tot} = militar ${m.mil} + azules ${m.civ} + verdes ${m.sci}
          + amarillas ${m.com} + gremios ${m.gre} + maravillas ${m.mar} + fichas ${m.fic} + tesoro ${m.mon}</div>
      </div>
    </details>`;
  }

  function actor(st) {
    if (st.fase === "draft") return st.draft.seq[st.draft.paso];
    if (st.fase === "first") return st.chooser;
    return st.t;
  }

  function paint(api) {
    const st = api.st;
    if (st.over) {
      if (api.ended) return;                         // el final se canta una sola vez
      api.ended = true;
      api.setScore(marcador(st, "A").tot, marcador(st, "V").tot);
      if (api.mode === "online") api.clearState();   // que no resucite por sincronización
      api.finish(st.w, st.detail || "");
      return;
    }
    const act = actor(st);
    const canAct = api.mode === "online" ? act === api.me : true;
    const yo = api.mode === "online" ? api.me : act;
    const rival = swap(yo);

    let cuerpo;
    if (st.fase === "draft") {
      cuerpo = draftHTML(st, act, canAct);
    } else if (st.fase === "first") {
      cuerpo = `<div class="dmbig">
        <b>Fin de la Edad ${"I".repeat(st.age)}</b>
        <p>${esc(st.msg || "")}</p>
        ${canAct ? `<p><b>${P[act].name}</b> decide quién empieza la Edad ${"I".repeat(st.age + 1)}.</p>
          <div class="dmopts">
            <button class="btn red big" data-dm="first" data-k="${act}">Empiezo yo</button>
            <button class="btn big" data-dm="first" data-k="${swap(act)}">Empieza ${P[swap(act)].name}</button>
          </div>`
          : `<p>Espera: <b>${P[act].name}</b> está eligiendo quién empieza la edad siguiente.</p>`}
      </div>`;
    } else {
      const huecos = st.huecos.map(h => huecoHTML(st, h, yo, canAct)).join("");
      const turno = api.mode === "online"
        ? (act === api.me ? "Te toca" : `Le toca a ${P[act].name}`)
        : `Le toca a ${P[act].name}`;
      cuerpo = `
        ${pistaHTML(st)}
        ${fichasHTML(st)}
        <div class="dmmsg" style="color:${P[act].color}">${esc(st.msg || turno)}</div>
        <div class="dmagelab">Edad ${"I".repeat(st.age)} · ${(() => { const n = st.huecos.filter(h => !h.ida).length; return n === 1 ? "queda 1 carta" : `quedan ${n} cartas`; })()} · ${st.marTotal}/7 maravillas</div>
        <div class="dmpyr" style="--cols:${ANCHO[st.age]}">${huecos}</div>
        <div class="dmacts">
          <button class="btn small" data-dm="descarte">Descarte (${st.descarte.length})</button>
          <button class="btn small" data-dm="help">¿Cómo se juega?</button>
        </div>`;
    }

    api.host.innerHTML = `<div class="dm">
      ${barraHTML(st, rival, false)}
      ${ciudadHTML(st, rival, UI.rival, canAct, false)}
      ${cuerpo}
      ${ciudadHTML(st, yo, UI.mia, canAct, true)}
      ${barraHTML(st, yo, true)}
    </div>`;

    bind(api, yo, canAct);
    api.setScore(marcador(st, "A").tot, marcador(st, "V").tot);
  }

  function draftHTML(st, act, canAct) {
    const d = st.draft;
    const vuelta = d.paso < 4 ? 1 : 2;
    const quedan = d.oferta.length;
    return `<div class="dmbig">
      <b>Reparto de maravillas</b>
      <p>Se ponen cuatro maravillas sobre la mesa. El primero coge una, el segundo coge dos y
      el primero se queda la última. En la segunda vuelta se invierte el orden. Cada uno acaba
      con <b>cuatro</b> maravillas; en toda la partida solo se pueden construir <b>siete</b> entre los dos.</p>
      <p class="dmnote">Vuelta ${vuelta} · elección ${d.paso + 1} de 8 · quedan ${quedan} sobre la mesa</p>
      <div class="dmmsg" style="color:${P[act].color}">${canAct ? "Elige tú" : `Elige ${P[act].name}`}</div>
      <div class="dmdraft">${d.oferta.map(id => {
        const W = WON[id];
        return `<button class="dmwcard ${canAct ? "ok" : ""}" data-dm="draft" data-id="${id}" ${canAct ? "" : "disabled"}>
          <b>🏛 ${esc(W.n)}</b>
          <span class="dmcost">${costeHTML(W)}</span>
          <small>${esc(MARTXT(W))}</small>
        </button>`;
      }).join("")}</div>
      <div class="dmdraftown">
        ${["A", "V"].map(k => `<div><span style="color:${P[k].color}"><b>${P[k].name}</b></span>
          ${st.pl[k].mano.map(id => `<span class="dmmini dmmar">🏛 ${esc(WON[id].n)}</span>`).join("") || `<span class="dmnote">todavía nada</span>`}</div>`).join("")}
      </div>
    </div>`;
  }

  /* ==================================================================
     Enganche de eventos
     ================================================================== */
  function bind(api, yo, canAct) {
    const st = api.st;
    const q = s => api.host.querySelectorAll(s);

    q('[data-dm="det"]').forEach(d => d.addEventListener("toggle", () => {
      UI[d.dataset.k] = d.open;
    }));
    q('[data-dm="help"]').forEach(b => b.addEventListener("click", () => ayuda(api)));
    q('[data-dm="fichainfo"]').forEach(b => b.addEventListener("click", () => {
      const T = TOK[b.dataset.id];
      info(api, `${T.g} ${T.n}`, `<p style="text-align:left">${esc(T.txt)}</p>`);
    }));
    q('[data-dm="marinfo"]').forEach(b => b.addEventListener("click", () => {
      const W = WON[b.dataset.id];
      const p = plan(st, b.dataset.w || yo, W, "mar");
      info(api, `🏛 ${W.n}`, `<p style="text-align:left">${esc(MARTXT(W))}</p>
        <p style="text-align:left" class="dmnote">Coste: ${costeHTML(W)} · te saldría por <b>${p.total}</b> monedas.
        Para construirla tienes que tocar una carta accesible de la pirámide y elegir «Construir maravilla»;
        esa carta se mete debajo, boca abajo, y se pierde.</p>`);
    }));
    q('[data-dm="descarte"]').forEach(b => b.addEventListener("click", () => {
      info(api, `Descarte (${st.descarte.length})`,
        st.descarte.length
          ? `<div class="dmcity"><div class="dmgrp">${st.descarte.map(id =>
            `<span class="dmmini" style="border-color:${TIPO[CARD[id].t].c};background:${TIPO[CARD[id].t].b}">${esc(CARD[id].n)}</span>`).join("")}</div></div>`
          : `<p>Todavía no se ha descartado nada.</p>`);
    }));

    if (!canAct) {
      // de mirón: las cartas se pueden consultar, pero no jugar
      q('[data-dm="hueco"]').forEach(b => b.addEventListener("click", () => {
        const h = st.huecos[+b.dataset.i];
        if (!h || h.ida || !h.vista || !CARD[h.card]) return;
        verCarta(api, CARD[h.card], yo);
      }));
      return;
    }

    q('[data-dm="draft"]').forEach(b => b.addEventListener("click", () => eligeMaravilla(api, b.dataset.id)));
    q('[data-dm="first"]').forEach(b => b.addEventListener("click", () => empiezaEdad(api, b.dataset.k)));
    q('[data-dm="hueco"]').forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i;
      if (!accesible(st, i)) {
        st.msg = "Esa carta está tapada: primero hay que coger las que tiene encima.";
        paint(api); return;
      }
      abreCarta(api, i);
    }));
  }

  const push = api => { if (api.mode === "online") api.pushState(api.st); };

  /* ------------------------- reparto ------------------------- */
  function eligeMaravilla(api, id) {
    const st = api.st, d = st.draft;
    if (!d.oferta.includes(id)) return;
    const who = d.seq[d.paso];
    st.pl[who].mano.push(id);
    d.oferta = d.oferta.filter(x => x !== id);
    d.paso++;
    if (d.paso === 4) d.oferta = d.pool.slice(4, 8);
    if (d.paso >= 8) {
      st.fase = "juego";
      st.t = st.first;
      st.ultimo = st.first;
      montarEdad(st, 1);
      st.msg = `Empieza ${P[st.first].name}. Edad I.`;
    } else {
      st.msg = "";
    }
    push(api);
    paint(api);
  }

  function empiezaEdad(api, who) {
    const st = api.st;
    st.fase = "juego";
    st.t = who;
    st.ultimo = who;
    montarEdad(st, st.age + 1);
    st.msg = `Edad ${"I".repeat(st.age)}. Empieza ${P[who].name}.`;
    push(api);
    paint(api);
  }

  /* ------------------------- diálogo de carta ------------------------- */
  function detalleCarta(c) {
    const detalle = [];
    if (c.v) detalle.push(`<b>${c.v} PV</b>`);
    if (c.sh) detalle.push(`${c.sh} escudo${c.sh > 1 ? "s" : ""}`);
    if (c.sc) detalle.push(`símbolo ${SCI[c.sc].n.toLowerCase()} ${SCI[c.sc].g}`);
    if (c.p) detalle.push("produce " + RES.filter(r => c.p[r]).map(r => `${c.p[r]} ${RINFO[r].n.toLowerCase()}`).join(" y "));
    if (c.d) detalle.push(`cada turno produce 1 a elegir entre ${c.d.r.map(r => RINFO[r].n.toLowerCase()).join(", ")} (no sube el precio al rival)`);
    if (c.$i) detalle.push(`coges ${c.$i} monedas`);
    if (c.$f) detalle.push(`al construirla, ${c.$f.n} moneda${c.$f.n > 1 ? "s" : ""} por cada ${nombreBonif(c.$f.b)} de tu ciudad`);
    if (c.fix) detalle.push(`a partir de ahora compras ${c.fix.map(r => RINFO[r].n.toLowerCase()).join(" y ")} a 1 moneda`);
    if (c.vp) detalle.push(`al final, ${c.vp.n} PV por cada ${nombreBonif(c.vp.b)} de la ciudad que tenga más`);
    if (c.$p) detalle.push(`al construirla, ${c.$p.n} moneda por cada ${nombreBonif(c.$p.b)} de la ciudad que tenga más`);
    if (c.ch) detalle.push(`deja construir gratis <b>${esc(CARD[c.ch].n)}</b> más adelante`);
    return detalle;
  }

  // Mientras le toca al rival puedes mirar las cartas, pero no jugarlas.
  function verCarta(api, c, who) {
    const st = api.st;
    const libre = gratisPorCadena(st, who, c.id);
    const p = plan(st, who, c, c.t === "civ" ? "civ" : "otra");
    info(api, c.n, `<p class="dmnote" style="text-align:center">${TIPO[c.t].n} · Edad ${"I".repeat(c.a)}</p>
      <p style="text-align:left">${detalleCarta(c).join(" · ") || "Sin efecto propio."}</p>
      <p style="text-align:left" class="dmnote">Coste impreso: ${costeHTML(c)}
      ${libre ? `<br><b style="color:#2f7a52">A ti te saldría gratis: ya tienes ${esc(CARD[LIBRE[c.id]].n)}.</b>`
        : `<br>A ti te costaría <b>${p.total}</b> monedas.`}
      <br>No es tu turno: espera a que juegue el rival.</p>`);
  }

  function abreCarta(api, i) {
    const st = api.st;
    const who = st.t;
    const h = st.huecos[i];
    const c = CARD[h.card];
    if (!c) return;
    const libre = gratisPorCadena(st, who, c.id);
    const p = plan(st, who, c, c.t === "civ" ? "civ" : "otra");
    const puedo = libre || puedePagar(st, who, p.total);
    const tirar = 2 + cuenta(st, who, "com");
    const mans = st.pl[who].mano.filter(id => !st.pl[who].mar.some(m => m.id === id));
    const hayMar = st.marTotal < 7 && mans.some(id => puedePagar(st, who, plan(st, who, WON[id], "mar").total));

    const detalle = detalleCarta(c);

    const compraTxt = Object.keys(p.compra).length
      ? RES.filter(r => p.compra[r]).map(r => `${p.compra[r]}×${RINFO[r].n.toLowerCase()} a ${p.pr[r]}💰`).join(" · ")
      : "";

    modalOpen++;
    const d = document.createElement("div");
    d.className = "gmend"; d.style.zIndex = 40;
    d.innerHTML = `<div class="box dmbox">
      <h3 style="font-size:1.15rem;color:${TIPO[c.t].c}">${esc(c.n)}</h3>
      <p class="dmnote">${TIPO[c.t].n} · Edad ${"I".repeat(c.a)}</p>
      <p style="text-align:left">${detalle.join(" · ") || "Sin efecto propio."}</p>
      <p style="text-align:left" class="dmnote">Coste impreso: ${costeHTML(c)}
      ${libre ? `<br><b style="color:#2f7a52">Gratis por encadenamiento: ya tienes ${esc(CARD[LIBRE[c.id]].n)}.</b>`
        : `<br>Pagas <b>${p.total}</b> monedas${compraTxt ? ` (${compraTxt}${p.mon ? ` · ${p.mon}💰 impresas` : ""})` : ""}. Tienes ${st.pl[who].coins}.`}</p>
      <div class="dmopts">
        ${puedo ? `<button class="btn red" data-x="build">Construir${libre ? " gratis" : ` · ${p.total}💰`}</button>`
        : `<button class="btn" disabled>No te llega</button>`}
        <button class="btn" data-x="sell">Descartar · +${tirar}💰</button>
        ${hayMar ? `<button class="btn" data-x="wonder">Construir maravilla</button>` : ""}
        <button class="btn" data-x="no">Cerrar</button>
      </div>
    </div>`;
    raiz(api.host).appendChild(d);
    const cerrar = () => { if (d.isConnected) { d.remove(); modalOpen = Math.max(0, modalOpen - 1); } };
    d.querySelector('[data-x="no"]').addEventListener("click", cerrar);

    const bb = d.querySelector('[data-x="build"]');
    if (bb) bb.addEventListener("click", async () => {
      cerrar();
      await construye(api, who, i, libre, p);
    });
    const sb = d.querySelector('[data-x="sell"]');
    if (sb) sb.addEventListener("click", async () => {
      cerrar();
      coge(st, i);
      st.descarte.push(c.id);
      daMonedas(st, who, tirar);
      st.msg = `${P[who].name} descarta ${c.n} y se lleva ${tirar} monedas.`;
      await finTurno(api, who);
    });
    const wb = d.querySelector('[data-x="wonder"]');
    if (wb) wb.addEventListener("click", async () => {
      cerrar();
      const opts = mans.map(id => {
        const W = WON[id], pw = plan(st, who, W, "mar");
        return { label: `${esc(W.n)} · ${pw.total}💰`, value: id, off: !puedePagar(st, who, pw.total) };
      });
      opts.push({ label: "Cancelar", value: null });
      const elegida = await ask(api, "¿Qué maravilla construyes?", opts,
        `La carta <b>${esc(c.n)}</b> se mete debajo boca abajo y se pierde.`);
      if (!elegida) { paint(api); return; }
      await construyeMaravilla(api, who, i, elegida);
    });
  }

  function nombreBonif(b) {
    return { mp: "carta marrón", pm: "carta gris", rec: "carta marrón o gris", mil: "carta roja",
      com: "carta amarilla", civ: "carta azul", sci: "carta verde", mar: "maravilla",
      mon: "3 monedas" }[b] || b;
  }

  function coge(st, i) {
    const h = st.huecos[i];
    h.ida = true;
    destapar(st);
    return h.card;
  }

  /* ------------------------- construir ------------------------- */
  async function construye(api, who, i, libre, p) {
    const st = api.st;
    const id = coge(st, i);
    const c = CARD[id];
    if (!libre) {
      st.pl[who].coins -= p.total;
      if (p.gasto > 0 && st.pl[swap(who)].fic.includes("economia")) daMonedas(st, swap(who), p.gasto);
    }
    st.pl[who].city.push(id);
    st.msg = `${P[who].name} construye ${c.n}.`;
    if (libre && st.pl[who].fic.includes("urbanismo")) {
      daMonedas(st, who, 4);
      st.msg += " Urbanismo: +4 monedas.";
    }
    if (c.$i) daMonedas(st, who, c.$i);
    if (c.$f) daMonedas(st, who, bonif(st, who, c.$f.b) * c.$f.n);
    if (c.$p) daMonedas(st, who, bonifMax(st, who, c.$p.b) * c.$p.n);
    if (c.sh) {
      const extra = st.pl[who].fic.includes("estrategia") ? 1 : 0;
      avanza(st, who, c.sh + extra);
    }
    if (c.sc) {
      const s = st.pl[who].sci;
      s[c.sc] = (s[c.sc] || 0) + 1;
      if (s[c.sc] === 2) await dameFicha(api, who, false);
    }
    await finTurno(api, who);
  }

  async function construyeMaravilla(api, who, i, wid) {
    const st = api.st;
    const W = WON[wid];
    const p = plan(st, who, W, "mar");
    if (!puedePagar(st, who, p.total)) { paint(api); return; }
    const tapada = coge(st, i);
    st.pl[who].coins -= p.total;
    if (p.gasto > 0 && st.pl[swap(who)].fic.includes("economia")) daMonedas(st, swap(who), p.gasto);
    st.pl[who].mar.push({ id: wid, card: tapada });
    st.marTotal++;
    st.msg = `${P[who].name} levanta ${W.n}.`;
    if (st.marTotal >= 7) {
      st.pl.A.mano = st.pl.A.mano.filter(x => st.pl.A.mar.some(m => m.id === x));
      st.pl.V.mano = st.pl.V.mano.filter(x => st.pl.V.mar.some(m => m.id === x));
      st.msg += " Es la séptima: las que quedaban sin construir se retiran.";
    }
    if (W.$i) daMonedas(st, who, W.$i);
    if (W.multa) quitaMonedas(st, swap(who), W.multa);
    if (W.sh) avanza(st, who, W.sh);       // los escudos de maravilla no suben con Estrategia
    if (st.over) { push(api); paint(api); return; }
    if (W.quema) {
      const opts = cartas(st, swap(who)).filter(c => c.t === W.quema)
        .map(c => ({ label: esc(c.n), value: c.id }));
      if (opts.length) {
        const elegida = opts.length === 1 ? opts[0].value
          : await ask(api, `Destruye una carta ${W.quema === "pm" ? "gris" : "marrón"} de ${P[swap(who)].name}`, opts);
        const foe = st.pl[swap(who)];
        const k = foe.city.indexOf(elegida);
        if (k >= 0) { foe.city.splice(k, 1); st.descarte.push(elegida); }
      }
    }
    if (W.descarte && st.descarte.length) {
      const opts = st.descarte.map(id => ({ label: esc(CARD[id].n), value: id }));
      opts.push({ label: "No cojo ninguna", value: null });
      const elegida = await ask(api, "Construye gratis una carta del descarte", opts);
      if (elegida) {
        st.descarte = st.descarte.filter(x => x !== elegida);
        st.pl[who].city.push(elegida);
        const c = CARD[elegida];
        if (c.$i) daMonedas(st, who, c.$i);
        if (c.$f) daMonedas(st, who, bonif(st, who, c.$f.b) * c.$f.n);
        if (c.$p) daMonedas(st, who, bonifMax(st, who, c.$p.b) * c.$p.n);
        if (c.sh) avanza(st, who, c.sh + (st.pl[who].fic.includes("estrategia") ? 1 : 0));
        if (c.sc) {
          const s = st.pl[who].sci;
          s[c.sc] = (s[c.sc] || 0) + 1;
          if (s[c.sc] === 2) await dameFicha(api, who, false);
        }
      }
    }
    if (W.ficha3) await dameFicha(api, who, true);
    if (W.again || st.pl[who].fic.includes("teologia")) st.extra = true;
    await finTurno(api, who);
  }

  async function dameFicha(api, who, delDescarte) {
    const st = api.st;
    if (delDescarte) {
      if (!st.fichasFuera.length) return;
      const tres = shuffle(st.fichasFuera.slice()).slice(0, Math.min(3, st.fichasFuera.length));
      const elegida = tres.length === 1 ? tres[0]
        : await ask(api, "Gran Biblioteca: elige una de estas tres fichas descartadas",
          tres.map(f => ({ label: `${TOK[f].g} ${TOK[f].n}`, value: f })));
      st.fichasFuera = st.fichasFuera.filter(x => x !== elegida);
      aplicaFicha(st, who, elegida);
      return;
    }
    if (!st.fichas.length) { st.msg = "Pareja de símbolos, pero no quedan fichas de progreso."; return; }
    const elegida = st.fichas.length === 1 ? st.fichas[0]
      : await ask(api, `${P[who].name}: pareja de símbolos científicos. Coge una ficha de progreso`,
        st.fichas.map(f => ({ label: `${TOK[f].g} ${TOK[f].n}`, value: f })),
        FICHAS.filter(f => st.fichas.includes(f.id)).map(f => `<b>${f.n}:</b> ${esc(f.txt)}`).join("<br>"));
    st.fichas = st.fichas.filter(x => x !== elegida);
    aplicaFicha(st, who, elegida);
  }

  function aplicaFicha(st, who, id) {
    const T = TOK[id];
    st.pl[who].fic.push(id);
    if (T.$i) daMonedas(st, who, T.$i);
    st.msg = `${P[who].name} se lleva la ficha de ${T.n}.`;
  }

  /* ------------------------- fin de turno ------------------------- */
  async function finTurno(api, who) {
    const st = api.st;
    st.ultimo = who;

    // supremacías: se comprueban en cuanto se produce la jugada
    if (!st.over) {
      for (const k of ["A", "V"]) {
        if (distintos(st, k) >= 6) {
          st.over = 1; st.w = k;
          st.detail = "Supremacía científica: seis símbolos distintos";
        }
      }
    }
    if (st.over) { push(api); paint(api); return; }

    if (!quedanCartas(st)) {
      st.extra = false;                              // se pierde el turno extra al acabar la edad
      if (st.age === 3) {
        const a = marcador(st, "A"), v = marcador(st, "V");
        st.over = 1;
        if (a.tot > v.tot) st.w = "A";
        else if (v.tot > a.tot) st.w = "V";
        else if (a.civ > v.civ) st.w = "A";
        else if (v.civ > a.civ) st.w = "V";
        else st.w = "-";
        st.detail = `Victoria civil · ${a.tot} – ${v.tot}` +
          (a.tot === v.tot ? ` (azules ${a.civ}–${v.civ})` : "");
        push(api); paint(api); return;
      }
      // elige el que va peor en lo militar; si están iguales, el que acaba de jugar
      st.chooser = st.pawn > 0 ? "V" : st.pawn < 0 ? "A" : who;
      st.fase = "first";
      st.msg = st.pawn === 0
        ? "Empate militar: elige quien acaba de jugar."
        : `${P[st.chooser].name} va peor en la pista militar, así que elige.`;
      push(api); paint(api); return;
    }

    if (st.extra) { st.extra = false; st.msg += ` ${P[who].name} juega otro turno.`; }
    else st.t = swap(who);
    push(api);
    paint(api);
  }

  /* ==================================================================
     Ayuda
     ================================================================== */
  function ayuda(api) {
    const sec = (t, b) => `<details class="dmhelp"><summary>${t}</summary><div>${b}</div></details>`;
    info(api, "Cómo se juega", `
      <p style="text-align:left"><b>Tres formas de ganar.</b> Las dos primeras cortan la partida en seco:</p>
      <ul>
        <li><b>Supremacía militar:</b> llevas el peón hasta la capital del rival (9 casillas).</li>
        <li><b>Supremacía científica:</b> reúnes <b>seis símbolos científicos distintos</b>.</li>
        <li><b>Victoria civil:</b> si nadie ha ganado al acabar la Edad III, gana quien más PV tenga.</li>
      </ul>
      ${sec("El turno", `<p>En tu turno coges <b>una carta accesible</b> de la pirámide (que no esté tapada) y haces
        <b>una</b> de estas tres cosas:</p><ul>
        <li><b>Construirla</b>, pagando su coste.</li>
        <li><b>Descartarla</b> por <b>2 monedas + 1 por cada carta amarilla</b> de tu ciudad.</li>
        <li><b>Construir una maravilla</b> tuya pagando el coste de la maravilla; la carta se mete debajo boca abajo y se pierde.</li>
        </ul><p>Al coger una carta se destapan las que quedan al descubierto.</p>`)}
      ${sec("Comprar recursos al banco", `<p>Lo que no produzcas lo compras al banco:
        <b>2 monedas + 1 por cada símbolo de ese recurso que produzca el rival</b> con cartas marrones y grises.
        Por eso el mismo recurso puede costarte 2 o 5 según cómo vaya el rival.</p>
        <p>Las cartas amarillas de reserva (y la Aduana) bajan un recurso a <b>1 moneda</b> fija.
        El Caravanserai, el Foro, el Gran Faro y el Pireo te dan <b>1 recurso a elegir cada turno</b>
        y no suben el precio al rival. Los recursos no se gastan: valen para todas tus compras.</p>`)}
      ${sec("Encadenamientos", `<p>Muchas cartas de las Edades II y III llevan un <b>símbolo de cadena 🔗</b>.
        Si ya tienes la carta anterior de la cadena, la construyes <b>gratis</b>, sin pagar nada.
        Es la forma más barata de subir y la base de casi todas las partidas buenas.</p>
        <p>Ejemplos: Altar → Templo → Panteón · Teatro → Estatua → Jardines · Baños → Acueducto ·
        Tribuna → Senado · Taberna → Faro · Cervecería → Arena · Establos → Criadores de caballos.</p>`)}
      ${sec("Pista militar", `<p>Cada 🗡 mueve el peón una casilla hacia el rival. Al entrar en la
        <b>primera zona de saqueo</b> (3 casillas) el rival pierde <b>2 monedas</b>; en la <b>segunda</b>
        (6 casillas) pierde <b>5</b>. Cada umbral solo se cobra una vez.</p>
        <p>Si la partida llega al final, la posición del peón da <b>0, 2, 5 o 10 PV</b>.
        Llegar a la capital rival es victoria inmediata.</p>`)}
      ${sec("Ciencia y fichas de progreso", `<p>Las cartas verdes traen uno de seis símbolos.
        Cada <b>pareja de símbolos iguales</b> te deja coger una de las cinco <b>fichas de progreso</b>
        del tablero. Con <b>seis símbolos distintos</b> ganas al momento; la ficha de <b>Derecho</b>
        cuenta como un séptimo símbolo y puede darte la victoria.</p>`)}
      ${sec("Maravillas", `<p>Cada uno tiene cuatro, pero entre los dos solo se pueden construir <b>siete</b>:
        la última se queda sin levantar. Varias dan <b>otro turno</b> seguido, y ahí están las mejores jugadas.</p>`)}
      ${sec("Gremios", `<p>Las cartas moradas solo salen en la Edad III. Puntúan según
        <b>la ciudad que tenga más</b> de algo, la tuya o la del rival. Un gremio puede valer mucho
        aunque lo que cuente lo tenga el otro.</p>`)}
      ${sec("Recuento final", `<p>Se suman: puntos de la pista militar, PV de las cartas azules, verdes,
        amarillas y moradas, PV de las maravillas, PV de las fichas de progreso y
        <b>1 PV por cada 3 monedas</b>. Empate: gana quien tenga más PV en cartas azules; si sigue
        empatado, tablas.</p>`)}
      ${sec("Fin de cada edad", `<p>Cuando se acaban las 20 cartas, el jugador que va <b>peor</b> en la pista
        militar decide quién empieza la edad siguiente. Si están empatados decide el que acaba de jugar.</p>`)}
    `);
  }

  /* ==================================================================
     Estilos
     ================================================================== */
  const CSS = `
  .dm{padding:8px 10px 24px;max-width:560px;margin:auto}
  .dmbar{display:flex;align-items:center;gap:7px;border:1px solid var(--line);background:#fff;border-radius:13px;padding:6px 9px;margin:6px 0;flex-wrap:wrap}
  .dmbar.mia{border-width:2px}
  .dmwho{font-weight:900;font-size:.82rem}
  .dmst{font-size:.74rem;font-weight:850;color:var(--muted);white-space:nowrap}
  .dmst b{color:var(--ink);font-size:.9rem;margin-left:1px}
  .dmsims{display:flex;gap:3px;flex-wrap:wrap;width:100%;align-items:center}
  .dmsim{position:relative;font-size:.85rem;line-height:1}
  .dmsim i{font-style:normal;font-size:.55rem;font-weight:900;vertical-align:super}
  .dmsep{width:7px}
  .dmnote{font-size:.7rem;color:var(--muted);font-weight:700}
  .dmmsg{text-align:center;font-size:.84rem;font-weight:850;margin:6px 0;min-height:18px;line-height:1.3}
  .dmagelab{text-align:center;font-size:.68rem;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin-bottom:5px}

  /* pista militar */
  .dmtrackwrap{margin:4px 0 8px}
  .dmtrack{display:grid;grid-template-columns:repeat(19,1fr);gap:1px}
  .dmcell{position:relative;aspect-ratio:1;border-radius:3px;display:grid;place-items:center;font-size:.5rem;font-weight:900;color:#8a7f70;background:#f3efe8;border:1px solid #e6e0d6}
  .dmcell.z1{background:#efe9df}.dmcell.z2{background:#e6ddcd}.dmcell.z3{background:#d9ccb5}
  .dmcell.la{border-color:#e2bfc2}.dmcell.lv{border-color:#bfcfdd}
  .dmcell i{position:absolute;inset:14%;border-radius:50%;box-shadow:0 1px 3px rgba(0,0,0,.35)}
  .dmtlab{display:flex;justify-content:space-between;font-size:.64rem;font-weight:900;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);margin-top:3px}

  /* fichas de progreso */
  .dmficrow{display:flex;gap:4px;flex-wrap:wrap;justify-content:center;margin:4px 0}
  .dmfic{border:1.5px solid #ddc99a;background:#fbf6ec;border-radius:999px;padding:4px 8px;font-size:.66rem;font-weight:850;color:#6b5420}

  /* pirámide */
  .dmpyr{display:grid;grid-template-columns:repeat(var(--cols),1fr);gap:4px 2px;margin:2px 0 8px;align-items:stretch}
  .dmslot{min-height:78px;border-radius:8px;padding:0;position:relative;overflow:hidden}
  .dmslot.gone{border:1px dashed #e4ded5;background:transparent;min-height:0;height:4px;align-self:center}
  .dmslot.back{border:1.5px solid #c9bda8;background:linear-gradient(135deg,#e9ddc6,#d8c9ad);display:grid;place-items:center}
  .dmslot.back span{font-weight:900;font-size:.8rem;color:#7a6845;letter-spacing:.06em}
  .dmslot.card{border:1.5px solid;display:flex;flex-direction:column;gap:1px;padding:5px 3px 3px;text-align:left;color:var(--ink)}
  .dmslot.tap{opacity:.42}
  .dmslot.ok{box-shadow:0 0 0 2px rgba(47,122,82,.55)}
  .dmslot.ok.free{box-shadow:0 0 0 2px rgba(47,122,82,.9)}
  .dmslot.caro{box-shadow:0 0 0 2px rgba(168,31,43,.3)}
  .dmband{position:absolute;top:0;left:0;right:0;height:3px}
  .dmline{display:flex;align-items:center;justify-content:space-between;gap:2px;min-height:14px}
  .dmline b{font-size:.82rem;font-weight:900;letter-spacing:-.04em;line-height:1}
  .dmics{display:flex;gap:0;flex-wrap:wrap;justify-content:flex-end}
  .dmic{font-size:.52rem;line-height:1}
  .dmname{font-size:.5rem;line-height:1.12;font-weight:800;flex:1;overflow:hidden;word-break:break-word}
  .dmcost{display:flex;gap:1px;flex-wrap:wrap;margin-top:auto}
  .dmchip{display:inline-grid;place-items:center;min-width:13px;height:13px;padding:0 1px;border-radius:4px;border:1px solid;font-size:.48rem;font-weight:900;line-height:1}
  .dmchip.dmcoin{background:#f6edd4;border-color:#d4b863;color:#6b5420}
  .dmchip.dmfree{background:#eaf3ec;border-color:#9dc3aa;color:#2f7a52;padding:0 3px}
  .dmcad{position:absolute;top:3px;right:2px;font-size:.5rem;opacity:.5}
  .dmda{position:absolute;bottom:2px;right:2px;font-size:.5rem;opacity:.55}

  .dmacts{display:flex;gap:7px;flex-wrap:wrap;justify-content:center;margin:8px 0}

  /* ciudades */
  .dmdet{border:1px solid var(--line);background:#fff;border-radius:12px;margin:4px 0;overflow:hidden}
  .dmdet > summary{padding:7px 10px;font-size:.76rem;font-weight:850;cursor:pointer;list-style:none}
  .dmdet > summary::-webkit-details-marker{display:none}
  .dmdet > summary::before{content:"▸ ";color:var(--muted)}
  .dmdet[open] > summary::before{content:"▾ "}
  .dmcity{padding:0 10px 9px;display:flex;flex-direction:column;gap:6px}
  .dmgrp{display:flex;gap:3px;flex-wrap:wrap;align-items:center}
  .dmgl{font-size:.6rem;font-weight:900;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);width:100%}
  .dmmini{display:inline-block;border:1px solid var(--line);border-radius:7px;padding:2px 5px;font-size:.62rem;font-weight:800;background:#faf8f4;color:var(--ink)}
  .dmmini.dmmar{border-color:#c9a94e;background:#fbf4e2;color:#6b5420}
  .dmmini.dmfi{border-color:#ddc99a;background:#fbf6ec;color:#6b5420}
  .dmmini.dmpend{border-color:#c9bda8;background:#f3efe8;opacity:.7}
  .dmmini.dmpend.ok{opacity:1;border-color:#2f7a52;background:#eaf3ec;color:#2f7a52}
  .dmscore{font-size:.6rem;color:var(--muted);font-weight:700;line-height:1.4;border-top:1px dashed var(--line);padding-top:5px}

  /* pantallas grandes: draft y fin de edad */
  .dmbig{border:1px solid var(--line);background:#fff;border-radius:16px;padding:12px;margin:6px 0}
  .dmbig > b{display:block;font-size:1.05rem;letter-spacing:-.03em;margin-bottom:5px}
  .dmbig p{margin:0 0 7px;font-size:.8rem;line-height:1.4;color:var(--muted)}
  .dmbig p b{color:var(--ink)}
  .dmdraft{display:grid;grid-template-columns:1fr 1fr;gap:6px}
  .dmwcard{border:1.5px solid #c9a94e;background:#fdf8ee;border-radius:12px;padding:8px;text-align:left;display:flex;flex-direction:column;gap:4px;color:var(--ink);min-height:96px}
  .dmwcard.ok{box-shadow:0 0 0 2px rgba(201,169,78,.5)}
  .dmwcard b{font-size:.76rem;letter-spacing:-.02em}
  .dmwcard small{font-size:.62rem;line-height:1.3;color:var(--muted)}
  .dmdraftown{display:grid;gap:5px;margin-top:9px;font-size:.66rem}
  .dmdraftown > div{display:flex;gap:4px;flex-wrap:wrap;align-items:center}

  .dmopts{display:flex;gap:7px;flex-wrap:wrap;justify-content:center;margin-top:9px}
  .gmend .box.dmbox{max-width:420px;text-align:left;max-height:82vh;overflow:auto}
  .gmend .box.dmbox h3{text-align:center}
  .gmend .box.dmbox p{font-size:.82rem;line-height:1.45;text-align:left}
  .gmend .box.dmbox ul{margin:6px 0;padding-left:18px;font-size:.82rem;line-height:1.5;text-align:left}
  .gmend .box.dmbox .row{justify-content:center}
  .dmhelp{border-top:1px solid var(--line);padding:6px 0}
  .dmhelp > summary{font-weight:850;font-size:.84rem;cursor:pointer;list-style:none;text-align:left}
  .dmhelp > summary::-webkit-details-marker{display:none}
  .dmhelp > summary::before{content:"▸ ";color:var(--muted)}
  .dmhelp[open] > summary::before{content:"▾ "}
  .dmhelp > div{font-size:.8rem;line-height:1.45;color:var(--muted);text-align:left}
  .dmhelp > div b{color:var(--ink)}

  /* burbuja del tutorial */
  .dmtut{position:fixed;left:10px;right:10px;bottom:10px;z-index:30;background:#20242a;color:#fff;border-radius:18px;padding:13px 15px;box-shadow:0 14px 40px rgba(0,0,0,.3)}
  .dmtut > b{display:block;font-size:.93rem;margin-bottom:4px}
  .dmtut p{margin:0;font-size:.84rem;line-height:1.45;opacity:.93}
  .dmtut p b{display:inline;font-size:inherit;margin:0}
  .dmtut .row{display:flex;gap:8px;justify-content:flex-end;margin-top:9px}
  .dmtut button{border:0;border-radius:999px;padding:8px 14px;font-weight:850;font-size:.82rem;background:#fff;color:#20242a}
  .dmtut button.ghost{background:rgba(255,255,255,.16);color:#fff}
  `;
  (() => { if (document.getElementById("dmCSS")) return; const s = document.createElement("style"); s.id = "dmCSS"; s.textContent = CSS; document.head.appendChild(s); })();

  /* ==================================================================
     Registro
     ================================================================== */
  J.register({
    id: "maravillas", name: "Duelo de Maravillas", emoji: "🏛️", kind: "turnos", online: true,
    desc: "Tres edades, cartas que se encadenan y tres formas de ganar. El más grande de todos: 30–40 minutos.",
    onlineNote: "Casi todo es público, así que vale igual con un móvil pasándoselo o con dos móviles. Lo único oculto son las cartas boca abajo de la pirámide.",
    start(api) {
      api.ended = false;
      if (api.mode === "online") {
        const ex = api.readState();
        const usable = ex && ex.st && !ex.st.over && Date.now() - (ex.at || 0) < 24 * 3600e3;
        if (usable) api.st = ex.st;
        else {
          // partida nueva: hay que PISAR lo que hubiera guardado, aunque exista.
          // Si no, la partida terminada vuelve por sincronización y se repite el final.
          api.st = newGame();
          api.pushState(api.st);
        }
      } else api.st = newGame();
      api.paint = () => paint(api);
      api.paint();
    },
    onData(api) {
      if (modalOpen || api.ended) return;            // diálogo abierto o partida ya cerrada
      const ex = api.readState();
      if (!ex || !ex.st) return;
      if (ex.st.over && !api.st.over) return;        // resto de una partida vieja: ignorar
      if (JSON.stringify(ex.st) === JSON.stringify(api.st)) return;
      api.st = ex.st;
      paint(api);
    },
    destroy() { modalOpen = 0; }
  });

  window.MARAVILLAS = {
    newGame, paint, CARD, LISTA, LIBRE, WON, MAR, TOK, FICHAS, HUECOS, ANCHO,
    RES, RINFO, SCI, TIPO, plan, produccion, precios, marcador, avanza, bonif,
    accesible, destapar, montarEdad, jugadorVacio, construirHuecos, gratisPorCadena,
    simbolos, distintos, cuenta, ask, info, shuffle
  };
})();
