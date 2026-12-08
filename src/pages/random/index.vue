<template>
  <view class="random-page">
    <view class="header">
      <text class="header-title">今天吃什么</text>
      <text class="header-subtitle">{{ headerSubtitle }}</text>
    </view>

    <view class="mode-section">
      <view
        class="mode-item"
        :class="{ 'mode-active': randomMode === 'tag' }"
        @tap="switchMode('tag')"
      >
        <text class="mode-title">按标签随机</text>
        <text class="mode-desc">先抽口味，再抽菜</text>
      </view>
      <view
        class="mode-item"
        :class="{ 'mode-active': randomMode === 'recipe' }"
        @tap="switchMode('recipe')"
      >
        <text class="mode-title">按菜品随机</text>
        <text class="mode-desc">直接抽一道菜</text>
      </view>
      <view
        class="mode-item"
        :class="{ 'mode-active': randomMode === 'custom' }"
        @tap="switchMode('custom')"
      >
        <text class="mode-title">自定义随机</text>
        <text class="mode-desc">从自己写的菜里抽</text>
      </view>
    </view>

    <view class="tags-section" v-if="randomMode === 'tag'">
      <view class="section-head">
        <text class="section-title">选择标签</text>
        <text class="section-note">不选时会从全部标签里随机</text>
      </view>
      <view class="tags-scroll">
        <view class="tags-grid">
          <view
            v-for="tag in visibleTags"
            :key="tag.value"
            class="tag-item"
            :class="{ 'tag-active': selectedTags.includes(tag.value) }"
            @tap="toggleTag(tag.value)"
          >
            <text class="tag-icon">{{ tag.icon }}</text>
            <text class="tag-name">{{ tag.label }}</text>
          </view>
        </view>
      </view>
    </view>

    <view class="custom-section" v-if="randomMode === 'custom'">
      <view class="section-head">
        <text class="section-title">自定义菜品</text>
        <text class="section-note">支持一次添加多个</text>
      </view>
      <textarea
        v-model="customDishInput"
        class="custom-textarea"
        placeholder="例如：番茄炒蛋、青椒肉丝、酸辣土豆丝"
        placeholder-class="custom-placeholder"
        :maxlength="300"
      />
      <view class="custom-actions">
        <view class="btn-add-custom" @tap="addCustomDishes">
          <text>添加菜品</text>
        </view>
        <view class="btn-clear-custom" @tap="clearCustomDishes">
          <text>清空列表</text>
        </view>
      </view>

      <view class="recipe-picker">
        <view class="section-head recipe-picker-head">
          <text class="section-title">从食谱添加</text>
          <text class="section-note">推荐和我的食谱</text>
        </view>
        <input
          v-model="customRecipeKeyword"
          class="recipe-search-input"
          placeholder="搜索菜名、分类或标签"
          placeholder-class="custom-placeholder"
        />
        <scroll-view class="recipe-option-scroll" scroll-y>
          <view
            v-for="recipe in filteredRecipeOptions"
            :key="recipe.id"
            class="recipe-option"
          >
            <view class="recipe-option-info">
              <text class="recipe-option-title">{{ recipe.title }}</text>
              <view class="recipe-option-meta">
                <text>{{ recipe.sourceLabel }}</text>
                <text>{{ recipe.category }}</text>
              </view>
            </view>
            <view
              class="recipe-option-action"
              :class="{ 'is-added': customDishSet.has(recipe.title) }"
              @tap="addRecipeToCustom(recipe)"
            >
              <text>
                {{ customDishSet.has(recipe.title) ? "已加入" : "加入" }}
              </text>
            </view>
          </view>
          <view
            class="recipe-option-empty"
            v-if="filteredRecipeOptions.length === 0"
          >
            <text>{{ loading ? "食谱加载中..." : "没有匹配的食谱" }}</text>
          </view>
        </scroll-view>
      </view>

      <view class="custom-list" v-if="customDishes.length">
        <view v-for="dish in customDishes" :key="dish" class="custom-chip">
          <text class="custom-chip-name">{{ dish }}</text>
          <text class="custom-chip-remove" @tap="removeCustomDish(dish)">
            ×
          </text>
        </view>
      </view>
      <view class="custom-empty" v-else>
        <text>先加几道常吃的菜，再交给骰子决定。</text>
      </view>
    </view>

    <view class="pool-section">
      <view class="pool-stat">
        <text class="pool-count">{{ poolMainCount }}</text>
        <text class="pool-label">{{ poolMainLabel }}</text>
      </view>
      <view class="pool-divider" />
      <view class="pool-stat">
        <text class="pool-count">{{ poolSubCount }}</text>
        <text class="pool-label">{{ poolSubLabel }}</text>
      </view>
    </view>

    <view class="action-section">
      <view class="btn-clear" @tap="clearRandom">
        <text>清除选择</text>
      </view>
      <view
        class="btn-random"
        :class="{ 'is-loading': loading }"
        @tap="startRandom"
      >
        <text>{{ loading ? "加载中..." : "🎲 开始随机" }}</text>
      </view>
    </view>

    <view class="picked-tag" v-if="pickedTag && randomMode === 'tag'">
      <text>本次标签：{{ pickedTag }}</text>
    </view>

    <view class="dice-section" v-if="showDice">
      <Dice
        ref="diceRef"
        :foodList="randomFoodList"
        :animationDuration="3500"
        @rollStart="onRollStart"
        @rollEnd="onRollEnd"
      />
    </view>

    <view class="result-section" v-if="selectedRecipe && !isRolling">
      <view class="result-card" @tap="goToDetail(selectedRecipe.id)">
        <image
          v-if="selectedRecipe.image"
          :src="selectedRecipe.image"
          class="result-image"
          mode="aspectFill"
        />
        <view class="result-info">
          <view class="result-title-row">
            <text class="result-title">{{ selectedRecipe.title }}</text>
            <text class="result-source">{{ selectedRecipe.sourceLabel }}</text>
          </view>
          <text class="result-category">{{ selectedRecipe.category }}</text>
          <text class="result-desc">
            {{ selectedRecipe.desc || "这道菜还没有简介，点进去看看做法吧。" }}
          </text>
          <view class="result-meta">
            <text v-if="selectedRecipe.cookTime">
              时间：{{ selectedRecipe.cookTime }}
            </text>
            <text v-if="selectedRecipe.difficulty">
              难度：{{ selectedRecipe.difficulty }}
            </text>
          </view>
        </view>
      </view>
      <view
        v-if="selectedRecipe.sourceType !== 'custom'"
        class="btn-detail"
        @tap="goToDetail(selectedRecipe.id)"
      >
        <text>查看食谱详情</text>
      </view>
    </view>
    <RecipeTabBar current="random" />
  </view>
</template>

<script setup lang="ts">
import RecipeTabBar from "@/components/RecipeTabBar.vue";
import { computed, nextTick, ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { getRecipes } from "@/utils/cloud";
import Dice from "./components/dice/dice.vue";

type RandomMode = "tag" | "recipe" | "custom";

type RecipeApiItem = {
  _id?: string;
  id?: string;
  title?: unknown;
  name?: unknown;
  category?: unknown;
  tags?: unknown;
  desc?: unknown;
  description?: unknown;
  image?: string;
  cover?: string;
  imageUrl?: string;
  cookTime?: string;
  duration?: string;
  difficulty?: string;
  ingredients?: unknown;
  steps?: unknown;
  tips?: string;
  reviewStatus?: string | null;
  recommendReviewStatus?: string | null;
  shareToRecommend?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  source?: string;
  recipeSource?: string;
  sourceRecipeId?: string;
};

type RandomRecipe = {
  id: string;
  title: string;
  category: string;
  tags: string[];
  desc: string;
  image: string;
  cookTime: string;
  difficulty: string;
  ingredients: unknown;
  steps: unknown;
  tips?: string;
  sourceType: "recommended" | "mine" | "custom";
  sourceLabel: string;
  raw: RecipeApiItem;
};

const baseTags = [
  { label: "肉类", value: "肉类", icon: "🥩" },
  { label: "蔬菜", value: "蔬菜", icon: "🥬" },
  { label: "汤羹", value: "汤羹", icon: "🥣" },
  { label: "主食", value: "主食", icon: "🍚" },
  { label: "快手菜", value: "快手菜", icon: "⚡" },
  { label: "下饭菜", value: "下饭菜", icon: "🍲" },
  { label: "家常菜", value: "家常菜", icon: "🏠" },
  { label: "凉菜", value: "凉菜", icon: "🥗" },
];

const randomMode = ref<RandomMode>("tag");
const selectedTags = ref<string[]>([]);
const showDice = ref(false);
const isRolling = ref(false);
const selectedRecipe = ref<RandomRecipe | null>(null);
const randomFoodList = ref<string[]>([]);
const pickedTag = ref("");
const loading = ref(false);
const diceRef = ref<InstanceType<typeof Dice> | null>(null);
const allRecipes = ref<RandomRecipe[]>([]);
const currentCandidates = ref<RandomRecipe[]>([]);
const customDishInput = ref("");
const customDishes = ref<string[]>([]);
const customRecipeKeyword = ref("");

const CUSTOM_DISHES_STORAGE_KEY = "random_custom_dishes";

const headerSubtitle = computed(() => {
  if (randomMode.value === "tag") {
    return "从推荐食谱和我的食谱里，按标签帮你抽一道";
  }

  if (randomMode.value === "custom") {
    return "把想吃的菜写进列表，专门从你的菜单里抽一道";
  }

  return "从推荐食谱和我的食谱里，直接抽一道菜";
});

const normalizeText = (value: unknown, fallback = "") => {
  if (typeof value === "string") return value.trim() || fallback;
  if (value === null || value === undefined) return fallback;
  return String(value).trim() || fallback;
};

const normalizeCategory = (category: unknown) => {
  if (typeof category === "string") return category.trim() || "未分类";
  if (category && typeof category === "object") {
    return normalizeText((category as { name?: unknown }).name, "未分类");
  }
  return "未分类";
};

const resolveImage = (imagePath?: string) => {
  if (!imagePath) return "/static/recipes/hero-bowl.svg";
  if (
    imagePath.startsWith("cloud://") ||
    imagePath.startsWith("http://") ||
    imagePath.startsWith("https://")
  ) {
    return imagePath;
  }
  if (imagePath.startsWith("/")) return imagePath;
  return `/${imagePath.replace(/^\.\//, "")}`;
};

const parseArray = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string") return [];

  const text = value.trim();
  if (!text) return [];

  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    return text
      .split(/[、,，\s\r\n]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
};

const stringifyIngredient = (item: unknown) => {
  if (typeof item === "string") return item;
  if (item && typeof item === "object") {
    const data = item as {
      name?: unknown;
      title?: unknown;
      amount?: unknown;
      value?: unknown;
      weight?: unknown;
    };
    return [
      normalizeText(data.name ?? data.title),
      normalizeText(data.amount ?? data.value ?? data.weight),
    ]
      .filter(Boolean)
      .join(" ");
  }
  return normalizeText(item);
};

const uniqueTexts = (items: string[]) => {
  const seen = new Set<string>();
  return items.filter((item) => {
    const text = item.trim();
    if (!text || seen.has(text)) return false;
    seen.add(text);
    return true;
  });
};

const extractTags = (item: RecipeApiItem, category: string) => {
  const explicitTags = parseArray(item.tags).map((tag) => normalizeText(tag));
  const ingredientsText = parseArray(item.ingredients)
    .map(stringifyIngredient)
    .join(" ");
  const searchableText = [
    category,
    normalizeText(item.title ?? item.name),
    normalizeText(item.desc ?? item.description),
    ingredientsText,
    explicitTags.join(" "),
  ].join(" ");

  const matchedBaseTags = baseTags
    .map((tag) => tag.value)
    .filter((tag) => searchableText.includes(tag));

  return uniqueTexts(
    [category, ...explicitTags, ...matchedBaseTags].filter(
      (tag) => tag && tag !== "推荐",
    ),
  );
};

const normalizeRecipe = (
  item: RecipeApiItem,
  sourceType: "recommended" | "mine",
): RandomRecipe | null => {
  const id = normalizeText(item._id || item.id);
  const title = normalizeText(item.title) || normalizeText(item.name);
  if (!id || !title) return null;

  const category = normalizeCategory(item.category);
  return {
    id,
    title,
    category,
    tags: extractTags(item, category),
    desc: normalizeText(item.desc) || normalizeText(item.description),
    image: resolveImage(item.image || item.cover || item.imageUrl),
    cookTime: normalizeText(item.cookTime || item.duration),
    difficulty: normalizeText(item.difficulty),
    ingredients: item.ingredients,
    steps: item.steps,
    tips: item.tips,
    sourceType,
    sourceLabel: sourceType === "mine" ? "我的" : "推荐",
    raw: item,
  };
};

const extractRecipeArray = (payload: unknown): RecipeApiItem[] => {
  if (Array.isArray(payload)) return payload as RecipeApiItem[];
  if (payload && typeof payload === "object") {
    const data = payload as {
      data?: RecipeApiItem[];
      recipes?: RecipeApiItem[];
    };
    return data.data || data.recipes || [];
  }
  return [];
};

const availableTags = computed(() => {
  const tagSet = new Set<string>();
  allRecipes.value.forEach((recipe) =>
    recipe.tags.forEach((tag) => tagSet.add(tag)),
  );
  return Array.from(tagSet);
});

const visibleTags = computed(() => {
  const dynamicTags = availableTags.value
    .filter((tag) => !baseTags.some((baseTag) => baseTag.value === tag))
    .map((tag) => ({ label: tag, value: tag, icon: "🏷" }));

  return [
    ...baseTags.filter((tag) => availableTags.value.includes(tag.value)),
    ...dynamicTags,
  ];
});

const poolMainCount = computed(() =>
  randomMode.value === "custom"
    ? customDishes.value.length
    : allRecipes.value.length,
);

const poolMainLabel = computed(() =>
  randomMode.value === "custom" ? "道自定义菜品" : "道可随机食谱",
);

const poolSubCount = computed(() =>
  randomMode.value === "custom"
    ? allRecipes.value.length
    : availableTags.value.length,
);

const poolSubLabel = computed(() =>
  randomMode.value === "custom" ? "道食谱备用" : "个可用标签",
);

const customDishSet = computed(() => new Set(customDishes.value));

const filteredRecipeOptions = computed(() => {
  const keyword = customRecipeKeyword.value.trim().toLowerCase();
  const recipes = allRecipes.value;

  if (!keyword) return recipes;

  return recipes.filter((recipe) =>
    [recipe.title, recipe.category, recipe.sourceLabel, recipe.tags.join(" ")]
      .join(" ")
      .toLowerCase()
      .includes(keyword),
  );
});

const loadCustomDishes = () => {
  const stored = uni.getStorageSync(CUSTOM_DISHES_STORAGE_KEY);
  customDishes.value = uniqueTexts(
    Array.isArray(stored) ? stored.map((item) => normalizeText(item)) : [],
  );
};

const saveCustomDishes = () => {
  uni.setStorageSync(CUSTOM_DISHES_STORAGE_KEY, customDishes.value);
};

const loadRecipes = async () => {
  loading.value = true;
  try {
    const [recommendedRes, mineRes] = await Promise.all([
      getRecipes(),
      getRecipes({ source: "mine" }),
    ]);

    const recommendedRecipes =
      recommendedRes.code === 0
        ? extractRecipeArray(recommendedRes.data).map((item) =>
            normalizeRecipe(item, "recommended"),
          )
        : [];
    const mineRecipes =
      mineRes.code === 0
        ? extractRecipeArray(mineRes.data).map((item) =>
            normalizeRecipe(item, "mine"),
          )
        : [];

    const recipeMap = new Map<string, RandomRecipe>();
    [...recommendedRecipes, ...mineRecipes].forEach((recipe) => {
      if (recipe) recipeMap.set(recipe.id, recipe);
    });
    allRecipes.value = Array.from(recipeMap.values());
  } catch (error) {
    console.error("加载随机食谱失败", error);
    uni.showToast({ title: "加载食谱失败", icon: "none" });
  } finally {
    loading.value = false;
  }
};

const switchMode = (mode: RandomMode) => {
  randomMode.value = mode;
  clearRandom();
};

const toggleTag = (value: string) => {
  const idx = selectedTags.value.indexOf(value);
  if (idx > -1) {
    selectedTags.value.splice(idx, 1);
  } else {
    selectedTags.value.push(value);
  }
};

const clearRandom = () => {
  selectedTags.value = [];
  pickedTag.value = "";
  showDice.value = false;
  isRolling.value = false;
  selectedRecipe.value = null;
  currentCandidates.value = [];
  randomFoodList.value = [];
};

const parseCustomDishInput = (text: string) =>
  text
    .split(/[、,，;\s\r\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);

const addCustomDishes = () => {
  const dishes = parseCustomDishInput(customDishInput.value);
  if (dishes.length === 0) {
    uni.showToast({ title: "先输入菜品名称", icon: "none" });
    return;
  }

  customDishes.value = uniqueTexts([...customDishes.value, ...dishes]);
  customDishInput.value = "";
  saveCustomDishes();
  uni.showToast({ title: "已添加", icon: "success" });
};

const addRecipeToCustom = (recipe: RandomRecipe) => {
  if (customDishSet.value.has(recipe.title)) {
    uni.showToast({ title: "已经在自定义列表里了", icon: "none" });
    return;
  }

  customDishes.value = uniqueTexts([...customDishes.value, recipe.title]);
  saveCustomDishes();
  uni.showToast({ title: "已加入自定义", icon: "success" });
};

const removeCustomDish = (dish: string) => {
  customDishes.value = customDishes.value.filter((item) => item !== dish);
  saveCustomDishes();
  clearRandom();
};

const clearCustomDishes = () => {
  if (customDishes.value.length === 0) return;

  uni.showModal({
    title: "清空自定义菜品",
    content: "确定清空当前自定义菜品列表吗？",
    confirmText: "清空",
    confirmColor: "#e5484d",
    success: (res) => {
      if (!res.confirm) return;
      customDishes.value = [];
      saveCustomDishes();
      clearRandom();
    },
  });
};

const shuffle = <T,>(items: T[]) => [...items].sort(() => Math.random() - 0.5);

const fillDiceList = (recipes: RandomRecipe[]) => {
  const picked = shuffle(recipes).slice(0, 6);
  const filled = [...picked];
  while (filled.length > 0 && filled.length < 6) {
    filled.push(filled[filled.length % picked.length]);
  }
  currentCandidates.value = filled;
  randomFoodList.value = filled.map((recipe) => recipe.title);
};

const getTagCandidates = () => {
  const tagPool =
    selectedTags.value.length > 0 ? selectedTags.value : availableTags.value;
  if (tagPool.length === 0) return [];

  const randomTag = tagPool[Math.floor(Math.random() * tagPool.length)];
  pickedTag.value = randomTag;

  return allRecipes.value.filter((recipe) => recipe.tags.includes(randomTag));
};

const getCustomCandidates = (): RandomRecipe[] =>
  customDishes.value.map((title, index) => ({
    id: `custom-${index}-${title}`,
    title,
    category: "自定义",
    tags: ["自定义"],
    desc: "来自你的自定义菜品列表。",
    image: "",
    cookTime: "",
    difficulty: "",
    ingredients: [],
    steps: [],
    sourceType: "custom",
    sourceLabel: "自定义",
    raw: { id: `custom-${index}-${title}`, title, category: "自定义" },
  }));

const startRandom = async () => {
  if (loading.value || isRolling.value) return;
  if (randomMode.value !== "custom" && allRecipes.value.length === 0) {
    await loadRecipes();
  }

  const candidates =
    randomMode.value === "tag"
      ? getTagCandidates()
      : randomMode.value === "custom"
        ? getCustomCandidates()
        : allRecipes.value;

  if (candidates.length === 0) {
    uni.showToast({
      title:
        randomMode.value === "tag"
          ? "没有匹配标签的食谱"
          : randomMode.value === "custom"
            ? "先添加自定义菜品"
            : "暂无可随机食谱",
      icon: "none",
    });
    return;
  }

  fillDiceList(candidates);
  selectedRecipe.value = null;
  showDice.value = true;

  await nextTick();
  setTimeout(() => {
    diceRef.value?.rollDice();
  }, 100);
};

const onRollStart = () => {
  isRolling.value = true;
};

const onRollEnd = (result: { num: number; selectedFood: string }) => {
  isRolling.value = false;
  selectedRecipe.value =
    currentCandidates.value.find(
      (recipe) => recipe.title === result.selectedFood,
    ) ||
    currentCandidates.value[result.num - 1] ||
    null;
};

const goToDetail = (id: string) => {
  if (!id || !selectedRecipe.value) return;
  if (selectedRecipe.value.sourceType === "custom") return;

  uni.setStorageSync("current_recipe_detail", {
    ...selectedRecipe.value.raw,
    id: selectedRecipe.value.id,
    _id: selectedRecipe.value.id,
    title: selectedRecipe.value.title,
    category: selectedRecipe.value.category,
    desc: selectedRecipe.value.desc,
    description: selectedRecipe.value.desc,
    image: selectedRecipe.value.image,
    cover: selectedRecipe.value.image,
    cookTime: selectedRecipe.value.cookTime,
    difficulty: selectedRecipe.value.difficulty,
    ingredients: selectedRecipe.value.ingredients,
    steps: selectedRecipe.value.steps,
    tips: selectedRecipe.value.tips,
  });

  uni.navigateTo({ url: `/pages/recipes/detail?id=${encodeURIComponent(id)}` });
};

onShow(() => {
  loadCustomDishes();
  loadRecipes();
});
</script>

<style lang="scss" scoped>
.random-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding-bottom: calc(140rpx + env(safe-area-inset-bottom));
}

.header {
  padding: 60rpx 40rpx 30rpx;
  text-align: center;
  color: #fff;

  .header-title {
    display: block;
    margin-bottom: 10rpx;
    font-size: 48rpx;
    font-weight: bold;
  }

  .header-subtitle {
    font-size: 28rpx;
    opacity: 0.86;
  }
}

.mode-section,
.tags-section,
.custom-section,
.pool-section,
.action-section,
.picked-tag,
.dice-section,
.result-section {
  margin: 24rpx 30rpx 0;
}

.mode-section {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18rpx;
}

.mode-item {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  padding: 24rpx;
  border: 2rpx solid rgba(255, 255, 255, 0.36);
  border-radius: 24rpx;
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
  box-sizing: border-box;
}

.mode-active {
  border-color: transparent;
  background: rgba(255, 255, 255, 0.95);
  color: #333;
  box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.12);
}

.mode-title {
  font-size: 30rpx;
  font-weight: 800;
}

.mode-desc {
  font-size: 23rpx;
  opacity: 0.78;
}

.tags-section,
.custom-section,
.pool-section,
.result-section,
.dice-section {
  overflow: hidden;
  border-radius: 24rpx;
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.1);
}

.tags-section {
  padding: 30rpx;
}

.custom-section {
  padding: 30rpx;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
  margin-bottom: 22rpx;
}

.section-title {
  font-size: 30rpx;
  font-weight: 800;
  color: #333;
}

.section-note {
  font-size: 23rpx;
  color: #888;
}

.tags-scroll {
  max-height: 400rpx;
}

.tags-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 18rpx;
}

.tag-item {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 16rpx 22rpx;
  border: 2rpx solid #e0e0e0;
  border-radius: 40rpx;
  background: #f5f5f5;
  transition: all 0.2s;

  .tag-icon {
    font-size: 30rpx;
  }

  .tag-name {
    font-size: 26rpx;
    color: #333;
  }
}

.tag-active {
  border-color: transparent;
  background: linear-gradient(135deg, #667eea, #764ba2);

  .tag-name {
    color: #fff;
  }
}

.custom-textarea {
  width: 100%;
  min-height: 150rpx;
  padding: 22rpx;
  border: 2rpx solid #ece8f4;
  border-radius: 20rpx;
  background: #faf9fd;
  color: #333;
  font-size: 28rpx;
  line-height: 1.5;
  box-sizing: border-box;
}

.custom-placeholder {
  color: #aaa;
}

.custom-actions {
  display: flex;
  gap: 18rpx;
  margin-top: 20rpx;
}

.btn-add-custom,
.btn-clear-custom {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 72rpx;
  border-radius: 999rpx;
  font-size: 26rpx;
  font-weight: 800;
}

.btn-add-custom {
  flex: 1.4;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
}

.btn-clear-custom {
  flex: 1;
  background: #f5f5f5;
  color: #777;
}

.recipe-picker {
  margin-top: 28rpx;
  padding-top: 26rpx;
  border-top: 2rpx solid #f0edf6;
}

.recipe-picker-head {
  margin-bottom: 18rpx;
}

.recipe-search-input {
  width: 100%;
  height: 72rpx;
  padding: 0 22rpx;
  border: 2rpx solid #ece8f4;
  border-radius: 999rpx;
  background: #faf9fd;
  color: #333;
  font-size: 26rpx;
  box-sizing: border-box;
}

.recipe-option-scroll {
  max-height: 360rpx;
  margin-top: 16rpx;
}

.recipe-option {
  display: flex;
  align-items: center;
  gap: 18rpx;
  padding: 18rpx 0;
  border-bottom: 2rpx solid #f4f2f8;
}

.recipe-option:last-child {
  border-bottom: 0;
}

.recipe-option-info {
  flex: 1;
  min-width: 0;
}

.recipe-option-title {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #333;
  font-size: 28rpx;
  font-weight: 800;
}

.recipe-option-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-top: 8rpx;
  color: #999;
  font-size: 22rpx;
}

.recipe-option-action {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  min-width: 96rpx;
  height: 54rpx;
  padding: 0 18rpx;
  border-radius: 999rpx;
  background: rgba(102, 126, 234, 0.12);
  color: #667eea;
  font-size: 24rpx;
  font-weight: 800;
  box-sizing: border-box;
}

.recipe-option-action.is-added {
  background: #f1f1f1;
  color: #aaa;
}

.recipe-option-empty {
  padding: 30rpx 0 10rpx;
  color: #999;
  font-size: 25rpx;
  text-align: center;
}

.custom-list {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-top: 24rpx;
}

.custom-chip {
  display: flex;
  align-items: center;
  max-width: 100%;
  min-height: 58rpx;
  padding: 0 12rpx 0 20rpx;
  border-radius: 999rpx;
  background: rgba(102, 126, 234, 0.1);
  color: #667eea;
  box-sizing: border-box;
}

.custom-chip-name {
  max-width: 470rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 26rpx;
}

.custom-chip-remove {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42rpx;
  height: 42rpx;
  margin-left: 8rpx;
  border-radius: 50%;
  background: rgba(102, 126, 234, 0.14);
  font-size: 30rpx;
  line-height: 1;
}

.custom-empty {
  margin-top: 22rpx;
  padding: 20rpx;
  border-radius: 18rpx;
  background: #fafafa;
  color: #999;
  font-size: 25rpx;
  text-align: center;
}

.pool-section {
  display: grid;
  grid-template-columns: 1fr 2rpx 1fr;
  align-items: center;
  padding: 24rpx 0;
}

.pool-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
}

.pool-count {
  font-size: 38rpx;
  font-weight: 800;
  color: #667eea;
}

.pool-label {
  font-size: 24rpx;
  color: #777;
}

.pool-divider {
  width: 2rpx;
  height: 56rpx;
  background: #eee;
}

.action-section {
  display: flex;
  gap: 20rpx;
}

.btn-clear,
.btn-random {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 82rpx;
  border-radius: 999rpx;
  font-size: 28rpx;
  box-sizing: border-box;
}

.btn-clear {
  flex: 1;
  background: rgba(255, 255, 255, 0.95);
  color: #666;
}

.btn-random {
  flex: 2;
  background: #fff;
  color: #667eea;
  font-weight: bold;
  box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.12);
}

.btn-random.is-loading {
  opacity: 0.62;
}

.picked-tag {
  padding: 18rpx 24rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.18);
  color: #fff;
  font-size: 26rpx;
  text-align: center;
}

.result-card {
  display: flex;
  gap: 24rpx;
  padding: 30rpx;
}

.result-image {
  width: 200rpx;
  height: 200rpx;
  border-radius: 16rpx;
  flex-shrink: 0;
  background: #eee;
}

.result-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.result-title-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.result-title {
  flex: 1;
  min-width: 0;
  font-size: 34rpx;
  font-weight: bold;
  color: #333;
}

.result-source {
  flex-shrink: 0;
  padding: 4rpx 12rpx;
  border-radius: 999rpx;
  background: rgba(118, 75, 162, 0.1);
  color: #764ba2;
  font-size: 22rpx;
}

.result-category {
  align-self: flex-start;
  padding: 4rpx 16rpx;
  border-radius: 20rpx;
  background: rgba(102, 126, 234, 0.1);
  color: #667eea;
  font-size: 24rpx;
}

.result-desc {
  display: -webkit-box;
  overflow: hidden;
  color: #666;
  font-size: 26rpx;
  line-height: 1.45;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.result-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 18rpx;
  color: #999;
  font-size: 24rpx;
}

.btn-detail {
  padding: 24rpx;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  text-align: center;
  font-size: 28rpx;
  font-weight: bold;
}
</style>
