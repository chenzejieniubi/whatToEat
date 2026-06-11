<template>
  <view class="review-page">
    <scroll-view scroll-y class="scroll-area" show-scrollbar="false">
      <view class="page-body">
        <view v-if="loading" class="loading-wrap">
          <text>加载中...</text>
        </view>
        <view v-else-if="pendingList.length === 0" class="empty-wrap">
          <text>暂无待审核食谱</text>
        </view>
        <view v-else class="recipe-list">
          <view
            v-for="item in pendingList"
            :key="item._id"
            class="recipe-card"
          >
            <!-- 卡片头部：封面缩略图 + 标题 + 点击展开 -->
            <view class="recipe-header" @tap="toggleExpand(item._id)">
              <image
                v-if="getCover(item)"
                class="header-thumb"
                :src="getCover(item)"
                mode="aspectFill"
              />
              <view v-else class="header-thumb-placeholder" />
              <view class="header-info">
                <text class="recipe-title">{{ getTitle(item) }}</text>
                <text class="recipe-meta-hint">
                  {{ getAuthorNickname(item) }}
                  <text v-if="getServings(item)"> · {{ getServings(item) }}</text>
                  <text v-if="getCookTime(item)"> · {{ getCookTime(item) }}</text>
                </text>
              </view>
              <text class="expand-icon">{{ expandedId === item._id ? '▲' : '▼' }}</text>
            </view>

            <!-- 展开详情：精简完整 -->
            <view v-if="expandedId === item._id" class="recipe-detail">
              <!-- 封面大图 -->
              <view v-if="getCover(item)" class="detail-cover-wrap">
                <image class="detail-cover" :src="getCover(item)" mode="aspectFill" />
              </view>

              <!-- 基础信息行 -->
              <view class="meta-row">
                <view v-if="getCategory(item)" class="meta-chip">
                  <text class="meta-chip-label">分类</text>
                  <text class="meta-chip-value">{{ getCategory(item) }}</text>
                </view>
                <view v-if="getDifficulty(item)" class="meta-chip">
                  <text class="meta-chip-label">难度</text>
                  <text class="meta-chip-value">{{ getDifficulty(item) }}</text>
                </view>
                <view v-if="getServings(item)" class="meta-chip">
                  <text class="meta-chip-label">份量</text>
                  <text class="meta-chip-value">{{ getServings(item) }}</text>
                </view>
                <view v-if="getCookTime(item)" class="meta-chip">
                  <text class="meta-chip-label">时间</text>
                  <text class="meta-chip-value">{{ getCookTime(item) }}</text>
                </view>
              </view>

              <!-- 简介 -->
              <view v-if="getDesc(item)" class="recipe-desc">
                <text class="section-label">简介</text>
                <text class="desc-text">{{ getDesc(item) }}</text>
              </view>

              <!-- 设备 -->
              <view v-if="getEquipment(item)" class="recipe-equipment">
                <text class="section-label">烹饪设备</text>
                <text class="equipment-text">{{ getEquipment(item) }}</text>
              </view>

              <!-- 食材 -->
              <view v-if="getIngredients(item).length" class="recipe-section">
                <text class="section-label">食材清单</text>
                <view class="ingredient-grid">
                  <view
                    v-for="(ing, idx) in getIngredients(item)"
                    :key="idx"
                    class="ingredient-row"
                  >
                    <text class="ing-name">{{ ing.name }}</text>
                    <text class="ing-amount">{{ ing.amount }}</text>
                  </view>
                </view>
              </view>

              <!-- 步骤 -->
              <view v-if="getSteps(item).length" class="recipe-section">
                <text class="section-label">烹饪步骤</text>
                <view
                  v-for="(step, idx) in getSteps(item)"
                  :key="idx"
                  class="step-item"
                >
                  <view class="step-head">
                    <text class="step-num">{{ idx + 1 }}</text>
                    <text class="step-text">{{ step.text }}</text>
                  </view>
                  <image
                    v-if="step.image"
                    class="step-image"
                    :src="step.image"
                    mode="aspectFill"
                  />
                </view>
              </view>
              <view v-else class="recipe-section empty-section">
                <text class="section-label">烹饪步骤</text>
                <text class="empty-section-text">暂无步骤</text>
              </view>

              <!-- 小贴士 -->
              <view v-if="getTips(item)" class="recipe-tips">
                <text class="section-label">小贴士</text>
                <view class="tips-card">
                  <text class="tips-text">{{ getTips(item) }}</text>
                </view>
              </view>

              <!-- 操作按钮 -->
              <view class="action-row">
                <button class="btn-reject" @tap.stop="onReject(item)">拒绝</button>
                <button class="btn-approve" @tap.stop="onApprove(item)">通过</button>
              </view>
            </view>
          </view>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import {
  getPendingRecipes,
  approveRecipe,
  rejectRecipe,
} from "@/utils/cloud";

const pendingList = ref<any[]>([]);
const loading = ref(false);
const expandedId = ref<string | null>(null);

const showToast = (title: string) => {
  uni.showToast({ title, icon: "none" });
};

/* ── 字段兼容读取（后端可能返回不同字段名） ── */
const normalizeText = (value: unknown, fallback = "") => {
  if (typeof value === "string") return value.trim() || fallback;
  if (value === null || value === undefined) return fallback;
  return String(value).trim() || fallback;
};

const parseMaybeArray = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string") return [];
  const text = value.trim();
  if (!text) return [];

  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // 兼容以换行录入的旧数据。
  }

  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
};

const getTitle = (r: any) => normalizeText(r.title ?? r.name ?? r.recipeName, "未命名食谱");
const getAuthorNickname = (r: any) =>
  normalizeText(
    r.authorNickname ?? r.authorNickName ?? r.nickname ?? r.nickName ?? r.authorName,
    "匿名",
  );
const getCover = (r: any) => r.coverUrl || r.cover || r.image || r.imageUrl || "";
const getDesc = (r: any) => r.desc || r.description || "";
const getCategory = (r: any) => r.category || "";
const getDifficulty = (r: any) => r.difficulty || "";
const getServings = (r: any) => (r.servings ? String(r.servings) : "");
const getCookTime = (r: any) => r.cookTime || r.duration || "";
const getEquipment = (r: any) => r.equipment || "";
const getTips = (r: any) => r.tips || "";

const getIngredients = (r: any): { name: string; amount: string }[] => {
  return parseMaybeArray(r.ingredients)
    .map((ing: any) => ({
      name: typeof ing === "string" ? ing : normalizeText(ing?.name ?? ing?.title),
      amount: typeof ing === "string" ? "" : normalizeText(ing?.amount ?? ing?.value ?? ing?.weight),
    }))
    .filter((ing) => ing.name || ing.amount);
};

const getSteps = (r: any): { text: string; image: string }[] => {
  return parseMaybeArray(r.steps ?? r.cookSteps ?? r.stepList)
    .map((s: any) => ({
      text: typeof s === "string" ? s : normalizeText(s?.text ?? s?.desc ?? s?.description ?? s?.content),
      image: typeof s === "string" ? "" : normalizeText(s?.image ?? s?.imageUrl ?? s?.cover),
    }))
    .filter((step) => step.text || step.image);
};

/* ── 加载 & 操作 ── */
const loadPendingRecipes = async () => {
  loading.value = true;
  try {
    const res = await getPendingRecipes();
    if (res.code === 0) {
      pendingList.value = res.data || [];
    } else {
      showToast(res.msg || "加载失败");
    }
  } catch {
    showToast("加载待审核列表异常");
  } finally {
    loading.value = false;
  }
};

const toggleExpand = (id: string) => {
  expandedId.value = expandedId.value === id ? null : id;
};

const onApprove = async (item: any) => {
  try {
    const res = await approveRecipe(item._id);
    if (res.code === 0) {
      showToast("已通过");
      pendingList.value = pendingList.value.filter((r) => r._id !== item._id);
      expandedId.value = null;
    } else {
      showToast(res.msg || "操作失败");
    }
  } catch {
    showToast("操作失败");
  }
};

const onReject = async (item: any) => {
  uni.showModal({
    title: "确认拒绝",
    content: `确定拒绝「${getTitle(item)}」的推荐申请？`,
    success: async (modalRes) => {
      if (!modalRes.confirm) return;
      try {
        const res = await rejectRecipe(item._id);
        if (res.code === 0) {
          showToast("已拒绝");
          pendingList.value = pendingList.value.filter((r) => r._id !== item._id);
          expandedId.value = null;
        } else {
          showToast(res.msg || "操作失败");
        }
      } catch {
        showToast("操作失败");
      }
    },
  });
};

onMounted(() => {
  uni.setNavigationBarTitle({ title: "审核推荐食谱" });
  loadPendingRecipes();
});
</script>

<style scoped lang="scss">
page {
  background: #eef2f7;
}

.review-page {
  min-height: 100vh;
  background: #eef2f7;
}

.scroll-area {
  height: 100vh;
}

.page-body {
  padding: 24rpx 28rpx 40rpx;
}

.loading-wrap,
.empty-wrap {
  padding: 80rpx 0;
  text-align: center;
  color: #9ca3af;
  font-size: 28rpx;
}

.recipe-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

/* ── 卡片 ── */
.recipe-card {
  background: rgba(255, 255, 255, 0.92);
  border-radius: 24rpx;
  overflow: hidden;
  box-shadow: 0 8rpx 24rpx rgba(79, 92, 111, 0.06);
}

.recipe-header {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 24rpx;
}

.header-thumb {
  width: 88rpx;
  height: 88rpx;
  border-radius: 16rpx;
  flex-shrink: 0;
}

.header-thumb-placeholder {
  width: 88rpx;
  height: 88rpx;
  border-radius: 16rpx;
  flex-shrink: 0;
  background: linear-gradient(135deg, #e0f7fa, #b2ebf2);
}

.header-info {
  flex: 1;
  min-width: 0;
}

.recipe-title {
  font-size: 30rpx;
  font-weight: 700;
  color: #0f1115;
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recipe-meta-hint {
  font-size: 22rpx;
  color: #9ca3af;
  margin-top: 8rpx;
  display: block;
}

.expand-icon {
  font-size: 24rpx;
  color: #9ca3af;
  padding: 8rpx 16rpx;
  flex-shrink: 0;
}

/* ── 展开详情 ── */
.recipe-detail {
  padding: 0 24rpx 28rpx;
  border-top: 1rpx solid rgba(0, 0, 0, 0.05);
}

.detail-cover-wrap {
  margin-top: 20rpx;
  border-radius: 20rpx;
  overflow: hidden;
}

.detail-cover {
  width: 100%;
  height: 360rpx;
}

/* ── 基础信息行 ── */
.meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-top: 20rpx;
}

.meta-chip {
  display: flex;
  align-items: center;
  gap: 6rpx;
  background: rgba(34, 183, 200, 0.08);
  padding: 8rpx 18rpx;
  border-radius: 999rpx;
}

.meta-chip-label {
  font-size: 22rpx;
  color: #22b7c8;
  font-weight: 600;
}

.meta-chip-value {
  font-size: 22rpx;
  color: #4b5563;
}

/* ── 通用标签 ── */
.section-label {
  font-size: 24rpx;
  font-weight: 700;
  color: #22b7c8;
  margin-bottom: 12rpx;
  display: block;
}

/* ── 简介 ── */
.recipe-desc {
  margin-top: 24rpx;
}

.desc-text {
  font-size: 26rpx;
  color: #4b5563;
  line-height: 1.6;
}

/* ── 设备 ── */
.recipe-equipment {
  margin-top: 20rpx;
}

.equipment-text {
  font-size: 26rpx;
  color: #4b5563;
}

/* ── 食材 ── */
.recipe-section {
  margin-top: 24rpx;
}

.ingredient-grid {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.ingredient-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12rpx 16rpx;
  background: rgba(34, 183, 200, 0.04);
  border-radius: 12rpx;
}

.ing-name {
  font-size: 26rpx;
  color: #1a1a2e;
  font-weight: 500;
}

.ing-amount {
  font-size: 24rpx;
  color: #7c8491;
}

/* ── 步骤 ── */
.step-item {
  margin-bottom: 20rpx;
}

.step-head {
  display: flex;
  gap: 14rpx;
  align-items: flex-start;
}

.step-num {
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #41d7c5, #22b7c8);
  color: #fff;
  font-size: 24rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.step-text {
  flex: 1;
  font-size: 26rpx;
  color: #4b5563;
  line-height: 1.6;
  padding-top: 6rpx;
}

.step-image {
  width: 100%;
  height: 260rpx;
  border-radius: 16rpx;
  margin-top: 12rpx;
}

.empty-section {
  padding: 20rpx 0;
}

.empty-section-text {
  font-size: 26rpx;
  color: #9ca3af;
}

/* ── 小贴士 ── */
.recipe-tips {
  margin-top: 24rpx;
}

.tips-card {
  background: rgba(255, 193, 7, 0.08);
  border-left: 6rpx solid #ffb300;
  padding: 20rpx 24rpx;
  border-radius: 0 16rpx 16rpx 0;
}

.tips-text {
  font-size: 26rpx;
  color: #4b5563;
  line-height: 1.6;
}

/* ── 操作按钮 ── */
.action-row {
  display: flex;
  gap: 20rpx;
  margin-top: 28rpx;
}

.btn-reject,
.btn-approve {
  flex: 1;
  border-radius: 999rpx;
  font-size: 28rpx;
  font-weight: 600;
  padding: 0;
  line-height: 80rpx;
  height: 80rpx;
  text-align: center;
  border: none;
}

.btn-reject {
  background: #f0f1f3;
  color: #6b7280;
}

.btn-approve {
  background: linear-gradient(135deg, #41d7c5, #22b7c8);
  color: #fff;
}
</style>
