<template>
  <view class="page">
    <view class="hero">
      <text class="eyebrow">JUST FOR FUN</text>
      <view class="title">帮我付一单(口嗨版)</view>
      <view class="subtitle">意念支付，心意到账，钱包不动。</view>
    </view>
    <view class="notice">
      纯属口嗨 ·
      所有支付均为意念支付，不涉及真实扣款、转账或收款。选个金额，心里默念「我付了」，就算支付成功。
    </view>
    <view class="tabs">
      <view
        :class="['tab', { active: tab === 'browse' }]"
        @tap="selectTab('browse')"
      >
        看看账单
      </view>
      <view
        :class="['tab', { active: tab === 'create' }]"
        @tap="selectTab('create')"
      >
        发布账单
      </view>
      <view
        :class="['tab', { active: tab === 'mine' }]"
        @tap="selectTab('mine')"
      >
        我的账单
      </view>
      <view
        v-if="isAdmin"
        :class="['tab', { active: tab === 'review' }]"
        @tap="selectTab('review')"
      >
        内容审核
      </view>
      <view
        v-if="isAdmin"
        :class="['tab', { active: tab === 'reports' }]"
        @tap="selectTab('reports')"
      >
        举报管理
      </view>
    </view>
    <view v-if="tab === 'browse'">
      <view
        v-if="current"
        class="bill"
        @touchstart="touchStart"
        @touchend="touchEnd"
      >
        <view class="bill-meta">
          <text class="label">
            {{ current.isMine ? "这是你发布的账单" : "一笔需要帮助的账单" }}
          </text>
          <text class="status">● {{ statusText(current.status) }}</text>
        </view>
        <view class="bill-title">{{ current.title }}</view>
        <view class="amount">¥{{ money(current.amount) }}</view>
        <view class="desc">{{ current.description }}</view>
        <image
          v-if="current.image"
          class="proof"
          :src="current.image"
          mode="aspectFill"
          @tap="preview(current.image)"
        />
        <view class="payment-note">
          <text>支付方式：意念支付</text>
          <text>实际扣款 ¥0.00</text>
        </view>
        <view class="hint">
          平民编号 {{ current.publicId || "暂不可用" }} · 只收心意，不收钱
        </view>
        <view class="hint">账单仅供口嗨互动，凭证和说明未经真实性核验。</view>
        <button
          v-if="!current.isMine"
          class="report-button"
          @tap.stop="openReport"
        >
          举报账单
        </button>
      </view>
      <view v-else class="empty">暂时没有更多账单，稍后再来看看。</view>
      <view v-if="current" class="actions">
        <button class="ghost" :disabled="busy" @tap="skip">跳过</button>
        <button
          class="primary"
          :disabled="current.isMine || busy"
          @tap="choose"
        >
          {{ current.isMine ? "自己的账单" : "我来意念支付" }}
        </button>
      </view>
      <view class="swipe-hint">左滑跳过 · 右滑选择意念支付金额</view>
      <view v-if="reporting && current" class="panel">
        <view class="panel-title">举报账单</view>
        <view class="hint">请说明问题，管理员会查看处理。</view>
        <textarea
          v-model="reportReason"
          class="textarea"
          maxlength="200"
          placeholder="请填写举报原因（最多 200 字）"
        />
        <view class="actions">
          <button class="ghost" @tap="reporting = false">取消</button>
          <button class="primary" :disabled="busy" @tap="submitReport">
            提交举报
          </button>
        </view>
      </view>
      <view v-if="choosing && current" class="panel">
        <view class="panel-title">这单，你想意念支付多少？</view>
        <view class="hint">
          最多 ¥{{ money(current.amount) }}，心意大小由你定。
        </view>
        <input
          v-model="helpAmount"
          type="digit"
          placeholder="输入意念支付金额，精确到分"
          class="input"
        />
        <view class="hint">
          点击即完成意念支付，仅记录这份心意，不会扣款或改变真实账单。
        </view>
        <view class="actions">
          <button class="ghost" :disabled="busy" @tap="choosing = false">
            取消
          </button>
          <button class="primary" :disabled="busy" @tap="submitMentalPayment">
            {{ busy ? "意念传送中…" : "意念支付，我付了！" }}
          </button>
        </view>
      </view>
    </view>
    <view v-if="tab === 'create'" class="panel">
      <view class="panel-title">发布一笔账单</view>
      <view class="hint">
        请勿填写手机号、收款码、账号或地址。提交后先进行内容审核，审核不代表核实真伪。
      </view>
      <input
        v-model="form.title"
        class="input"
        maxlength="30"
        placeholder="账单名称，例如：这个月的电费"
      />
      <input
        v-model="form.amount"
        class="input"
        type="digit"
        placeholder="账单金额，最高 1000000 元"
      />
      <textarea
        v-model="form.description"
        class="textarea"
        maxlength="200"
        placeholder="简单说说这笔账单（最多 200 字）"
      />
      <button class="ghost full" @tap="pickImage">
        {{ form.image ? "重新选择凭证图片" : "添加凭证图片（选填）" }}
      </button>
      <image
        v-if="form.image"
        :src="form.image"
        class="proof"
        mode="aspectFill"
      />
      <view class="hint">
        上传前请遮盖姓名、地址、账单号等个人信息，图片会向浏览者展示。
      </view>
      <button class="primary full" :disabled="busy" @tap="submitBill">
        提交审核
      </button>
    </view>
    <view v-if="tab === 'mine'">
      <view v-if="!items.length" class="empty">还没有发布账单。</view>
      <view v-for="item in items" :key="item._id" class="list-item">
        <view class="row">
          <text>{{ item.title }}</text>
          <text>¥{{ money(item.amount) }}</text>
        </view>
        <view class="hint">
          {{ statusText(item.status) }} · 平民编号
          {{ item.publicId || "暂不可用" }}
        </view>
        <view class="hint">仅接收意念支付 · 实际收款 ¥0.00</view>
        <button
          v-if="item.status === 'pending' || item.status === 'published'"
          class="small"
          @tap="withdraw(item)"
        >
          撤回
        </button>
      </view>
    </view>
    <view v-if="tab === 'reports'">
      <view v-if="!reports.length" class="empty">没有待处理的举报。</view>
      <view v-for="report in reports" :key="report._id" class="list-item">
        <view class="row">
          <text>{{ report.billTitle }}</text>
          <text>{{ statusText(report.billStatus) }}</text>
        </view>
        <view class="desc">举报原因：{{ report.reason }}</view>
        <view class="actions">
          <button class="ghost" @tap="resolveReport(report._id, 'dismiss')">
            不下架
          </button>
          <button class="primary" @tap="resolveReport(report._id, 'remove')">
            下架账单
          </button>
        </view>
      </view>
    </view>
    <view v-if="tab === 'review'">
      <view v-if="!items.length" class="empty">没有待审核的账单。</view>
      <view v-for="item in items" :key="item._id" class="list-item">
        <view class="row">
          <text>{{ item.title }}</text>
          <text>¥{{ money(item.amount) }}</text>
        </view>
        <view class="desc">{{ item.description }}</view>
        <image
          v-if="item.image"
          class="proof"
          :src="item.image"
          mode="aspectFill"
          @tap="preview(item.image)"
        />
        <view class="actions">
          <button class="ghost" @tap="review(item, 'rejected')">拒绝</button>
          <button class="primary" @tap="review(item, 'published')">
            通过内容审核
          </button>
        </view>
      </view>
    </view>
  </view>
</template>
<script setup lang="ts">
import { ref, computed } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { callCloud, checkAdmin } from "../../utils/cloud";
type Bill = {
  _id: string;
  title: string;
  description: string;
  amount: number;
  image: string;
  status: string;
  isMine: boolean;
  publicId?: number;
};
const tab = ref("browse"),
  items = ref<Bill[]>([]),
  index = ref(0),
  choosing = ref(false),
  helpAmount = ref(""),
  busy = ref(false),
  isAdmin = ref(false);
const form = ref({ title: "", amount: "", description: "", image: "" });
const reporting = ref(false),
  reportReason = ref("");
const reports = ref<
  { _id: string; billTitle: string; billStatus: string; reason: string }[]
>([]);
const visibleBills = computed(() =>
  isAdmin.value ? items.value : items.value.filter((item) => !item.isMine),
);
const current = computed(() => visibleBills.value[index.value] || null);
const money = (n: number) => (n / 100).toFixed(2);
const validAmount = (s: string) =>
  /^\d{1,7}(\.\d{1,2})?$/.test(s) && Number(s) > 0 && Number(s) <= 1000000;
const statusText = (s: string) =>
  (
    ({
      pending: "待内容审核",
      published: "进行中",
      rejected: "内容审核未通过",
      withdrawn: "已撤回",
      removed: "已下架",
      unavailable: "账单不存在",
    }) as Record<string, string>
  )[s] || s;
async function load() {
  const actions: Record<string, string> = {
    browse: "helpList",
    mine: "helpMine",
    review: "helpPending",
    reports: "helpReports",
  };
  if (!actions[tab.value]) return;
  const r = await callCloud(actions[tab.value]);
  if (r.code === 0) {
    if (tab.value === "reports") reports.value = r.data || [];
    else items.value = r.data || [];
    index.value = 0;
  } else uni.showToast({ title: r.msg || "加载失败", icon: "none" });
}
onShow(() => {
  checkAdmin()
    .then((r) => {
      isAdmin.value = !!(r.data && (r.data.isAdmin || r.data.role === "admin"));
    })
    .catch(() => {});
  load().catch(() => {});
});
async function selectTab(t: string) {
  tab.value = t;
  choosing.value = false;
  reporting.value = false;
  items.value = [];
  await load();
}
function skip() {
  if (busy.value) return;
  choosing.value = false;
  reporting.value = false;
  index.value++;
}
function choose() {
  if (!current.value || current.value.isMine || busy.value) return;
  reporting.value = false;
  choosing.value = true;
  helpAmount.value = "";
}
let startX = 0;
function touchStart(e: any) {
  startX = e.changedTouches[0].clientX;
}
function touchEnd(e: any) {
  const d = e.changedTouches[0].clientX - startX;
  if (d < -80) skip();
  if (d > 80) choose();
}
function openReport() {
  if (!current.value || current.value.isMine) return;
  choosing.value = false;
  reportReason.value = "";
  reporting.value = true;
}
async function submitReport() {
  if (!current.value || busy.value) return;
  if (!reportReason.value.trim())
    return uni.showToast({ title: "请填写举报原因", icon: "none" });
  busy.value = true;
  try {
    const r = await callCloud("helpReport", {
      id: current.value._id,
      reason: reportReason.value,
    });
    if (r.code !== 0) throw new Error(r.msg || "提交失败");
    reporting.value = false;
    uni.showToast({ title: "举报已提交", icon: "success" });
  } catch (e: any) {
    uni.showToast({ title: e.message || "提交失败", icon: "none" });
  } finally {
    busy.value = false;
  }
}
async function resolveReport(id: string, decision: string) {
  if (busy.value) return;
  uni.showModal({
    title: decision === "remove" ? "下架账单？" : "结束处理？",
    content:
      decision === "remove"
        ? "账单将从浏览列表中移除。"
        : "该举报将标记为已处理。",
    success: async (result) => {
      if (!result.confirm || busy.value) return;
      busy.value = true;
      try {
        const r = await callCloud("helpResolveReport", { id, decision });
        if (r.code !== 0) throw new Error(r.msg || "处理失败");
        await load();
      } catch (e: any) {
        uni.showToast({ title: e.message || "处理失败", icon: "none" });
      } finally {
        busy.value = false;
      }
    },
  });
}
function preview(url: string) {
  uni.previewImage({ urls: [url] });
}
function pickImage() {
  uni.chooseImage({
    count: 1,
    success: (r) => {
      form.value.image = r.tempFilePaths[0];
    },
  });
}
async function submitBill() {
  if (busy.value) return;
  if (
    !form.value.title.trim() ||
    !form.value.description.trim() ||
    !validAmount(form.value.amount)
  )
    return uni.showToast({ title: "请填写完整信息和有效金额", icon: "none" });
  busy.value = true;
  try {
    let image = "";
    if (form.value.image) {
      const r = await wx.cloud.uploadFile({
        cloudPath: `help-proofs/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`,
        filePath: form.value.image,
      });
      image = r.fileID;
    }
    const r = await callCloud("helpCreate", { ...form.value, image });
    if (r.code !== 0) throw new Error(r.msg || "提交失败");
    form.value = { title: "", amount: "", description: "", image: "" };
    uni.showToast({ title: "已提交审核", icon: "success" });
    await selectTab("mine");
  } catch (e: any) {
    uni.showToast({ title: e.message || "提交失败", icon: "none" });
  } finally {
    busy.value = false;
  }
}
async function submitMentalPayment() {
  if (!current.value || current.value.isMine || busy.value) return;
  if (
    !validAmount(helpAmount.value) ||
    Math.round(Number(helpAmount.value) * 100) > current.value.amount
  )
    return uni.showToast({
      title: "金额需大于零且不超过账单金额",
      icon: "none",
    });
  const billId = current.value._id;
  const amount = Math.round(Number(helpAmount.value) * 100);
  busy.value = true;
  try {
    // 沿用心意记录接口，意念支付不调用任何真实支付能力。
    const r = await callCloud("helpInterest", {
      id: billId,
      amount: helpAmount.value,
    });
    if (r.code !== 0) throw new Error(r.msg || "意念支付失败，请重试");
    if (tab.value === "browse" && current.value?._id === billId) {
      choosing.value = false;
      reporting.value = false;
      index.value++;
    }
    uni.showModal({
      title: "意念支付成功！",
      content: `你已意念支付 ¥${money(amount)}，心意已送达！实际扣款 ¥0.00，钱包毫发无伤。`,
      showCancel: false,
    });
  } catch (e: any) {
    uni.showToast({ title: e.message || "意念支付失败，请重试", icon: "none" });
  } finally {
    busy.value = false;
  }
}
async function withdraw(item: Bill) {
  const r = await callCloud("helpWithdraw", { id: item._id });
  if (r.code === 0) await load();
  else uni.showToast({ title: r.msg || "操作失败", icon: "none" });
}
async function review(item: Bill, status: string) {
  const r = await callCloud("helpReview", { id: item._id, status });
  if (r.code === 0) await load();
  else uni.showToast({ title: r.msg || "操作失败", icon: "none" });
}
</script>
<style lang="scss" scoped>
.page {
  min-height: 100vh;
  background: #071724;
  color: #e9f5fa;
  padding: 36rpx 30rpx 80rpx;
  box-sizing: border-box;
}
.hero {
  padding: 28rpx 4rpx;
}
.eyebrow {
  font-size: 20rpx;
  letter-spacing: 4rpx;
  color: #6ac7d7;
}
.title {
  font-size: 58rpx;
  font-weight: 700;
  margin-top: 14rpx;
}
.subtitle,
.hint,
.swipe-hint {
  color: #9cb5c1;
  font-size: 24rpx;
  line-height: 1.6;
}
.subtitle {
  margin-top: 12rpx;
}
.notice {
  padding: 22rpx;
  border-radius: 16rpx;
  background: #233b43;
  color: #c8e5df;
  font-size: 23rpx;
  line-height: 1.6;
}
.tabs {
  display: flex;
  gap: 12rpx;
  margin: 28rpx 0;
  flex-wrap: wrap;
}
.tab {
  padding: 14rpx 20rpx;
  border: 1rpx solid #365260;
  border-radius: 30rpx;
  color: #adcad4;
  font-size: 24rpx;
}
.tab.active {
  background: #b1e8d8;
  color: #092c2c;
  border-color: #b1e8d8;
}
.bill,
.panel,
.list-item {
  background: #102c38;
  border: 1rpx solid #345563;
  border-radius: 24rpx;
  padding: 30rpx;
  margin-bottom: 22rpx;
}
.report-button {
  display: inline-block;
  margin: 20rpx 0 0;
  padding: 0 22rpx;
  border: 1rpx solid #6b8390;
  border-radius: 28rpx;
  background: transparent;
  color: #b5cbd1;
  font-size: 22rpx;
  line-height: 2.3;
}
.bill {
  min-height: 410rpx;
}
.bill-meta,
.payment-note {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16rpx;
}
.status {
  color: #9fe9c6;
  font-size: 22rpx;
}
.payment-note {
  margin: 26rpx 0 18rpx;
  font-size: 22rpx;
  color: #abcbd2;
  flex-wrap: wrap;
}
.label {
  font-size: 22rpx;
  color: #7dc8bd;
}
.bill-title {
  font-size: 38rpx;
  font-weight: 600;
  margin-top: 22rpx;
}
.amount {
  font-size: 68rpx;
  font-weight: 700;
  color: #b6f1dd;
  margin: 20rpx 0;
}
.desc {
  font-size: 28rpx;
  line-height: 1.7;
  word-break: break-all;
  margin: 20rpx 0;
}
.proof {
  width: 100%;
  height: 240rpx;
  border-radius: 14rpx;
  margin: 18rpx 0;
}
.actions {
  display: flex;
  gap: 18rpx;
  margin-top: 24rpx;
}
.actions button {
  flex: 1;
}
.primary,
.ghost,
.small {
  border: 0;
  border-radius: 40rpx;
  font-size: 25rpx;
}
.primary {
  background: #b1e8d8;
  color: #12332e;
}
.ghost,
.small {
  background: #284552;
  color: #dceff1;
}
.full {
  margin: 20rpx 0;
  width: 100%;
}
.swipe-hint {
  text-align: center;
  margin: 20rpx;
}
.panel-title {
  font-size: 32rpx;
  font-weight: 600;
  margin-bottom: 14rpx;
}
.input,
.textarea {
  box-sizing: border-box;
  background: #071d28;
  color: white;
  border: 1rpx solid #365866;
  border-radius: 14rpx;
  padding: 20rpx;
  margin: 20rpx 0;
  width: 100%;
  font-size: 27rpx;
}
.input {
  height: 80rpx;
}
.textarea {
  height: 180rpx;
}
.empty {
  text-align: center;
  padding: 100rpx 20rpx;
  color: #a2bbc5;
}
.row {
  display: flex;
  justify-content: space-between;
  font-size: 30rpx;
}
.small {
  display: inline-block;
  margin-top: 18rpx;
  padding: 0 24rpx;
  font-size: 23rpx;
}
</style>
