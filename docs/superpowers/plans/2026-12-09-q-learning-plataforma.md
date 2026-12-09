# Plataforma de evaluación de Q-learning — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Web estática (GitHub Pages) con dos pestañas, "Entrenamiento" (un paso manual completo de Q-learning ε-greedy con validación de cada decisión) y "Explotación" (recorrer el laberinto con una tabla Q* siguiendo el máximo Q).

**Architecture:** Lógica pura en `src/domain/` (laberinto, Q-learning, reglas de arrastre), totalmente testeada con Vitest. Cada pantalla tiene un reducer puro (`*Machine.ts`) que concentra las reglas y el feedback; los componentes React solo renderizan y despachan eventos. El arrastre usa dnd-kit; las animaciones, Motion.

**Tech Stack:** Node 24, Vite 6, React 19, TypeScript 5 (strict), `motion` (Motion for React), `@dnd-kit/core`, `d3-scale` + `d3-shape` (solo matemática de la curva), Vitest + @testing-library/react + jsdom, Playwright (solo verificación visual final), GitHub Actions → GitHub Pages.

**Spec:** [docs/superpowers/specs/2026-12-09-q-learning-plataforma-design.md](../specs/2026-12-09-q-learning-plataforma-design.md)

## Global Constraints

- Interfaz en español rioplatense. Números mostrados con 2 decimales y coma decimal (`0,42`). El campo de ε acepta coma o punto.
- Pantalla mínima 1366×768 al 100 %: tabla Q y columna derecha completas **sin scroll**; MDP colapsable (colapsado = una línea `MDP = ⟨S, A, P, R, γ⟩`); el modal de ε también entra entero.
- Laberinto: `['...#E', '.#...', '.#I#.', '...#.', '#....']` → 19 estados S1…S19 en orden de lectura; salida = S4 (bandera 🏁); inicio = S10 (centro).
- Recompensas: −1 por paso, −5 por chocar (se queda), +10 al llegar a la salida. α = 0,1; γ = 0,9.
- ε(n) = 0,999ⁿ; experiencia inicial 693; tolerancia de aceptación ±0,01; eje x por defecto 0–5000.
- Dados: tirada = `Math.floor(rand*100)/100`; explorar si tirada < round2(ε(n)), si no explotar.
- Tabla de entrenamiento: aleatoria en [−2,00 ; 1,00], 2 decimales, sin empates en el máximo de cada fila, fila de salida en 0; se regenera con "Reiniciar".
- Ningún texto relaciona ε con la experiencia, salvo el mensaje de error de ε. El marcador de la curva muestra solo ε. Explotación nunca sugiere la acción correcta.
- Sin registro de resultados ni contador de aciertos/errores.
- Validación de arrastre **por origen**, nunca por valor.
- Textos fijos (copiar exacto):
  - `MSG.epsilonWrong` = "El épsilon debe corresponder al número de experiencia actual."
  - `MSG.ok` = "¡Correcto!"
  - `MSG.exploitWrong(name)` = `Al explotar se elige la acción de mayor Q en la fila de ${name}.`
  - `MSG.slotWrong` = "Ese valor no va ahí."
  - `MSG.cellWrong` = "Esa no es la celda que corresponde."
  - `MSG.exitReached` = "¡Llegó a la salida! El robot vuelve al inicio."
  - `MSG.dragValues` = "Arrastrá los valores para calcular"
  - `MSG.dragNewQ` = "Arrastralo a la celda que corresponde"
  - dados: `${fmt(roll)} < ε = ${fmt(eps)} → Se explora` / `${fmt(roll)} ≥ ε = ${fmt(eps)} → Se explota`
- Commits terminan con `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Choque (s′ = s):** max Q(s′,a′) sale de la misma fila s, el Q nuevo va a (s,a), y el robot se queda. → test en Task 5.
2. **s′ = salida:** cualquier celda de la fila S4 vale para max (todas 0); al escribir Q nuevo el robot vuelve a S10 y la experiencia sube. → test en Task 5.
3. **Celda distinta con el mismo valor** arrastrada a Q(s,a) o max → rechazada. → test en Task 4.
4. **Empates que aparecen tras actualizar** la tabla: al explotar se acepta cualquier máximo. → test en Task 5.
5. **Entrada de ε** "0,5", "0.5", vacía o "abc": coma/punto se aceptan, vacía/inválida deshabilita Confirmar. → test en Task 3 (`parseDecimal`).

---

## File Structure

```
index.html, vite.config.ts, tsconfig.json, package.json
.github/workflows/deploy.yml
src/main.tsx, src/App.tsx, src/styles.css         — shell, pestañas, Reiniciar, tokens de color
src/domain/maze.ts            — layout, estados, step()
src/domain/qlearning.ts       — ε, qUpdate, argmax, tabla aleatoria, Q*, dados, formato
src/domain/dragRules.ts       — fuentes arrastrables, huecos, validación por origen
src/domain/messages.ts        — MSG (textos fijos)
src/ui/QTable.tsx             — tabla Q compartida (resaltados, columnas clickeables, celdas draggable/droppable)
src/ui/MazeView.tsx           — laberinto (mini y grande), robot animado
src/ui/Feedback.tsx           — carteles acierto/error/info (amarillo)
src/training/trainingMachine.ts  — reducer de Entrenamiento
src/training/TrainingScreen.tsx  — layout + DndContext
src/training/MdpTuple.tsx, RobotPanel.tsx, Equation.tsx
src/training/EpsilonModal.tsx, EpsilonChart.tsx, Dice.tsx
src/exploitation/exploitMachine.ts, ExploitationScreen.tsx
tests/*.test.ts(x)            — un archivo por módulo
```

---

### Task 1: Scaffold, Pages deploy y repo

**Files:** Create `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `.github/workflows/deploy.yml`, `.gitignore`, `tests/smoke.test.tsx`

**Interfaces:** Produces `App` con pestañas "Entrenamiento"/"Explotación" (placeholders) y botón "Reiniciar" que incrementa una `resetKey: number` pasada como `key` a la pantalla activa.

- [ ] **Step 1:** `git init`, scaffold Vite React-TS en la raíz (sin borrar `CLAUDE.md`, `docs/`, `.claude/`). Instalar `motion @dnd-kit/core d3-scale d3-shape` y dev `vitest @testing-library/react @testing-library/jest-dom jsdom @types/d3-scale @types/d3-shape`. Scripts: `dev`, `build` (`tsc -b && vite build`), `test` (`vitest run`), `preview`.
- [ ] **Step 2:** `vite.config.ts`: `base: './'`, `test: { environment: 'jsdom', setupFiles: ['tests/setup.ts'] }`.
- [ ] **Step 3: Smoke test** `tests/smoke.test.tsx`: renderiza `<App/>`, espera botones con texto "Entrenamiento", "Explotación", "Reiniciar"; click en "Explotación" lo marca `aria-selected="true"`.
- [ ] **Step 4:** Implementar `App` mínimo. Run `npm test` → PASS; `npm run build` → OK.
- [ ] **Step 5:** `deploy.yml`: on push a `main`, `actions/setup-node@v4` (node 24), `npm ci`, `npm test`, `npm run build`, `actions/upload-pages-artifact@v3` (`dist`), `actions/deploy-pages@v4`; permisos `pages: write`, `id-token: write`.
- [ ] **Step 6: Commit** `chore: scaffold Vite React TS + Pages workflow`.

### Task 2: Laberinto y dinámica (MDP)

**Files:** Create `src/domain/maze.ts`; Test `tests/maze.test.ts`

**Interfaces — Produces:**
```ts
export type Action = 'up' | 'down' | 'left' | 'right';
export const ACTIONS: Action[];                 // ['up','down','left','right'] = orden de columnas
export const ACTION_ARROW: Record<Action,string>; // ↑ ↓ ← →
export const ACTION_LABEL: Record<Action,string>; // 'Arriba','Abajo','Izquierda','Derecha'
export interface StateInfo { id: number; name: string; r: number; c: number }
export interface Maze { rows: number; cols: number; layout: string[]; states: StateInfo[]; startId: number; exitId: number; idAt(r:number,c:number): number | null }
export const REWARDS: { step: -1; bump: -5; exit: 10 };
export const MAZE: Maze;   // construido desde el layout de Global Constraints
export function step(m: Maze, s: number, a: Action): { next: number; reward: number; bumped: boolean; terminal: boolean };
```
`id` es índice 0-based; `name` = `S${id+1}`.

- [ ] **Step 1: Tests**
  - `MAZE.states.length === 19`; `MAZE.states[MAZE.exitId].name === 'S4'`; `MAZE.states[MAZE.startId].name === 'S10'` y `(r,c) = (2,2)`.
  - `step(MAZE, S10,'up')` → `{next: S6, reward: -1, bumped: false, terminal: false}`.
  - `step(MAZE, S10,'left')` → `{next: S10, reward: -5, bumped: true}` (pared).
  - `step(MAZE, S1,'up')` → `{next: S1, reward: -5, bumped: true}` (borde).
  - `step(MAZE, S8,'up')` → `{next: S4, reward: 10, terminal: true}`.
  (helper en el test: `id = (name) => MAZE.states.find(s=>s.name===name)!.id`)
- [ ] **Step 2:** Run `npx vitest run tests/maze.test.ts` → FAIL.
- [ ] **Step 3:** Implementar `maze.ts`.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat(domain): maze and deterministic MDP`.

### Task 3: Matemática de Q-learning y formato

**Files:** Create `src/domain/qlearning.ts`, `src/domain/messages.ts`; Test `tests/qlearning.test.ts`

**Interfaces — Consumes:** `Maze, step, ACTIONS` (Task 2). **Produces:**
```ts
export const ALPHA = 0.1, GAMMA = 0.9, INITIAL_EXPERIENCE = 693, EPS_TOLERANCE = 0.01, EPS_X_MAX = 5000;
export type QTable = number[][];                       // [stateId][actionIndex]
export function epsilon(n: number): number;            // 0.999 ** n
export function isEpsilonAccepted(chosen: number, n: number): boolean;
export function round2(x: number): number;
export function fmt(x: number): string;                // 2 decimales, coma; -0 → "0,00"
export function parseDecimal(text: string): number | null;
export function rollDice(rand: () => number): number;  // Math.floor(rand()*100)/100
export function decide(roll: number, n: number): 'explore' | 'exploit'; // roll < round2(epsilon(n))
export function maxIndices(row: number[]): number[];
export function qUpdate(p: { q: number; alpha: number; r: number; gamma: number; maxNext: number }): number; // round2
export function randomQTable(m: Maze, rand: () => number): QTable;
export function solveQStar(m: Maze, gamma: number): QTable; // value iteration hasta Δ<1e-9, sin redondear
export const MSG: {...}  // en messages.ts, textos de Global Constraints
```

- [ ] **Step 1: Tests**
  - `round2(epsilon(693)) === 0.5`; `isEpsilonAccepted(0.505, 693) === true`; `isEpsilonAccepted(0.515, 693) === false` (ε(693) ≈ 0,4999); `isEpsilonAccepted(1, 693) === false`.
  - `fmt(0.4) === '0,40'`, `fmt(-1.234) === '-1,23'`, `fmt(-0.001) === '0,00'`.
  - `parseDecimal('0,5') === 0.5`, `parseDecimal('0.5') === 0.5`, `parseDecimal('') === null`, `parseDecimal('abc') === null`.
  - `rollDice(() => 0.739) === 0.73`; `decide(0.49, 693) === 'explore'`; `decide(0.5, 693) === 'exploit'`.
  - `qUpdate({q:0.5, alpha:0.1, r:-1, gamma:0.9, maxNext:0.8}) === 0.42`.
  - `maxIndices([1,3,3,0])` → `[1,2]`.
  - `randomQTable(MAZE, seeded)`: 19×4; todos en [-2,1] con 2 decimales; fila de salida `[0,0,0,0]`; en las demás `maxIndices(row).length === 1` (usar un rand que fuerce un empate al primer intento para probar el re-sorteo).
  - `solveQStar(MAZE, 0.9)`: `Q[S8][up] ≈ 10`, `Q[S7][right] ≈ 8`, `Q[S10][up] ≈ 4.58`, `Q[S10][left] ≈ -0.878` (toBeCloseTo 3), fila S4 = 0, `maxIndices(Q[S10])` = `[up]`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implementar. **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat(domain): q-learning math, epsilon schedule, Q*`.

### Task 4: Reglas de arrastre

**Files:** Create `src/domain/dragRules.ts`; Test `tests/dragRules.test.ts`

**Interfaces — Consumes:** `Action, QTable, maxIndices, ALPHA, GAMMA`. **Produces:**
```ts
export type ParamKind = 'alpha' | 'gamma' | 'reward' | 'experience' | 'state' | 'nextState' | 'action';
export type DragSource =
  | { kind: 'cell'; s: number; a: Action }
  | { kind: 'rowHeader'; s: number }
  | { kind: 'colHeader'; a: Action }
  | { kind: 'param'; param: ParamKind }
  | { kind: 'newQ' };
export type Slot = 'q' | 'alpha' | 'reward' | 'gamma' | 'maxNext';
export const SLOTS: Slot[];
export interface StepCtx { q: QTable; s: number; a: Action; sNext: number; reward: number }
export function isSlotDropValid(slot: Slot, src: DragSource, ctx: StepCtx): boolean;
export function slotValue(slot: Slot, src: DragSource, ctx: StepCtx): number; // solo se llama si es válido
export function isNewQTargetValid(target: { s: number; a: Action }, ctx: StepCtx): boolean;
export function dragId(src: DragSource): string;   // id único y estable para dnd-kit
export function parseDragId(id: string): DragSource;
```

- [ ] **Step 1: Tests** (ctx con una tabla fija donde la celda (s,a) = 0.3 y otra celda (s2,a2) también = 0.3; fila sNext = `[0.1, 0.9, 0.9, -1]`)
  - `q`: acepta `cell(s,a)`; rechaza `cell(s2,a2)` aunque valga lo mismo; rechaza `rowHeader(s)` y `colHeader(a)`.
  - `alpha` ← `param alpha` sí; `param gamma` no. `gamma` ← `param gamma`. `reward` ← `param reward`; `param experience` no.
  - `maxNext`: acepta `cell(sNext, down)` y `cell(sNext, left)` (empate); rechaza `cell(sNext, up)`, y rechaza la celda con 0.9 de otra fila.
  - `slotValue('alpha', …) === 0.1`, `slotValue('maxNext', cell(sNext,down), ctx) === 0.9`.
  - `isNewQTargetValid({s,a})` true; `{s, otherA}` false; `{sNext, a}` false.
  - `parseDragId(dragId(x))` deep-equals `x` para cada tipo.
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5: Commit** `feat(domain): origin-based drag validation`.

### Task 5: Máquina de Entrenamiento

**Files:** Create `src/training/trainingMachine.ts`; Test `tests/trainingMachine.test.ts`

**Interfaces — Consumes:** Tasks 2–4. **Produces:**
```ts
export type Phase = 'idle' | 'epsilon' | 'dice' | 'chooseAction' | 'readyToAct' | 'acting' | 'equation' | 'placeNewQ';
export interface Feedback { id: number; kind: 'success' | 'error' | 'info'; text: string }
export interface TrainingState {
  q: QTable; s: number; experience: number; phase: Phase;
  roll?: number; mode?: 'explore' | 'exploit'; a?: Action; sNext?: number; reward?: number; bumped?: boolean;
  slots: Partial<Record<Slot, number>>; newQ?: number; feedback?: Feedback;
}
export type TrainingEvent =
  | { type: 'openChooser' } | { type: 'confirmEpsilon'; value: number } | { type: 'rolled'; roll: number }
  | { type: 'chooseAction'; a: Action } | { type: 'act' } | { type: 'actDone' }
  | { type: 'dropSlot'; slot: Slot; src: DragSource } | { type: 'dropNewQ'; s: number; a: Action }
  | { type: 'advanceDone' };
export function initTraining(q: QTable): TrainingState;  // s=startId, experience=693, phase 'idle'
export function trainingReducer(st: TrainingState, ev: TrainingEvent): TrainingState;
```
Reglas: `confirmEpsilon` incorrecto → feedback error `MSG.epsilonWrong`, sigue en `'epsilon'`; correcto → `'dice'` + success. `rolled` → guarda roll y mode, feedback info (texto de dados), fase `'chooseAction'`. `chooseAction` en exploit no máximo → error `MSG.exploitWrong(name)`, sigue; válido → `'readyToAct'`. `act` → `'acting'` (calcula sNext/reward/bumped con `step`). `actDone` → `'equation'` + info `MSG.dragValues`. `dropSlot` inválido → error `MSG.slotWrong`; válido → llena slot + success; con 5 slots → `newQ = qUpdate(...)`, fase `'placeNewQ'`, info `MSG.dragNewQ`. `dropNewQ` inválido → error `MSG.cellWrong`; válido → escribe `q[s][a]`, success, `experience+1`, fase sigue `'placeNewQ'` hasta `advanceDone` (lo despacha la UI tras animar el robot) → `s = terminal ? startId : sNext` (con info `MSG.exitReached` si terminal), limpia campos, `'idle'`. Cada feedback nuevo incrementa `id`. Eventos fuera de fase → estado sin cambios.

- [ ] **Step 1: Tests**
  - Flujo feliz completo desde S10: ε 0.5 → roll 0.9 (exploit) → acción = máximo → act → actDone → 5 drops válidos → `newQ` = `qUpdate` esperado → dropNewQ(s,a) → `q[s][a] === newQ`, `experience === 694` → advanceDone → `s === sNext`, `phase === 'idle'`.
  - `confirmEpsilon(0.9)` → feedback error con `MSG.epsilonWrong`, fase `'epsilon'`.
  - Exploit eligiendo no-máximo → error con "fila de S10"; explore acepta cualquiera.
  - **Choque:** desde S10 con `left` → `sNext === S10`, `reward === -5`; `maxNext` válido es el máximo de la fila S10 **previo** a la actualización; tras advance `s === S10`.
  - **Salida:** estado S8, acción `up` → `sNext === S4`; `maxNext` acepta cualquier celda de S4; advanceDone → `s === S10`, feedback info `MSG.exitReached`.
  - **Empate tras actualizar:** tabla con fila s `[0.5, 0.5, -1, -1]` en exploit → `chooseAction` up y down ambos aceptados.
  - `dropSlot('q', cell de otra fila con igual valor)` → error `MSG.slotWrong`, slot vacío.
  - Evento fuera de fase (`act` en `'idle'`) → mismo objeto de estado.
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5: Commit** `feat(training): pure state machine for one Q-learning step`.

### Task 6: UI compartida — tokens, QTable, MazeView, Feedback

**Files:** Create `src/ui/QTable.tsx`, `src/ui/MazeView.tsx`, `src/ui/Feedback.tsx`; Modify `src/styles.css`; Test `tests/ui.test.tsx`

**Interfaces — Produces:**
```ts
// styles.css: --role-state, --role-action, --role-next, --role-reward, --role-param, --ok, --err, --info(amarillo)
export function QTable(p: {
  q: QTable; currentRow?: number; nextRow?: number; actionCol?: Action; pulseCell?: { s: number; a: Action };
  columnsClickable?: boolean; onColumnClick?: (a: Action) => void;
  draggable?: boolean;           // celdas y cabeceras usan useDraggable con dragId(...)
  cellsDroppable?: boolean;      // celdas usan useDroppable con id `cell:${s}:${a}`
  missFlash?: { s: number; key: number };   // efecto rojo (Explotación)
}): JSX.Element;
export function MazeView(p: { maze: Maze; robot: number; highlight?: number; size: 'mini' | 'large'; showNames?: boolean; bumpKey?: number }): JSX.Element;
export function FeedbackLayer(p: { feedback?: Feedback }): JSX.Element; // tilde verde / cruz roja / cartel amarillo, auto-cierre 1.8s (info 2.5s), click cierra
```
QTable: CSS grid cuya altura = altura disponible del contenedor (`height: 100%`, filas `1fr`, `font-size` con `clamp` en función de `vh`) → nunca scroll. La fila de salida muestra 🏁. Fila s y s′ con su color; si son iguales, borde `--role-next` + relleno `--role-state`. Hover de columna (cuando `columnsClickable`) pinta toda la columna con `--role-action`; click en cabecera o en cualquier celda llama `onColumnClick`. `pulseCell` late con Motion (scale 1→1.08 + glow, loop). Nada en QTable indica cuál es el máximo.

- [ ] **Step 1: Tests**: QTable renderiza 19 filas + cabecera con ↑↓←→; con `columnsClickable` un click en una celda de la columna `left` llama `onColumnClick('left')`; la fila `currentRow` tiene `data-role="state"`; S4 muestra 🏁. MazeView `mini` con `showNames` muestra "S10". FeedbackLayer error muestra `role="alert"` con el texto.
- [ ] **Step 2–4:** FAIL → implementar → PASS (Motion animaciones con `useReducedMotion` respetado).
- [ ] **Step 5: Commit** `feat(ui): shared Q table, maze view and feedback`.

### Task 7: Pantalla Explotación

**Files:** Create `src/exploitation/exploitMachine.ts`, `src/exploitation/ExploitationScreen.tsx`; Modify `src/App.tsx`; Test `tests/exploit.test.ts`

**Interfaces — Produces:**
```ts
export interface ExploitState { q: QTable; s: number; missKey: number; lastMiss?: number; arrivedKey: number }
export function initExploit(q: QTable, rand: () => number): ExploitState; // s aleatorio ≠ exitId
export function exploitReducer(st: ExploitState, ev: { type: 'choose'; a: Action } | { type: 'respawn'; rand: () => number }): ExploitState;
```
`choose`: si `a` ∉ `maxIndices(q[s])` → `missKey+1`, `lastMiss = s`; **siempre** mueve con `step`. Si llega a la salida → `arrivedKey+1` (la UI festeja y despacha `respawn` a los ~1.5s).

Layout: tabla Q* (fmt 2 decimales) a la izquierda a toda altura; `MazeView size="large"` a la derecha. Sin texto de ayuda que sugiera acciones.

- [ ] **Step 1: Tests**: `initExploit` con varios rand nunca da S4; `choose(up)` en S10 → s=S6, `missKey` igual; `choose(left)` en S10 → s=S10, `missKey+1`; `choose(up)` en S8 → s=S4, `arrivedKey+1`.
- [ ] **Step 2–4:** FAIL → implementar → PASS. Montar la pantalla en la pestaña Explotación (`q = solveQStar(MAZE, GAMMA)` memorizado).
- [ ] **Step 5: Commit** `feat(exploitation): trained-table navigation with miss flash`.

### Task 8: Pantalla Entrenamiento — layout, MDP, panel del robot, elección de acción

**Files:** Create `src/training/TrainingScreen.tsx`, `src/training/MdpTuple.tsx`, `src/training/RobotPanel.tsx`; Modify `src/App.tsx`; Test `tests/trainingScreen.test.tsx`

**Interfaces — Consumes:** `trainingReducer`, `QTable`, `MazeView`, `FeedbackLayer`. **Produces:** `TrainingScreen` (estado con `useReducer(trainingReducer, randomQTable(MAZE, Math.random), initTraining)`), y un slot para `EpsilonModal` (Task 9) y `Equation` (Task 11).

- MdpTuple: colapsado por defecto si `innerHeight < 900`; contenido según spec §5.2 (S, A, P determinista, R con −1/−5/+10, γ = 0,9).
- RobotPanel: robot + `MazeView mini showNames`, fichas "Estado actual: S_i" (color estado), "Acción: →" (cuando hay), "Estado siguiente" y "Recompensa" (tras `actDone`), "α = 0,1", "γ = 0,9", "Experiencia n.º 693". Botones: "Elegir acción" (fase idle), "Realizar experiencia" (readyToAct).
- En `chooseAction`, `QTable columnsClickable onColumnClick → chooseAction`.

- [ ] **Step 1: Tests**: inicial muestra "S10", "Experiencia n.º 693", "α = 0,1", "γ = 0,9"; botón "Elegir acción" abre un `role="dialog"`; con el reducer forzado a `chooseAction` (dispatch vía estado inicial inyectable: `TrainingScreen` acepta prop opcional `initialState?: TrainingState` solo para tests), click en columna dispara la flecha junto al robot.
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5: Commit** `feat(training): layout, MDP tuple, robot panel, action choice`.

### Task 9: Modal de ε con curva, zoom y dados

**Files:** Create `src/training/EpsilonModal.tsx`, `src/training/EpsilonChart.tsx`, `src/training/Dice.tsx`; Test `tests/epsilonModal.test.tsx`

**Interfaces — Produces:**
```ts
export function EpsilonChart(p: { selected: number | null; onSelect: (eps: number) => void }): JSX.Element;
export function EpsilonModal(p: { phase: Phase; onConfirm: (eps: number) => void; onRolled: (roll: number) => void; roll?: number; n: number }): JSX.Element;
export function Dice(p: { onDone: (roll: number) => void }): JSX.Element; // ~1.2s, usa rollDice(Math.random)
```
- Chart SVG (d3-scale/d3-shape para la matemática, React renderiza; seguir skill `d3`). Ejes "Experiencias" y "ε", grilla fina, dominio x por defecto [0, 5000]. Click en el área: toma la x del puntero, calcula ε sobre la curva y fija el marcador; el marcador muestra **solo** `ε = fmt(..)`. Zoom: rueda (centrado en el puntero) y botones +/−/restablecer; el dominio x y los ticks se recalculan; y se ajusta al rango visible. Prohibido mostrar el valor de x en marcador o tooltip.
- Campo "ε" (texto, `parseDecimal`); click en curva lo completa; Confirmar deshabilitado si `null`. Título "Elegir épsilon". **`n` no se muestra en el modal** (solo se usa en `Dice`/validación vía reducer).
- Tras acierto (fase `dice`): `Dice` anima y llama `onRolled`; el cartel amarillo sale del reducer; el modal se cierra al pasar a `chooseAction`.
- Debe entrar en 1366×768 (modal ≤ 720px de alto).

- [ ] **Step 1: Tests**: en el modal no aparece el texto "693" ni "experiencia" (case-insensitive) salvo el rótulo de eje "Experiencias"; escribir "0,5" habilita Confirmar y llama `onConfirm(0.5)`; vacío lo deshabilita.
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5: Commit** `feat(training): epsilon chooser with zoomable curve and dice`.

### Task 10: Animación de la experiencia

**Files:** Modify `src/training/RobotPanel.tsx`, `src/ui/MazeView.tsx`

- Fase `acting`: la mini-mapa se agranda en overlay (Motion `layoutId`), el robot se desplaza a s′ (o avanza medio casillero y rebota si `bumped`), ~1.2s, luego despacha `actDone` y el overlay vuelve.
- Tras `actDone`: aparecen "Estado siguiente" y "Recompensa" con entrada escalonada; fila s′ coloreada; `pulseCell = {s, a}` hasta que se escribe el Q nuevo.
- Tras `dropNewQ` válido: la celda hace flash de actualización; el robot se mueve en la mini a s′ (o a S10 si salida) y luego `advanceDone`.
- Ecuación y su cartel `MSG.dragValues` pulsan en fase `equation` (Task 11 consume `phase`).

- [ ] **Step 1:** Implementar; respetar `prefers-reduced-motion` (sin desplazamiento, solo cambio de estado inmediato y `actDone` a los 200 ms).
- [ ] **Step 2:** `npm test` → PASS (no regresiones). Verificación manual en `npm run dev`.
- [ ] **Step 3: Commit** `feat(training): experience animation and attention cues`.

### Task 11: Ecuación con arrastrar y soltar

**Files:** Create `src/training/Equation.tsx`; Modify `src/training/TrainingScreen.tsx`, `src/training/RobotPanel.tsx`; Test `tests/equation.test.tsx`

**Interfaces — Consumes:** `DragSource`, `dragId`, `parseDragId`, `Slot`, eventos `dropSlot`/`dropNewQ`.
- `TrainingScreen` envuelve todo en `DndContext` (PointerSensor con `activationConstraint: {distance: 4}` + TouchSensor) y `DragOverlay` que muestra el valor/etiqueta arrastrada. `onDragEnd`: si `over.id` empieza con `slot:` → `dropSlot`; si empieza con `cell:` y el activo es `newQ` → `dropNewQ`; si es `cell:` con otro activo, o no hay `over` → nada.
- Arrastrables desde la fase `equation`: todas las celdas, cabeceras de fila y columna, fichas α, γ, Recompensa, Estado actual, Estado siguiente, Acción, Experiencia. En `placeNewQ` solo la ficha "Q nuevo = x,xx".
- Ecuación renderizada como en la imagen: `Q(s,a) ← [Q] + [α] · [ [r] + [γ] · [max] − [Q] ]`; el hueco `q` se dibuja en las dos posiciones y ambas son droppable (`slot:q`). Hueco lleno muestra el número con el color de su rol.
- Con 5 llenos: resultado `= fmt(newQ)` y ficha arrastrable + cartel `MSG.dragNewQ`.

- [ ] **Step 1: Tests** (lógica de `onDragEnd` extraída a `export function routeDrop(activeId: string, overId: string | null): TrainingEvent | null`):
  - `routeDrop(dragId(cell), 'slot:alpha')` → `{type:'dropSlot', slot:'alpha', src: cell}`.
  - `routeDrop(dragId({kind:'newQ'}), 'cell:3:up')` → `{type:'dropNewQ', s:3, a:'up'}`.
  - `routeDrop(dragId(cell), 'cell:3:up')` → `null`; `routeDrop(x, null)` → `null`.
  - Render en fase `equation`: existen 2 elementos con `data-slot="q"`.
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5: Commit** `feat(training): drag-and-drop update equation`.

### Task 12: Verificación visual a 1366×768 y pulido

**Files:** Create `scripts/shoot.mjs` (Playwright); Modify estilos según hallazgos.

- [ ] **Step 1:** `npm run build && npx vite preview --port 4173`; `scripts/shoot.mjs` abre `http://localhost:4173` en viewport 1366×768 y 1920×1080, captura: Entrenamiento inicial, modal de ε, fase ecuación (usando el flujo real con clicks), Explotación. Afirma `document.documentElement.scrollHeight <= innerHeight` y que la tabla no tiene `scrollHeight > clientHeight`.
- [ ] **Step 2:** Revisar capturas (skill `impeccable` para el pulido visual; `roast-my-chart` sobre la curva de ε). Corregir lo que desborde o se lea mal.
- [ ] **Step 3:** `npm test` y `npm run build` → PASS.
- [ ] **Step 4: Commit** `chore: viewport verification and polish`.
