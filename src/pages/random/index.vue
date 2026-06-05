<template>
  <view class="random-page">
    <!-- 标题区域 -->
    <view class="header">
      <text class="header-title">🎯 今天吃什么</text>
      <text class="header-subtitle">选好标签，掷骰子决定！</text>
    </view>

    <!-- 标签选择区 -->
    <view class="tags-section">
      <view class="tags-scroll">
        <view class="tags-grid">
          <view
            v-for="tag in tags"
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
      <view class="tags-footer">
        <view class="btn-clear" @tap="clearTags">
          <text>清除选择</text>
        </view>
        <view class="btn-random" @tap="startRandom">
          <text>🎲 随机推荐</text>
        </view>
      </view>
    </view>

    <!-- 骰子区域 -->
    <view class="dice-section" v-if="showDice">
      <Dice
        ref="diceRef"
        :foodList="randomFoodList"
        :animationDuration="3500"
        @rollStart="onRollStart"
        @rollEnd="onRollEnd"
      />
    </view>

    <!-- 结果展示 -->
    <view class="result-section" v-if="selectedRecipe && !isRolling">
      <view class="result-card" @tap="goToDetail(selectedRecipe._id)">
        <image
          v-if="selectedRecipe.image"
          :src="selectedRecipe.image"
          class="result-image"
          mode="aspectFill"
        />
        <view class="result-info">
          <text class="result-title">{{ selectedRecipe.title }}</text>
          <text class="result-category">{{ selectedRecipe.category }}</text>
          <text class="result-desc">{{ selectedRecipe.description }}</text>
          <view class="result-meta">
            <text v-if="selectedRecipe.cookTime">⏱️ {{ selectedRecipe.cookTime }}</text>
            <text v-if="selectedRecipe.difficulty">📊 {{ selectedRecipe.difficulty }}</text>
          </view>
        </view>
      </view>
      <view class="btn-detail" @tap="goToDetail(selectedRecipe._id)">
        <text>查看食谱详情 →</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getRecipes } from '@/utils/cloud'
import Dice from './components/dice/dice.vue'

// 标签定义
const tags = ref([
  { label: '肉类', value: '肉类', icon: '🥩' },
  { label: '蔬菜', value: '蔬菜', icon: '🥬' },
  { label: '汤羹', value: '汤羹', icon: '🍲' },
  { label: '主食', value: '主食', icon: '🍚' },
  { label: '快手菜', value: '快手菜', icon: '⚡' },
  { label: '下饭菜', value: '下饭菜', icon: '🌶️' },
  { label: '家常菜', value: '家常菜', icon: '🏠' },
  { label: '凉菜', value: '凉菜', icon: '🥗' }
])

// 状态
const selectedTags = ref<string[]>([])
const showDice = ref(false)
const isRolling = ref(false)
const selectedRecipe = ref<any>(null)
const randomFoodList = ref<string[]>([])
const diceRef = ref<InstanceType<typeof Dice> | null>(null)

// 所有食谱数据
const allRecipes = ref<any[]>([])

// 加载食谱数据
const loadRecipes = async () => {
  try {
    const res = await getRecipes()
    if (res.code === 0 && res.data) {
      allRecipes.value = res.data
    }
  } catch (err) {
    console.error('加载食谱失败:', err)
  }
}

// 切换标签
const toggleTag = (value: string) => {
  const idx = selectedTags.value.indexOf(value)
  if (idx > -1) {
    selectedTags.value.splice(idx, 1)
  } else {
    selectedTags.value.push(value)
  }
}

// 清除标签
const clearTags = () => {
  selectedTags.value = []
  showDice.value = false
  selectedRecipe.value = null
}

// 开始随机
const startRandom = () => {
  // 根据选中标签筛选食谱
  let filtered = allRecipes.value
  if (selectedTags.value.length > 0) {
    filtered = allRecipes.value.filter(r =>
      selectedTags.value.some(tag =>
        r.category?.includes(tag) ||
        r.title?.includes(tag) ||
        r.ingredients?.some((i: string) => i.includes(tag))
      )
    )
  }

  if (filtered.length === 0) {
    uni.showToast({ title: '没有匹配的食谱', icon: 'none' })
    return
  }

  // 随机取6个（或不足6个则全部）
  const shuffled = [...filtered].sort(() => Math.random() - 0.5)
  const picked = shuffled.slice(0, 6)

  // 设置骰子食物列表（用标题）
  randomFoodList.value = picked.map(r => r.title)

  // 临时存储完整数据用于结果展示
  allRecipes.value = [...allRecipes.value] // 保持引用

  // 显示骰子并触发投掷
  showDice.value = true
  selectedRecipe.value = null

  // 等DOM更新后投掷
  setTimeout(() => {
    diceRef.value?.rollDice()
  }, 100)
}

// 骰子开始
const onRollStart = () => {
  isRolling.value = true
}

// 骰子结束
const onRollEnd = (result: { num: number; selectedFood: string }) => {
  isRolling.value = false
  // 根据选中的食物名找到对应食谱
  const recipe = allRecipes.value.find(r => r.title === result.selectedFood)
  if (recipe) {
    selectedRecipe.value = recipe
  }
}

// 跳转详情
const goToDetail = (id: string) => {
  uni.navigateTo({ url: `/pages/recipes/detail?id=${id}` })
}

onMounted(() => {
  loadRecipes()
})
</script>

<style lang="scss" scoped>
.random-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding-bottom: 40rpx;
}

/* 头部 */
.header {
  padding: 60rpx 40rpx 30rpx;
  text-align: center;
  color: #fff;

  .header-title {
    font-size: 48rpx;
    font-weight: bold;
    display: block;
    margin-bottom: 10rpx;
  }

  .header-subtitle {
    font-size: 28rpx;
    opacity: 0.8;
  }
}

/* 标签区域 */
.tags-section {
  margin: 20rpx 30rpx;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 24rpx;
  padding: 30rpx;
  box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.1);
}

.tags-scroll {
  max-height: 400rpx;
}

.tags-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
}

.tag-item {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 16rpx 24rpx;
  border-radius: 40rpx;
  background: #f5f5f5;
  border: 2rpx solid #e0e0e0;
  transition: all 0.2s;

  .tag-icon {
    font-size: 32rpx;
  }

  .tag-name {
    font-size: 26rpx;
    color: #333;
  }
}

.tag-active {
  background: linear-gradient(135deg, #667eea, #764ba2);
  border-color: transparent;

  .tag-name {
    color: #fff;
  }
}

.tags-footer {
  display: flex;
  justify-content: space-between;
  margin-top: 30rpx;
  gap: 20rpx;
}

.btn-clear {
  flex: 1;
  padding: 20rpx;
  text-align: center;
  background: #f5f5f5;
  border-radius: 40rpx;
  font-size: 28rpx;
  color: #666;
}

.btn-random {
  flex: 2;
  padding: 20rpx;
  text-align: center;
  background: linear-gradient(135deg, #667eea, #764ba2);
  border-radius: 40rpx;
  font-size: 28rpx;
  color: #fff;
  font-weight: bold;
  box-shadow: 0 4rpx 16rpx rgba(102, 126, 234, 0.4);
}

/* 骰子区域 */
.dice-section {
  margin: 30rpx;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 24rpx;
  overflow: hidden;
  box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.1);
}

/* 结果展示 */
.result-section {
  margin: 30rpx;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 24rpx;
  overflow: hidden;
  box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.1);
}

.result-card {
  display: flex;
  padding: 30rpx;
  gap: 24rpx;
}

.result-image {
  width: 200rpx;
  height: 200rpx;
  border-radius: 16rpx;
  flex-shrink: 0;
}

.result-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12rpx;

  .result-title {
    font-size: 36rpx;
    font-weight: bold;
    color: #333;
  }

  .result-category {
    font-size: 24rpx;
    color: #667eea;
    background: rgba(102, 126, 234, 0.1);
    padding: 4rpx 16rpx;
    border-radius: 20rpx;
    align-self: flex-start;
  }

  .result-desc {
    font-size: 26rpx;
    color: #666;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .result-meta {
    display: flex;
    gap: 24rpx;
    font-size: 24rpx;
    color: #999;
  }
}

.btn-detail {
  padding: 24rpx;
  text-align: center;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  font-size: 28rpx;
  font-weight: bold;
}
</style>
