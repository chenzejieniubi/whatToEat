<template>
  <view class="users-page">
    <scroll-view scroll-y class="scroll-area" show-scrollbar="false">
      <view class="page-body">
        <view v-if="loading" class="loading-wrap">
          <text>加载中...</text>
        </view>
        <view v-else-if="userList.length === 0" class="empty-wrap">
          <text>暂无用户数据</text>
        </view>
        <view v-else class="user-list">
          <view
            v-for="user in userList"
            :key="user._id"
            class="user-card"
          >
            <view class="user-info">
              <image
                v-if="user.avatar"
                class="user-avatar"
                :src="user.avatar"
                mode="aspectFill"
              />
              <view v-else class="user-avatar-placeholder">👤</view>
              <view class="user-detail">
                <text class="user-name">{{ user.nickname || '微信用户' }}</text>
                <text
                  class="user-role-tag"
                  :class="user.role === 'admin' ? 'role-admin' : 'role-user'"
                >
                  {{ user.role === 'admin' ? '管理员' : '普通用户' }}
                </text>
              </view>
            </view>
            <switch
              v-if="user._openid !== myOpenid"
              :checked="user.role === 'admin'"
              @change="handleRoleSwitch(user, $event)"
              color="#22b7c8"
              style="transform: scale(0.7)"
            />
            <text v-else class="self-tag">我自己</text>
          </view>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { getUsers, setUserRole } from "@/utils/cloud";

const userList = ref<any[]>([]);
const loading = ref(false);
const myOpenid = ref("");

const showToast = (title: string) => {
  uni.showToast({ title, icon: "none" });
};

const loadUsers = async () => {
  loading.value = true;
  try {
    const res = await getUsers();
    if (res.code === 0 && res.data) {
      userList.value = res.data;
    } else {
      showToast(res.msg || "加载失败");
    }
  } catch {
    showToast("加载失败");
  } finally {
    loading.value = false;
  }
};

const toggleUserRole = async (user: any, toAdmin: boolean) => {
  try {
    const res = await setUserRole(user._id, toAdmin ? "admin" : "user");
    if (res.code === 0) {
      showToast(toAdmin ? "已设为管理员" : "已取消管理员");
      await loadUsers();
    } else {
      showToast(res.msg || "操作失败");
    }
  } catch {
    showToast("操作失败");
  }
};

const handleRoleSwitch = (user: any, event: Event) => {
  const value = (event as unknown as { detail: { value: boolean } }).detail.value;
  toggleUserRole(user, value);
};

onMounted(() => {
  uni.setNavigationBarTitle({ title: "用户管理" });
  const saved = uni.getStorageSync("user_info");
  if (saved?._openid) myOpenid.value = saved._openid;
  loadUsers();
});
</script>

<style scoped lang="scss">
page {
  background: #eef2f7;
}

.users-page {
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

.user-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.user-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 28rpx;
  background: rgba(255, 255, 255, 0.92);
  border-radius: 24rpx;
  box-shadow: 0 8rpx 24rpx rgba(79, 92, 111, 0.06);
}

.user-info {
  display: flex;
  align-items: center;
  gap: 20rpx;
  flex: 1;
  min-width: 0;
}

.user-avatar {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  flex-shrink: 0;
}

.user-avatar-placeholder {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  background: #e8ecf1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36rpx;
  flex-shrink: 0;
}

.user-detail {
  flex: 1;
  min-width: 0;
}

.user-name {
  font-size: 30rpx;
  color: #0f1115;
  font-weight: 600;
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-role-tag {
  font-size: 22rpx;
  padding: 4rpx 14rpx;
  border-radius: 999rpx;
  margin-top: 8rpx;
  display: inline-block;
}

.role-admin {
  color: #ff6b35;
  background: rgba(255, 107, 53, 0.1);
}

.role-user {
  color: #22b7c8;
  background: rgba(34, 183, 200, 0.1);
}

.self-tag {
  font-size: 22rpx;
  color: #9ca3af;
  padding: 4rpx 14rpx;
  border-radius: 999rpx;
  background: rgba(156, 163, 175, 0.1);
}
</style>
