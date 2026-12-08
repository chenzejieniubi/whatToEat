const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const source = fs.readFileSync(
  require("node:path").join(__dirname, "../src/pages/blind-chess/game.ts"),
  "utf8",
);
const context = vm.createContext({ exports: {} });
vm.runInContext(
  ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2020,
      module: ts.ModuleKind.CommonJS,
    },
  }).outputText,
  context,
);
const { createGame, canReach, legalMoves, move, inCheck } = context.exports;
const piece = (side, kind, cover = kind, revealed = true) => ({
  side,
  kind,
  cover,
  revealed,
});
const position = (entries, turn = "red") => {
  const game = createGame();
  game.board = Array(90).fill(null);
  for (const [at, p] of entries) game.board[at] = p;
  game.turn = turn;
  return game;
};
const kings = [
  [85, piece("red", "king")],
  [4, piece("black", "king")],
  [49, piece("red", "pawn")],
];

test("双方棋子数量正确；各自洗牌；将帅明置且首页保持启动页", () => {
  const game = createGame(() => 0);
  for (const side of ["red", "black"]) {
    const all = game.board.filter((p) => p?.side === side);
    assert.equal(all.length, 16);
    assert.equal(all.filter((p) => !p.revealed).length, 15);
    assert.equal(all.filter((p) => p.kind === "pawn").length, 5);
    assert.equal(all.filter((p) => p.kind === "rook").length, 2);
  }
  assert.equal(game.board[85].kind, "king");
  assert.equal(game.board[4].revealed, true);
  const pagesText = fs.readFileSync(
    require("node:path").join(__dirname, "../src/pages.json"),
    "utf8",
  );
  assert.match(
    pagesText,
    /"pages"\s*:\s*\[\s*(?:\/\/[^\n]*\n\s*)?\{\s*"path": "pages\/index\/index"/,
  );
});

test("暗子首步按位置走，走后揭晓且原局面不变，禁止直接翻子和越权行棋", () => {
  const game = position([...kings, [81, piece("red", "horse", "rook", false)]]);
  assert.ok(legalMoves(game, 81).includes(63));
  assert.equal(move(game, 81, 81), game);
  assert.equal(move(game, 4, 13), game);
  const next = move(game, 81, 63);
  assert.equal(next.board[63].kind, "horse");
  assert.equal(next.board[63].revealed, true);
  assert.equal(game.board[81].revealed, false);
  assert.equal(next.turn, "black");
  next.turn = "red";
  assert.equal(legalMoves(next, 63).includes(45), false);
  assert.ok(legalMoves(next, 63).includes(46));
});

test("马腿、象眼、炮架、车的阻挡和兵卒河界", () => {
  const game = position([
    [40, piece("red", "horse")],
    [31, piece("red", "pawn")],
  ]);
  assert.equal(canReach(game.board, 40, 21), false);
  game.board[31] = null;
  assert.equal(canReach(game.board, 40, 21), true);
  game.board[40] = piece("red", "elephant");
  game.board[30] = piece("black", "pawn");
  assert.equal(canReach(game.board, 40, 20), false);
  game.board[30] = null;
  assert.equal(canReach(game.board, 40, 20), true);
  game.board[40] = piece("red", "cannon");
  game.board[4] = piece("black", "rook");
  assert.equal(canReach(game.board, 40, 4), false);
  game.board[22] = piece("red", "pawn");
  assert.equal(canReach(game.board, 40, 4), true);
  assert.equal(canReach(game.board, 40, 13), false);
  game.board[40] = piece("red", "rook");
  assert.equal(canReach(game.board, 40, 4), false);
  game.board[40] = piece("red", "pawn");
  assert.equal(canReach(game.board, 40, 39), true);
  assert.equal(canReach(game.board, 40, 49), false);
  game.board[49] = piece("red", "pawn");
  assert.equal(canReach(game.board, 49, 48), false);
});

test("明士可离宫，明象可过河，暗士暗象仍有限制", () => {
  const game = position([
    [30, piece("red", "advisor")],
    [47, piece("red", "elephant")],
  ]);
  assert.ok(canReach(game.board, 30, 20));
  assert.ok(canReach(game.board, 47, 27));
  game.board[30] = piece("red", "rook", "advisor", false);
  game.board[47] = piece("red", "horse", "elephant", false);
  assert.equal(canReach(game.board, 30, 20), false);
  assert.equal(canReach(game.board, 47, 27), false);
});

test("将帅照面与自陷将军的着法被禁止，暗子攻击按公开身份判断", () => {
  const game = position([...kings]);
  assert.equal(inCheck(game.board, "red"), false);
  assert.equal(legalMoves(game, 49).includes(48), false);
  game.board[49] = piece("black", "pawn", "rook", false);
  assert.equal(inCheck(game.board, "red"), true);
  assert.equal(legalMoves(game, 85).includes(76), false);
  assert.ok(legalMoves(game, 85).includes(84));
});

test("吃暗子保留不公开标记，无法走子判负，三次重复和无进展判和", () => {
  const game = position([
    ...kings,
    [81, piece("red", "rook")],
    [63, piece("black", "horse", "pawn", false)],
  ]);
  const eaten = move(game, 81, 63);
  assert.equal(eaten.captured[0].revealed, false);
  assert.ok(!eaten.last.text.includes("马"));
  const mate = position([
    [85, piece("red", "king")],
    [4, piece("black", "king")],
    [22, piece("red", "rook")],
    [12, piece("red", "rook")],
    [14, piece("red", "rook")],
  ]);
  const won = move(mate, 22, 13);
  assert.equal(won.winner, "red");
  assert.equal(won.reason, "将死");
  assert.equal(move(won, 4, 3), won);
  game.quiet = 119;
  assert.equal(move(game, 81, 72).winner, "draw");
  const first = move(game, 81, 72);
  game.quiet = 0;
  game.positions = [first.positions.at(-1), first.positions.at(-1)];
  assert.equal(move(game, 81, 72).reason, "同一局面出现三次");
});
