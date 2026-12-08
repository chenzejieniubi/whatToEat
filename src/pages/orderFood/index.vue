<template>
  <view class="order-page">
    <view class="page-hero">
      <view class="hero-copy">
        <text class="eyebrow">Chef's selection</text>
        <text class="hero-title">今日点餐</text>
        <text class="hero-subtitle">
          按口味筛选，快速生成一份体面的家庭菜单。
        </text>
      </view>

      <view class="hero-panel">
        <view class="metric">
          <text class="metric-value">{{ filteredDishes.length }}</text>
          <text class="metric-label">可选菜品</text>
        </view>
        <view class="metric-divider"></view>
        <view class="metric">
          <text class="metric-value">{{ cartTotalCount }}</text>
          <text class="metric-label">已选份数</text>
        </view>
      </view>
    </view>

    <view class="search-card">
      <text class="search-icon">⌕</text>
      <input
        class="search-input"
        v-model="searchKeyword"
        placeholder="搜索菜名、食材或标签"
        placeholder-class="search-placeholder"
        confirm-type="search"
        @confirm="handleSearch"
        @input="handleSearch"
      />
      <view v-if="searchKeyword" class="search-clear" @tap="handleClear">
        <text>×</text>
      </view>
    </view>

    <view class="quick-actions">
      <view class="action-item action-featured" @tap="handleRandomPick">
        <text class="action-label">随机推荐</text>
        <text class="action-note">选择困难时</text>
      </view>
      <view class="action-item" @tap="handleIngredient">
        <text class="action-label">食材灵感</text>
        <text class="action-note">按库存搭配</text>
      </view>
      <view class="action-item" @tap="showCart = true">
        <text class="action-label">菜单清单</text>
        <text class="action-note">{{ cartTotalCount }} 份已选</text>
        <view v-if="cartTotalCount > 0" class="cart-badge">
          {{ cartTotalCount }}
        </view>
      </view>
      <view class="action-item" @tap="handleKidsMenu">
        <text class="action-label">儿童餐</text>
        <text class="action-note">清淡友好</text>
      </view>
    </view>

    <view class="category-section">
      <view class="section-header">
        <text class="section-title">菜单分类</text>
        <text class="section-meta">{{ selectedCategoryLabel }}</text>
      </view>
      <scroll-view class="category-scroll" scroll-x show-scrollbar="false">
        <view
          class="category-tag"
          :class="{ active: currentCategory === 'all' }"
          @tap="switchCategory('all')"
        >
          <text>全部</text>
        </view>
        <view
          v-for="cat in categories"
          :key="cat"
          class="category-tag"
          :class="{ active: currentCategory === cat }"
          @tap="switchCategory(cat)"
        >
          <text>{{ cat }}</text>
        </view>
      </scroll-view>
    </view>

    <scroll-view class="dish-list" scroll-y show-scrollbar="false">
      <view v-if="isLoading" class="loading-tip">
        <view class="loading-spinner"></view>
        <text>正在准备菜单...</text>
      </view>

      <view
        v-for="dish in filteredDishes"
        :key="dish._id"
        class="dish-card"
        @tap="viewDishDetail(dish)"
      >
        <view class="dish-cover-wrap">
          <image
            :src="dish.image || '/static/doufu.jpeg'"
            class="dish-image"
            mode="aspectFill"
          ></image>
          <text v-if="dish.difficulty" class="difficulty-chip">
            {{ dish.difficulty }}
          </text>
        </view>

        <view class="dish-info">
          <view class="dish-topline">
            <text class="dish-name">{{ dish.name }}</text>
            <text v-if="dish.cookTime" class="cook-time">
              {{ dish.cookTime }}
            </text>
          </view>
          <text class="dish-desc">
            {{ dish.description || "暂无描述，点击查看菜品信息。" }}
          </text>

          <view class="dish-footer">
            <view class="dish-tags">
              <text
                class="dish-tag"
                v-for="tag in (dish.tags || []).slice(0, 2)"
                :key="tag"
              >
                {{ tag }}
              </text>
              <text v-if="dish.category" class="dish-tag dish-tag-soft">
                {{ dish.category }}
              </text>
              <text v-if="dish.sourceLabel" class="dish-tag dish-tag-source">
                {{ dish.sourceLabel }}
              </text>
            </view>

            <view class="dish-actions">
              <view
                v-if="!getCartItem(dish._id)"
                class="btn-add"
                @tap.stop="addToCart(dish)"
              >
                <text>+</text>
              </view>
              <view v-else class="quantity-control">
                <view class="qty-btn" @tap.stop="decreaseQuantity(dish._id)">
                  <text>-</text>
                </view>
                <text class="quantity-text">
                  {{ getCartItem(dish._id)?.quantity }}
                </text>
                <view
                  class="qty-btn qty-btn-add"
                  @tap.stop="increaseQuantity(dish._id)"
                >
                  <text>+</text>
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>

      <view v-if="!isLoading && filteredDishes.length === 0" class="empty-tip">
        <text class="empty-title">没有找到匹配菜品</text>
        <text class="empty-desc">换个关键词或切回全部分类试试。</text>
      </view>
    </scroll-view>

    <view v-if="showCart" class="cart-mask" @tap="showCart = false"></view>
    <view class="cart-popup" :class="{ 'cart-popup-show': showCart }">
      <view class="cart-handle"></view>
      <view class="cart-header">
        <view>
          <text class="cart-title">菜单清单</text>
          <text class="cart-subtitle">{{ cartSummaryText }}</text>
        </view>
        <text class="cart-clear" @tap="clearCart">清空</text>
      </view>

      <scroll-view class="cart-list" scroll-y show-scrollbar="false">
        <view v-for="item in cartItems" :key="item.dish._id" class="cart-item">
          <image
            :src="item.dish.image || '/static/doufu.jpeg'"
            class="cart-item-image"
            mode="aspectFill"
          ></image>
          <view class="cart-item-info">
            <text class="cart-item-name">{{ item.dish.name }}</text>
            <text class="cart-item-meta">
              {{ item.dish.category || "精选菜品" }}
            </text>
          </view>
          <view class="cart-item-actions">
            <view class="qty-btn" @tap="decreaseQuantity(item.dish._id)">
              <text>-</text>
            </view>
            <text class="cart-quantity">{{ item.quantity }}</text>
            <view
              class="qty-btn qty-btn-add"
              @tap="increaseQuantity(item.dish._id)"
            >
              <text>+</text>
            </view>
          </view>
        </view>
        <view v-if="cartItems.length === 0" class="cart-empty">
          <text>清单还是空的，先挑几道菜吧。</text>
        </view>
      </scroll-view>

      <view class="cart-footer">
        <view class="cart-total">
          <text class="total-label">合计</text>
          <text class="total-price">{{ cartTotalCount }} 份</text>
        </view>
        <button
          class="checkout-btn"
          :disabled="cartItems.length === 0"
          @tap="handleCheckout"
        >
          生成菜单
        </button>
      </view>
    </view>

    <view
      v-if="showMenuPreview"
      class="menu-preview-mask"
      @tap="showMenuPreview = false"
    ></view>
    <view v-if="showMenuPreview" class="menu-preview">
      <view class="menu-preview-card">
        <view class="menu-preview-header">
          <view>
            <text class="menu-kicker">Today's menu</text>
            <text class="menu-title">今日菜单</text>
          </view>
          <view class="menu-count">
            <text>{{ cartTotalCount }}</text>
            <text>份</text>
          </view>
        </view>

        <scroll-view class="menu-preview-list" scroll-y show-scrollbar="false">
          <view
            v-for="(item, index) in cartItems"
            :key="item.dish._id"
            class="menu-preview-item"
          >
            <text class="menu-index">
              {{ String(index + 1).padStart(2, "0") }}
            </text>
            <view class="menu-item-main">
              <text class="menu-item-name">{{ item.dish.name }}</text>
              <text class="menu-item-meta">
                {{ item.dish.category || "精选菜品" }}
              </text>
            </view>
            <text class="menu-item-qty">x{{ item.quantity }}</text>
          </view>
        </scroll-view>

        <view class="menu-preview-summary">
          <text>共 {{ cartItems.length }} 道菜</text>
          <text>{{ cartTotalCount }} 份</text>
        </view>

        <view class="menu-preview-actions">
          <button
            class="menu-btn menu-btn-ghost"
            @tap="showMenuPreview = false"
          >
            返回修改
          </button>
          <button class="menu-btn menu-btn-primary" @tap="confirmMenu">
            确认菜单
          </button>
        </view>
      </view>
    </view>

    <view v-if="cartTotalCount > 0 && !showCart" class="bottom-bar">
      <view class="bottom-cart-info" @tap="showCart = true">
        <view class="bottom-cart-icon">
          <text>{{ cartTotalCount }}</text>
        </view>
        <view class="bottom-copy">
          <text class="bottom-title">已选菜单</text>
          <text class="bottom-meta">{{ cartSummaryText }}</text>
        </view>
      </view>
      <button class="checkout-btn-mini" @tap="handleCheckout">生成菜单</button>
    </view>
    <RecipeTabBar current="order" />
  </view>
</template>

<script setup lang="ts">
import RecipeTabBar from "@/components/RecipeTabBar.vue";
import { ref, computed, onMounted, watch } from "vue";
import { getRecipes } from "@/utils/cloud";

interface Dish {
  _id: string;
  name: string;
  image?: string;
  description?: string;
  category?: string;
  tags?: string[];
  difficulty?: string;
  cookTime?: string;
  servings?: number;
  ingredients?: string[];
  steps?: string[];
  sourceType?: "recommended" | "mine";
  sourceLabel?: string;
  sourceRecipeId?: string;
}

interface CartItem {
  dish: Dish;
  quantity: number;
}

const searchKeyword = ref("");
const currentCategory = ref("all");
const showCart = ref(false);
const showMenuPreview = ref(false);
const isLoading = ref(false);
const categories = ref<string[]>([]);
const dishes = ref<Dish[]>([]);
const cart = ref<CartItem[]>([]);

const selectedCategoryLabel = computed(() => {
  return currentCategory.value === "all" ? "全部菜品" : currentCategory.value;
});

const filteredDishes = computed(() => {
  let result = dishes.value;

  if (currentCategory.value !== "all") {
    result = result.filter((dish) => dish.category === currentCategory.value);
  }

  if (searchKeyword.value.trim()) {
    const keyword = searchKeyword.value.trim().toLowerCase();
    result = result.filter(
      (dish) =>
        dish.name.toLowerCase().includes(keyword) ||
        (dish.description &&
          dish.description.toLowerCase().includes(keyword)) ||
        (dish.tags &&
          dish.tags.some((tag) => tag.toLowerCase().includes(keyword))) ||
        (dish.ingredients &&
          dish.ingredients.some((item) =>
            item.toLowerCase().includes(keyword),
          )),
    );
  }

  return result;
});

const cartItems = computed(() => {
  return cart.value.map((item) => ({
    dish: item.dish,
    quantity: item.quantity,
  }));
});

const cartTotalCount = computed(() => {
  return cart.value.reduce((total, item) => total + item.quantity, 0);
});

const cartSummaryText = computed(() => {
  if (cart.value.length === 0) return "暂无菜品";
  return `${cart.value.length} 道菜 · ${cartTotalCount.value} 份`;
});

const switchCategory = (categoryId: string) => {
  currentCategory.value = categoryId;
};

const handleSearch = () => {};

const handleClear = () => {
  searchKeyword.value = "";
};

const getCartItem = (dishId: string) => {
  return cart.value.find((item) => item.dish._id === dishId);
};

const addToCart = (dish: Dish) => {
  const existing = getCartItem(dish._id);
  if (existing) {
    existing.quantity++;
  } else {
    cart.value.push({ dish, quantity: 1 });
  }
  uni.showToast({ title: "已加入菜单", icon: "success", duration: 1200 });
};

const increaseQuantity = (dishId: string) => {
  const item = getCartItem(dishId);
  if (item) item.quantity++;
};

const decreaseQuantity = (dishId: string) => {
  const item = getCartItem(dishId);
  if (!item) return;

  if (item.quantity > 1) {
    item.quantity--;
    return;
  }

  const idx = cart.value.findIndex((i) => i.dish._id === dishId);
  if (idx > -1) cart.value.splice(idx, 1);
};

const clearCart = () => {
  if (cart.value.length === 0) return;

  uni.showModal({
    title: "清空菜单",
    content: "确定要清空当前菜单清单吗？",
    confirmColor: "#1f1a14",
    success: (res) => {
      if (res.confirm) {
        cart.value = [];
        uni.showToast({ title: "已清空", icon: "success" });
      }
    },
  });
};

const viewDishDetail = (dish: Dish) => {
  const tags = (dish.tags || []).join("、");
  const ingredients = (dish.ingredients || []).slice(0, 8).join("、");
  const extra = [
    dish.cookTime ? `烹饪时间：${dish.cookTime}` : "",
    dish.difficulty ? `难度：${dish.difficulty}` : "",
    dish.servings ? `份量：${dish.servings} 人份` : "",
    dish.category ? `分类：${dish.category}` : "",
    tags ? `标签：${tags}` : "",
    ingredients ? `食材：${ingredients}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  uni.showModal({
    title: dish.name,
    content: `${dish.description || "暂无描述"}${extra ? `\n\n${extra}` : ""}`,
    showCancel: false,
    confirmText: "知道了",
    confirmColor: "#1f1a14",
  });
};

const handleCheckout = () => {
  if (cart.value.length === 0) {
    uni.showToast({ title: "菜单清单还是空的", icon: "none" });
    return;
  }

  showCart.value = false;
  showMenuPreview.value = true;
};

const confirmMenu = () => {
  uni.showToast({ title: "菜单已确认", icon: "success" });
  cart.value = [];
  showCart.value = false;
  showMenuPreview.value = false;
};

const handleRandomPick = () => {
  if (filteredDishes.value.length === 0) {
    uni.showToast({ title: "暂无可推荐菜品", icon: "none" });
    return;
  }
  const idx = Math.floor(Math.random() * filteredDishes.value.length);
  viewDishDetail(filteredDishes.value[idx]);
};

const handleIngredient = () => {
  uni.showToast({ title: "食材灵感功能开发中", icon: "none" });
};

const handleKidsMenu = () => {
  uni.showToast({ title: "儿童餐功能开发中", icon: "none" });
};

const extractRecipeArray = (payload: unknown): any[] => {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    const data = payload as { data?: any[]; recipes?: any[] };
    return data.data || data.recipes || [];
  }
  return [];
};

const getDishDedupKey = (item: any) => {
  return String(
    item.sourceRecipeId || item._id || item.id || item.title || item.name || "",
  );
};

const normalizeDish = (
  item: any,
  index: number,
  sourceType: "recommended" | "mine",
): Dish => {
  const name = String(
    item.name || item.title || `未命名菜品 ${index + 1}`,
  ).trim();
  const tags = Array.isArray(item.tags) ? item.tags : [];

  return {
    _id: String(item._id || item.id || `${name}-${index}`),
    name,
    image: item.image || item.cover || item.imageUrl,
    description: item.description || item.desc || "",
    category:
      typeof item.category === "string" ? item.category : item.category?.name,
    tags,
    difficulty: item.difficulty,
    cookTime: item.cookTime || item.time,
    servings: item.servings,
    ingredients: Array.isArray(item.ingredients) ? item.ingredients : [],
    steps: Array.isArray(item.steps) ? item.steps : [],
    sourceType,
    sourceLabel: sourceType === "mine" ? "我的食谱" : "推荐食谱",
    sourceRecipeId: item.sourceRecipeId,
  };
};

const loadData = async () => {
  isLoading.value = true;
  try {
    const [recommendedResult, mineResult] = await Promise.allSettled([
      getRecipes(),
      getRecipes({ source: "mine" }),
    ]);

    const recommendedRecipes =
      recommendedResult.status === "fulfilled" &&
      recommendedResult.value.code === 0
        ? extractRecipeArray(recommendedResult.value.data)
        : [];
    const mineRecipes =
      mineResult.status === "fulfilled" && mineResult.value.code === 0
        ? extractRecipeArray(mineResult.value.data)
        : [];

    const dishMap = new Map<string, Dish>();
    recommendedRecipes.forEach((item, index) => {
      const dish = normalizeDish(item, index, "recommended");
      dishMap.set(getDishDedupKey(item) || dish._id, dish);
    });
    mineRecipes.forEach((item, index) => {
      const dish = normalizeDish(item, index, "mine");
      dishMap.set(getDishDedupKey(item) || dish._id, dish);
    });

    dishes.value = Array.from(dishMap.values());

    const catSet = new Set<string>();
    dishes.value.forEach((d) => {
      if (d.category) catSet.add(d.category);
    });
    categories.value = Array.from(catSet);

    if (
      dishes.value.length === 0 &&
      recommendedResult.status === "rejected" &&
      mineResult.status === "rejected"
    ) {
      uni.showToast({ title: "鍔犺浇鑿滃搧澶辫触", icon: "none" });
    }
  } catch (e) {
    console.error("加载菜品失败", e);
    uni.showToast({ title: "加载菜品失败", icon: "none" });
  } finally {
    isLoading.value = false;
  }
};

onMounted(async () => {
  try {
    const savedCart = uni.getStorageSync("cart");
    if (Array.isArray(savedCart)) cart.value = savedCart;
  } catch (e) {
    console.error("读取菜单清单失败", e);
  }
  await loadData();
});

watch(
  cart,
  (newCart) => {
    try {
      uni.setStorageSync("cart", newCart);
    } catch (e) {
      console.error("保存菜单清单失败", e);
    }
  },
  { deep: true },
);
</script>

<style lang="scss">
page {
  min-height: 100%;
  background: #f4f0e9;
}
</style>

<style scoped lang="scss">
.order-page {
  min-height: 100vh;
  box-sizing: border-box;
  padding: 32rpx 24rpx calc(250rpx + env(safe-area-inset-bottom));
  background:
    linear-gradient(
      180deg,
      rgba(31, 26, 20, 0.9) 0rpx,
      rgba(31, 26, 20, 0.9) 330rpx,
      rgba(244, 240, 233, 0) 331rpx
    ),
    #f4f0e9;
  color: #1f1a14;
}

.page-hero {
  display: flex;
  justify-content: space-between;
  gap: 28rpx;
  padding: 34rpx 4rpx 28rpx;
  color: #fff;
}

.hero-copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.eyebrow {
  font-size: 22rpx;
  line-height: 1;
  color: rgba(230, 203, 158, 0.92);
  text-transform: uppercase;
}

.hero-title {
  margin-top: 18rpx;
  font-size: 52rpx;
  font-weight: 700;
  line-height: 1.1;
}

.hero-subtitle {
  margin-top: 16rpx;
  max-width: 430rpx;
  font-size: 26rpx;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.68);
}

.hero-panel {
  display: flex;
  align-items: center;
  align-self: flex-end;
  padding: 22rpx 24rpx;
  border: 1rpx solid rgba(255, 255, 255, 0.12);
  border-radius: 24rpx;
  background: rgba(255, 255, 255, 0.08);
}

.metric {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 82rpx;
}

.metric-value {
  font-size: 34rpx;
  font-weight: 700;
  color: #f6d99e;
}

.metric-label {
  margin-top: 8rpx;
  font-size: 20rpx;
  color: rgba(255, 255, 255, 0.62);
}

.metric-divider {
  width: 1rpx;
  height: 56rpx;
  margin: 0 20rpx;
  background: rgba(255, 255, 255, 0.14);
}

.search-card {
  display: flex;
  align-items: center;
  gap: 18rpx;
  height: 96rpx;
  padding: 0 28rpx;
  border: 1rpx solid rgba(255, 255, 255, 0.72);
  border-radius: 28rpx;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 20rpx 60rpx rgba(42, 32, 22, 0.12);
  box-sizing: border-box;
}

.search-icon {
  font-size: 40rpx;
  line-height: 1;
  color: #9b7a4a;
}

.search-input {
  flex: 1;
  height: 100%;
  min-width: 0;
  font-size: 28rpx;
  color: #1f1a14;
}

.search-placeholder {
  color: #b7ada0;
}

.search-clear {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  background: #eee8de;
  color: #6a5b49;
  font-size: 32rpx;
}

.quick-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18rpx;
  margin-top: 24rpx;
}

.action-item {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  min-height: 118rpx;
  padding: 22rpx 24rpx;
  border: 1rpx solid rgba(82, 63, 40, 0.08);
  border-radius: 22rpx;
  background: rgba(255, 255, 255, 0.86);
  box-shadow: 0 12rpx 34rpx rgba(55, 42, 28, 0.06);
  box-sizing: border-box;
}

.action-featured {
  background: linear-gradient(135deg, #f8dfac, #c99a4c);
  color: #25190d;
}

.action-label {
  font-size: 29rpx;
  font-weight: 700;
}

.action-note {
  font-size: 23rpx;
  color: rgba(31, 26, 20, 0.55);
}

.cart-badge {
  position: absolute;
  top: 18rpx;
  right: 20rpx;
  min-width: 34rpx;
  height: 34rpx;
  padding: 0 8rpx;
  border-radius: 999rpx;
  background: #1f1a14;
  color: #fff;
  font-size: 20rpx;
  line-height: 34rpx;
  text-align: center;
  box-sizing: border-box;
}

.category-section {
  margin-top: 34rpx;
}

.section-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 18rpx;
}

.section-title {
  font-size: 34rpx;
  font-weight: 700;
}

.section-meta {
  font-size: 24rpx;
  color: #9d8d7a;
}

.category-scroll {
  width: 100%;
  white-space: nowrap;
}

.category-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 132rpx;
  height: 68rpx;
  margin-right: 16rpx;
  padding: 0 28rpx;
  border: 1rpx solid rgba(76, 59, 39, 0.1);
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.72);
  color: #6d604f;
  font-size: 26rpx;
  box-sizing: border-box;
}

.category-tag.active {
  border-color: transparent;
  background: #1f1a14;
  color: #f6d99e;
  box-shadow: 0 14rpx 28rpx rgba(31, 26, 20, 0.16);
}

.dish-list {
  height: calc(100vh - 560rpx);
  min-height: 560rpx;
  margin-top: 24rpx;
}

.loading-tip,
.empty-tip,
.cart-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #9d8d7a;
}

.loading-tip {
  gap: 14rpx;
  padding: 80rpx 0;
  font-size: 28rpx;
}

.loading-spinner {
  width: 34rpx;
  height: 34rpx;
  border: 4rpx solid rgba(31, 26, 20, 0.12);
  border-top-color: #1f1a14;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.empty-tip {
  flex-direction: column;
  min-height: 360rpx;
}

.empty-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #514637;
}

.empty-desc {
  margin-top: 12rpx;
  font-size: 25rpx;
}

.dish-card {
  display: flex;
  gap: 22rpx;
  margin-bottom: 22rpx;
  padding: 18rpx;
  border: 1rpx solid rgba(76, 59, 39, 0.08);
  border-radius: 26rpx;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 16rpx 44rpx rgba(55, 42, 28, 0.07);
  box-sizing: border-box;
}

.dish-cover-wrap {
  position: relative;
  width: 206rpx;
  height: 206rpx;
  flex: none;
  overflow: hidden;
  border-radius: 22rpx;
  background: #e7ddd0;
}

.dish-image {
  width: 100%;
  height: 100%;
}

.difficulty-chip {
  position: absolute;
  left: 12rpx;
  bottom: 12rpx;
  max-width: 156rpx;
  padding: 8rpx 14rpx;
  border-radius: 999rpx;
  background: rgba(31, 26, 20, 0.72);
  color: #fff;
  font-size: 21rpx;
  line-height: 1;
}

.dish-info {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  padding: 4rpx 0;
}

.dish-topline {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16rpx;
}

.dish-name {
  flex: 1;
  min-width: 0;
  font-size: 32rpx;
  font-weight: 700;
  line-height: 1.3;
  color: #1f1a14;
}

.cook-time {
  flex: none;
  max-width: 118rpx;
  padding: 8rpx 12rpx;
  border-radius: 999rpx;
  background: #f3eadc;
  color: #8a6837;
  font-size: 21rpx;
  line-height: 1;
  text-align: center;
}

.dish-desc {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 12rpx;
  color: #877966;
  font-size: 24rpx;
  line-height: 1.45;
  text-overflow: ellipsis;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.dish-footer {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16rpx;
  margin-top: auto;
  padding-top: 18rpx;
}

.dish-tags {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 8rpx;
  min-width: 0;
}

.dish-tag {
  max-width: 140rpx;
  padding: 7rpx 12rpx;
  overflow: hidden;
  border-radius: 999rpx;
  background: #f4efe6;
  color: #7b6c58;
  font-size: 21rpx;
  line-height: 1;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dish-tag-soft {
  background: #efe1ca;
  color: #8a6837;
}

.dish-tag-source {
  background: rgba(31, 26, 20, 0.08);
  color: #1f1a14;
}

.dish-actions,
.quantity-control,
.cart-item-actions {
  display: flex;
  align-items: center;
}

.quantity-control,
.cart-item-actions {
  gap: 10rpx;
}

.btn-add,
.qty-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  box-sizing: border-box;
}

.btn-add {
  width: 58rpx;
  height: 58rpx;
  background: #1f1a14;
  color: #f6d99e;
  font-size: 38rpx;
  line-height: 1;
  box-shadow: 0 10rpx 22rpx rgba(31, 26, 20, 0.2);
}

.qty-btn {
  width: 48rpx;
  height: 48rpx;
  border: 1rpx solid rgba(31, 26, 20, 0.1);
  background: #f3eadc;
  color: #1f1a14;
  font-size: 28rpx;
}

.qty-btn-add {
  border-color: #1f1a14;
  background: #1f1a14;
  color: #f6d99e;
}

.quantity-text,
.cart-quantity {
  min-width: 34rpx;
  color: #1f1a14;
  font-size: 27rpx;
  font-weight: 700;
  text-align: center;
}

.cart-mask {
  position: fixed;
  z-index: 998;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  background: rgba(12, 10, 8, 0.54);
}

.cart-popup {
  position: fixed;
  z-index: 999;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  max-height: 68vh;
  padding-top: 14rpx;
  border-radius: 34rpx 34rpx 0 0;
  background: #fffaf2;
  transform: translateY(100%);
  transition: transform 0.26s ease;
}

.cart-popup-show {
  transform: translateY(0);
}

.cart-handle {
  align-self: center;
  width: 76rpx;
  height: 8rpx;
  border-radius: 999rpx;
  background: #dfd3c2;
}

.cart-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 30rpx 22rpx;
}

.cart-title,
.cart-subtitle {
  display: block;
}

.cart-title {
  color: #1f1a14;
  font-size: 34rpx;
  font-weight: 700;
}

.cart-subtitle {
  margin-top: 8rpx;
  color: #9d8d7a;
  font-size: 24rpx;
}

.cart-clear {
  padding: 12rpx 20rpx;
  border-radius: 999rpx;
  background: #f3eadc;
  color: #8a6837;
  font-size: 25rpx;
}

.cart-list {
  flex: 1;
  max-height: 48vh;
  padding: 0 30rpx;
  box-sizing: border-box;
}

.cart-item {
  display: flex;
  align-items: center;
  gap: 18rpx;
  padding: 18rpx 0;
  border-top: 1rpx solid rgba(76, 59, 39, 0.08);
}

.cart-item-image {
  width: 96rpx;
  height: 96rpx;
  flex: none;
  border-radius: 18rpx;
  background: #e7ddd0;
}

.cart-item-info {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.cart-item-name {
  overflow: hidden;
  color: #1f1a14;
  font-size: 28rpx;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cart-item-meta {
  margin-top: 8rpx;
  color: #9d8d7a;
  font-size: 22rpx;
}

.cart-empty {
  min-height: 220rpx;
  font-size: 26rpx;
}

.cart-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24rpx;
  padding: 22rpx 30rpx 34rpx;
  border-top: 1rpx solid rgba(76, 59, 39, 0.08);
  box-sizing: border-box;
}

.cart-total {
  display: flex;
  flex-direction: column;
}

.total-label {
  color: #9d8d7a;
  font-size: 23rpx;
}

.total-price {
  margin-top: 5rpx;
  color: #1f1a14;
  font-size: 34rpx;
  font-weight: 800;
}

.checkout-btn,
.checkout-btn-mini {
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  border: 0;
  border-radius: 999rpx;
  background: #1f1a14;
  color: #f6d99e;
  font-weight: 700;
  line-height: 1;
}

.checkout-btn {
  min-width: 230rpx;
  height: 84rpx;
  font-size: 28rpx;
}

.checkout-btn[disabled] {
  background: #d7ccbc;
  color: rgba(31, 26, 20, 0.45);
}

.menu-preview-mask {
  position: fixed;
  z-index: 1000;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  background: rgba(12, 10, 8, 0.64);
}

.menu-preview {
  position: fixed;
  z-index: 1001;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 46rpx;
  box-sizing: border-box;
}

.menu-preview-card {
  width: 100%;
  max-height: 72vh;
  overflow: hidden;
  border: 1rpx solid rgba(246, 217, 158, 0.36);
  border-radius: 34rpx;
  background:
    linear-gradient(
      180deg,
      rgba(255, 250, 242, 0.98),
      rgba(248, 240, 226, 0.98)
    ),
    #fffaf2;
  box-shadow: 0 36rpx 90rpx rgba(0, 0, 0, 0.34);
}

.menu-preview-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 34rpx 34rpx 26rpx;
  background: #1f1a14;
  color: #fff;
}

.menu-kicker,
.menu-title {
  display: block;
}

.menu-kicker {
  color: rgba(246, 217, 158, 0.78);
  font-size: 21rpx;
  line-height: 1;
  text-transform: uppercase;
}

.menu-title {
  margin-top: 12rpx;
  font-size: 38rpx;
  font-weight: 800;
  line-height: 1.1;
}

.menu-count {
  display: flex;
  align-items: baseline;
  gap: 6rpx;
  padding: 14rpx 18rpx;
  border-radius: 999rpx;
  background: rgba(246, 217, 158, 0.14);
  color: #f6d99e;
  font-size: 23rpx;
}

.menu-count text:first-child {
  font-size: 36rpx;
  font-weight: 800;
}

.menu-preview-list {
  max-height: 430rpx;
  padding: 10rpx 34rpx 0;
  box-sizing: border-box;
}

.menu-preview-item {
  display: flex;
  align-items: center;
  gap: 18rpx;
  padding: 24rpx 0;
  border-bottom: 1rpx solid rgba(76, 59, 39, 0.08);
}

.menu-index {
  width: 50rpx;
  flex: none;
  color: #b4935d;
  font-size: 25rpx;
  font-weight: 800;
}

.menu-item-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.menu-item-name {
  overflow: hidden;
  color: #1f1a14;
  font-size: 30rpx;
  font-weight: 800;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu-item-meta {
  margin-top: 8rpx;
  color: #9d8d7a;
  font-size: 23rpx;
}

.menu-item-qty {
  min-width: 58rpx;
  padding: 8rpx 12rpx;
  border-radius: 999rpx;
  background: #f3eadc;
  color: #7d5e31;
  font-size: 24rpx;
  font-weight: 800;
  text-align: center;
}

.menu-preview-summary {
  display: flex;
  justify-content: space-between;
  margin: 18rpx 34rpx 0;
  padding: 22rpx 24rpx;
  border-radius: 22rpx;
  background: rgba(31, 26, 20, 0.06);
  color: #6d604f;
  font-size: 25rpx;
  font-weight: 700;
}

.menu-preview-actions {
  display: flex;
  gap: 18rpx;
  padding: 26rpx 34rpx 34rpx;
}

.menu-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 82rpx;
  margin: 0;
  border: 0;
  border-radius: 999rpx;
  font-size: 27rpx;
  font-weight: 800;
  line-height: 1;
}

.menu-btn-ghost {
  flex: 1;
  background: #efe6d8;
  color: #6d604f;
}

.menu-btn-primary {
  flex: 1.25;
  background: #1f1a14;
  color: #f6d99e;
  box-shadow: 0 14rpx 30rpx rgba(31, 26, 20, 0.2);
}

.bottom-bar {
  position: fixed;
  z-index: 997;
  right: 24rpx;
  bottom: calc(128rpx + env(safe-area-inset-bottom));
  left: 24rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
  padding: 18rpx 18rpx 18rpx 22rpx;
  border: 1rpx solid rgba(255, 255, 255, 0.15);
  border-radius: 32rpx;
  background: rgba(31, 26, 20, 0.96);
  box-shadow: 0 22rpx 58rpx rgba(31, 26, 20, 0.28);
  box-sizing: border-box;
}

.bottom-cart-info {
  display: flex;
  flex: 1;
  align-items: center;
  min-width: 0;
}

.bottom-cart-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 62rpx;
  height: 62rpx;
  flex: none;
  border-radius: 50%;
  background: #f6d99e;
  color: #1f1a14;
  font-size: 28rpx;
  font-weight: 800;
}

.bottom-copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  margin-left: 18rpx;
}

.bottom-title {
  color: #fff;
  font-size: 27rpx;
  font-weight: 700;
}

.bottom-meta {
  margin-top: 6rpx;
  color: rgba(255, 255, 255, 0.58);
  font-size: 22rpx;
}

.checkout-btn-mini {
  width: 188rpx;
  height: 70rpx;
  flex: none;
  background: #f6d99e;
  color: #1f1a14;
  font-size: 26rpx;
}
</style>
