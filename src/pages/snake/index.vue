<template>
  <view class="snake-page">
    <view class="heading"><text class="eyebrow">PIXEL ARCADE / 01</text><text class="title">贪吃蛇</text><text class="subtitle">慢慢长大，也别忘了转弯。</text></view>
    <view class="stats">
      <view class="stat"><text class="stat-label">本局得分</text><text class="stat-value">{{ game.score }}</text></view>
      <view class="stat"><text class="stat-label">最高纪录</text><text class="stat-value best">{{ best }}</text></view>
      <view class="stat"><text class="stat-label">当前等级</text><text class="stat-value">{{ level }}</text></view>
    </view>
    <view class="board-frame">
      <view class="board" @touchstart.stop="touchStart" @touchmove.stop.prevent="touchMove" @touchend.stop="touchEnd" @touchcancel="touchCancel">
        <view v-if="game.food" class="cell food" :style="position(game.food)"><view class="food-core" /></view>
        <view v-for="(segment, index) in game.snake" :key="index" class="cell snake-cell" :class="index === 0 ? ['snake-head', 'facing-' + game.direction] : 'snake-body'" :style="position(segment)">
          <view v-if="index === 0" class="eyes"><view /><view /></view>
        </view>
        <view v-if="game.status !== 'running'" class="overlay">
          <text class="overlay-tag">{{ overlayTag }}</text><text class="overlay-title">{{ overlayTitle }}</text>
          <text class="overlay-copy">{{ overlayCopy }}</text>
          <button class="primary overlay-button" @tap.stop="primaryAction">{{ actionLabel }} <text>→</text></button>
        </view>
      </view>
    </view>
    <view class="board-caption"><view class="live-dot" :class="{ live: game.status === 'running' }" /><text>{{ statusLabel }}</text><text class="speed-note">每吃 5 个提速 · 撞墙或自己结束</text></view>
    <view class="controls">
      <view class="direction-pad">
        <button class="direction up" aria-label="向上" @tap="changeDirection('up')">↑</button>
        <button class="direction left" aria-label="向左" @tap="changeDirection('left')">←</button>
        <view class="pad-center" />
        <button class="direction right" aria-label="向右" @tap="changeDirection('right')">→</button>
        <button class="direction down" aria-label="向下" @tap="changeDirection('down')">↓</button>
      </view>
      <view class="actions"><button class="primary" @tap="primaryAction">{{ actionLabel }}</button><button class="secondary" :disabled="game.status === 'ready'" @tap="restart">重新开始</button></view>
    </view>
    <text class="hint">滑动棋盘或点击方向键操作，不可直接掉头。</text>
    <text class="hint muted">离开页面自动暂停 · 最高分保存在本机</text>
    <!-- #ifdef H5 -->
    <text class="hint muted">电脑可用方向键 / WASD，空格暂停</text>
    <!-- #endif -->
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { onHide, onUnload } from '@dcloudio/uni-app';
import { advance, BOARD_SIZE, createGame, intervalFor, levelFor, turn } from './game';
import type { Direction, Point } from './game';

const STORAGE_KEY = 'snake-best-score-v1';
const game = ref(createGame());
const best = ref(0);
try {
  const stored = Number(uni.getStorageSync(STORAGE_KEY));
  if (Number.isFinite(stored) && stored >= 0) best.value = Math.floor(stored);
} catch { /* Play remains available when storage is unavailable. */ }
const level = computed(() => levelFor(game.value.score));
const actionLabel = computed(() => ({ ready: '开始游戏', running: '暂停游戏', paused: '继续游戏', lost: '再玩一局', won: '再玩一局' }[game.value.status]));
const statusLabel = computed(() => ({ ready: '准备就绪', running: '游戏进行中', paused: '已暂停', lost: '本局结束', won: '挑战完成' }[game.value.status]));
const overlayTag = computed(() => ({ ready: 'READY TO PLAY', running: '', paused: 'TAKE A BREAK', lost: 'GAME OVER', won: 'YOU WIN' }[game.value.status]));
const overlayTitle = computed(() => ({ ready: '吃点快乐，长一点', running: '', paused: '休息一下', lost: '差一点，再来！', won: '你填满了整个棋盘！' }[game.value.status]));
const overlayCopy = computed(() => game.value.status === 'ready' ? '吃到红色果实得 10 分，看看你能走多远。' : game.value.status === 'paused' ? '准备好了就继续，下一口快乐在等你。' : `本局 ${game.value.score} 分 · 最高 ${best.value} 分`);
const position = (p: Point) => ({ left: `${p.x * 100 / BOARD_SIZE}%`, top: `${p.y * 100 / BOARD_SIZE}%` });
let timer: ReturnType<typeof setTimeout> | undefined;
function stopTimer() { if (timer !== undefined) clearTimeout(timer); timer = undefined; }
function saveBest() {
  if (game.value.score <= best.value) return;
  best.value = game.value.score;
  try { uni.setStorageSync(STORAGE_KEY, best.value); } catch { /* Keep the in-memory record. */ }
}
function schedule() {
  stopTimer();
  if (game.value.status !== 'running') return;
  timer = setTimeout(() => {
    game.value = advance(game.value);
    saveBest();
    schedule();
  }, intervalFor(game.value.score));
}
function pause() {
  if (game.value.status === 'running') game.value = { ...game.value, status: 'paused', turns: [] };
  stopTimer();
  touchOrigin = null;
}
function restart() {
  stopTimer();
  game.value = { ...createGame(), status: 'running' };
  schedule();
}
function primaryAction() {
  if (game.value.status === 'running') { pause(); return; }
  if (game.value.status === 'lost' || game.value.status === 'won') { restart(); return; }
  game.value = { ...game.value, status: 'running' };
  schedule();
}
function changeDirection(direction: Direction) { game.value = turn(game.value, direction); }

type SwipeEvent = { touches: ArrayLike<{ clientX: number; clientY: number }>; changedTouches: ArrayLike<{ clientX: number; clientY: number }> };
let touchOrigin: Point | null = null;
function touchStart(event: SwipeEvent) {
  const t = event.touches[0];
  touchOrigin = t ? { x: t.clientX, y: t.clientY } : null;
}
function swipe(t?: { clientX: number; clientY: number }) {
  if (!t || !touchOrigin) return;
  const dx = t.clientX - touchOrigin.x, dy = t.clientY - touchOrigin.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 12) return;
  changeDirection(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  touchOrigin = { x: t.clientX, y: t.clientY };
}
function touchMove(event: SwipeEvent) { swipe(event.touches[0]); }
function touchEnd(event: SwipeEvent) { swipe(event.changedTouches[0]); touchOrigin = null; }
function touchCancel() { touchOrigin = null; }

// #ifdef H5
function keydown(event: KeyboardEvent) {
  const directions: Record<string, Direction> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
  const direction = directions[event.key] || directions[event.key.toLowerCase()];
  if (direction) { event.preventDefault(); changeDirection(direction); }
  else if (event.code === 'Space') { event.preventDefault(); if (!event.repeat) primaryAction(); }
}
function visibilityChange() { if (document.hidden) pause(); }
onMounted(() => { document.addEventListener('keydown', keydown); document.addEventListener('visibilitychange', visibilityChange); });
onUnmounted(() => { document.removeEventListener('keydown', keydown); document.removeEventListener('visibilitychange', visibilityChange); });
// #endif
onHide(pause);
onUnload(pause);
onUnmounted(stopTimer);
</script>

<style lang="scss">
page { background: #04111e; color: #f0f9ff; }
</style>
<style scoped lang="scss">
.snake-page { max-width: 860rpx; margin: 0 auto; padding: 30rpx 32rpx calc(28rpx + env(safe-area-inset-bottom)); }
.heading { display: flex; flex-direction: column; gap: 8rpx; }.eyebrow { color: #66e2ba; font-size: 18rpx; letter-spacing: 4rpx; }.title { font-size: 48rpx; font-weight: 700; letter-spacing: 5rpx; }.subtitle { color: #91aabc; font-size: 23rpx; }
.stats { display: flex; margin: 24rpx 0; padding: 18rpx 0; border: 1rpx solid #284353; border-radius: 18rpx; background: #0a1c2a; }.stat { flex: 1; display: flex; flex-direction: column; gap: 5rpx; align-items: center; }.stat + .stat { border-left: 1rpx solid #284353; }.stat-label { color: #8ba7b9; font-size: 20rpx; }.stat-value { font-size: 37rpx; font-weight: 700; font-family: monospace; line-height: 1.2; }.best { color: #79eac6; }
.board-frame { max-width: 580rpx; margin: 0 auto; padding: 8rpx; border: 1rpx solid #397768; border-radius: 14rpx; background: #0b282d; box-shadow: 0 0 30rpx rgba(66,217,168,.08); }.board { position: relative; width: 100%; height: 0; padding-bottom: 100%; overflow: hidden; background-color: #071a23; background-image: linear-gradient(to right, rgba(111,191,174,.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(111,191,174,.08) 1px, transparent 1px); background-size: 5% 5%; touch-action: none; }
.cell { position: absolute; width: 5%; height: 5%; box-sizing: border-box; }.snake-cell { border: 2rpx solid #071a23; border-radius: 5rpx; }.snake-body { background: #33b391; }.snake-head { background: #a1f5c9; z-index: 1; }.eyes { position: absolute; inset: 22% 14% 22% 50%; display: flex; flex-direction: column; justify-content: space-between; }.eyes view { width: 5rpx; height: 5rpx; background: #073a34; }.facing-left .eyes { transform: rotate(180deg); inset: 22% 50% 22% 14%; }.facing-up .eyes { transform: rotate(-90deg); inset: 12% 28% 32% 36%; }.facing-down .eyes { transform: rotate(90deg); inset: 32% 28% 12% 36%; }.food { display: flex; align-items: center; justify-content: center; }.food-core { position: relative; width: 70%; height: 70%; border-radius: 35%; background: #ff7e83; box-shadow: 0 0 15rpx rgba(255,126,131,.4); }.food-core:after { content: ''; position: absolute; width: 40%; height: 20%; background: #b5f3c9; top: -15%; right: 0; transform: rotate(-30deg); }
.overlay { position: absolute; inset: 0; z-index: 2; display: flex; flex-direction: column; align-items: center; justify-content: center; background: rgba(3,17,28,.88); padding: 30rpx; text-align: center; }.overlay-tag { color: #79eac6; font-size: 18rpx; letter-spacing: 4rpx; }.overlay-title { font-size: 37rpx; font-weight: 600; margin-top: 22rpx; }.overlay-copy { font-size: 23rpx; color: #a5bfcd; line-height: 1.8; margin-top: 16rpx; }.overlay-button { margin-top: 32rpx !important; min-width: 260rpx; }.overlay-button text { margin-left: 30rpx; }
.board-caption { display: flex; align-items: center; gap: 10rpx; margin: 17rpx 0 20rpx; font-size: 19rpx; color: #9db7c7; }.live-dot { width: 10rpx; height: 10rpx; border-radius: 50%; background: #68818d; }.live { background: #79eac6; box-shadow: 0 0 10rpx #45c49e; }.speed-note { margin-left: auto; color: #698b9e; font-size: 18rpx; }
button { margin: 0; padding: 0; font-size: 25rpx; border-radius: 12rpx; line-height: 1; display: flex; align-items: center; justify-content: center; }button:after { border: none; }.controls { display: flex; align-items: center; justify-content: center; gap: 56rpx; margin-bottom: 22rpx; }.direction-pad { display: grid; grid-template-columns: repeat(3, 84rpx); grid-template-rows: repeat(3, 65rpx); gap: 7rpx; }.direction { width: 84rpx; height: 65rpx; font-size: 38rpx; color: #c1f6e7; background: #12353e; border: 1rpx solid #39616b; }.direction:active { background: #246453; }.up { grid-column: 2; grid-row: 1; }.left { grid-column: 1; grid-row: 2; }.right { grid-column: 3; grid-row: 2; }.down { grid-column: 2; grid-row: 3; }.pad-center { grid-column: 2; grid-row: 2; background: #0c2630; border-radius: 12rpx; }.actions { display: flex; flex-direction: column; gap: 18rpx; width: 230rpx; }.primary { min-height: 76rpx; background: #90edc6; color: #07352d; font-weight: 700; padding: 0 24rpx; }.primary:active { background: #68cfa8; }.secondary { min-height: 70rpx; color: #b1cbd9; background: #102735; border: 1rpx solid #315263; }.secondary[disabled] { opacity: .4; color: #b1cbd9; background: #102735; }.hint { display: block; text-align: center; font-size: 21rpx; color: #96b7c8; line-height: 1.9; }.muted { color: #5f8297; font-size: 19rpx; }
</style>
