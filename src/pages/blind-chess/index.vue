<template>
  <view class="chess-page">
    <view class="heading">
      <view>
        <text class="eyebrow">CHINESE CHESS / MYSTERY</text>
        <view class="title">盲盒象棋 · 揭棋</view>
      </view>
      <button class="rule-button" @tap="showRules = true">玩法规则 ↗</button>
    </view>
    <text class="subtitle">落子之前是未知，揭晓之后是谋略。</text>
    <view class="players">
      <view
        v-for="side in sides"
        :key="side"
        class="player"
        :class="{ active: game.turn === side && !game.winner }"
      >
        <text class="side-dot" :class="side" />
        <view>
          <text class="player-name">
            {{ sideName(side) }}
            <text v-if="game.turn === side && !game.winner">· 行棋中</text>
          </text>
          <text class="player-detail">
            明子 {{ revealedCount(side) }} · 暗子 {{ hiddenCount(side) }}
          </text>
        </view>
      </view>
    </view>
    <view class="turn-bar" :class="{ alert: checked || game.winner }">
      <text>{{ status }}</text>
      <text class="step-count">第 {{ game.ply + 1 }} 步</text>
    </view>
    <view class="board-frame">
      <view class="board">
        <view
          v-for="y in 10"
          :key="'h' + y"
          class="line horizontal"
          :style="{ top: (y - 0.5) * 10 + '%' }"
        />
        <view
          v-for="x in 9"
          :key="'v' + x"
          class="verticals"
          :style="{ left: ((x - 0.5) * 100) / 9 + '%' }"
        >
          <view class="line vertical top" />
          <view class="line vertical bottom" />
        </view>
        <view class="palace palace-top">
          <view class="diagonal one" />
          <view class="diagonal two" />
        </view>
        <view class="palace palace-bottom">
          <view class="diagonal one" />
          <view class="diagonal two" />
        </view>
        <view class="river">
          <text>楚 河</text>
          <text>汉 界</text>
        </view>
        <button
          v-for="(piece, index) in game.board"
          :key="index"
          class="square"
          :class="{
            selected: selected === index,
            legal: destinations.includes(index),
            recent: game.last?.to === index || game.last?.from === index,
          }"
          :style="cellStyle(index)"
          :aria-label="cellLabel(index)"
          @tap="tapCell(index)"
        >
          <view
            v-if="piece"
            class="piece"
            :class="[piece.side, { hidden: !piece.revealed }]"
          >
            <text class="piece-text">
              {{ piece.revealed ? pieceName(piece) : "?" }}
            </text>
            <text v-if="!piece.revealed" class="cover-label">
              {{ coverName(piece) }}位
            </text>
          </view>
          <view v-else-if="destinations.includes(index)" class="move-dot" />
        </button>
      </view>
    </view>
    <view class="instruction">{{ selectionHint }}</view>
    <view class="actions">
      <button class="secondary" :disabled="!history.length" @tap="undo">
        悔棋一步
      </button>
      <button class="secondary" @tap="restart">重新开局</button>
      <button class="primary" :disabled="!!game.winner" @tap="resign">
        认输
      </button>
    </view>
    <view class="panel">
      <view class="panel-title">
        对局动态
        <text>同屏双人 · 红方先行</text>
      </view>
      <text class="last-move">
        {{
          game.last?.text || "双方各 15 枚暗子已随机就位，点击红方棋子开始。"
        }}
      </text>
      <view class="capture-row">
        <text>红方吃子</text>
        <text class="captured red">{{ capturedBy("red") }}</text>
      </view>
      <view class="capture-row">
        <text>黑方吃子</text>
        <text class="captured black-capture">{{ capturedBy("black") }}</text>
      </view>
    </view>
    <text class="footnote">
      点击己方棋子，再点击亮起的落点。暗子不能原地翻开。
    </text>
    <view v-if="showRules" class="modal-mask" @tap="showRules = false">
      <view
        class="rules-modal"
        role="dialog"
        aria-label="揭棋玩法规则"
        @tap.stop
      >
        <view class="modal-heading">
          <view>
            <text class="eyebrow">HOW TO PLAY</text>
            <view class="modal-title">揭棋玩法规则</view>
          </view>
          <button
            class="close-button"
            aria-label="关闭规则"
            @tap="showRules = false"
          >
            ×
          </button>
        </view>
        <scroll-view scroll-y class="rules-scroll">
          <view class="rules-content">
            <view v-for="rule in rules" :key="rule.title" class="rule-section">
              <view class="rule-title">{{ rule.title }}</view>
              <text>{{ rule.body }}</text>
            </view>
            <view class="rule-section">
              <view class="rule-title">明子走法速查</view>
              <view v-for="item in movements" :key="item[0]" class="movement">
                <text>{{ item[0] }}</text>
                <text>{{ item[1] }}</text>
              </view>
            </view>
            <view class="rule-section source">
              <view class="rule-title">规则参考</view>
              <text>
                参考棋者象棋《揭棋玩法规则》；采用士象可过河、被吃暗子不公开的版本。本地休闲局以三次重复局面或连续
                120 步未吃子、未揭子判和，不使用比赛中的长将、长捉裁定。
              </text>
              <button class="source-button" @tap="copySource">
                复制规则参考链接
              </button>
            </view>
          </view>
        </scroll-view>
        <button class="primary understood" @tap="showRules = false">
          知道了，开始对弈
        </button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import {
  createGame,
  coverName,
  inCheck,
  legalMoves,
  move,
  opposite,
  pieceName,
  sideName,
} from "./game";
import type { Game, Side } from "./game";
const sides: Side[] = ["black", "red"];
const game = ref(createGame());
const history = ref<Game[]>([]);
const selected = ref<number | null>(null);
const showRules = ref(false);
const destinations = computed(() =>
  selected.value === null ? [] : legalMoves(game.value, selected.value),
);
const checked = computed(
  () => !game.value.winner && inCheck(game.value.board, game.value.turn),
);
const status = computed(() =>
  game.value.winner
    ? (game.value.winner === "draw"
        ? "和棋"
        : sideName(game.value.winner) + "获胜") +
      " · " +
      game.value.reason
    : sideName(game.value.turn) +
      (checked.value ? "被将军，请应将" : "行棋 · 选择棋子，再选落点"),
);
const selectionHint = computed(() => {
  if (game.value.winner) return "本局已结束，可以重新开局或悔棋。";
  const piece =
    selected.value === null ? null : game.value.board[selected.value];
  if (!piece) return "每一步，都可能揭开一份惊喜。";
  return `${piece.revealed ? pieceName(piece) : "暗子：首步按" + coverName(piece) + "走"} · ${destinations.value.length ? "亮点可走，亮圈可吃" : "暂无合法落点，请换一枚棋子"}`;
});
const hiddenCount = (side: Side) =>
  game.value.board.filter((p) => p?.side === side && !p.revealed).length;
const revealedCount = (side: Side) =>
  game.value.board.filter((p) => p?.side === side && p.revealed).length;
const capturedBy = (side: Side) =>
  game.value.captured
    .filter((p) => p.side !== side)
    .map((p) => (p.revealed ? pieceName(p) : "暗"))
    .join(" ") || "暂无";
const cellStyle = (index: number) => ({
  left: (((index % 9) + 0.5) * 100) / 9 + "%",
  top: (Math.floor(index / 9) + 0.5) * 10 + "%",
});
const cellLabel = (index: number) => {
  const p = game.value.board[index];
  return `${Math.floor(index / 9) + 1}行${(index % 9) + 1}列，${p ? sideName(p.side) + (p.revealed ? pieceName(p) : coverName(p) + "位暗子") : "空位"}`;
};
function tapCell(index: number) {
  if (game.value.winner) return;
  if (selected.value !== null && destinations.value.includes(index)) {
    const next = move(game.value, selected.value, index);
    if (next !== game.value) {
      history.value.push(game.value);
      game.value = next;
    }
    selected.value = null;
  } else if (game.value.board[index]?.side === game.value.turn) {
    selected.value = selected.value === index ? null : index;
  } else if (selected.value !== null)
    uni.showToast({ title: "请选择亮起的合法落点", icon: "none" });
}
function undo() {
  if (!history.value.length) return;
  uni.showModal({
    title: "双方同意悔棋？",
    content: "将退回上一步。已揭晓的身份无法忘记，请双方确认后继续。",
    success: (result) => {
      if (result.confirm) {
        game.value = history.value.pop()!;
        selected.value = null;
      }
    },
  });
}
function restart() {
  uni.showModal({
    title: "重新开局？",
    content: "当前对局将结束，所有暗子重新随机排列。",
    success: (result) => {
      if (result.confirm) {
        game.value = createGame();
        history.value = [];
        selected.value = null;
      }
    },
  });
}
function resign() {
  if (game.value.winner) return;
  const side = game.value.turn;
  uni.showModal({
    title: sideName(side) + "确认认输？",
    content: "确认后本局结束，对方获胜。",
    success: (result) => {
      if (result.confirm && !game.value.winner && game.value.turn === side) {
        history.value.push(game.value);
        game.value = {
          ...game.value,
          winner: opposite(side),
          reason: sideName(side) + "认输",
        };
        selected.value = null;
      }
    },
  });
}
function copySource() {
  uni.setClipboardData({ data: "https://qizhe.org.cn/home/?p=848" });
}
const rules = [
  {
    title: "01 / 开局与胜负",
    body: "使用完整 9 路 × 10 行象棋棋盘。红方先走，双方轮流行棋。将帅明置原位，其余各 15 枚棋子在己方原始位置随机盖放。将死、困毙或擒获对方将帅获胜，也可以认输。",
  },
  {
    title: "02 / 先走，再揭晓",
    body: "暗子第一步按起始位置的棋种行走：车位走车、马位走马、炮位走炮……暗子也能吃子。走出后自动翻开，以后按真实身份走，不能原地翻子。棋面上的小字标注首步走法。",
  },
  {
    title: "03 / 士象也能过河",
    body: "揭开的仕／士不受九宫限制，可在全盘斜走一格；相／象可过河，仍斜走两格且不能塞象眼。尚未揭开的士位、象位仍遵守普通象棋的九宫、河界限制。",
  },
  {
    title: "04 / 将军必须应将",
    body: "不能走出使己方将帅被攻击的棋，也不能让将帅在同一路无遮挡照面。被将军时只能选择解将的落点。所有棋子均可吃掉落点上的敌子，不按棋子大小比较。",
  },
  {
    title: "05 / 暗子与双人操作",
    body: "本游戏为同一设备上的双人对弈。被吃掉的暗子只显示“暗”，双方均不公开其身份。悔棋需要双方同意，并退回上一着；重开会重新洗牌。切换页面期间不计时。",
  },
];
const movements = [
  ["将 / 帅", "九宫内横或竖走一格，将帅不能照面。"],
  ["士 / 仕", "斜走一格；揭开后可出九宫、可过河。"],
  ["象 / 相", "斜走两格，不能塞象眼；揭开后可过河。"],
  ["马", "走日字；前进方向有子蹩马腿时不能走。"],
  ["车", "横竖直行任意格，中间不能有棋子。"],
  ["炮", "移动同车；吃子须恰好隔一枚棋子。"],
  ["兵 / 卒", "向前一格；过河后可横走一格，不能后退。"],
];
</script>

<style lang="scss">
page {
  background: #071521;
  color: #eaf3f5;
}
</style>
<style scoped lang="scss">
.chess-page {
  max-width: 920rpx;
  margin: auto;
  padding: 36rpx 28rpx 64rpx;
}
.heading,
.players,
.player,
.turn-bar,
.actions,
.panel-title,
.capture-row,
.modal-heading {
  display: flex;
  align-items: center;
}
.heading,
.turn-bar,
.panel-title,
.modal-heading {
  justify-content: space-between;
}
.eyebrow {
  color: #94b4b8;
  font-size: 17rpx;
  letter-spacing: 3rpx;
}
.title {
  font-family: serif;
  font-size: 42rpx;
  font-weight: bold;
  margin-top: 14rpx;
}
.subtitle {
  display: block;
  color: #9cb3bf;
  font-size: 24rpx;
  margin: 18rpx 0 30rpx;
}
button {
  margin: 0;
  padding: 0;
  line-height: 1.4;
  border-radius: 12rpx;
  font-size: 24rpx;
}
button::after {
  border: none;
}
.rule-button {
  background: #16303e;
  color: #d7e9e9;
  padding: 16rpx;
  font-size: 22rpx;
}
.players {
  gap: 18rpx;
  margin-bottom: 22rpx;
}
.player {
  flex: 1;
  gap: 16rpx;
  border: 1rpx solid #28434e;
  padding: 20rpx 16rpx;
  border-radius: 14rpx;
  background: #10232f;
}
.player.active {
  border-color: #d3b67b;
  background: #263332;
}
.side-dot {
  width: 18rpx;
  height: 18rpx;
  border-radius: 50%;
  flex-shrink: 0;
  background: #a1b6c1;
}
.side-dot.red {
  background: #f08474;
}
.player-name,
.player-detail {
  display: block;
  font-size: 24rpx;
}
.player-detail {
  font-size: 20rpx;
  color: #91a9b8;
  margin-top: 8rpx;
}
.turn-bar {
  font-size: 24rpx;
  margin: 22rpx 0;
  gap: 12rpx;
  color: #d3c19d;
}
.turn-bar.alert {
  color: #ffae8b;
}
.step-count {
  color: #8ca4af;
  font-size: 20rpx;
  flex-shrink: 0;
}
.board-frame {
  background: #b9915f;
  border: 2rpx solid #d6b880;
  padding: 12rpx;
  border-radius: 16rpx;
  box-shadow: 0 18rpx 60rpx #0005;
}
.board {
  position: relative;
  width: 100%;
  height: 0;
  padding-bottom: 111.1111%;
  background: #e7cc9a;
  border-radius: 6rpx;
}
.line {
  position: absolute;
  background: #8c693f;
  pointer-events: none;
}
.horizontal {
  left: 5.5556%;
  right: 5.5556%;
  height: 1px;
}
.verticals {
  position: absolute;
  top: 5%;
  bottom: 5%;
  width: 1px;
}
.vertical {
  width: 1px;
  height: 44.4444%;
}
.vertical.top {
  top: 0;
}
.vertical.bottom {
  bottom: 0;
}
.verticals:nth-of-type(11) .vertical,
.verticals:nth-of-type(19) .vertical {
  height: 100%;
}
.river {
  position: absolute;
  top: 45%;
  height: 10%;
  left: 16%;
  right: 16%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-family: serif;
  font-size: 34rpx;
  color: #957247;
  letter-spacing: 10rpx;
}
.palace {
  position: absolute;
  left: 38.8889%;
  width: 22.2222%;
  height: 20%;
  pointer-events: none;
}
.palace-top {
  top: 5%;
}
.palace-bottom {
  top: 75%;
}
.diagonal {
  position: absolute;
  width: 141.421%;
  height: 1px;
  top: 0;
  background: #8c693f;
  transform-origin: left center;
}
.diagonal.one {
  left: 0;
  transform: rotate(45deg);
}
.diagonal.two {
  left: 100%;
  transform: rotate(135deg);
}
.square {
  position: absolute;
  width: 10.8%;
  height: 9.7%;
  transform: translate(-50%, -50%);
  background: transparent;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: visible;
}
.square.recent {
  background: #c89d5560;
}
.piece {
  width: 88%;
  height: 88%;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 3rpx solid #8f673d;
  border-radius: 50%;
  background: #ffe3ae;
  box-shadow:
    0 4rpx 0 #a67c49,
    inset 0 0 0 3rpx #f0ca8e;
}
.piece-text {
  font-family: serif;
  font-size: 36rpx;
  line-height: 1.05;
  font-weight: bold;
}
.piece.red {
  color: #ad352e;
}
.piece.black {
  color: #273342;
}
.piece.hidden {
  background: #354953;
  border-color: #1b303c;
  box-shadow:
    0 4rpx 0 #1a2933,
    inset 0 0 0 2rpx #62747b;
  color: #d8b77b;
}
.piece.hidden.red {
  border-color: #9d5147;
}
.hidden .piece-text {
  font-size: 30rpx;
}
.cover-label {
  font-size: 14rpx;
  line-height: 1.1;
  margin-top: 2rpx;
  color: #e5d5b2;
}
.selected .piece {
  outline: 4rpx solid #0c8c90;
  transform: translateY(-4rpx);
}
.legal .piece {
  outline: 5rpx solid #d26c39;
}
.move-dot {
  width: 20rpx;
  height: 20rpx;
  border-radius: 50%;
  background: #207d76;
  box-shadow: 0 0 0 7rpx #207d7620;
}
.instruction {
  color: #c5bb9e;
  text-align: center;
  font-size: 23rpx;
  padding: 26rpx 0;
  min-height: 32rpx;
}
.actions {
  gap: 14rpx;
}
.actions button {
  flex: 1;
  padding: 22rpx 0;
}
.secondary {
  color: #c7d9df;
  background: #19303d;
  border: 1rpx solid #385360;
}
.primary {
  color: #17282e;
  background: #dbc18c;
  font-weight: bold;
}
button[disabled] {
  opacity: 0.4;
  color: #b4bfc0;
  background: #253741;
}
.panel {
  padding: 26rpx;
  margin-top: 30rpx;
  border: 1rpx solid #28434e;
  border-radius: 16rpx;
  background: #10232f;
}
.panel-title {
  font-size: 26rpx;
}
.panel-title text {
  color: #8aa7b3;
  font-size: 20rpx;
}
.last-move {
  display: block;
  margin: 24rpx 0;
  color: #c9b889;
  font-size: 24rpx;
  line-height: 1.6;
}
.capture-row {
  align-items: flex-start;
  margin-top: 16rpx;
  gap: 24rpx;
  font-size: 22rpx;
  color: #8ca4af;
}
.captured {
  flex: 1;
  color: #efb5a1;
}
.black-capture {
  color: #c4d6de;
}
.footnote {
  display: block;
  margin-top: 24rpx;
  text-align: center;
  font-size: 21rpx;
  line-height: 1.7;
  color: #7e9ba9;
}
.modal-mask {
  position: fixed;
  inset: 0;
  z-index: 20;
  background: #000b;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28rpx;
}
.rules-modal {
  width: 100%;
  max-width: 840rpx;
  max-height: 85vh;
  background: #10232f;
  border: 1rpx solid #49616b;
  border-radius: 24rpx;
  padding: 28rpx;
  box-sizing: border-box;
}
.modal-title {
  font-family: serif;
  font-size: 36rpx;
  margin-top: 12rpx;
}
.close-button {
  background: #203a46;
  color: #d3e3e8;
  font-size: 40rpx;
  width: 64rpx;
  height: 64rpx;
  line-height: 60rpx;
}
.rules-scroll {
  height: 53vh;
  margin: 20rpx 0;
}
.rules-content {
  padding-right: 12rpx;
}
.rule-section {
  margin: 26rpx 0;
  font-size: 25rpx;
  color: #b4c9d2;
  line-height: 1.85;
}
.rule-title {
  color: #e2c58e;
  font-size: 27rpx;
  margin-bottom: 12rpx;
}
.movement {
  display: flex;
  gap: 18rpx;
  padding: 14rpx 0;
  border-bottom: 1rpx solid #28434e;
}
.movement text:first-child {
  width: 100rpx;
  flex-shrink: 0;
  color: #e5eced;
}
.source {
  font-size: 22rpx;
}
.source-button {
  margin-top: 20rpx;
  color: #b6d6dd;
  background: #203a46;
  padding: 16rpx;
}
.understood {
  padding: 24rpx;
}
@media (min-width: 700px) {
  .piece-text {
    font-size: 42rpx;
  }
}
</style>
