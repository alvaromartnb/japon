# Cómo se escribe un juego para esta app

Lee además `juegos.js` (el motor) y `juegos-gemas.js` + `juegos-gemas-tutorial.js`
(la referencia a imitar). Todo el texto visible al usuario va **en español**.

## Contexto

App PWA de un solo HTML (`index.html`) + ficheros `juegos*.js`. Dos jugadores reales:
**Álvaro** (`P.A`, rojo `#a81f2b`) y **Violeta** (`P.V`, azul `#355d82`). Juegan en un
viaje por Japón, en el móvil, a veces sin datos.

## Estructura de un fichero de juego

```js
(() => {
  const J = window.JUEGOS;
  if (!J) return;
  const P = J.P;
  const esc = window.JP.esc;

  // ... constantes, lógica pura, pintado ...

  // CSS propio, una sola vez, con prefijo de id único:
  (() => { if (document.getElementById("xxCSS")) return;
    const s = document.createElement("style"); s.id = "xxCSS"; s.textContent = CSS;
    document.head.appendChild(s); })();

  J.register({
    id: "xxx", name: "Nombre en español", emoji: "🏛️",
    kind: "turnos", online: true,
    desc: "Una frase. Qué es y cuánto dura.",
    onlineNote: "Cómo funciona con dos móviles.",
    start(api) { ... },
    onData(api) { ... },     // solo si online
    destroy(api) { ... }     // opcional, limpiar timers/burbujas
  });

  window.XXX = { newGame, paint, ...internos que necesite el tutorial };
})();
```

## El objeto `api` que recibe `start`

| | |
|---|---|
| `api.host` | el `<div class="gmturn">` donde pintas. **`paint()` lo reescribe entero.** |
| `api.o` | el overlay `.gmover` completo |
| `api.mode` | `"local"` (un móvil) u `"online"` (dos móviles) |
| `api.me` | `"A"` o `"V"`: quién es el que mira este móvil |
| `api.P`, `api.esc` | jugadores y escape de HTML |
| `api.finish(winner, detail)` | termina: `"A"`, `"V"` o `"-"` para empate. Apunta el resultado en el torneo. |
| `api.setScore(a, v)` | marcador de la barra superior |
| `api.pushState(st)` | guarda el estado para el otro móvil (modo online) |
| `api.readState()` | lee `{g, at, st}` o `undefined` |
| `api.clearState()` | borra el estado guardado |
| `api.passScreen(jug, onReady, nota)` | pantalla "pásale el móvil a X" (modo local) |

## Reglas duras (son bugs que ya costaron caro, no los repitas)

1. **Partida nueva pisa la guardada.** En `start`, modo online: si el estado guardado
   existe pero está terminado o es de hace más de 24 h, crea uno nuevo **y haz
   `pushState` inmediatamente**. Si no, la partida terminada vuelve por sincronización
   y se registra la victoria una y otra vez.
2. **Guarda `api.ended`.** Al terminar: `if (api.ended) return; api.ended = true;`
   y en online `api.clearState()` antes de `api.finish(...)`.
3. **`onData` ignora estados viejos**: si llega uno con `over` y el tuyo no lo tiene, no
   lo apliques. Y si el JSON es idéntico al actual, no repintes.
4. **Los diálogos NO van en `api.host`.** `paint()` lo vacía y te quedas con una promesa
   colgada y el juego congelado. Móntalos sobre `document.querySelector(".gmover")` y
   lleva un contador `modalOpen` que bloquee los repintados de `onData` mientras haya uno.
5. **Nada de `localStorage`** para el estado de partida: usa `pushState`/`readState`.
6. Cuidado con CSS global: si pones `b { display:block }` rompes las negritas de otros.
   Prefija siempre tus selectores.

## Móvil

Diseña para **390×844**. Botones de 44 px mínimo, nada de scroll horizontal, nada de
hover. Clases ya disponibles del motor: `.gmturn .gmboard .gmcell .gmcard .gmnote
.gmmsg .gmopts .gmopt .gmside .gmzone .gmtag`, y los botones `.btn`, `.btn.red`,
`.btn.soft`, `.btn.big`, `.btn.small`. Mira `injectCSS()` en `juegos.js`.

## El tutorial

Fichero aparte, `juegos-<x>-tutorial.js`, que registra **otro juego**:

```js
J.register({
  id: "xxx-tutorial", name: "<Nombre> · tutorial", emoji: "🏛️", kind: "turnos",
  desc: "Aprende a jugar en cinco minutos, haciendo las jugadas tú mismo.",
  start(api) { ... }, destroy() { ... }
});
```

Cómo es el de gemas, y cómo deben ser estos:

- **Partida real con tablero fijo**, no diapositivas. El usuario hace las jugadas.
- Pasos encadenados; cada uno con una burbuja de texto abajo que explica qué hacer y
  **por qué**, y que espera a que el usuario haga esa jugada concreta.
- Reutiliza el `paint` del juego real a través de `window.XXX`, no lo dupliques.
- La burbuja se monta sobre `.gmover` y se limpia en `destroy`.
- 8–10 pasos. Que al acabar sepan jugar de verdad, no que hayan leído las reglas.

## Nombres

El juego original se renombra (no usamos marcas registradas ni ilustraciones), pero
**los términos internos se mantienen**: cartas, recursos, acciones y símbolos se llaman
como en el original traducido al español. El usuario fue explícito: no cambies las
reglas ni los nombres de las cosas.

## No toques

`index.html`, `sw.js` ni ningún otro `juegos*.js`. Solo tus dos ficheros nuevos.
De enlazarlos se encarga otro.

## Antes de dar nada por bueno

`node --check fichero.js`, y repasa la lista de reglas duras de arriba una por una.
