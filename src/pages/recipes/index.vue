<template>
  <view class="recipe-page">
    <view class="page-shell">
      <view class="switcher">
        <view
          class="switcher-item"
          :class="{ 'is-active': activeTab === 'recommended' }"
          @tap="switchTab('recommended')"
        >
          <text>推荐食谱</text>
        </view>
        <view
          class="switcher-item"
          :class="{ 'is-active': activeTab === 'mine' }"
          @tap="switchTab('mine')"
        >
          <text>我的食谱</text>
        </view>
      </view>

      <view class="photo-recipe-entry" @tap="goToPhotoRecipe">
        <text class="photo-recipe-icon">✦</text>
        <view class="photo-recipe-copy">
          <text class="photo-recipe-title">拍照生成菜谱</text>
          <text class="photo-recipe-hint">
            拍下喜欢的菜，生成可编辑的复刻食谱
          </text>
        </view>
        <text class="photo-recipe-arrow">›</text>
      </view>

      <view class="search-row">
        <view class="search-bar">
          <view class="search-icon" />
          <input
            v-model="searchKeyword"
            class="search-input"
            placeholder="搜索"
            placeholder-class="search-placeholder"
            confirm-type="search"
          />
        </view>
        <view
          v-if="activeTab === 'mine'"
          class="add-recipe-btn"
          @tap="goToCreateRecipe"
        >
          <text class="add-recipe-icon">＋</text>
        </view>
      </view>

      <view class="hero-card" @tap="openRecipeDetail(heroRecipe)">
        <image class="hero-image" :src="heroRecipe.image" mode="aspectFill" />
        <view class="hero-overlay">
          <view class="hero-chip">今日推荐</view>
          <text class="hero-title">{{ heroRecipe.title }}</text>
          <text class="hero-desc">{{ heroRecipe.desc }}</text>
        </view>
      </view>

      <scroll-view class="category-strip" scroll-x show-scrollbar="false">
        <view
          v-for="category in categories"
          :key="category"
          class="category-pill"
          :class="{ 'is-active': activeCategory === category }"
          @tap="activeCategory = category"
        >
          <text>{{ category }}</text>
        </view>
      </scroll-view>

      <scroll-view class="recipe-grid" scroll-y show-scrollbar="false">
        <view class="recipe-grid-content">
          <view
            v-for="recipe in filteredRecipes"
            :key="recipe.id || recipe.title"
            class="recipe-card"
            @tap="openRecipeDetail(recipe)"
          >
            <view class="recipe-image-wrap">
              <image
                class="recipe-image"
                :src="recipe.image"
                mode="aspectFill"
              />
            </view>
            <view class="recipe-body">
              <view class="recipe-title-row">
                <text class="recipe-title">{{ recipe.title }}</text>
              </view>
              <view class="recipe-meta-row">
                <text class="recipe-collect">{{ recipe.collect }}人收藏</text>
              </view>
            </view>
          </view>
        </view>
      </scroll-view>
    </view>
    <RecipeTabBar current="recipes" />
  </view>
</template>

<script setup lang="ts">
import RecipeTabBar from "@/components/RecipeTabBar.vue";
import { computed, ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { getRecipes } from "@/utils/cloud";

type RecipeItem = {
  id?: string;
  title: string;
  category: string;
  collect: string;
  image: string;
  desc?: string;
  cookTime?: string;
  servings?: number | string;
  ingredients?: unknown[];
  steps?: unknown[];
  tips?: string;
  reviewStatus?: string | null;
  shareToRecommend?: boolean;
};

type RecipeApiItem = {
  _id?: string;
  id?: string;
  title?: string;
  category?: unknown;
  image?: string;
  desc?: string;
  name?: string;
  cover?: string;
  imageUrl?: string;
  description?: string;
  collect?: unknown;
  collected?: unknown;
  collectCount?: unknown;
  favoriteCount?: unknown;
  cookTime?: string;
  duration?: string;
  servings?: number | string;
  ingredients?: unknown[];
  steps?: unknown[];
  tips?: string;
  reviewStatus?: string | null;
  shareToRecommend?: boolean;
};

const searchKeyword = ref("");
const activeCategory = ref("推荐");
const activeTab = ref<"recommended" | "mine">("recommended");

const recipeList = ref<RecipeItem[]>([]);
const heroRecipe = ref<RecipeItem>({
  title: "玉米排骨汤",
  desc: "清爽不油腻，适合一锅端上桌的家常晚餐。",
  category: "汤羹",
  collect: "0",
  image: "/static/recipes/hero-bowl.svg",
});

const categories = computed(() => {
  const categorySet = new Set(
    recipeList.value.map((recipe) => recipe.category),
  );
  return ["推荐", ...categorySet];
});

const switchTab = (tab: "recommended" | "mine") => {
  if (tab === "mine") {
    const userInfo = uni.getStorageSync("user_info");
    if (!userInfo) {
      uni.showToast({ title: "请先登录", icon: "none" });
      setTimeout(() => {
        uni.navigateTo({ url: "/pages/my/index" });
      }, 500);
      return;
    }
  }
  activeTab.value = tab;
  activeCategory.value = "推荐";
  loadRecipes();
};

const resolveImage = (imagePath?: string) => {
  if (!imagePath) {
    return "/static/recipes/hero-bowl.svg";
  }

  if (
    imagePath.startsWith("cloud://") ||
    imagePath.startsWith("http://") ||
    imagePath.startsWith("https://")
  ) {
    return imagePath;
  }

  if (imagePath.startsWith("/")) {
    return imagePath;
  }

  return `/${imagePath.replace(/^\.\//, "")}`;
};

const normalizeText = (value: unknown, fallback = "") => {
  if (typeof value === "string") {
    return value.trim() || fallback;
  }

  if (value === null || value === undefined) {
    return fallback;
  }

  return String(value).trim() || fallback;
};

const normalizeCategory = (category: unknown) => {
  if (typeof category === "string") {
    return category.trim() || "未分类";
  }

  if (category && typeof category === "object") {
    const categoryData = category as { name?: unknown };
    return normalizeText(categoryData.name, "未分类");
  }

  return "未分类";
};

const normalizeRecipe = (item: RecipeApiItem): RecipeItem => ({
  id: item._id || item.id,
  title: normalizeText(item.title) || normalizeText(item.name) || "未命名食谱",
  category: normalizeCategory(item.category),
  collect: normalizeText(
    item.collect ?? item.collected ?? item.collectCount ?? item.favoriteCount,
    "0",
  ),
  image: resolveImage(item.image || item.cover || item.imageUrl),
  desc: normalizeText(item.desc) || normalizeText(item.description),
  cookTime: item.cookTime || item.duration,
  servings: item.servings,
  ingredients: item.ingredients,
  steps: item.steps,
  tips: item.tips,
  reviewStatus: item.reviewStatus,
  shareToRecommend: item.shareToRecommend,
});

const extractRecipeArray = (payload: unknown): RecipeApiItem[] => {
  if (Array.isArray(payload)) {
    return payload as RecipeApiItem[];
  }

  if (payload && typeof payload === "object") {
    const responseData = payload as {
      data?: RecipeApiItem[];
      recipes?: RecipeApiItem[];
    };

    return responseData.data || responseData.recipes || [];
  }

  return [];
};

const openRecipeDetail = (recipe: RecipeItem) => {
  uni.setStorageSync("current_recipe_detail", recipe);
  const query = recipe.id ? `?id=${encodeURIComponent(recipe.id)}` : "";
  uni.navigateTo({ url: `/pages/recipes/detail${query}` });
};

const goToCreateRecipe = () => {
  uni.navigateTo({ url: "/pages/recipes/create" });
};

const goToPhotoRecipe = () => {
  uni.navigateTo({ url: "/pages/recipes/create" });
};

const loadRecipes = async () => {
  try {
    const params: Record<string, any> = {};
    if (activeTab.value === "mine") {
      params.source = "mine";
    }

    const res = await getRecipes(params);
    if (res.code !== 0) {
      console.error("获取食谱失败:", res.msg);
      return;
    }

    const normalizedRecipes = extractRecipeArray(res.data).map(normalizeRecipe);
    recipeList.value = normalizedRecipes;

    if (normalizedRecipes.length > 0) {
      heroRecipe.value = {
        ...normalizedRecipes[0],
        desc:
          normalizedRecipes[0].desc || "清爽不油腻，适合一锅端上桌的家常晚餐。",
      };
    }
  } catch (error) {
    console.error("获取食谱异常", error);
  }
};

onShow(() => {
  loadRecipes();
});

const filteredRecipes = computed(() => {
  const keyword = searchKeyword.value.trim().toLowerCase();

  return recipeList.value.filter((recipe) => {
    const matchesCategory =
      activeCategory.value === "推荐" ||
      recipe.category === activeCategory.value;
    const matchesKeyword =
      !keyword || recipe.title.toLowerCase().includes(keyword);

    return matchesCategory && matchesKeyword;
  });
});
</script>

<style lang="scss">
page {
  height: 100%;
  overflow: hidden;
}
</style>

<style scoped lang="scss">
.photo-recipe-entry {
  display: flex;
  align-items: center;
  gap: 18rpx;
  padding: 18rpx 22rpx;
  border-radius: 20rpx;
  background: #e8f8f6;
  color: #177a79;
}
.photo-recipe-icon {
  font-size: 38rpx;
}
.photo-recipe-copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4rpx;
}
.photo-recipe-title {
  font-size: 26rpx;
  font-weight: 600;
}
.photo-recipe-hint {
  font-size: 20rpx;
  color: #6c9692;
}
.photo-recipe-arrow {
  font-size: 38rpx;
}
.recipe-page {
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(
      circle at top,
      rgba(255, 255, 255, 0.94),
      rgba(248, 248, 248, 0.98) 34%
    ),
    linear-gradient(180deg, #fbfbfb 0%, #f5f5f5 100%);
  color: #1f1f1f;

  .page-shell {
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    height: 100%;
    min-height: 0;
    padding: 24rpx 24rpx calc(124rpx + env(safe-area-inset-bottom));
  }

  .switcher {
    display: flex;
    justify-content: center;
    gap: 88rpx;
    margin: 32rpx 0 32rpx;

    .switcher-item {
      position: relative;
      font-size: 36rpx;
      font-weight: 600;
      color: #9a9a9a;
      padding-bottom: 8rpx;

      &.is-active {
        color: #1f1f1f;

        &::after {
          content: "";
          position: absolute;
          left: 50%;
          bottom: -8rpx;
          width: 54rpx;
          height: 6rpx;
          border-radius: 999rpx;
          transform: translateX(-50%);
          background: linear-gradient(90deg, #22b7c8, #47c7d6);
        }
      }
    }
  }

  .search-row {
    display: flex;
    align-items: center;
    gap: 20rpx;
  }

  .search-bar {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 18rpx;
    height: 90rpx;
    padding: 0 28rpx;
    border-radius: 999rpx;
    background: rgba(255, 255, 255, 0.86);
    box-shadow: 0 12rpx 40rpx rgba(20, 20, 20, 0.05);

    .search-icon {
      position: relative;
      width: 28rpx;
      height: 28rpx;
      border-radius: 50%;
      border: 4rpx solid #b7b7b7;
      flex: none;

      &::after {
        content: "";
        position: absolute;
        right: -8rpx;
        bottom: -8rpx;
        width: 12rpx;
        height: 4rpx;
        border-radius: 999rpx;
        background: #b7b7b7;
        transform: rotate(45deg);
      }
    }

    .search-input {
      flex: 1;
      height: 100%;
      font-size: 30rpx;
    }
  }

  .search-placeholder {
    color: #b8b8b8;
  }

  .add-recipe-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 90rpx;
    height: 90rpx;
    border-radius: 50%;
    background: linear-gradient(135deg, #26b7c8, #47c7d6);
    box-shadow: 0 8rpx 24rpx rgba(38, 183, 200, 0.3);
    flex-shrink: 0;

    .add-recipe-icon {
      font-size: 44rpx;
      color: #fff;
      font-weight: 300;
      line-height: 1;
    }
  }

  .hero-card {
    position: relative;
    overflow: hidden;
    margin-top: 28rpx;
    border-radius: 28rpx;
    height: 300rpx;
    background: #e7e7e7;
    box-shadow: 0 18rpx 48rpx rgba(19, 19, 19, 0.08);

    .hero-image {
      width: 100%;
      height: 100%;
    }

    .hero-overlay {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      gap: 12rpx;
      padding: 28rpx;
      background: linear-gradient(
        180deg,
        rgba(0, 0, 0, 0.04) 0%,
        rgba(0, 0, 0, 0.34) 100%
      );
      color: #fff;
    }

    .hero-chip {
      align-self: flex-start;
      padding: 10rpx 18rpx;
      border-radius: 999rpx;
      background: rgba(255, 255, 255, 0.22);
      font-size: 22rpx;
      letter-spacing: 1rpx;
    }

    .hero-title {
      font-size: 38rpx;
      font-weight: 700;
    }

    .hero-desc {
      max-width: 84%;
      font-size: 24rpx;
      line-height: 1.5;
      color: rgba(255, 255, 255, 0.88);
    }
  }

  .category-strip {
    white-space: nowrap;
    width: 100%;
    margin-top: 28rpx;
  }

  .category-pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 156rpx;
    height: 76rpx;
    margin-right: 24rpx;
    padding: 0 30rpx;
    border-radius: 999rpx;
    background: #f0f0f0;
    color: #5a5a5a;
    font-size: 28rpx;
    box-sizing: border-box;

    &.is-active {
      background: linear-gradient(90deg, #26b7c8, #47c7d6);
      color: #fff;
      box-shadow: 0 12rpx 24rpx rgba(38, 183, 200, 0.25);
    }
  }

  .recipe-grid {
    flex: 1;
    height: 0;
    min-height: 0;
    margin-top: 24rpx;
  }

  .recipe-grid-content {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24rpx 22rpx;
    padding-bottom: 32rpx;
  }

  .recipe-card {
    overflow: hidden;
    border-radius: 26rpx;
    background: rgba(255, 255, 255, 0.96);
    box-shadow: 0 14rpx 38rpx rgba(20, 20, 20, 0.06);

    .recipe-image-wrap {
      position: relative;
      width: 100%;
      height: 340rpx;
      background: #ececec;
    }

    .recipe-image {
      width: 100%;
      height: 100%;
    }

    .recipe-title-row {
      display: flex;
      align-items: center;
      min-height: 44rpx;
    }

    .recipe-body {
      display: flex;
      flex-direction: column;
      gap: 20rpx;
      padding: 24rpx;
    }

    .recipe-title {
      font-size: 32rpx;
      font-weight: 700;
      color: #1f1f1f;
      min-width: 0;
      flex: 1;
    }

    .recipe-meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12rpx;
      min-height: 48rpx;
    }

    .recipe-collect {
      font-size: 24rpx;
      color: #b0b0b0;
      min-width: 0;
      flex: 1;
    }
  }
}
</style>
