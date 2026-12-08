export const BOARD_SIZE = 20;
export type Direction = 'up' | 'down' | 'left' | 'right';
export type Point = { x: number; y: number };
export type Status = 'ready' | 'running' | 'paused' | 'lost' | 'won';
export type Game = {
  snake: Point[];
  direction: Direction;
  turns: Direction[];
  food: Point | null;
  score: number;
  status: Status;
};

const vectors: Record<Direction, Point> = {
  up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
  left: { x: -1, y: 0 }, right: { x: 1, y: 0 },
};
const opposite: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' };
const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;

export function placeFood(snake: Point[], random: () => number = Math.random): Point | null {
  const occupied = new Set(snake.map(p => p.y * BOARD_SIZE + p.x));
  const free: Point[] = [];
  for (let y = 0; y < BOARD_SIZE; y++) {
    for (let x = 0; x < BOARD_SIZE; x++) {
      if (!occupied.has(y * BOARD_SIZE + x)) free.push({ x, y });
    }
  }
  return free.length ? free[Math.floor(random() * free.length)] : null;
}

export function createGame(): Game {
  const snake = [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }];
  return { snake, direction: 'right', turns: [], food: placeFood(snake), score: 0, status: 'ready' };
}

// Buffer two quick turns so a swipe followed by a button press remains predictable.
export function turn(game: Game, direction: Direction): Game {
  if (game.status !== 'running' || game.turns.length >= 2) return game;
  const previous = game.turns[game.turns.length - 1] || game.direction;
  if (direction === previous || direction === opposite[previous]) return game;
  return { ...game, turns: [...game.turns, direction] };
}

export function advance(game: Game, random: () => number = Math.random): Game {
  if (game.status !== 'running') return game;
  const direction = game.turns[0] || game.direction;
  const vector = vectors[direction];
  const head = { x: game.snake[0].x + vector.x, y: game.snake[0].y + vector.y };
  const eating = game.food !== null && same(head, game.food);
  // The tail vacates its cell on a normal step, so entering it is valid.
  const body = eating ? game.snake : game.snake.slice(0, -1);
  if (head.x < 0 || head.x >= BOARD_SIZE || head.y < 0 || head.y >= BOARD_SIZE || body.some(p => same(p, head))) {
    return { ...game, status: 'lost', turns: [] };
  }
  const snake = [head, ...game.snake];
  if (!eating) snake.pop();
  const food = eating ? placeFood(snake, random) : game.food;
  return {
    ...game, snake, food, direction, turns: game.turns.slice(1),
    score: game.score + (eating ? 10 : 0), status: food ? 'running' : 'won',
  };
}

export const levelFor = (score: number) => Math.floor(score / 50) + 1;
export const intervalFor = (score: number) => Math.max(85, 210 - (levelFor(score) - 1) * 20);
