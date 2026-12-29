/** Shapes on a 20 by 20 cell. Each one still reads at 10px, and turning it gives a new one. */
const SHAPES = [
  // Quarter disc.
  'M0 0H20A20 20 0 0 1 0 20Z',
  // Leaf: two opposite corners round.
  'M0 0H10A10 10 0 0 1 20 10V20H10A10 10 0 0 1 0 10Z',
  // Half disc against one side.
  'M0 0A10 10 0 0 1 0 20Z',
  // Disc.
  'M10 3A7 7 0 1 1 10 17A7 7 0 1 1 10 3Z',
  // Triangle.
  'M0 0H20L0 20Z',
  // Arch.
  'M0 20V10A10 10 0 0 1 20 10V20Z',
] as const;

const TONES = 6;

export interface AgentTile {
  d: string;
  /** Quarter turns, 0 to 3. */
  turn: number;
  /** 1 is the full tone, 2 the soft one. */
  ink: 1 | 2;
}

/** FNV-1a with a final mix, so ids that differ by one letter end far apart. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** The pattern that belongs to an agent's id: always the same for the same id. */
export function agentTiles(id: string): { tone: number; cells: AgentTile[] } {
  const first = hash(id);
  const flip = first & 1;
  let previous = -1;
  const cells = [0, 1, 2, 3].map((i): AgentTile => {
    const h = hash(`${id}/${i}`);
    let shape = h % SHAPES.length;
    // Neighbours never repeat a shape, so the pattern stays lively.
    if (shape === previous) shape = (shape + 1) % SHAPES.length;
    previous = shape;
    // A checkerboard of the two inks keeps every pattern balanced.
    const diagonal = i === 0 || i === 3 ? 0 : 1;
    return {
      d: SHAPES[shape] ?? SHAPES[0],
      turn: (h >>> 8) & 3,
      ink: diagonal === flip ? 1 : 2,
    };
  });
  return { tone: (first >>> 4) % TONES, cells };
}
