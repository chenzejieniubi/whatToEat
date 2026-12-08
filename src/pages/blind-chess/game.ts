export type Side = "red" | "black";
export type Kind =
  | "king"
  | "advisor"
  | "elephant"
  | "horse"
  | "rook"
  | "cannon"
  | "pawn";
export type Piece = { side: Side; kind: Kind; cover: Kind; revealed: boolean };
export type Board = (Piece | null)[];
export type Game = {
  board: Board;
  turn: Side;
  winner: Side | "draw" | null;
  reason: string;
  ply: number;
  quiet: number;
  positions: string[];
  captured: Piece[];
  last: { from: number; to: number; text: string } | null;
};
export const opposite = (side: Side): Side =>
  side === "red" ? "black" : "red";
export const sideName = (side: Side) => (side === "red" ? "红方" : "黑方");
const names: Record<Side, Record<Kind, string>> = {
  red: {
    king: "帅",
    advisor: "仕",
    elephant: "相",
    horse: "马",
    rook: "车",
    cannon: "炮",
    pawn: "兵",
  },
  black: {
    king: "将",
    advisor: "士",
    elephant: "象",
    horse: "马",
    rook: "车",
    cannon: "炮",
    pawn: "卒",
  },
};
export const pieceName = (piece: Piece) => names[piece.side][piece.kind];
export const coverName = (piece: Piece) => names[piece.side][piece.cover];
const key = (board: Board, turn: Side) =>
  turn +
  board
    .map((p) => (p ? `${p.side}:${p.revealed ? p.kind : "?" + p.cover}` : "-"))
    .join("|");

export function createGame(random = Math.random): Game {
  const board: Board = Array(90).fill(null);
  const back: Kind[] = [
    "rook",
    "horse",
    "elephant",
    "advisor",
    "king",
    "advisor",
    "elephant",
    "horse",
    "rook",
  ];
  for (const side of ["black", "red"] as Side[]) {
    const slots = back.map((cover, x) => ({
      cover,
      x,
      y: side === "red" ? 9 : 0,
    }));
    slots.push(
      ...[1, 7].map((x) => ({
        cover: "cannon" as Kind,
        x,
        y: side === "red" ? 7 : 2,
      })),
    );
    slots.push(
      ...[0, 2, 4, 6, 8].map((x) => ({
        cover: "pawn" as Kind,
        x,
        y: side === "red" ? 6 : 3,
      })),
    );
    const pool = slots.filter((s) => s.cover !== "king").map((s) => s.cover);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    for (const slot of slots)
      board[slot.y * 9 + slot.x] = {
        side,
        cover: slot.cover,
        kind: slot.cover === "king" ? "king" : pool.pop()!,
        revealed: slot.cover === "king",
      };
  }
  return {
    board,
    turn: "red",
    winner: null,
    reason: "",
    ply: 0,
    quiet: 0,
    positions: [key(board, "red")],
    captured: [],
    last: null,
  };
}

function palace(side: Side, x: number, y: number) {
  return (
    x >= 3 && x <= 5 && (side === "red" ? y >= 7 && y <= 9 : y >= 0 && y <= 2)
  );
}

// Dark pieces are evaluated only by their public starting role, never their hidden identity.
export function canReach(board: Board, from: number, to: number): boolean {
  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from < 0 ||
    to < 0 ||
    from >= 90 ||
    to >= 90 ||
    from === to
  )
    return false;
  const piece = board[from],
    target = board[to];
  if (!piece || target?.side === piece.side) return false;
  const x = from % 9,
    y = Math.floor(from / 9),
    tx = to % 9,
    ty = Math.floor(to / 9);
  const dx = tx - x,
    dy = ty - y,
    ax = Math.abs(dx),
    ay = Math.abs(dy);
  const kind = piece.revealed ? piece.kind : piece.cover;
  if (
    kind === "rook" ||
    kind === "cannon" ||
    (kind === "king" && target?.kind === "king")
  ) {
    if (dx !== 0 && dy !== 0) return false;
    let blockers = 0;
    const step = dx === 0 ? Math.sign(dy) * 9 : Math.sign(dx);
    for (let at = from + step; at !== to; at += step) if (board[at]) blockers++;
    if (kind === "rook") return blockers === 0;
    if (kind === "cannon") return blockers === (target ? 1 : 0);
    return blockers === 0;
  }
  if (kind === "king") return ax + ay === 1 && palace(piece.side, tx, ty);
  if (kind === "advisor")
    return (
      ax === 1 && ay === 1 && (piece.revealed || palace(piece.side, tx, ty))
    );
  if (kind === "elephant")
    return (
      ax === 2 &&
      ay === 2 &&
      !board[(y + dy / 2) * 9 + x + dx / 2] &&
      (piece.revealed || (piece.side === "red" ? ty >= 5 : ty <= 4))
    );
  if (kind === "horse") {
    if (!((ax === 2 && ay === 1) || (ax === 1 && ay === 2))) return false;
    return !board[
      (y + (ay === 2 ? Math.sign(dy) : 0)) * 9 +
        x +
        (ax === 2 ? Math.sign(dx) : 0)
    ];
  }
  const crossed = piece.side === "red" ? y <= 4 : y >= 5;
  return (
    (dx === 0 && dy === (piece.side === "red" ? -1 : 1)) ||
    (crossed && ay === 0 && ax === 1)
  );
}

export function inCheck(board: Board, side: Side): boolean {
  const king = board.findIndex((p) => p?.side === side && p.kind === "king");
  return (
    king < 0 ||
    board.some((p, from) => p && p.side !== side && canReach(board, from, king))
  );
}

function movedBoard(board: Board, from: number, to: number): Board {
  const next = board.slice();
  next[to] = { ...board[from]!, revealed: true };
  next[from] = null;
  return next;
}

export function legalMoves(game: Game, from: number): number[] {
  if (game.winner || game.board[from]?.side !== game.turn) return [];
  return Array.from({ length: 90 }, (_, to) => to).filter(
    (to) =>
      canReach(game.board, from, to) &&
      !inCheck(movedBoard(game.board, from, to), game.turn),
  );
}

export function move(game: Game, from: number, to: number): Game {
  if (!legalMoves(game, from).includes(to)) return game;
  const piece = game.board[from]!,
    target = game.board[to];
  const board = movedBoard(game.board, from, to),
    turn = opposite(game.turn);
  const quiet = target || !piece.revealed ? 0 : game.quiet + 1;
  const position = key(board, turn),
    positions = [...game.positions, position];
  const text = `${sideName(piece.side)}${piece.revealed ? pieceName(piece) : "暗子"}${!piece.revealed ? "揭为" + pieceName(piece) : "落子"}${target ? "，吃掉" + (target.revealed ? pieceName(target) : "暗子") : ""}`;
  const next: Game = {
    board,
    turn,
    winner: null,
    reason: "",
    ply: game.ply + 1,
    quiet,
    positions,
    captured: target ? [...game.captured, target] : game.captured,
    last: { from, to, text },
  };
  if (
    target?.kind === "king" ||
    !board.some((p, i) => p?.side === turn && legalMoves(next, i).length > 0)
  ) {
    next.winner = game.turn;
    next.reason =
      target?.kind === "king"
        ? "将帅被擒"
        : inCheck(board, turn)
          ? "将死"
          : "无合法着法，困毙";
  } else if (
    positions.filter((p) => p === position).length >= 3 ||
    quiet >= 120
  ) {
    next.winner = "draw";
    next.reason = quiet >= 120 ? "连续 120 步未吃子或揭子" : "同一局面出现三次";
  }
  return next;
}
