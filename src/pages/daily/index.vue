<template>
  <view class="page">
    <view class="eyebrow">A LITTLE WISDOM, EVERY DAY</view>
    <view class="heading">一句高性价比人生指南</view>
    <view class="intro">从生活指南中，带走一条建议。</view>
    <view class="card">
      <view class="date">{{ today }}</view>
      <view v-if="advice" class="quote">{{ advice.content }}</view>
      <view v-else class="empty">{{ message }}</view>
      <view v-if="advice" class="chapter">
        {{ advice.chapter }} · 第 {{ advice.number }} 条
      </view>
      <view v-if="advice" class="chapter">
        来源：{{ sourceInfo(advice).name }}
      </view>
    </view>
    <view v-if="advice" class="actions">
      <button
        class="copy"
        :disabled="busy || loading || cursor <= 0"
        @tap="previous"
      >
        上一条
      </button>
      <button
        class="update"
        :disabled="
          busy || loading || (exhausted && cursor === history.length - 1)
        "
        @tap="next"
      >
        下一条
      </button>
    </view>
    <view v-if="exhausted" class="note">
      已看完全部内容，可点击上一条回看，或更新内容获取新建议。
    </view>
    <view v-if="advice" class="actions">
      <button class="copy" :disabled="busy || loading" @tap="copyText">
        复制本文
      </button>
    </view>
    <view class="actions">
      <button class="update" :disabled="busy || loading" @tap="refresh">
        {{ busy ? "正在更新…" : "更新内容" }}
      </button>
      <button v-if="advice" class="copy" @tap="copySource">复制原文链接</button>
    </view>
    <view v-if="advice" class="actions">
      <button
        class="copy"
        :disabled="busy || loading || generating"
        @tap="generatePoster"
      >
        {{ generating ? "正在生成图片…" : "生成分享图片" }}
      </button>
    </view>
    <canvas
      canvas-id="advicePoster"
      class="poster-canvas"
      :style="{ height: posterHeight + 'px' }"
    />
    <view class="note">
      内容来源：《高性价比人生指南》（eternity4719，CC BY
      4.0）与《程序员延寿指南》HowToLiveLonger（geekan，Unlicense）。每日按北京时间更新，点击更新可重新获取来源内容。
    </view>
  </view>
</template>
<script setup lang="ts">
import { ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { callCloud } from "../../utils/cloud";
type Advice = {
  content: string;
  chapter: string;
  number: string;
  sourceUrl: string;
  day: number;
  sourceName?: string;
  sourceAuthor?: string;
  sourceLicense?: string;
};
function sourceInfo(item: Advice) {
  const longer = item.sourceUrl.startsWith(
    "https://geekan.github.io/HowToLiveLonger/",
  );
  return {
    name: item.sourceName || (longer ? "程序员延寿指南" : "高性价比人生指南"),
    author: item.sourceAuthor || (longer ? "geekan" : "eternity4719"),
    license: item.sourceLicense || (longer ? "Unlicense" : "CC BY 4.0"),
  };
}
const advice = ref<Advice | null>(null);
const busy = ref(false);
const loading = ref(false);
const generating = ref(false);
const posterHeight = ref(1150);
const history = ref<Advice[]>([]);
const cursor = ref(-1);
const exhausted = ref(false);
const HISTORY_KEY = "dailyAdviceHistory:v1";
let initialized = false;
// 不依赖每天变化的 offset，跨天、来源重排后仍可识别已读内容。
function adviceKey(item: Advice) {
  return JSON.stringify([item.chapter, item.number, item.content]);
}
function isAdvice(item: any): item is Advice {
  return (
    !!item &&
    ["content", "chapter", "number", "sourceUrl"].every(
      (key) => typeof item[key] === "string",
    )
  );
}
function saveHistory() {
  try {
    uni.setStorageSync(HISTORY_KEY, history.value);
  } catch (_) {
    uni.showToast({ title: "已读记录保存失败，请检查存储空间", icon: "none" });
  }
}
const message = ref("正在加载…");
const date = new Date(Date.now() + 8 * 3600000);
const today = `${date.getUTCFullYear()} / ${String(date.getUTCMonth() + 1).padStart(2, "0")} / ${String(date.getUTCDate()).padStart(2, "0")}`;
async function load() {
  if (loading.value) return;
  loading.value = true;
  try {
    const result = await callCloud("getDailyAdvice", {
      exclude: history.value.map(adviceKey),
    });
    if (result.code === 204) {
      exhausted.value = true;
      message.value = result.msg || "已看完全部内容";
      return;
    }
    if (result.code === 0 && result.data) {
      if (result.data.supportsExclude !== true) {
        message.value = "请更新 api 云函数后重试";
        uni.showModal({
          title: "云函数需要更新",
          content:
            "已读去重需要新版 api 云函数。请在微信开发者工具中将 api 云函数上传并部署到当前云环境。",
          showCancel: false,
        });
        return;
      }
      exhausted.value = false;
      history.value.push(result.data);
      cursor.value = history.value.length - 1;
      advice.value = result.data;
      saveHistory();
    } else {
      message.value = result.msg || "暂无内容，请点击更新内容";
      if (advice.value) uni.showToast({ title: message.value, icon: "none" });
    }
  } catch (_) {
    message.value = "加载失败，请稍后重试";
  } finally {
    loading.value = false;
  }
}
function previous() {
  if (busy.value || loading.value || cursor.value <= 0) return;
  advice.value = history.value[--cursor.value];
}
function next() {
  if (busy.value || loading.value) return;
  if (cursor.value < history.value.length - 1)
    advice.value = history.value[++cursor.value];
  else if (!exhausted.value) load();
}
function copyText() {
  if (!advice.value) return;
  const source = sourceInfo(advice.value);
  uni.setClipboardData({
    data: `${advice.value.content}\n\n来源：${source.name}（${source.author}，${source.license}），${advice.value.chapter} · 第 ${advice.value.number} 条\n${advice.value.sourceUrl}`,
  });
}
onShow(() => {
  // 分享图片、复制等操作返回页面时不自动跳过当前内容。
  if (initialized) return;
  initialized = true;
  try {
    const cached = uni.getStorageSync(HISTORY_KEY);
    if (Array.isArray(cached)) history.value = cached.filter(isAdvice);
    else {
      const legacy = uni.getStorageSync("dailyAdvice");
      if (isAdvice(legacy)) {
        history.value = [legacy];
        saveHistory();
      }
    }
  } catch (_) {
    /* 缓存不可用时仍允许在线阅读 */
  }
  cursor.value = history.value.length - 1;
  load().then(() => {
    // 离线或全部读完时，保留最近一条供回看。
    if (!advice.value && cursor.value >= 0)
      advice.value = history.value[cursor.value];
  });
});
async function refresh() {
  if (busy.value || loading.value) return;
  busy.value = true;
  try {
    const result = await callCloud("updateDailyAdvice");
    if (result.code !== 0) {
      uni.showToast({ title: result.msg || "更新失败", icon: "none" });
      return;
    }
    await load();
    if (result.data.fallback)
      uni.showModal({
        title: "部分内容使用缓存",
        content:
          "部分来源暂时无法连接，已使用该来源的已有内容或随云函数发布的备用内容。稍后可再次更新以获取最新版本。",
        showCancel: false,
      });
    else
      uni.showToast({ title: `已更新 ${result.data.count} 条`, icon: "none" });
  } catch (_) {
    /* 保留已有内容 */
  } finally {
    busy.value = false;
  }
}

async function generatePoster() {
  if (!advice.value || generating.value) return;
  const item = { ...advice.value };
  const source = sourceInfo(item);
  generating.value = true;
  try {
    const result = await callCloud("getAdviceMiniCode");
    if (result.code !== 0 || !result.data?.fileId) {
      uni.showModal({
        title: "小程序码生成失败",
        content: result.msg || "请确认云函数已部署，且小程序页面已发布。",
        showCancel: false,
      });
      return;
    }
    const code = await wx.cloud.downloadFile({ fileID: result.data.fileId });
    const ctx = uni.createCanvasContext("advicePoster");
    ctx.setFontSize(38);
    const lines: string[] = [];
    let line = "";
    for (const char of Array.from(item.content)) {
      if (line && ctx.measureText(line + char).width > 630) {
        lines.push(line);
        line = char;
      } else line += char;
    }
    if (line) lines.push(line);
    posterHeight.value = Math.max(1050, 500 + lines.length * 62 + 360);
    await new Promise((resolve) => setTimeout(resolve, 100));
    const height = posterHeight.value;
    // 几何网格、霓虹线和深色面板保持文字及小程序码清晰可读。
    ctx.setFillStyle("#080b1c");
    ctx.fillRect(0, 0, 750, height);
    ctx.setStrokeStyle("#17243a");
    ctx.setLineWidth(1);
    for (let x = 0; x <= 750; x += 50) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 50) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(750, y);
      ctx.stroke();
    }
    ctx.setFillStyle("#101427");
    ctx.fillRect(34, 38, 682, height - 76);
    ctx.setStrokeStyle("#28516b");
    ctx.setLineWidth(2);
    ctx.strokeRect(34, 38, 682, height - 76);
    ctx.setFillStyle("#ff2d95");
    ctx.fillRect(34, 38, 180, 5);
    ctx.setFillStyle("#14e7f1");
    ctx.fillRect(536, 38, 180, 5);
    ctx.setFillStyle("#0be5ed");
    ctx.setFontSize(20);
    ctx.fillText("LIFE / GUIDE     01", 60, 90);
    ctx.setFillStyle("#ff46ae");
    ctx.fillRect(650, 72, 30, 4);
    ctx.setFillStyle("#f8faff");
    ctx.setFontSize(38);
    ctx.fillText("一句高性价比人生指南", 60, 160);
    ctx.setFillStyle("#f339a1");
    ctx.fillRect(60, 188, 70, 4);
    ctx.setFillStyle("#1ce4ed");
    ctx.fillRect(136, 188, 110, 4);
    ctx.setFontSize(24);
    ctx.setFillStyle("#67d6ea");
    ctx.fillText(today, 60, 252);
    ctx.setFillStyle("#17233a");
    ctx.fillRect(58, 280, 634, 2);
    ctx.setFillStyle("#12d8e9");
    ctx.fillRect(40, 310, 4, 85);
    ctx.setFillStyle("#f5f7ff");
    ctx.setFontSize(38);
    lines.forEach((text, index) => ctx.fillText(text, 60, 350 + index * 62));
    const footer = height - 310;
    ctx.setFillStyle("#0d1d31");
    ctx.fillRect(35, footer, 680, 272);
    ctx.setFillStyle("#ff329e");
    ctx.fillRect(35, footer, 110, 3);
    ctx.setFillStyle("#11dce9");
    ctx.fillRect(145, footer, 570, 3);
    ctx.setFillStyle("#cce8f3");
    ctx.setFontSize(25);
    ctx.fillText(`出自《${source.name}》`, 60, footer + 48);
    ctx.setFontSize(21);
    ctx.fillText(`作者：${source.author} · ${source.license}`, 60, footer + 84);
    ctx.fillText(`${item.chapter} · 第 ${item.number} 条`, 60, footer + 118);
    ctx.setFillStyle("#ffffff");
    ctx.setFontSize(27);
    ctx.fillText("奇思妙想工具集锦", 60, footer + 180);
    ctx.setFillStyle("#63ddea");
    ctx.setFontSize(20);
    ctx.fillText("微信扫码进入小程序", 60, footer + 218);
    ctx.setFillStyle("#ff36a6");
    ctx.fillRect(526, footer + 119, 164, 143);
    ctx.setFillStyle("#ffffff");
    ctx.fillRect(530, footer + 115, 160, 160);
    ctx.drawImage(code.tempFilePath, 536, footer + 121, 148, 148);
    await new Promise<void>((resolve) => ctx.draw(false, () => resolve()));
    const file = await new Promise<string>((resolve, reject) =>
      uni.canvasToTempFilePath({
        canvasId: "advicePoster",
        width: 750,
        height,
        destWidth: 750,
        destHeight: height,
        fileType: "png",
        success: (res) => resolve(res.tempFilePath),
        fail: reject,
      }),
    );
    uni.previewImage({ urls: [file], current: file });
  } catch (error) {
    console.error("生成分享图片失败", error);
    uni.showModal({
      title: "生成失败",
      content: "请检查网络、云函数部署及小程序码权限后重试。",
      showCancel: false,
    });
  } finally {
    generating.value = false;
  }
}
function copySource() {
  if (advice.value) uni.setClipboardData({ data: advice.value.sourceUrl });
}
</script>
<style scoped lang="scss">
.page {
  min-height: 100vh;
  box-sizing: border-box;
  padding: 80rpx 36rpx;
  background: #04111e;
  color: #f4faff;
}
.eyebrow {
  color: #83ccef;
  font-size: 20rpx;
  letter-spacing: 3rpx;
}
.heading {
  margin-top: 22rpx;
  font-family: serif;
  font-size: 64rpx;
  font-weight: 700;
}
.intro {
  margin-top: 18rpx;
  color: #a9c5d7;
  font-size: 26rpx;
}
.card {
  margin-top: 60rpx;
  padding: 44rpx 36rpx;
  min-height: 300rpx;
  border: 1rpx solid #315a76;
  border-radius: 22rpx;
  background: linear-gradient(145deg, #102e43, #0a1c2b);
}
.date {
  color: #6fcdf3;
  font-size: 23rpx;
  letter-spacing: 3rpx;
}
.quote {
  margin: 50rpx 0;
  font-family: serif;
  font-size: 42rpx;
  line-height: 1.7;
}
.empty {
  margin: 60rpx 0;
  color: #b4cbda;
  font-size: 27rpx;
}
.chapter {
  color: #a2bdce;
  font-size: 23rpx;
}
.actions {
  display: flex;
  gap: 18rpx;
  margin-top: 35rpx;
}
.actions button {
  flex: 1;
  margin: 0;
  font-size: 25rpx;
  border-radius: 40rpx;
}
.update {
  background: #087cc0;
  color: white;
}
.copy {
  background: #102a3d;
  color: #d9f3ff;
}
.poster-canvas {
  position: fixed;
  left: -2000px;
  top: 0;
  width: 750px;
  pointer-events: none;
}
.note {
  margin-top: 40rpx;
  font-size: 22rpx;
  line-height: 1.8;
  color: #819dad;
}
</style>
