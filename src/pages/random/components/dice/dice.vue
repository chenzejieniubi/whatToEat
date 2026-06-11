<template>
	<view class="dice-container">
		<!-- 透视容器：强化右上视角，能看到相邻面 -->
		<view class="dice-perspective" @click="rollDice">
			<!-- 骰子容器：适度旋转，露出部分右面/上面 -->
			<view class="dice-box" :class="{ rolling: isRolling }"
				:style="`transform: ${baseRotate} ${finalTransform}`">
				<view class="dice-face face-1">{{food[0]}}</view>
				<view class="dice-face face-2">{{food[1]}}</view>
				<view class="dice-face face-3">{{food[2]}}</view>
				<view class="dice-face face-4">{{food[3]}}</view>
				<view class="dice-face face-5">{{food[4]}}</view>
				<view class="dice-face face-6">{{food[5]}}</view>
			</view>
		</view>

		<button class="roll-btn" @click="rollDice" :disabled="isRolling">
			{{ isRolling ? '投掷中...' : '点击掷骰子' }}
		</button>

		<view class="result" v-if="finalNum && !isRolling">
			这次吃：{{ food[finalNum - 1]  }}
		</view>
	</view>
</template>

<script setup lang="ts">
	import { ref } from 'vue'

	type DiceFace = {
		x: number
		y: number
	}

	// 定义组件属性
	const props = withDefaults(defineProps<{
		foodList: string[]
		animationDuration?: number
	}>(), {
		animationDuration: 3500,
	})

	// 定义事件
	const emit = defineEmits<{
		(e: 'rollStart'): void
		(e: 'rollEnd', result: { num: number; selectedFood: string }): void
	}>()

	// 响应式数据
	const food = ref([...props.foodList])
	const isRolling = ref(false)
	const finalNum = ref(0)
	const finalTransform = ref('rotateX(0deg) rotateY(0deg)')

	// 核心调整：加大初始旋转，露出部分右面(2点)和上面(5点)
	const baseRotate = ref('rotateX(-25deg) rotateY(-20deg)')

	// 记录当前的旋转角度，避免回滚
	const currentRot = ref({
		x: 0,
		y: 0
	})

	// 点数角度映射 - 使用对象存储数值，方便计算
	const diceFaces: Record<number, DiceFace> = {
		1: {
			x: 0,
			y: 0
		}, // 1点正面
		2: {
			x: 0,
			y: -90
		}, // 2点正面
		3: {
			x: 0,
			y: 180
		}, // 3点正面
		4: {
			x: 0,
			y: 90
		}, // 4点正面
		5: {
			x: -90,
			y: 0
		}, // 5点正面
		6: {
			x: 90,
			y: 0
		} // 6点正面
	}

	// 掷骰子方法
	const rollDice = () => {
		if (isRolling.value) return;

		// 打乱食物列表
		food.value = [...props.foodList].sort(() => Math.random() - 0.5)

		isRolling.value = true;

		// 预先决定结果
		const nextNum = Math.floor(Math.random() * 6) + 1;
		finalNum.value = nextNum;

		// 计算目标角度：在当前角度基础上增加多圈(3600度)并修正到目标面的角度
		const target = diceFaces[nextNum];

		// 修正算法：当前累积角度 + 旋转圈数 + (目标面角度 - 当前角度对应面的偏移)
		// 这样保证每次都是顺着当前方向继续旋转，而不是重置
		const newX = currentRot.value.x + 3600 + (target.x - currentRot.value.x % 360);
		const newY = currentRot.value.y + 3600 + (target.y - currentRot.value.y % 360);

		currentRot.value = {
			x: newX,
			y: newY
		};
		finalTransform.value = `rotateX(${newX}deg) rotateY(${newY}deg)`;

		// 触发开始事件
		emit('rollStart')

		setTimeout(() => {
			isRolling.value = false;
			// 动画结束，此时 transform 已经正好停在目标位置，无需再次赋值

			console.log("结果：", finalNum.value, food.value[finalNum.value - 1])

			// 触发结束事件，返回结果
			emit('rollEnd', {
				num: finalNum.value,
				selectedFood: food.value[finalNum.value - 1]
			})
		}, props.animationDuration)
	}

	// 暴露方法供父组件调用
	defineExpose({
		rollDice
	})
</script>

<style lang="scss" scoped>
	/* 容器布局 */
	.dice-container {
		padding: 20px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		background-color: #f5f5f5;
	}

	// 核心调整：强化右上透视视角，能看到相邻面
	.dice-perspective {
		perspective: 800rpx; // 透视距离适中，3D效果明显但不夸张
		perspective-origin: 65% 30%; // x轴右移(65%)、y轴上移(30%)，右上视角更明显
		margin: 80rpx 10px;
	}

	/* 骰子容器：调整尺寸略大，方便看清相邻面数字 */
	.dice-box {
		width: 140rpx; // 从120rpx放大到140rpx，数字更清晰
		height: 140rpx;
		position: relative;
		transform-style: preserve-3d;
		transition: transform 3.5s cubic-bezier(0.2, 0.8, 0.2, 1);
		margin: 0 auto;
	}



	/* 骰子面样式：优化数字大小和间距，方便看清相邻面 */
	.dice-face {
		position: absolute;
		width: 100%;
		height: 100%;
		border: 2rpx solid #333;
		border-radius: 12rpx;
		background-color: rgba(255, 255, 255, 0.95);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 32rpx; // 稍微调小字体以容纳更多文字
		font-weight: bold;
		box-sizing: border-box;
		padding: 10rpx; // 增加内边距防止贴边
		text-align: center; // 文字居中对齐
		word-break: break-all; // 允许长单词换行
		// 轻微外阴影，强化相邻面的层次感
		box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);
	}

	/* 6个面的3D定位：适配放大后的尺寸（translateZ值为边长的一半） */
	.face-1 {
		background-color: #d7ffb8;
		transform: translateZ(70rpx);
	}

	/* 正面（1点） */
	.face-2 {
		background-color: #a7f4ff;
		transform: rotateY(90deg) translateZ(70rpx);
	}

	/* 右面（2点） */
	.face-3 {
		background-color: #ffe0f6;
		transform: rotateY(180deg) translateZ(70rpx);
	}

	/* 背面（3点） */
	.face-4 {
		background-color: #deeeff;
		transform: rotateY(-90deg) translateZ(70rpx);
	}

	/* 左面（4点） */
	.face-5 {
		background-color: #ffe0c5;
		transform: rotateX(90deg) translateZ(70rpx);
	}

	/* 上面（5点） */
	.face-6 {
		background-color: #ffe9e4;
		transform: rotateX(-90deg) translateZ(70rpx);
	}

	/* 下面（6点） */

	.roll-btn:disabled {
		background-color: #999;
		color: #eee;
	}

	/* 结果样式 */
	.result {
		margin-top: 40rpx;
		font-size: 36rpx;
		color: #333;
	}
</style>
