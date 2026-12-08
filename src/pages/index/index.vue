<template>
  <view class="home">
    <view class="hero">
      <image
        class="hero-image"
        src="/static/pixel-city.jpg"
        mode="aspectFill"
      />
      <view class="hero-shade" />
      <view class="hero-content">
        <view class="hero-label">YOUR DAILY COLLECTION</view>
        <view class="headline">奇思妙想工具集锦</view>
        <view class="headline-line" />
        <view class="intro-copy">
          把生活里的小需求
          <br />
          都放进这里。
        </view>
      </view>
    </view>
    <view class="content">
      <view class="search">
        <view class="search-icon" />
        <input
          v-model="keyword"
          placeholder="搜索功能、菜谱、小游戏"
          placeholder-class="placeholder"
          confirm-type="search"
        />
      </view>
      <scroll-view scroll-x class="categories" :show-scrollbar="false">
        <view class="category-list">
          <view
            v-for="category in categories"
            :key="category"
            class="category"
            :class="{ active: selected === category }"
            @tap="selected = category"
          >
            {{ category }}
          </view>
        </view>
      </scroll-view>
      <view class="section-heading">
        <text>探索功能</text>
        <text class="count">{{ filtered.length }} 个功能</text>
      </view>
      <view v-if="filtered.length" class="features">
        <view
          v-for="item in filtered"
          :key="item.title"
          class="feature"
          :class="item.url ? 'featured' : 'secondary'"
          @tap="openItem(item)"
        >
          <image
            v-if="item.url"
            class="feature-image"
            :src="
              item.cover ||
              (item.url === '/pages/help/index'
                ? '/static/pixel-help.jpg'
                : item.title === '一句高性价比人生指南'
                  ? '/static/pixel-advice.jpg'
                  : item.title === '菜谱'
                    ? '/static/pixel-recipes.jpg'
                    : '/static/recipes/editorial.jpg')
            "
            mode="aspectFill"
          />
          <image
            v-else
            class="feature-image secondary-image"
            src="/static/pixel-city.jpg"
            mode="aspectFill"
          />
          <view class="feature-shade" />
          <view class="feature-content">
            <view class="feature-top">
              <text class="feature-title">{{ item.title }}</text>
              <text class="arrow">↗</text>
            </view>
            <view class="feature-description">{{ item.description }}</view>
            <view v-if="item.url" class="action">立即探索　→</view>
            <view v-else class="status">即将上线</view>
          </view>
        </view>
      </view>
      <view v-else class="empty">没有找到相关功能，试试其他关键词。</view>
      <view class="footer">
        为每一天，留一点新鲜感。
        <text>奇思妙想工具集锦</text>
      </view>
    </view>
  </view>
</template>
<script setup lang="ts">
import { computed, ref } from "vue";
type Feature = {
  title: string;
  description: string;
  category: string;
  url?: string;
  keywords?: string;
  cover?: string;
};
const features: Feature[] = [
  {
    title: "盲盒象棋 · 揭棋",
    description: "走出暗子，揭晓惊喜。来一局同屏双人博弈。",
    category: "游戏",
    url: "/pages/blind-chess/index",
    keywords: "象棋 揭棋 盲盒 暗棋 双人 棋盘 规则",
    cover: "/static/blind-chess-cover.svg",
  },
  {
    title: "贪吃蛇",
    description: "吃点快乐，长一点。来挑战你的最高分！",
    category: "游戏",
    url: "/pages/snake/index",
    keywords: "小游戏 蛇 snake 休闲 像素",
    cover: "/static/snake-cover.svg",
  },
  {
    title: "帮我付一单(口嗨版)",
    description: "意念支付，心意到账，钱包不动。",
    category: "生活",
    url: "/pages/help/index",
    keywords: "帮助 账单 口嗨 意念 支付",
  },
  {
    title: "菜谱",
    description: "三餐四季，从热爱生活开始。",
    category: "生活",
    url: "/pages/recipes/index",
    keywords: "随机菜品 食谱 点餐 做饭",
  },
  {
    title: "一句高性价比人生指南",
    description: "一句话，点亮平凡的日子。",
    category: "生活",
    url: "/pages/daily/index",
  },
  {
    title: "剪辑技巧",
    description: "从灵感到成片，让记录更出色。",
    category: "创作",
  },
  {
    title: "图片工具",
    description: "简单好用，让图片创作更轻松。",
    category: "工具",
  },
];
const categories = ["全部", "生活", "游戏", "创作", "工具"];
const selected = ref("全部");
const keyword = ref("");
const filtered = computed(() =>
  features.filter(
    (item) =>
      (selected.value === "全部" || item.category === selected.value) &&
      (item.title + item.description + (item.keywords || ""))
        .toLowerCase()
        .includes(keyword.value.trim().toLowerCase()),
  ),
);
const openItem = (item: Feature) => {
  if (item.url) uni.navigateTo({ url: item.url });
  else uni.showToast({ title: "功能正在准备中", icon: "none" });
};
</script>
<style lang="scss">
page {
  background: #04111e;
  color: #f4faff;
}
</style>
<style scoped lang="scss">
@keyframes pixel-drift {
  from {
    transform: scale(1.04) translateX(-1%);
  }
  to {
    transform: scale(1.08) translateX(1%);
  }
}
@media (prefers-reduced-motion: reduce) {
  .hero-image,
  .feature-image {
    animation: none;
  }
}
.home {
  min-height: 100vh;
  background: #04111e;
}
.hero {
  position: relative;
  height: 540rpx;
  overflow: hidden;
}
.hero-image,
.hero-shade {
  position: absolute;
  width: 100%;
  height: 100%;
  inset: 0;
}
.hero-image {
  animation: pixel-drift 18s steps(24, end) infinite alternate;
}
.hero-shade {
  background:
    linear-gradient(90deg, rgba(2, 12, 24, 0.75), rgba(2, 12, 24, 0.12)),
    linear-gradient(0deg, #04111e, transparent 55%);
}
.hero-content {
  position: relative;
  padding: 88rpx 36rpx 0;
}
.hero-label {
  color: #83ccef;
  font-size: 20rpx;
  letter-spacing: 3rpx;
}
.headline {
  font-family: serif;
  font-size: 76rpx;
  font-weight: 700;
  letter-spacing: 5rpx;
  margin-top: 28rpx;
  text-shadow: 0 2rpx 16rpx rgba(12, 143, 229, 0.5);
}
.headline-line {
  width: 170rpx;
  height: 5rpx;
  margin: 16rpx 0 28rpx;
  background: #16bfff;
  box-shadow: 0 0 18rpx #00b8ff;
}
.intro-copy {
  font-size: 28rpx;
  line-height: 1.7;
  color: #d9edfa;
  letter-spacing: 2rpx;
}
.content {
  position: relative;
  margin-top: -65rpx;
  padding: 0 30rpx 70rpx;
}
.search {
  display: flex;
  align-items: center;
  gap: 20rpx;
  height: 88rpx;
  padding: 0 26rpx;
  border: 1rpx solid #5984a2;
  border-radius: 44rpx;
  background: rgba(9, 28, 45, 0.96);
}
.search-icon {
  width: 25rpx;
  height: 25rpx;
  border: 3rpx solid #c4e5f7;
  border-radius: 50%;
  position: relative;
  flex: none;
}
.search-icon:after {
  content: "";
  position: absolute;
  width: 12rpx;
  height: 3rpx;
  background: #c4e5f7;
  transform: rotate(45deg);
  right: -9rpx;
  bottom: -5rpx;
}
.search input {
  flex: 1;
  font-size: 26rpx;
  color: #fff;
}
.placeholder {
  color: #90aabe;
}
.categories {
  white-space: nowrap;
  margin-top: 24rpx;
}
.category-list {
  display: flex;
  gap: 14rpx;
}
.category {
  padding: 14rpx 29rpx;
  border: 1rpx solid #36566d;
  border-radius: 40rpx;
  font-size: 25rpx;
  color: #bad0de;
  background: #0b1c2b;
}
.category.active {
  border-color: #38ceff;
  background: #087cc0;
  color: #fff;
  box-shadow: 0 0 16rpx rgba(0, 184, 255, 0.45);
}
.section-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin: 42rpx 0 22rpx;
  font-size: 33rpx;
  font-weight: 600;
}
.count {
  color: #89aabd;
  font-size: 22rpx;
  font-weight: 400;
}
.features {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18rpx;
}
.feature {
  position: relative;
  height: 300rpx;
  overflow: hidden;
  border: 1rpx solid #315a76;
  border-radius: 18rpx;
  background: #0c2435;
}
.featured {
  grid-column: span 2;
  height: 340rpx;
}
.feature-image,
.feature-shade {
  position: absolute;
  width: 100%;
  height: 100%;
  inset: 0;
}
.feature-image {
  animation: pixel-drift 14s steps(20, end) infinite alternate;
}
.secondary-image {
  opacity: 0.48;
}
.feature-shade {
  background:
    linear-gradient(90deg, rgba(1, 12, 22, 0.9), rgba(1, 12, 22, 0.22)),
    linear-gradient(0deg, rgba(1, 12, 22, 0.85), transparent);
}
.feature-content {
  position: relative;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  height: 100%;
  padding: 28rpx;
  align-items: flex-start;
}
.feature-top {
  display: flex;
  align-items: center;
  gap: 16rpx;
}
.feature-title {
  font-family: serif;
  font-size: 32rpx;
  font-weight: 600;
}
.featured .feature-title {
  font-size: 48rpx;
}
.arrow {
  color: #a7dfff;
  font-size: 30rpx;
}
.feature-description {
  margin-top: 15rpx;
  color: #cbdfed;
  font-size: 23rpx;
  line-height: 1.5;
  max-width: 85%;
}
.action,
.status {
  margin-top: auto;
  border: 1rpx solid #68b3de;
  border-radius: 36rpx;
  padding: 10rpx 19rpx;
  font-size: 21rpx;
  color: #d9f3ff;
  background: rgba(8, 40, 63, 0.78);
}
.action {
  border-color: #21c2ff;
  box-shadow: 0 0 13rpx rgba(0, 181, 255, 0.35);
}
.empty {
  padding: 70rpx 0;
  color: #a0bacb;
  font-size: 26rpx;
}
.footer {
  margin-top: 46rpx;
  font-size: 24rpx;
  color: #8daabc;
}
.footer text {
  display: block;
  margin-top: 12rpx;
  color: #5e8197;
  font-size: 21rpx;
}
</style>
