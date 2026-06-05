<template>
  <view class="mine-page">
    <scroll-view
      class="scroll-area"
      scroll-y
      show-scrollbar="false"
      :scroll-top="scrollTop"
    >
      <view class="page-shell">
        <view class="hero">
          <view class="hero-copy">
            <view class="name-row" @tap="onProfileTap">
              <text class="profile-name">{{ profileName }}</text>
              <text class="chevron">›</text>
            </view>
            <text class="profile-desc">{{ profileDesc }}</text>
          </view>

          <view class="avatar-card" @tap="onProfileTap">
            <view class="avatar-face">
              <view class="avatar-head" />
              <view class="avatar-body" />
            </view>
          </view>
        </view>

        <view class="promo-card" @tap="onPromoTap">
          <view class="promo-copy">
            <text class="promo-title">{{ promoTitle }}</text>
            <view class="promo-subrow">
              <text class="promo-subtitle">{{ promoSubtitle }}</text>
              <text class="promo-arrow">›</text>
            </view>
          </view>

          <view class="promo-art" aria-hidden="true">
            <text class="art-icon">🍚</text>
            <text class="art-icon art-icon--mid">🥢</text>
            <text class="art-icon art-icon--right">🍲</text>
          </view>
        </view>

        <view class="menu-card">
          <view
            v-for="item in menuItems"
            :key="item.label"
            class="menu-item"
            @tap="handleMenuTap(item)"
          >
            <view class="menu-left">
              <view class="menu-icon" :class="item.iconClass">
                <text>{{ item.icon }}</text>
              </view>
              <text class="menu-label">{{ item.label }}</text>
            </view>

            <view class="menu-right">
              <text v-if="item.meta" class="menu-meta">{{ item.meta }}</text>
              <text class="menu-chevron">›</text>
            </view>
          </view>
        </view>

        <view class="bottom-spacer" />
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";

// ── 后端地址 ──
const BASE_URL = "http://192.168.2.113:8000"; // TODO: 改为你的服务器地址
// const BASE_URL = "http://127.0.0.1:8000"; // TODO: 改为你的服务器地址

type MenuItem = {
  label: string;
  icon: string;
  iconClass: string;
  meta?: string;
};

// ── 登录状态 ──
const isLoggedIn = ref(false);
const userInfo = ref<{ nickname: string; avatar: string | null } | null>(null);

const profileName = ref("点击登录");
const profileDesc = ref("登录后享受更多功能");
const promoTitle = ref("腊肠煲仔饭");
const promoSubtitle = ref("懒人必选系列");
const scrollTop = ref(0);

const menuItems: MenuItem[] = [
  { label: "收藏夹", icon: "★", iconClass: "menu-icon--amber" },
  { label: "浏览历史", icon: "◷", iconClass: "menu-icon--violet" },
  { label: "食材管理", icon: "❧", iconClass: "menu-icon--green" },
  { label: "意见反馈", icon: "✎", iconClass: "menu-icon--blue" },
  { label: "关于我们", icon: "◉", iconClass: "menu-icon--gray" },
  { label: "清除缓存", icon: "✕", iconClass: "menu-icon--orange" },
  { label: "更多设置", icon: "◍", iconClass: "menu-icon--lavender" },
];

// ── 工具函数 ──
const showToast = (title: string) => {
  uni.showToast({ title, icon: "none" });
};

// ── 云开发登录 ──
import { cloudLogin, getUserProfile } from "@/utils/cloud";

// ── 从本地存储恢复登录态 ──
const restoreSession = () => {
  const saved = uni.getStorageSync("user_info");
  if (saved) {
    isLoggedIn.value = true;
    userInfo.value = saved;
    profileName.value = saved.nickname || saved.openid?.slice(0, 8) || "已登录";
    profileDesc.value = "管理账号、会员权益等";
    return;
  }

  // 自动调用云函数登录
  autoLogin();
};

const autoLogin = async () => {
  try {
    const res = await cloudLogin({ nickname: "微信用户" });
    if (res.code === 0 && res.data) {
      const user = res.data.user;
      uni.setStorageSync("user_info", user);
      isLoggedIn.value = true;
      userInfo.value = user;
      profileName.value = user.nickname || user.openid?.slice(0, 8) || "已登录";
      profileDesc.value = "管理账号、会员权益等";
    }
  } catch (err) {
    console.warn("自动登录失败:", err);
  }
};

// ── 微信小程序登录 ──
const onProfileTap = async () => {
  if (isLoggedIn.value) {
    showToast("进入账号管理");
    return;
  }

  // #ifdef MP-WEIXIN
  try {
    const res = await cloudLogin({ nickname: "微信用户" });
    if (res.code === 0 && res.data) {
      const user = res.data.user;
      uni.setStorageSync("user_info", user);
      isLoggedIn.value = true;
      userInfo.value = user;
      profileName.value = user.nickname || user.openid?.slice(0, 8) || "已登录";
      profileDesc.value = "管理账号、会员权益等";
      showToast("登录成功");
    } else {
      showToast(res.msg || "登录失败");
    }
  } catch (err) {
    showToast("登录失败");
  }
  // #endif

  // #ifndef MP-WEIXIN
  showToast("请在微信小程序中登录");
  // #endif
};

const onPromoTap = () => showToast("查看商品详情");

const handleMenuTap = (item: MenuItem) => {
  if (!isLoggedIn.value && ["收藏夹", "浏览历史"].includes(item.label)) {
    showToast("请先登录");
    return;
  }
  showToast(item.label);
};

onMounted(() => {
  uni.setNavigationBarTitle({ title: "我的" });
  restoreSession();
});
</script>

<style lang="scss">
page {
  height: 100%;
  background: #eef2f7;
}
</style>

<style scoped lang="scss">
.mine-page {
  position: relative;
  height: 100%;
  overflow: hidden;
  color: #111111;
  background:
    radial-gradient(
      circle at 20% 10%,
      rgba(255, 255, 255, 0.95) 0%,
      rgba(255, 255, 255, 0) 42%
    ),
    linear-gradient(180deg, #edf2f8 0%, #eef2f7 100%);
}

.scroll-area {
  height: 100%;
}

.page-shell {
  position: relative;
  box-sizing: border-box;
  min-height: 100%;
  padding: 28rpx 28rpx 40rpx;
}

.page-shell::before,
.page-shell::after {
  content: "";
  position: absolute;
  border-radius: 999rpx;
  filter: blur(2rpx);
  pointer-events: none;
}

.page-shell::before {
  top: 40rpx;
  right: 12rpx;
  width: 180rpx;
  height: 180rpx;
  background: radial-gradient(
    circle,
    rgba(255, 255, 255, 0.85),
    rgba(255, 255, 255, 0)
  );
}

.page-shell::after {
  top: 420rpx;
  left: -30rpx;
  width: 220rpx;
  height: 220rpx;
  background: radial-gradient(
    circle,
    rgba(255, 255, 255, 0.5),
    rgba(255, 255, 255, 0)
  );
}

.hero {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24rpx;
  padding: 58rpx 12rpx 24rpx;
}

.hero-copy {
  flex: 1;
  min-width: 0;
  padding-top: 68rpx;
}

.name-row {
  display: flex;
  align-items: center;
  gap: 18rpx;
}

.profile-name {
  max-width: 430rpx;
  overflow: hidden;
  color: #0f1115;
  font-size: 62rpx;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 1rpx;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.chevron {
  color: #2e3239;
  font-size: 52rpx;
  line-height: 1;
}

.profile-desc {
  display: block;
  margin-top: 28rpx;
  color: rgba(96, 104, 116, 0.82);
  font-size: 28rpx;
  line-height: 1.45;
}

.stats-row {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-top: 28rpx;
}

.stat-pill {
  padding: 18rpx 22rpx;
  border: 1rpx solid rgba(186, 194, 206, 0.45);
  border-radius: 999rpx;
  background: rgba(236, 241, 247, 0.75);
  color: #8a94a6;
  font-size: 24rpx;
  line-height: 1;
  backdrop-filter: blur(12rpx);
}

.avatar-card {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 236rpx;
  width: 236rpx;
  height: 236rpx;
  margin-top: 18rpx;
  border-radius: 50%;
  background: rgba(186, 197, 212, 0.76);
  box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.55);
}

.avatar-face {
  position: relative;
  width: 120rpx;
  height: 120rpx;
}

.avatar-head {
  width: 52rpx;
  height: 52rpx;
  margin: 0 auto;
  border: 6rpx solid rgba(255, 255, 255, 0.98);
  border-radius: 50%;
}

.avatar-body {
  width: 104rpx;
  height: 62rpx;
  margin: 10rpx auto 0;
  border: 6rpx solid rgba(255, 255, 255, 0.98);
  border-top: 0;
  border-radius: 0 0 104rpx 104rpx;
}

.family-card,
.promo-card,
.menu-card {
  position: relative;
  border: 1rpx solid rgba(255, 255, 255, 0.82);
  box-shadow: 0 14rpx 44rpx rgba(79, 92, 111, 0.08);
}

.family-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10rpx;
  padding: 36rpx 32rpx;
  border-radius: 36rpx;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.92),
    rgba(244, 247, 251, 0.95)
  );
}

.family-title {
  display: block;
  color: #0f1115;
  font-size: 46rpx;
  font-weight: 700;
  line-height: 1.2;
}

.family-subtitle {
  display: block;
  margin-top: 10rpx;
  color: #8a94a6;
  font-size: 26rpx;
}

.family-actions {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.mini-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  border-radius: 50%;
}

.mini-badge--member {
  width: 88rpx;
  height: 88rpx;
  margin-right: -18rpx;
  background: rgba(233, 236, 242, 0.95);
  border: 2rpx solid rgba(255, 255, 255, 0.9);
}

.mini-head {
  width: 26rpx;
  height: 26rpx;
  margin: 0 auto;
  border: 5rpx solid #ffffff;
  border-radius: 50%;
}

.mini-body {
  width: 50rpx;
  height: 28rpx;
  margin: 4rpx auto 0;
  border: 5rpx solid #ffffff;
  border-top: 0;
  border-radius: 0 0 50rpx 50rpx;
}

.mini-badge--plus {
  width: 90rpx;
  height: 90rpx;
  background: rgba(255, 255, 255, 0.98);
  color: #a1a7b2;
  font-size: 48rpx;
  font-weight: 300;
  box-shadow: 0 10rpx 24rpx rgba(62, 72, 86, 0.08);
}

.promo-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24rpx;
  min-height: 290rpx;
  margin-top: 26rpx;
  overflow: hidden;
  border-radius: 36rpx;
  padding: 38rpx 30rpx 30rpx 34rpx;
  background:
    linear-gradient(
      135deg,
      rgba(231, 222, 204, 0.95),
      rgba(214, 203, 183, 0.88)
    ),
    linear-gradient(180deg, rgba(255, 255, 255, 0.18), rgba(255, 255, 255, 0));
}

.promo-card::after {
  content: "";
  position: absolute;
  inset: 0;
  background:
    radial-gradient(
      circle at 18% 16%,
      rgba(255, 255, 255, 0.58),
      rgba(255, 255, 255, 0) 28%
    ),
    radial-gradient(
      circle at 76% 84%,
      rgba(90, 77, 57, 0.16),
      rgba(90, 77, 57, 0) 36%
    );
  pointer-events: none;
}

.promo-copy,
.promo-art {
  position: relative;
  z-index: 1;
}

.promo-copy {
  max-width: 320rpx;
}

.promo-title {
  display: block;
  color: #131313;
  font-size: 46rpx;
  font-weight: 700;
  line-height: 1.18;
  letter-spacing: 1rpx;
}

.promo-subrow {
  display: flex;
  align-items: center;
  gap: 10rpx;
  margin-top: 18rpx;
}

.promo-subtitle {
  color: #202020;
  font-size: 32rpx;
  line-height: 1;
}

.promo-arrow {
  color: #252525;
  font-size: 34rpx;
}

.promo-art {
  position: relative;
  width: 290rpx;
  height: 200rpx;
  margin-top: 30rpx;
}

.promo-art::before {
  content: "";
  position: absolute;
  right: -8rpx;
  bottom: -8rpx;
  width: 110rpx;
  height: 134rpx;
  border-radius: 18rpx 0 28rpx 0;
  background: rgba(64, 52, 36, 0.32);
  filter: blur(1rpx);
}

.promo-art {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 220rpx;
  height: 180rpx;
  flex-shrink: 0;
}

.art-icon {
  position: absolute;
  font-size: 56rpx;
  line-height: 1;
}

.art-icon--mid {
  left: 50%;
  top: 10rpx;
  transform: translateX(-50%);
  font-size: 80rpx;
  z-index: 1;
}

.art-icon--right {
  right: 10rpx;
  bottom: 8rpx;
  font-size: 52rpx;
}

.menu-card {
  margin-top: 26rpx;
  padding: 12rpx 0;
  border-radius: 36rpx;
  background: rgba(255, 255, 255, 0.9);
}

.menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 124rpx;
  padding: 8rpx 28rpx;
}

.menu-item + .menu-item {
  border-top: 1rpx solid rgba(232, 236, 243, 0.92);
}

.menu-left {
  display: flex;
  align-items: center;
  gap: 26rpx;
}

.menu-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 88rpx;
  height: 88rpx;
  border-radius: 24rpx;
  font-size: 34rpx;
  font-weight: 700;
}

.menu-icon--amber {
  color: #f4b400;
  background: linear-gradient(180deg, #fff6da 0%, #fff1bf 100%);
}

.menu-icon--violet {
  color: #5d74e6;
  background: linear-gradient(180deg, #f0eefc 0%, #e7e5fb 100%);
}

.menu-icon--lavender {
  color: #7d71e8;
  background: linear-gradient(180deg, #f0ecff 0%, #e7e3ff 100%);
}

.menu-icon--green {
  color: #27c07b;
  background: linear-gradient(180deg, #e7fbf1 0%, #d6f7e6 100%);
}

.menu-icon--blue {
  color: #2b98ef;
  background: linear-gradient(180deg, #e7f5ff 0%, #d8ecff 100%);
}

.menu-icon--gray {
  color: #808899;
  background: linear-gradient(180deg, #f0f2f6 0%, #e7ebf1 100%);
}

.menu-icon--orange {
  color: #e87c2e;
  background: linear-gradient(180deg, #fff3e7 0%, #ffe9d3 100%);
}

.menu-label {
  color: #0f1115;
  font-size: 40rpx;
  font-weight: 700;
  line-height: 1;
}

.menu-right {
  display: flex;
  align-items: center;
  gap: 18rpx;
}

.menu-meta {
  color: #959cac;
  font-size: 26rpx;
}

.menu-chevron {
  color: #c5c9d1;
  font-size: 48rpx;
  line-height: 1;
}

.bottom-spacer {
  height: 160rpx;
}

.back-top {
  position: fixed;
  right: 30rpx;
  bottom: 34rpx;
  z-index: 30;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 112rpx;
  height: 112rpx;
  border-radius: 50%;
  background: rgba(36, 37, 40, 0.92);
  color: #ffffff;
  box-shadow: 0 16rpx 34rpx rgba(18, 20, 24, 0.22);
}

.back-top text:first-child {
  font-size: 34rpx;
  line-height: 1;
}

.back-top-label {
  margin-top: 2rpx;
  font-size: 20rpx;
  line-height: 1;
}
</style>
