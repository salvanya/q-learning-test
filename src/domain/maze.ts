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

const DELTA: Record<Action, [number, number]> = {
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
  layout: string[];
  states: StateInfo[];
  startId: number;
  exitId: number;
  idAt(r: number, c: number): number | null;
}

export const REWARDS = { step: -1, bump: -5, exit: 10 } as const;

/** `#` wall, `I` start, `E` exit, `.` free. */
export const MAZE_LAYOUT = ['...#E', '.#...', '.#I#.', '...#.', '#....'];

export function buildMaze(layout: string[]): Maze {
  const rows = layout.length;
  const cols = layout[0].length;
  const states: StateInfo[] = [];
  const grid: (number | null)[][] = [];
  let startId = -1;
  let exitId = -1;
  for (let r = 0; r < rows; r++) {
    grid.push([]);
    for (let c = 0; c < cols; c++) {
      const ch = layout[r][c];
      if (ch === '#') {
        grid[r].push(null);
        continue;
      }
      const id = states.length;
      states.push({ id, name: `S${id + 1}`, r, c });
      grid[r].push(id);
      if (ch === 'I') startId = id;
      if (ch === 'E') exitId = id;
    }
  }
  if (startId < 0 || exitId < 0) throw new Error('Maze layout needs I and E');
  return {
    rows,
    cols,
    layout,
    states,
    startId,
    exitId,
    idAt: (r, c) => (r >= 0 && r < rows && c >= 0 && c < cols ? grid[r][c] : null),
  };
}

export const MAZE: Maze = buildMaze(MAZE_LAYOUT);

export function step(
  m: Maze,
  s: number,
  a: Action,
): { next: number; reward: number; bumped: boolean; terminal: boolean } {
  const { r, c } = m.states[s];
  const [dr, dc] = DELTA[a];
  const target = m.idAt(r + dr, c + dc);
  if (target === null) return { next: s, reward: REWARDS.bump, bumped: true, terminal: false };
  if (target === m.exitId) return { next: target, reward: REWARDS.exit, bumped: false, terminal: true };
  return { next: target, reward: REWARDS.step, bumped: false, terminal: false };
}
