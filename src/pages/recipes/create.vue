<template>
  <view class="create-page">
    <scroll-view class="form-scroll" scroll-y show-scrollbar="false">
      <view v-if="!editId" class="ai-photo-card">
        <view class="ai-photo-copy">
          <text class="ai-photo-title">拍照生成菜谱</text>
          <text class="ai-photo-hint">
            照片将发送给 AI 识别，食材和做法为推测，保存前可修改。
          </text>
        </view>
        <button
          class="ai-photo-btn"
          :disabled="generatingPhoto"
          :loading="generatingPhoto"
          @tap="startPhotoRecipe"
        >
          {{ generatingPhoto ? "识别中" : "拍照 / 选图" }}
        </button>
      </view>
      <view class="hero-section">
        <view class="cover-upload" @tap="chooseCover">
          <image
            v-if="form.cover"
            class="cover-preview"
            :src="form.cover"
            mode="aspectFill"
          />
          <view v-else class="cover-placeholder">
            <view class="cover-camera" />
            <text class="cover-title">添加成品图</text>
            <text class="cover-hint">让这道菜一眼就有食欲</text>
          </view>
          <view class="cover-action">
            <text>{{ form.cover ? "更换封面" : "上传封面" }}</text>
          </view>
        </view>
      </view>

      <view class="form-card">
        <view class="section-heading">
          <text class="section-title">基础信息</text>
          <text class="section-desc">名称、分类和烹饪时长</text>
        </view>

        <view class="field">
          <text class="field-label">食谱名称</text>
          <input
            v-model="form.title"
            class="form-input"
            placeholder="例如：番茄炒蛋"
            placeholder-class="input-placeholder"
          />
        </view>

        <view class="field">
          <text class="field-label">简介</text>
          <textarea
            v-model="form.desc"
            class="form-textarea"
            placeholder="简单介绍口味、适合场景或小秘诀"
            placeholder-class="input-placeholder"
            :maxlength="200"
          />
          <text class="word-count">{{ form.desc.length }}/200</text>
        </view>

        <view class="field-grid">
          <view class="field">
            <text class="field-label">分类</text>
            <input
              v-model="form.category"
              class="form-input"
              placeholder="家常菜"
              placeholder-class="input-placeholder"
            />
          </view>
          <view class="field">
            <text class="field-label">难度</text>
            <input
              v-model="form.difficulty"
              class="form-input"
              placeholder="简单"
              placeholder-class="input-placeholder"
            />
          </view>
        </view>

        <view class="field-grid">
          <view class="field">
            <text class="field-label">份量</text>
            <input
              v-model="form.servings"
              class="form-input"
              placeholder="2 人份"
              placeholder-class="input-placeholder"
            />
          </view>
          <view class="field">
            <text class="field-label">烹饪时间</text>
            <input
              v-model="form.cookTime"
              class="form-input"
              placeholder="30 分钟"
              placeholder-class="input-placeholder"
            />
          </view>
        </view>

        <view class="field">
          <text class="field-label">烹饪设备</text>
          <input
            v-model="form.equipment"
            class="form-input"
            placeholder="如：烤箱、砂锅、空气炸锅"
            placeholder-class="input-placeholder"
          />
        </view>
      </view>

      <view class="form-card">
        <view class="section-heading has-action">
          <view>
            <text class="section-title">食材清单</text>
            <text class="section-desc">把用量写清楚，复做更轻松</text>
          </view>
          <view class="mini-btn" @tap="addIngredient">
            <text class="mini-btn-plus">+</text>
            <text>添加</text>
          </view>
        </view>

        <view
          v-for="(item, index) in form.ingredients"
          :key="index"
          class="ingredient-row"
        >
          <view class="row-index">
            <text>{{ index + 1 }}</text>
          </view>
          <input
            v-model="item.name"
            class="form-input ingredient-name"
            placeholder="食材"
            placeholder-class="input-placeholder"
          />
          <input
            v-model="item.amount"
            class="form-input ingredient-amount"
            placeholder="用量"
            placeholder-class="input-placeholder"
          />
          <view class="icon-btn remove-btn" @tap="removeIngredient(index)">
            <text>×</text>
          </view>
        </view>
      </view>

      <view class="form-card">
        <view class="section-heading has-action">
          <view>
            <text class="section-title">烹饪步骤</text>
            <text class="section-desc">按实际操作顺序记录</text>
          </view>
          <view class="mini-btn" @tap="addStep">
            <text class="mini-btn-plus">+</text>
            <text>添加</text>
          </view>
        </view>

        <view
          v-for="(step, index) in form.steps"
          :key="index"
          class="step-block"
        >
          <view class="step-head">
            <text class="step-number">步骤 {{ index + 1 }}</text>
            <view class="icon-btn" @tap="removeStep(index)">
              <text>×</text>
            </view>
          </view>
          <textarea
            v-model="step.text"
            class="form-textarea step-textarea"
            placeholder="描述这一步怎么做"
            placeholder-class="input-placeholder"
          />
          <view class="step-image-area" @tap.stop="chooseStepImage(index)">
            <image
              v-if="step.image"
              class="step-image-preview"
              :src="step.image"
              mode="aspectFill"
            />
            <view v-else class="step-image-placeholder">
              <text class="step-img-icon">📷</text>
              <text class="step-img-text">添加步骤图片</text>
            </view>
          </view>
        </view>
      </view>

      <view class="form-card">
        <view class="section-heading">
          <text class="section-title">小贴士</text>
          <text class="section-desc">可选，比如火候、替换食材、保存方式</text>
        </view>
        <textarea
          v-model="form.tips"
          class="form-textarea tips-textarea"
          placeholder="写一点经验，让下次做得更稳"
          placeholder-class="input-placeholder"
        />
      </view>

      <view class="share-option">
        <text class="share-label">是否分享到推荐食谱</text>
        <switch
          :checked="form.shareToRecommend"
          @change="handleShareSwitch"
          color="#ff6b35"
        />
      </view>

      <view class="submit-area">
        <view
          class="submit-btn"
          :class="{
            'is-disabled': !canSubmit || submitting || generatingPhoto,
          }"
          @tap="onSubmit"
        >
          <text class="submit-text">
            {{ submitting ? "保存中..." : editId ? "保存修改" : "发布食谱" }}
          </text>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { createRecipe, updateRecipe, callCloud } from "@/utils/cloud";

interface IngredientItem {
  name: string;
  amount: string;
}

interface StepItem {
  text: string;
  image: string;
}

const form = ref({
  title: "",
  desc: "",
  cover: "",
  category: "家常菜",
  difficulty: "简单",
  servings: "",
  cookTime: "",
  equipment: "",
  tips: "",
  shareToRecommend: true,
  ingredients: [{ name: "", amount: "" }] as IngredientItem[],
  steps: [{ text: "", image: "" }] as StepItem[],
});

const submitting = ref(false);
const editId = ref("");
const editReviewStatus = ref<string | null>(null);
const loadingEdit = ref(false);
const generatingPhoto = ref(false);

const normalizeText = (value: unknown, fallback = "") => {
  if (typeof value === "string") return value.trim() || fallback;
  if (value === null || value === undefined) return fallback;
  return String(value).trim() || fallback;
};

const parseMaybeArray = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string") return [];

  const text = value.trim();
  if (!text) return [];

  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Older records may store one ingredient or step per line.
  }

  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
};

const normalizeIngredients = (ingredients: unknown): IngredientItem[] => {
  const items = parseMaybeArray(ingredients)
    .map((item: any) => {
      if (typeof item === "string") {
        const [name, ...amountParts] = item.trim().split(/\s+/);
        return {
          name: name || "",
          amount: amountParts.join(" "),
        };
      }

      return {
        name: normalizeText(item?.name ?? item?.title),
        amount: normalizeText(item?.amount ?? item?.value ?? item?.weight),
      };
    })
    .filter((item) => item.name || item.amount);

  return items.length ? items : [{ name: "", amount: "" }];
};

const normalizeSteps = (steps: unknown): StepItem[] => {
  const items = parseMaybeArray(steps)
    .map((item: any) => {
      if (typeof item === "string") {
        return { text: item, image: "" };
      }

      return {
        text: normalizeText(
          item?.text ?? item?.desc ?? item?.description ?? item?.content,
        ),
        image: normalizeText(item?.image ?? item?.imageUrl ?? item?.cover),
      };
    })
    .filter((item) => item.text || item.image);

  return items.length ? items : [{ text: "", image: "" }];
};

const fillFormFromRecipe = (r: any) => {
  editReviewStatus.value = r.recommendReviewStatus || r.reviewStatus || null;
  form.value.title = normalizeText(r.title ?? r.name);
  form.value.desc = normalizeText(r.desc ?? r.description);
  form.value.cover = normalizeText(r.cover ?? r.image ?? r.imageUrl);
  form.value.category = normalizeText(r.category, "家常菜");
  form.value.difficulty = normalizeText(r.difficulty, "简单");
  form.value.servings = normalizeText(r.servings);
  form.value.cookTime = normalizeText(r.cookTime ?? r.duration);
  form.value.equipment = normalizeText(r.equipment);
  form.value.tips = normalizeText(r.tips);
  form.value.shareToRecommend = Boolean(
    r.shareToRecommend ?? r.shareToRecommended ?? false,
  );
  form.value.ingredients = normalizeIngredients(r.ingredients);
  form.value.steps = normalizeSteps(r.steps ?? r.cookSteps ?? r.stepList);
};

// 编辑模式：从页面参数加载食谱数据
const loadRecipeForEdit = async (id: string) => {
  if (!id) return;
  editId.value = id;

  const cached = uni.getStorageSync("current_recipe_detail");
  if (
    cached &&
    typeof cached === "object" &&
    ((cached as any).id === id || (cached as any)._id === id)
  ) {
    fillFormFromRecipe(cached);
  }

  loadingEdit.value = true;
  try {
    const res = await callCloud("getRecipeById", { recipeId: id });
    if (res.code === 0 && res.data) {
      fillFormFromRecipe(res.data);
    } else {
      uni.showToast({ title: "加载食谱失败", icon: "none" });
    }
  } catch {
    uni.showToast({ title: "加载食谱失败", icon: "none" });
  } finally {
    loadingEdit.value = false;
  }
};

const canSubmit = computed(
  () => form.value.title.trim().length > 0 && !generatingPhoto.value,
);

const handleShareSwitch = (event: Event) => {
  form.value.shareToRecommend = (
    event as unknown as { detail: { value: boolean } }
  ).detail.value;
};

const goBack = () => {
  const pages = getCurrentPages();
  if (pages.length > 1) {
    uni.navigateBack();
    return;
  }

  uni.reLaunch({ url: "/pages/recipes/index" });
};

const chooseCover = () => {
  pickSingleImage((filePath) => {
    form.value.cover = filePath;
  });
};

const startPhotoRecipe = () => {
  if (generatingPhoto.value) return;
  const proceed = () =>
    pickSingleImage(async (filePath) => {
      generatingPhoto.value = true;
      try {
        // #ifdef MP-WEIXIN
        const compressed = await new Promise<string>((resolve, reject) =>
          uni.compressImage({
            src: filePath,
            quality: 60,
            success: (res) => resolve(res.tempFilePath),
            fail: reject,
          }),
        );
        const imageBase64 = await new Promise<string>((resolve, reject) => {
          (wx as any).getFileSystemManager().readFile({
            filePath: compressed,
            encoding: "base64",
            success: (result: { data: string }) => resolve(result.data),
            fail: reject,
          });
        });
        if (imageBase64.length > 2000000)
          throw new Error("照片过大，请选择较小的照片");
        const result = await callCloud("generatePhotoRecipe", { imageBase64 });
        if (result.code !== 0 || !result.data)
          throw new Error(result.msg || "生成菜谱失败");
        fillFormFromRecipe({
          ...result.data,
          cover: filePath,
          shareToRecommend: false,
        });
        uni.showToast({ title: "已生成，请检查并编辑", icon: "none" });
        // #endif
        // #ifndef MP-WEIXIN
        uni.showToast({ title: "请在微信小程序中使用", icon: "none" });
        // #endif
      } catch (error: any) {
        uni.showModal({
          title: "生成失败",
          content: String(error?.message || "请检查网络和服务配置后重试"),
          showCancel: false,
        });
      } finally {
        generatingPhoto.value = false;
      }
    });
  if (
    form.value.title ||
    form.value.desc ||
    form.value.ingredients.some((item) => item.name || item.amount) ||
    form.value.steps.some((item) => item.text)
  ) {
    uni.showModal({
      title: "重新生成菜谱？",
      content: "生成后会替换当前填写的内容，请先保存需要保留的信息。",
      success: (res) => {
        if (res.confirm) proceed();
      },
    });
  } else proceed();
};

const pickSingleImage = (onPicked: (filePath: string) => void) => {
  uni.hideKeyboard();
  setTimeout(() => {
    uni.chooseImage({
      count: 1,
      sizeType: ["compressed"],
      sourceType: ["album", "camera"],
      success: (res) => {
        const filePath = res.tempFilePaths?.[0];
        if (!filePath) return;
        onPicked(filePath);
      },
      fail: (err) => {
        console.error("choose image failed", err);
      },
    });
  }, 120);
};

const addIngredient = () => {
  form.value.ingredients.push({ name: "", amount: "" });
};

const removeIngredient = (index: number) => {
  if (form.value.ingredients.length === 1) {
    form.value.ingredients[0] = { name: "", amount: "" };
    return;
  }

  form.value.ingredients.splice(index, 1);
};

const addStep = () => {
  form.value.steps.push({ text: "", image: "" });
};

const removeStep = (index: number) => {
  if (form.value.steps.length === 1) {
    form.value.steps[0] = { text: "", image: "" };
    return;
  }

  form.value.steps.splice(index, 1);
};

const chooseStepImage = (index: number) => {
  pickSingleImage((filePath) => {
    const step = form.value.steps[index];
    if (!step) return;
    step.image = filePath;
  });
};

const getFileExt = (filePath: string) => {
  const cleanPath = filePath.split("?")[0];
  const ext = cleanPath.slice(cleanPath.lastIndexOf(".") + 1).toLowerCase();
  return ext && ext.length <= 5 ? ext : "jpg";
};

const uploadCoverIfNeeded = async () => {
  const cover = form.value.cover;
  if (
    !cover ||
    cover.startsWith("cloud://") ||
    cover.startsWith("http://") ||
    cover.startsWith("https://")
  ) {
    return cover;
  }

  const ext = getFileExt(cover);
  const cloudPath = `recipes/covers/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const res = await wx.cloud.uploadFile({
    cloudPath,
    filePath: cover,
  });

  return res.fileID;
};

const uploadStepImages = async (steps: StepItem[]) => {
  const results: { text: string; image: string }[] = [];
  for (const step of steps) {
    if (!step.text.trim() && !step.image) continue;
    let imageUrl = step.image || "";
    if (
      imageUrl &&
      !imageUrl.startsWith("cloud://") &&
      !imageUrl.startsWith("http")
    ) {
      const ext = getFileExt(imageUrl);
      const cloudPath = `recipes/steps/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const res = await wx.cloud.uploadFile({ cloudPath, filePath: imageUrl });
      imageUrl = res.fileID;
    }
    results.push({ text: step.text.trim(), image: imageUrl });
  }
  return results;
};

const buildPayload = (
  image: string,
  stepImages: { text: string; image: string }[],
) => {
  const title = form.value.title.trim();
  const desc = form.value.desc.trim();
  const cookTime = form.value.cookTime.trim() || "30 分钟";
  const servings = form.value.servings.trim() || "2 人份";
  const category = form.value.category.trim() || "家常菜";
  const difficulty = form.value.difficulty.trim() || "简单";
  const ingredients = form.value.ingredients
    .map((item) => ({
      name: item.name.trim(),
      amount: item.amount.trim(),
    }))
    .filter((item) => item.name || item.amount);
  const steps = stepImages.filter((step) => step.text || step.image);

  return {
    title,
    name: title,
    desc,
    description: desc,
    category,
    difficulty,
    image,
    cover: image,
    imageUrl: image,
    duration: cookTime,
    cookTime,
    servings,
    equipment: form.value.equipment.trim(),
    ingredients,
    steps,
    tips: form.value.tips.trim(),
    collected: 0,
    collectCount: 0,
    favoriteCount: 0,
    isPublic: false,
    shareToRecommend: form.value.shareToRecommend,
  };
};

const onSubmit = async () => {
  if (submitting.value || generatingPhoto.value) return;

  if (!canSubmit.value) {
    uni.showToast({ title: "先给食谱起个名字", icon: "none" });
    return;
  }

  let syncToRecommended = false;

  // 编辑模式：已分享食谱提示是否同步
  if (
    editId.value &&
    ["approved", "pending"].includes(editReviewStatus.value || "")
  ) {
    const doSync = await new Promise<boolean>((resolve) => {
      uni.showModal({
        title: "同步更新",
        content:
          "该食谱已分享到推荐，是否同步更新推荐版本？\n（同步后需要重新审核）",
        confirmText: "同步更新",
        cancelText: "仅更新我的",
        success: (res) => resolve(!!res.confirm),
        fail: () => resolve(false),
      });
    });
    syncToRecommended = doSync;
  }

  submitting.value = true;
  try {
    const image = await uploadCoverIfNeeded();
    const stepImages = await uploadStepImages(form.value.steps);
    const payload = buildPayload(image || "", stepImages);

    if (editId.value) {
      const res = await updateRecipe({
        recipeId: editId.value,
        ...payload,
        syncToRecommended,
      });
      if (res.code !== 0) {
        uni.showToast({ title: res.msg || "修改失败", icon: "none" });
        return;
      }
      uni.showToast({ title: "修改成功", icon: "success" });
    } else {
      const res = await createRecipe(payload);
      if (res.code !== 0) {
        uni.showToast({ title: res.msg || "发布失败", icon: "none" });
        return;
      }
      uni.showToast({ title: "发布成功", icon: "success" });
    }

    setTimeout(() => {
      uni.navigateBack();
    }, 900);
  } catch (error) {
    console.error("保存食谱失败", error);
    uni.showToast({ title: "操作失败，请稍后重试", icon: "none" });
  } finally {
    submitting.value = false;
  }
};

// 编辑模式：页面加载时读取 id 参数
onLoad((options: any) => {
  if (options?.id) {
    loadRecipeForEdit(options.id);
  }
});
</script>

<style lang="scss">
page {
  height: 100%;
  overflow: hidden;
  background: #f7f8f6;
}
</style>

<style lang="scss" scoped>
.ai-photo-card {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 24rpx;
  padding: 24rpx;
  border-radius: 20rpx;
  background: #e8f8f6;
}
.ai-photo-copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8rpx;
}
.ai-photo-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #176f6d;
}
.ai-photo-hint {
  font-size: 21rpx;
  line-height: 1.5;
  color: #628986;
}
.ai-photo-btn {
  margin: 0;
  padding: 0 20rpx;
  border-radius: 999rpx;
  background: #17b6b8;
  color: #fff;
  font-size: 22rpx;
  line-height: 60rpx;
  white-space: nowrap;
}
.create-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(
      circle at top left,
      rgba(255, 255, 255, 0.98),
      rgba(247, 248, 246, 0.98) 38%
    ),
    linear-gradient(180deg, #fbfbf9 0%, #f1f4f3 100%);
  color: #171717;
}

.form-scroll {
  flex: 1;
  height: 0;
  min-height: 0;
}

.hero-section {
  padding: 20rpx 28rpx 0;
}

.cover-upload {
  position: relative;
  overflow: hidden;
  height: 360rpx;
  border-radius: 28rpx;
  background: linear-gradient(135deg, #eaf6f4, #f4f4ee);
  box-shadow: 0 18rpx 48rpx rgba(20, 20, 20, 0.08);
}

.cover-preview {
  width: 100%;
  height: 100%;
}

.cover-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 12rpx;
}

.cover-camera {
  position: relative;
  width: 88rpx;
  height: 64rpx;
  border: 5rpx solid #23b7c4;
  border-radius: 18rpx;
}

.cover-camera::before {
  content: "";
  position: absolute;
  left: 25rpx;
  top: 15rpx;
  width: 26rpx;
  height: 26rpx;
  border: 5rpx solid #23b7c4;
  border-radius: 50%;
}

.cover-camera::after {
  content: "";
  position: absolute;
  left: 16rpx;
  top: -16rpx;
  width: 28rpx;
  height: 14rpx;
  border-radius: 10rpx 10rpx 0 0;
  background: #23b7c4;
}

.cover-title {
  margin-top: 8rpx;
  font-size: 32rpx;
  font-weight: 800;
  color: #202020;
}

.cover-hint {
  font-size: 24rpx;
  color: #858585;
}

.cover-action {
  position: absolute;
  right: 24rpx;
  bottom: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 150rpx;
  height: 58rpx;
  padding: 0 22rpx;
  border-radius: 999rpx;
  background: rgba(0, 0, 0, 0.56);
  color: #fff;
  font-size: 24rpx;
  box-sizing: border-box;
}

.form-card {
  margin: 24rpx 28rpx 0;
  padding: 30rpx 28rpx;
  border-radius: 24rpx;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 14rpx 42rpx rgba(20, 20, 20, 0.055);
}

.section-heading {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  margin-bottom: 26rpx;
}

.section-heading.has-action {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
}

.section-title {
  display: block;
  font-size: 32rpx;
  line-height: 1.2;
  font-weight: 800;
  color: #171717;
}

.section-desc {
  display: block;
  margin-top: 8rpx;
  font-size: 23rpx;
  color: #9a9a9a;
}

.field {
  position: relative;
  margin-top: 22rpx;
}

.field:first-child {
  margin-top: 0;
}

.field-label {
  display: block;
  margin-bottom: 12rpx;
  font-size: 24rpx;
  font-weight: 700;
  color: #5f6462;
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18rpx;
  margin-top: 22rpx;
}

.field-grid .field {
  margin-top: 0;
}

.form-input,
.form-textarea {
  width: 100%;
  box-sizing: border-box;
  border: 2rpx solid #edf0ef;
  background: #f8faf9;
  color: #202020;
  font-size: 28rpx;
}

.form-input {
  height: 82rpx;
  padding: 0 22rpx;
  border-radius: 18rpx;
}

.form-textarea {
  min-height: 164rpx;
  padding: 22rpx;
  border-radius: 20rpx;
  line-height: 1.5;
}

.input-placeholder {
  color: #b8bfbd;
}

.word-count {
  position: absolute;
  right: 18rpx;
  bottom: 16rpx;
  font-size: 22rpx;
  color: #b8bfbd;
}

.mini-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  height: 60rpx;
  min-width: 128rpx;
  padding: 0 22rpx;
  border-radius: 999rpx;
  background: rgba(38, 183, 200, 0.12);
  color: #19aebc;
  font-size: 24rpx;
  font-weight: 700;
  box-sizing: border-box;
}

.mini-btn-plus {
  margin-right: 8rpx;
  font-size: 32rpx;
  line-height: 1;
}

.ingredient-row {
  display: grid;
  grid-template-columns: 44rpx minmax(0, 1.3fr) minmax(0, 1fr) 52rpx;
  align-items: center;
  gap: 14rpx;
  margin-top: 16rpx;
}

.row-index {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  background: #eef8f7;
  color: #19aebc;
  font-size: 22rpx;
  font-weight: 800;
}

.ingredient-name,
.ingredient-amount {
  min-width: 0;
}

.icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52rpx;
  height: 52rpx;
  border-radius: 50%;
  background: #f5f6f5;
  color: #a5aaa8;
  font-size: 34rpx;
  line-height: 1;
}

.step-block {
  margin-top: 20rpx;
  padding: 20rpx;
  border-radius: 20rpx;
  background: #f8faf9;
}

.step-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14rpx;
}

.step-number {
  font-size: 26rpx;
  font-weight: 800;
  color: #19aebc;
}

.step-textarea {
  min-height: 128rpx;
  border-color: transparent;
  background: #fff;
}

.step-image-area {
  margin-top: 16rpx;
  width: 200rpx;
  height: 200rpx;
  border-radius: 16rpx;
  overflow: hidden;
  background: #eef1f0;
  border: 2rpx dashed #c8cfcd;
}

.step-image-preview {
  width: 100%;
  height: 100%;
}

.step-image-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
}

.step-img-icon {
  font-size: 40rpx;
}

.step-img-text {
  font-size: 22rpx;
  color: #9ca3af;
}

.tips-textarea {
  min-height: 136rpx;
}

.share-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 28rpx;
  margin: 0 28rpx;
  background: #fff;
  border-radius: 16rpx;
}

.share-label {
  font-size: 28rpx;
  color: #171717;
}

.submit-area {
  padding: 34rpx 28rpx calc(42rpx + env(safe-area-inset-bottom));
}

.submit-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 96rpx;
  border-radius: 999rpx;
  background: linear-gradient(135deg, #22b7c8, #47c7d6);
  box-shadow: 0 14rpx 30rpx rgba(38, 183, 200, 0.28);
}

.submit-btn.is-disabled {
  opacity: 0.46;
}

.submit-text {
  color: #fff;
  font-size: 32rpx;
  font-weight: 800;
}
</style>
