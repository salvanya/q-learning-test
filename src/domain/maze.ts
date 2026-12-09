export type Action = 'up' | 'down' | 'left' | 'right';

/** Column order of every Q table. */
export const ACTIONS: Action[] = ['up', 'down', 'left', 'right'];

export const ACTION_ARROW: Record<Action, string> = { up: '↑', down: '↓', left: '←', right: '→' };
export const ACTION_LABEL: Record<Action, string> = {
  up: 'Arriba',
  down: 'Abajo',
  left: 'Izquierda',
  right: 'Derecha',
};

export const DELTA: Record<Action, [number, number]> = {
  up: [-1, 0],
  down: [1, 0],
  left: [0, -1],
  right: [0, 1],
};

export interface StateInfo {
  id: number;
  name: string;
  r: number;
  c: number;
}

export interface Maze {
  rows: number;
  cols: number;
  /** ASCII plan: cells at odd/odd positions, walls (`|`, `-`) or openings (`.`, ` `) between them. */
  plan: string[];
  states: StateInfo[];
  startId: number;
  exitId: number;
  /** Side of the exit cell whose outer wall is open. */
  exitOpening: Action;
  idAt(r: number, c: number): number | null;
  /** True when the side `a` of cell (r, c) has no wall (borders included). */
  wallOpen(r: number, c: number, a: Action): boolean;
}

export const REWARDS = { step: -1, bump: -5, exit: 10 } as const;

/**
 * 5×5 maze, walls between cells. `I` start (centre), `E` exit; the outer wall is open only
 * in front of the exit. Shortest path from the start: 6 steps, unique.
 */
export const MAZE_PLAN = [
  '+-+-+-+-+ +',
  '|.....|..E|',
  '+-+.+-+.+.+',
  '|...|.|.|.|',
  '+.+-+.+-+.+',
  '|.|..I|...|',
  '+.+.+.+.+-+',
  '|...|.....|',
  '+.+-+.+-+.+',
  '|.|.....|.|',
  '+-+-+-+-+-+',
];

const isWallChar = (ch: string) => ch === '|' || ch === '-';

export function buildMaze(plan: string[]): Maze {
  const rows = (plan.length - 1) / 2;
  const cols = (plan[0].length - 1) / 2;
  const states: StateInfo[] = [];
  let startId = -1;
  let exitId = -1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const id = states.length;
      states.push({ id, name: `S${id + 1}`, r, c });
      const ch = plan[2 * r + 1][2 * c + 1];
      if (ch === 'I') startId = id;
      if (ch === 'E') exitId = id;
    }
  }
  if (startId < 0 || exitId < 0) throw new Error('Maze plan needs I and E');
  const wallOpen = (r: number, c: number, a: Action) => {
    const [dr, dc] = DELTA[a];
    return !isWallChar(plan[2 * r + 1 + dr][2 * c + 1 + dc]);
  };
  const exit = states[exitId];
  const exitOpening = ACTIONS.find((a) => {
    const [dr, dc] = DELTA[a];
    const outside = exit.r + dr < 0 || exit.r + dr >= rows || exit.c + dc < 0 || exit.c + dc >= cols;
    return outside && wallOpen(exit.r, exit.c, a);
  });
  if (!exitOpening) throw new Error('The exit needs an opening in the outer wall');
  return {
    rows,
    cols,
    plan,
    states,
    startId,
    exitId,
    exitOpening,
    idAt: (r, c) => (r >= 0 && r < rows && c >= 0 && c < cols ? r * cols + c : null),
    wallOpen,
  };
}

export const MAZE: Maze = buildMaze(MAZE_PLAN);

/** Whether the agent can move from s with a (no wall and stays inside the grid). */
export function canMove(m: Maze, s: number, a: Action): boolean {
  const { r, c } = m.states[s];
  const [dr, dc] = DELTA[a];
  return m.idAt(r + dr, c + dc) !== null && m.wallOpen(r, c, a);
}

export function step(
  m: Maze,
  s: number,
  a: Action,
): { next: number; reward: number; bumped: boolean; terminal: boolean } {
  if (!canMove(m, s, a)) return { next: s, reward: REWARDS.bump, bumped: true, terminal: false };
  const { r, c } = m.states[s];
  const [dr, dc] = DELTA[a];
  const target = m.idAt(r + dr, c + dc)!;
  if (target === m.exitId) return { next: target, reward: REWARDS.exit, bumped: false, terminal: true };
  return { next: target, reward: REWARDS.step, bumped: false, terminal: false };
}
