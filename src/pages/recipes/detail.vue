<template>
  <view class="detail-page">
    <view class="top-bar">
      <view class="nav-btn back-btn" @tap="goBack" />
      <text class="nav-title">{{ recipe.title }}</text>
      <button class="nav-btn share-btn" open-type="share" />
    </view>

    <scroll-view class="detail-scroll" scroll-y show-scrollbar="false">
      <image class="cover-image" :src="recipe.image" mode="aspectFill" />

      <view class="content">
        <text class="intro">{{ recipe.desc }}</text>

        <view class="meta-row">
          <text>份量：{{ recipe.servings }}</text>
          <text>时间：{{ recipe.cookTime }}</text>
        </view>

        <view class="section">
          <text class="section-title">准备食材</text>
          <view class="ingredient-table">
            <view
              v-for="ingredient in recipe.ingredients"
              :key="ingredient.name"
              class="ingredient-row"
            >
              <text>{{ ingredient.name }}</text>
              <text>{{ ingredient.amount }}</text>
            </view>
          </view>
        </view>

        <view class="section">
          <view class="section-head">
            <text class="section-title">烹饪设备</text>
            <text class="section-note">此食谱适用于以下设备</text>
          </view>

          <view
            v-for="device in devices"
            :key="device.name"
            class="device-row"
          >
            <image class="device-image" :src="device.image" mode="aspectFit" />
            <text class="device-name">{{ device.name }}</text>
            <text class="buy-text">有品购买</text>
            <text class="chevron">›</text>
          </view>
        </view>

        <view class="section">
          <text class="section-title">操作步骤</text>
          <view
            v-for="(step, index) in recipe.steps"
            :key="`${index}-${step.text}`"
            class="step-block"
          >
            <text class="step-text">{{ index + 1 }}.{{ step.text }}</text>
            <image
              v-if="step.image"
              class="step-image"
              :src="step.image"
              mode="aspectFill"
            />
          </view>
        </view>

        <view class="section tips-section">
          <text class="section-title">小贴士</text>
          <view class="tips-card">
            <text>{{ recipe.tips }}</text>
          </view>
        </view>
      </view>
    </scroll-view>

    <view class="bottom-actions">
      <view class="quick-actions">
        <button
          v-if="canEditRecipe"
          class="quick-btn edit-btn"
          @tap="goToEditRecipe"
        >
          编辑
        </button>
        <button class="quick-btn collect-btn" @tap="toggleCollect">
          {{ isCollected ? "已收藏" : "收藏" }}
        </button>
        <button
          class="quick-btn recommend-btn"
          :class="{ 'is-disabled': !canShareToRecommend }"
          @tap="handleShareToRecommend"
        >
          {{ recommendActionText }}
        </button>
        <button
          v-if="canDeleteRecipe"
          class="quick-btn delete-btn"
          @tap="handleDeleteRecipe"
        >
          删除
        </button>
      </view>
      <button class="cook-btn" @tap="startCooking">开始烹饪</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { deleteRecipe, getRecipeDetail, shareRecipeToRecommend } from "@/utils/cloud";

type Ingredient = {
  name: string;
  amount: string;
};

type Step = {
  text: string;
  image?: string;
};

type RecipeDetail = {
  id?: string;
  title: string;
  desc: string;
  image: string;
  cookTime: string;
  servings: string;
  ingredients: Ingredient[];
  steps: Step[];
  tips: string;
  reviewStatus?: string | null;
  recommendReviewStatus?: string | null;
  shareToRecommend?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
};

type RecipeApiDetail = {
  _id?: string;
  id?: string;
  title?: string;
  name?: string;
  desc?: string;
  description?: string;
  image?: string;
  cover?: string;
  imageUrl?: string;
  cookTime?: string;
  duration?: string;
  servings?: string | number;
  ingredients?: unknown[];
  steps?: unknown[];
  tips?: string;
  reviewStatus?: string | null;
  recommendReviewStatus?: string | null;
  shareToRecommend?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
};

const defaultRecipe: RecipeDetail = {
  title: "南瓜小米粥",
  desc:
    "南瓜的营养成分较全，营养价值也较高。嫩南瓜中维生素C及葡萄糖含量比老南瓜丰富。老南瓜钙、铁、胡萝卜素含量较高。这些对防治哮喘病均较有利。而南瓜小米粥即可护理肠胃，又可清火滋阴。",
  image: "/static/recipes/hero-bowl.svg",
  cookTime: "60分钟",
  servings: "2人",
  ingredients: [
    { name: "糖", amount: "适量" },
    { name: "小米", amount: "1/2杯" },
    { name: "南瓜", amount: "100克" },
  ],
  steps: [
    { text: "准备好食材原料。", image: "/static/recipes/rice.svg" },
    {
      text: "南瓜去皮去籽切小块。小米洗净后与南瓜同时放入锅中，水加到水位线：稠粥1/2的刻度，开始烹饪。",
      image: "/static/recipes/soup.svg",
    },
    {
      text: "完成后可根据个人口味放入适量的糖调味。",
      image: "/static/recipes/hero-bowl.svg",
    },
  ],
  tips:
    "中医学认为：南瓜味甘，性温，具有补中益气、消痰止咳的功能，可治气虚乏力、肋间神经痛、疟疾、痢疾等症，但体胃热炽盛者应少食。",
};

const devices = [
  { name: "米家智能小饭煲2", image: "/static/recipes/rice.svg" },
  { name: "米家小饭煲", image: "/static/recipes/hero-bowl.svg" },
];

const recipe = ref<RecipeDetail>({ ...defaultRecipe });
const isCollected = ref(false);

const normalizeText = (value: unknown, fallback = "") => {
  if (typeof value === "string") {
    return value.trim() || fallback;
  }

  if (value === null || value === undefined) {
    return fallback;
  }

  return String(value).trim() || fallback;
};

const resolveImage = (imagePath?: string) => {
  if (!imagePath) {
    return defaultRecipe.image;
  }

  if (imagePath.startsWith("cloud://") || imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
    return imagePath;
  }

  if (imagePath.startsWith("/")) {
    return imagePath;
  }

  return `/${imagePath.replace(/^\.\//, "")}`;
};

const normalizeIngredients = (ingredients?: unknown[]): Ingredient[] => {
  if (!Array.isArray(ingredients) || ingredients.length === 0) {
    return defaultRecipe.ingredients;
  }

  return ingredients.map((item) => {
    if (typeof item === "string") {
      const [name, ...amountParts] = item.trim().split(/\s+/);
      return {
        name: name || "食材",
        amount: amountParts.join(" ") || "适量",
      };
    }

    if (item && typeof item === "object") {
      const data = item as { name?: unknown; title?: unknown; amount?: unknown; value?: unknown; weight?: unknown };
      return {
        name: normalizeText(data.name ?? data.title, "食材"),
        amount: normalizeText(data.amount ?? data.value ?? data.weight, "适量"),
      };
    }

    return { name: normalizeText(item, "食材"), amount: "适量" };
  });
};

const normalizeSteps = (steps?: unknown[], coverImage?: string): Step[] => {
  if (!Array.isArray(steps) || steps.length === 0) {
    return defaultRecipe.steps;
  }

  return steps.map((item, index) => {
    if (typeof item === "string") {
      return {
        text: item,
        image: index === steps.length - 1 ? coverImage : undefined,
      };
    }

    if (item && typeof item === "object") {
      const data = item as { text?: unknown; desc?: unknown; content?: unknown; image?: string; cover?: string };
      return {
        text: normalizeText(data.text ?? data.desc ?? data.content, "按步骤完成烹饪。"),
        image: resolveImage(data.image || data.cover),
      };
    }

    return { text: normalizeText(item, "按步骤完成烹饪。") };
  });
};

const normalizeRecipe = (item: RecipeApiDetail): RecipeDetail => {
  const image = resolveImage(item.image || item.cover || item.imageUrl);

  return {
    id: item._id || item.id,
    title: normalizeText(item.title) || normalizeText(item.name, defaultRecipe.title),
    desc: normalizeText(item.desc) || normalizeText(item.description, defaultRecipe.desc),
    image,
    cookTime: normalizeText(item.cookTime || item.duration, defaultRecipe.cookTime),
    servings: normalizeText(item.servings, defaultRecipe.servings),
    ingredients: normalizeIngredients(item.ingredients),
    steps: normalizeSteps(item.steps, image),
    tips: normalizeText(item.tips, defaultRecipe.tips),
    reviewStatus: item.reviewStatus,
    recommendReviewStatus: item.recommendReviewStatus,
    shareToRecommend: item.shareToRecommend,
    canEdit: Boolean(item.canEdit),
    canDelete: Boolean(item.canDelete),
  };
};

const canEditRecipe = computed(() => Boolean(recipe.value.id && recipe.value.canEdit));

const canDeleteRecipe = computed(() => Boolean(recipe.value.id && recipe.value.canDelete));

const recommendStatus = computed(() => {
  const status = recipe.value.recommendReviewStatus || recipe.value.reviewStatus;

  if (status === "approved") {
    return "shared";
  }

  if (status === "pending") {
    return "pending";
  }

  return "unshared";
});

const canShareToRecommend = computed(() => recommendStatus.value === "unshared");

const recommendActionText = computed(() => {
  if (recommendStatus.value === "shared") {
    return "已分享";
  }

  if (recommendStatus.value === "pending") {
    return "审核中";
  }

  return "分享到推荐";
});

const goToEditRecipe = () => {
  if (!recipe.value.id || !canEditRecipe.value) {
    uni.showToast({ title: "当前食谱不可编辑", icon: "none" });
    return;
  }

  uni.navigateTo({ url: `/pages/recipes/create?id=${encodeURIComponent(recipe.value.id)}` });
};

const loadCachedRecipe = () => {
  const cached = uni.getStorageSync("current_recipe_detail");
  if (cached && typeof cached === "object") {
    recipe.value = normalizeRecipe(cached as RecipeApiDetail);
  }
};

const loadRecipeDetail = async (id?: string) => {
  loadCachedRecipe();

  if (!id) {
    return;
  }

  try {
    const res = await getRecipeDetail(id);
    if (res.code === 0 && res.data) {
      recipe.value = normalizeRecipe(res.data as RecipeApiDetail);
    }
  } catch (error) {
    console.error("获取食谱详情异常", error);
  }
};

const goBack = () => {
  const pages = getCurrentPages();
  if (pages.length > 1) {
    uni.navigateBack();
    return;
  }

  uni.switchTab({ url: "/pages/recipes/index" });
};

const toggleCollect = () => {
  isCollected.value = !isCollected.value;
  uni.showToast({
    title: isCollected.value ? "已添加收藏" : "已取消收藏",
    icon: "none",
  });
};

const startCooking = () => {
  uni.showToast({ title: "开始烹饪", icon: "none" });
};

const handleShareToRecommend = async () => {
  if (!canShareToRecommend.value) {
    return;
  }

  if (!recipe.value.id) {
    uni.showToast({ title: "食谱信息不完整", icon: "none" });
    return;
  }

  try {
    const res = await shareRecipeToRecommend(recipe.value.id);
    if (res.code !== 0) {
      uni.showToast({ title: res.msg || "分享失败", icon: "none" });
      return;
    }

    recipe.value = {
      ...recipe.value,
      recommendReviewStatus: "pending",
      shareToRecommend: true,
    };
    uni.setStorageSync("current_recipe_detail", recipe.value);
    uni.showToast({ title: "已提交审核", icon: "success" });
  } catch (error) {
    console.error("分享食谱到推荐失败", error);
    uni.showToast({ title: "分享失败，请稍后再试", icon: "none" });
  }
};

const handleDeleteRecipe = () => {
  if (!recipe.value.id || !canDeleteRecipe.value) {
    uni.showToast({ title: "没有删除权限", icon: "none" });
    return;
  }

  uni.showModal({
    title: "删除食谱",
    content: `确定删除「${recipe.value.title}」吗？删除后不可恢复。`,
    confirmText: "删除",
    confirmColor: "#e5484d",
    success: async (modalRes) => {
      if (!modalRes.confirm || !recipe.value.id) return;

      try {
        const res = await deleteRecipe(recipe.value.id);
        if (res.code !== 0) {
          uni.showToast({ title: res.msg || "删除失败", icon: "none" });
          return;
        }

        uni.removeStorageSync("current_recipe_detail");
        uni.showToast({ title: "已删除", icon: "success" });
        setTimeout(goBack, 700);
      } catch (error) {
        console.error("删除食谱失败", error);
        uni.showToast({ title: "删除失败，请稍后再试", icon: "none" });
      }
    },
  });
};

onLoad((options) => {
  loadRecipeDetail(options?.id);
});
</script>

<style lang="scss">
page {
  min-height: 100%;
  background: #fff;
}
</style>

<style scoped lang="scss">
.detail-page {
  min-height: 100%;
  background: #fff;
  color: #111;
}

.top-bar {
  position: sticky;
  top: 0;
  z-index: 10;
  display: grid;
  grid-template-columns: 88rpx 1fr 88rpx;
  align-items: center;
  height: 92rpx;
  padding-top: var(--status-bar-height);
  background: rgba(255, 255, 255, 0.96);
}

.nav-title {
  text-align: center;
  font-size: 34rpx;
  font-weight: 700;
  color: #111;
}

.nav-btn {
  position: relative;
  width: 88rpx;
  height: 88rpx;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  border-radius: 0;

  &::after {
    border: 0;
  }
}

.back-btn::before {
  content: "";
  position: absolute;
  left: 36rpx;
  top: 30rpx;
  width: 24rpx;
  height: 24rpx;
  border-left: 4rpx solid #222;
  border-bottom: 4rpx solid #222;
  transform: rotate(45deg);
}

.share-btn::before {
  content: "";
  position: absolute;
  left: 34rpx;
  top: 32rpx;
  width: 22rpx;
  height: 28rpx;
  border: 4rpx solid #222;
  border-top: 0;
  border-radius: 0 0 10rpx 10rpx;
}

.share-btn::after {
  content: "";
  position: absolute;
  left: 42rpx;
  top: 22rpx;
  width: 14rpx;
  height: 14rpx;
  border-left: 4rpx solid #222;
  border-top: 4rpx solid #222;
  transform: rotate(45deg);
}

.detail-scroll {
  height: calc(100vh - 92rpx - var(--status-bar-height));
  padding-bottom: 220rpx;
  box-sizing: border-box;
}

.cover-image {
  width: 100%;
  height: 488rpx;
  background: #ececec;
}

.content {
  padding: 58rpx 48rpx 240rpx;
}

.intro {
  display: block;
  font-size: 30rpx;
  line-height: 1.66;
  font-weight: 700;
  color: #111;
}

.meta-row {
  display: flex;
  gap: 28rpx;
  margin-top: 24rpx;
  font-size: 24rpx;
  color: #999;
}

.section {
  margin-top: 78rpx;
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 20rpx;
}

.section-title {
  display: block;
  font-size: 32rpx;
  line-height: 1.2;
  font-weight: 800;
  color: #111;
}

.section-note {
  font-size: 22rpx;
  color: #b5b5b5;
}

.ingredient-table {
  margin-top: 28rpx;
}

.ingredient-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-height: 52rpx;
  padding: 0 24rpx;
  background: #fafafa;
  font-size: 28rpx;
  color: #666;

  &:nth-child(2n) {
    background: #f7f7f7;
  }
}

.device-row {
  display: grid;
  grid-template-columns: 112rpx 1fr auto 28rpx;
  align-items: center;
  column-gap: 22rpx;
  min-height: 134rpx;
}

.device-image {
  width: 88rpx;
  height: 88rpx;
  justify-self: center;
}

.device-name {
  font-size: 30rpx;
  font-weight: 800;
  color: #111;
}

.buy-text {
  font-size: 24rpx;
  color: #aaa;
}

.chevron {
  font-size: 44rpx;
  color: #aaa;
  line-height: 1;
}

.step-block {
  margin-top: 36rpx;
}

.step-text {
  display: block;
  font-size: 28rpx;
  line-height: 1.55;
  color: #666;
}

.step-image {
  width: 100%;
  height: 430rpx;
  margin-top: 14rpx;
  background: #f0f0f0;
}

.tips-section {
  margin-top: 66rpx;
}

.tips-card {
  margin-top: 30rpx;
  padding: 30rpx 28rpx;
  background: #fafafa;
  font-size: 28rpx;
  line-height: 1.75;
  color: #777;
}

.bottom-actions {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 11;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  padding: 18rpx 32rpx calc(22rpx + env(safe-area-inset-bottom));
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 -12rpx 36rpx rgba(20, 20, 20, 0.08);
}

.quick-actions {
  display: flex;
  gap: 12rpx;
}

.quick-btn,
.cook-btn {
  margin: 0;
  border-radius: 999rpx;
  padding: 0 12rpx;
  font-weight: 800;
  border: 0;
  white-space: nowrap;

  &::after {
    border: 0;
  }
}

.quick-btn {
  flex: 1;
  min-width: 0;
  height: 68rpx;
  font-size: 24rpx;
  line-height: 68rpx;
}

.edit-btn {
  background: #111;
  color: #fff;
}

.collect-btn {
  background: #f6f6f6;
  color: #333;
}

.recommend-btn {
  background: rgba(38, 183, 200, 0.12);
  color: #16aebb;
}

.recommend-btn.is-disabled {
  background: #f6f6f6;
  color: #aaa;
}

.delete-btn {
  background: rgba(229, 72, 77, 0.1);
  color: #e5484d;
}

.cook-btn {
  height: 88rpx;
  background: #19bec4;
  color: #fff;
  font-size: 30rpx;
  line-height: 88rpx;
  box-shadow: 0 12rpx 28rpx rgba(25, 190, 196, 0.24);
}
</style>
