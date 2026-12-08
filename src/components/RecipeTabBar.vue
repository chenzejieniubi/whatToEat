<template>
  <view class="recipe-tabbar">
    <view
      v-for="item in items"
      :key="item.path"
      class="tab-item"
      :class="{ active: current === item.key }"
      @tap="navigate(item)"
    >
      <uni-icons
        :type="item.icon"
        size="23"
        :color="current === item.key ? '#16aeb8' : '#737d7c'"
      />
      <text>{{ item.label }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
defineProps<{ current: string }>();

const items = [
  { key: "recipes", label: "食谱", icon: "list", path: "/pages/recipes/index" },
  {
    key: "random",
    label: "随机菜品",
    icon: "loop",
    path: "/pages/random/index",
  },
  { key: "order", label: "点餐", icon: "cart", path: "/pages/orderFood/index" },
  { key: "my", label: "我的", icon: "person", path: "/pages/my/index" },
];

const navigate = (item: (typeof items)[number]) => {
  const pages = getCurrentPages();
  if (`/${pages[pages.length - 1]?.route}` === item.path) return;
  uni.redirectTo({ url: item.path });
};
</script>

<style scoped lang="scss">
.recipe-tabbar {
  position: fixed;
  z-index: 100;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  height: calc(100rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
  padding-bottom: env(safe-area-inset-bottom);
  background: #fff;
  border-top: 1rpx solid #e9eeee;
  box-shadow: 0 -8rpx 28rpx rgba(37, 63, 62, 0.06);
}

.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4rpx;
  color: #737d7c;
  font-size: 21rpx;
}

.tab-item.active {
  color: #16aeb8;
  font-weight: 600;
}
</style>
