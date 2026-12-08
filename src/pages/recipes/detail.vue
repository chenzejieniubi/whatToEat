<template>
  <view class="detail-page">
    <view class="top-bar">
      <view class="nav-btn back-btn" @tap="goBack" />
      <text class="nav-title">{{ recipe.title }}</text>
      <button class="nav-btn share-btn" open-type="share" />
    </view>

    <scroll-view class="detail-scroll" scroll-y show-scrollbar="false">
      <image class="cover-image" :src="recipe.image" mode="aspectFill" />

      <view class="content">
        <text class="intro">{{ recipe.desc }}</text>

        <view class="meta-row">
          <text>份量：{{ recipe.servings }}</text>
          <text>时间：{{ recipe.cookTime }}</text>
        </view>

        <view class="section">
          <text class="section-title">准备食材</text>
          <view class="ingredient-table">
            <view
              v-for="ingredient in recipe.ingredients"
              :key="ingredient.name"
              class="ingredient-row"
            >
              <text>{{ ingredient.name }}</text>
              <text>{{ ingredient.amount }}</text>
            </view>
          </view>
        </view>

        <view class="section">
          <view class="section-head">
            <text class="section-title">烹饪设备</text>
            <text class="section-note">此食谱适用于以下设备</text>
          </view>

          <view v-for="device in devices" :key="device.name" class="device-row">
            <image class="device-image" :src="device.image" mode="aspectFit" />
            <text class="device-name">{{ device.name }}</text>
            <text class="buy-text">有品购买</text>
            <text class="chevron">›</text>
          </view>
        </view>

        <view class="section">
          <text class="section-title">操作步骤</text>
          <view
            v-for="(step, index) in recipe.steps"
            :key="`${index}-${step.text}`"
            class="step-block"
          >
            <text class="step-text">{{ index + 1 }}.{{ step.text }}</text>
            <!-- <image
              v-if="step.image"
              class="step-image"
              :src="step.image"
              mode="aspectFill"
            /> -->
          </view>
        </view>

        <view class="section ai-recipe-section">
          <view class="section-head">
            <text class="section-title">AI 菜谱图</text>
            <button
              v-if="canEditRecipe && !recipe.aiRecipeImage"
              class="generate-image-btn"
              :loading="isGeneratingRecipeImage"
              :disabled="isGeneratingRecipeImage"
              @tap="handleGenerateRecipeImage"
            >
              {{ isGeneratingRecipeImage ? "生成中" : "AI 生成" }}
            </button>
          </view>
          <image
            v-if="recipe.aiRecipeImage"
            class="ai-recipe-image"
            :src="recipe.aiRecipeImage"
            mode="widthFix"
            @tap="previewRecipeImage"
          />
          <template v-else>
            <view v-if="canEditRecipe" class="ai-prompt-box">
              <textarea
                v-model="recipeImagePrompt"
                class="ai-prompt-input"
                placeholder="补充生成要求，例如：清新日系、木质餐桌、俯拍构图"
                placeholder-class="ai-prompt-placeholder"
                :maxlength="120"
                :disabled="isGeneratingRecipeImage"
              />
              <text class="ai-prompt-count"
                >{{ recipeImagePrompt.length }}/120</text
              >
            </view>
            <view class="ai-recipe-placeholder">
              <text>根据食材和操作步骤生成一张专属菜谱图</text>
            </view>
          </template>
        </view>

        <view class="section tips-section">
          <text class="section-title">小贴士</text>
          <view class="tips-card">
            <text>{{ recipe.tips }}</text>
          </view>
        </view>

        <view v-if="recipe.canComment" class="section comment-section">
          <text class="section-title">{{ comments.length }} 条留言</text>
          <view class="comment-editor">
            <textarea
              v-model="commentContent"
              class="comment-input"
              placeholder="写留言"
              :maxlength="300"
              :disabled="isSubmittingComment"
              auto-height
            />
            <view v-if="commentImage" class="comment-image-preview">
              <image
                class="comment-image-preview-file"
                :src="commentImage"
                mode="aspectFill"
                @tap="previewCommentImage(commentImage)"
              />
              <view class="comment-image-remove" @tap.stop="removeCommentImage">×</view>
            </view>
            <view class="comment-editor-footer">
              <button
                class="comment-image-picker"
                :disabled="isSubmittingComment"
                @tap="chooseCommentImage"
              >
                ＋ 图片
              </button>
              <text class="comment-count">{{ commentContent.length }}/300</text>
              <button
                class="comment-submit"
                :class="{ 'is-disabled': !commentContent.trim() && !commentImage }"
                :loading="isSubmittingComment"
                :disabled="isSubmittingComment || (!commentContent.trim() && !commentImage)"
                @tap="submitComment"
              >
                发表
              </button>
            </view>
          </view>

          <view v-if="isLoadingComments" class="comment-status">评论加载中...</view>
          <view v-else-if="comments.length === 0" class="comment-status">
            暂无留言，来说两句吧
          </view>
          <view v-else class="comment-list">
            <view v-for="comment in comments" :key="comment._id" class="comment-item">
              <image
                v-if="comment.avatar"
                class="comment-avatar"
                :src="comment.avatar"
                mode="aspectFill"
              />
              <view v-else class="comment-avatar comment-avatar-fallback">
                {{ comment.nickname.slice(0, 1) }}
              </view>
              <view class="comment-body">
                <view class="comment-meta">
                  <text class="comment-author">{{ comment.nickname }}</text>
                  <text class="comment-time">{{ formatCommentTime(comment.createdAt) }}</text>
                </view>
                <text v-if="comment.content" class="comment-text">{{ comment.content }}</text>
                <image
                  v-if="comment.image"
                  class="comment-image"
                  :src="comment.image"
                  mode="aspectFill"
                  @tap="previewCommentImage(comment.image)"
                />
              </view>
            </view>
          </view>
        </view>
      </view>
    </scroll-view>

    <view class="bottom-actions">
      <view class="quick-actions">
        <button class="quick-btn poster-btn" :loading="isSavingPoster" :disabled="isSavingPoster" @tap="saveRecipePoster">
          {{ isSavingPoster ? "生成中" : "保存菜谱图" }}
        </button>
        <button class="quick-btn friend-share-btn" open-type="share">
          分享好友
        </button>
        <button
          v-if="canEditRecipe"
          class="quick-btn edit-btn"
          @tap="goToEditRecipe"
        >
          编辑
        </button>
        <button class="quick-btn collect-btn" @tap="toggleCollect">
          {{ isCollected ? "已收藏" : "收藏" }}
        </button>
        <button
          class="quick-btn recommend-btn"
          :class="{ 'is-disabled': !canShareToRecommend }"
          @tap="handleShareToRecommend"
        >
          {{ recommendActionText }}
        </button>
        <button
          v-if="canDeleteRecipe"
          class="quick-btn delete-btn"
          @tap="handleDeleteRecipe"
        >
          删除
        </button>
      </view>
      <button class="cook-btn" @tap="startCooking">开始烹饪</button>
    </view>

    <canvas
      canvas-id="recipePoster"
      id="recipePoster"
      class="recipe-poster-canvas"
      :style="{ width: `${posterWidth}px`, height: `${posterHeight}px` }"
    />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad, onShareAppMessage, onShareTimeline } from "@dcloudio/uni-app";
import {
  addRecipeComment,
  deleteRecipe,
  generateRecipeImage,
  getRecipeComments,
  getRecipeDetail,
  shareRecipeToRecommend,
} from "@/utils/cloud";

type Ingredient = {
  name: string;
  amount: string;
};

type Step = {
  text: string;
  image?: string;
};

type RecipeDetail = {
  id?: string;
  title: string;
  desc: string;
  image: string;
  cookTime: string;
  servings: string;
  ingredients: Ingredient[];
  steps: Step[];
  tips: string;
  aiRecipeImage?: string;
  reviewStatus?: string | null;
  recommendReviewStatus?: string | null;
  shareToRecommend?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  canComment?: boolean;
  commentRecipeId?: string | null;
  recommendedRecipeId?: string;
  sourceRecipeId?: string;
  recipeSource?: string;
  source?: string;
};

type RecipeApiDetail = {
  _id?: string;
  id?: string;
  title?: string;
  name?: string;
  desc?: string;
  description?: string;
  image?: string;
  cover?: string;
  imageUrl?: string;
  cookTime?: string;
  duration?: string;
  servings?: string | number;
  ingredients?: unknown[];
  steps?: unknown[];
  tips?: string;
  aiRecipeImage?: string;
  reviewStatus?: string | null;
  recommendReviewStatus?: string | null;
  shareToRecommend?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  canComment?: boolean;
  commentRecipeId?: string | null;
  recommendedRecipeId?: string;
  sourceRecipeId?: string;
  recipeSource?: string;
  source?: string;
};

type RecipeComment = {
  _id: string;
  content: string;
  nickname: string;
  avatar: string;
  image: string;
  createdAt?: unknown;
};

const defaultRecipe: RecipeDetail = {
  title: "南瓜小米粥",
  desc: "南瓜的营养成分较全，营养价值也较高。嫩南瓜中维生素C及葡萄糖含量比老南瓜丰富。老南瓜钙、铁、胡萝卜素含量较高。这些对防治哮喘病均较有利。而南瓜小米粥即可护理肠胃，又可清火滋阴。",
  image: "/static/recipes/hero-bowl.svg",
  cookTime: "60分钟",
  servings: "2人",
  ingredients: [
    { name: "糖", amount: "适量" },
    { name: "小米", amount: "1/2杯" },
    { name: "南瓜", amount: "100克" },
  ],
  steps: [
    { text: "准备好食材原料。", image: "/static/recipes/rice.svg" },
    {
      text: "南瓜去皮去籽切小块。小米洗净后与南瓜同时放入锅中，水加到水位线：稠粥1/2的刻度，开始烹饪。",
      image: "/static/recipes/soup.svg",
    },
    {
      text: "完成后可根据个人口味放入适量的糖调味。",
      image: "/static/recipes/hero-bowl.svg",
    },
  ],
  tips: "中医学认为：南瓜味甘，性温，具有补中益气、消痰止咳的功能，可治气虚乏力、肋间神经痛、疟疾、痢疾等症，但体胃热炽盛者应少食。",
};

const devices = [
  { name: "米家智能小饭煲2", image: "/static/recipes/rice.svg" },
  { name: "米家小饭煲", image: "/static/recipes/hero-bowl.svg" },
];

const recipe = ref<RecipeDetail>({ ...defaultRecipe });
const isCollected = ref(false);
const isGeneratingRecipeImage = ref(false);
const recipeImagePrompt = ref("");
const comments = ref<RecipeComment[]>([]);
const commentContent = ref("");
const commentImage = ref("");
const isLoadingComments = ref(false);
const isSubmittingComment = ref(false);
const isSavingPoster = ref(false);
const posterWidth = 750;
const posterHeight = ref(1200);
const APP_NAME = "奇思妙想工具集锦";

const normalizeText = (value: unknown, fallback = "") => {
  if (typeof value === "string") {
    return value.trim() || fallback;
  }

  if (value === null || value === undefined) {
    return fallback;
  }

  return String(value).trim() || fallback;
};

const resolveImage = (imagePath?: string) => {
  if (!imagePath) {
    return defaultRecipe.image;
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

const normalizeIngredients = (ingredients?: unknown[]): Ingredient[] => {
  if (!Array.isArray(ingredients) || ingredients.length === 0) {
    return defaultRecipe.ingredients;
  }

  return ingredients.map((item) => {
    if (typeof item === "string") {
      const [name, ...amountParts] = item.trim().split(/\s+/);
      return {
        name: name || "食材",
        amount: amountParts.join(" ") || "适量",
      };
    }

    if (item && typeof item === "object") {
      const data = item as {
        name?: unknown;
        title?: unknown;
        amount?: unknown;
        value?: unknown;
        weight?: unknown;
      };
      return {
        name: normalizeText(data.name ?? data.title, "食材"),
        amount: normalizeText(data.amount ?? data.value ?? data.weight, "适量"),
      };
    }

    return { name: normalizeText(item, "食材"), amount: "适量" };
  });
};

const normalizeSteps = (steps?: unknown[]): Step[] => {
  if (!Array.isArray(steps) || steps.length === 0) {
    return defaultRecipe.steps;
  }

  return steps.map((item, index) => {
    if (typeof item === "string") {
      return {
        text: item,
      };
    }

    if (item && typeof item === "object") {
      const data = item as {
        text?: unknown;
        desc?: unknown;
        content?: unknown;
        image?: string;
        cover?: string;
      };
      return {
        text: normalizeText(
          data.text ?? data.desc ?? data.content,
          "按步骤完成烹饪。",
        ),
        // 步骤图缺失时保持为空，避免 resolveImage 回退为菜谱默认图。
        image:
          typeof data.image === "string" && data.image.trim()
            ? resolveImage(data.image)
            : typeof data.cover === "string" && data.cover.trim()
              ? resolveImage(data.cover)
              : undefined,
      };
    }

    return { text: normalizeText(item, "按步骤完成烹饪。") };
  });
};

const normalizeRecipe = (item: RecipeApiDetail): RecipeDetail => {
  const image = resolveImage(item.image || item.cover || item.imageUrl);
  const status = item.recommendReviewStatus || item.reviewStatus;
  const isPublicRecord = Boolean(
    item.recipeSource === "recommended" ||
      item.source === "recommended" ||
      item.sourceRecipeId,
  );
  const commentRecipeId =
    item.commentRecipeId ||
    item.recommendedRecipeId ||
    (isPublicRecord ? item._id || item.id : null);

  return {
    id: item._id || item.id,
    title:
      normalizeText(item.title) ||
      normalizeText(item.name, defaultRecipe.title),
    desc:
      normalizeText(item.desc) ||
      normalizeText(item.description, defaultRecipe.desc),
    image,
    cookTime: normalizeText(
      item.cookTime || item.duration,
      defaultRecipe.cookTime,
    ),
    servings: normalizeText(item.servings, defaultRecipe.servings),
    ingredients: normalizeIngredients(item.ingredients),
    steps: normalizeSteps(item.steps),
    tips: normalizeText(item.tips, defaultRecipe.tips),
    aiRecipeImage: item.aiRecipeImage
      ? resolveImage(item.aiRecipeImage)
      : undefined,
    reviewStatus: item.reviewStatus,
    recommendReviewStatus: item.recommendReviewStatus,
    shareToRecommend: item.shareToRecommend,
    canEdit: Boolean(item.canEdit),
    canDelete: Boolean(item.canDelete),
    canComment: Boolean(
      item.canComment || (status === "approved" && commentRecipeId),
    ),
    commentRecipeId,
  };
};

const normalizeComment = (item: Record<string, unknown>): RecipeComment => ({
  _id: normalizeText(item._id, `${Date.now()}-${Math.random()}`),
  content: normalizeText(item.content),
  nickname: normalizeText(item.nickname, "微信用户"),
  avatar: normalizeText(item.avatar),
  image: normalizeText(item.image),
  createdAt: item.createdAt,
});

const resolveCommentDate = (value: unknown) => {
  if (value instanceof Date) return value;
  if (typeof value === "string" || typeof value === "number") return new Date(value);
  if (value && typeof value === "object") {
    const data = value as { $date?: string | number; seconds?: number; _seconds?: number };
    if (data.$date) return new Date(data.$date);
    const seconds = data.seconds ?? data._seconds;
    if (typeof seconds === "number") return new Date(seconds * 1000);
  }
  return new Date();
};

const formatCommentTime = (value: unknown) => {
  const date = resolveCommentDate(value);
  if (Number.isNaN(date.getTime())) return "刚刚";
  const diff = Date.now() - date.getTime();
  if (diff < 60 * 1000) return "刚刚";
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)}分钟前`;
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / 3600000)}小时前`;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const loadComments = async () => {
  const commentRecipeId = recipe.value.commentRecipeId || recipe.value.id;
  if (!commentRecipeId || !recipe.value.canComment) {
    comments.value = [];
    return;
  }
  isLoadingComments.value = true;
  try {
    const res = await getRecipeComments(commentRecipeId);
    comments.value = res.code === 0 && Array.isArray(res.data)
      ? res.data.map((item: Record<string, unknown>) => normalizeComment(item))
      : [];
  } catch (error) {
    console.error("获取菜谱评论失败", error);
  } finally {
    isLoadingComments.value = false;
  }
};

const submitComment = async () => {
  const content = commentContent.value.trim();
  const commentRecipeId = recipe.value.commentRecipeId || recipe.value.id;
  if (!commentRecipeId || (!content && !commentImage.value) || isSubmittingComment.value) return;
  isSubmittingComment.value = true;
  try {
    const image = await uploadCommentImageIfNeeded();
    const res = await addRecipeComment(commentRecipeId, content, image);
    if (res.code !== 0 || !res.data) {
      uni.showToast({ title: res.msg || "留言失败", icon: "none" });
      return;
    }
    comments.value.unshift(normalizeComment(res.data as Record<string, unknown>));
    commentContent.value = "";
    commentImage.value = "";
    uni.showToast({ title: "留言成功", icon: "success" });
  } catch (error) {
    console.error("发布菜谱评论失败", error);
  } finally {
    isSubmittingComment.value = false;
  }
};

const chooseCommentImage = () => {
  uni.hideKeyboard();
  uni.chooseImage({
    count: 1,
    sizeType: ["compressed"],
    sourceType: ["album", "camera"],
    success: (res) => {
      const filePath = res.tempFilePaths?.[0];
      if (filePath) commentImage.value = filePath;
    },
    fail: (error) => console.error("选择评论图片失败", error),
  });
};

const removeCommentImage = () => {
  if (!isSubmittingComment.value) commentImage.value = "";
};

const getCommentImageExt = (filePath: string) => {
  const cleanPath = filePath.split("?")[0];
  const ext = cleanPath.slice(cleanPath.lastIndexOf(".") + 1).toLowerCase();
  return ext && ext.length <= 5 ? ext : "jpg";
};

const uploadCommentImageIfNeeded = async () => {
  const image = commentImage.value;
  if (!image || /^(cloud:\/\/|https?:\/\/)/.test(image)) return image;
  const ext = getCommentImageExt(image);
  const cloudPath = `recipe-comments/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const res = await wx.cloud.uploadFile({ cloudPath, filePath: image });
  return res.fileID;
};

const previewCommentImage = (image: string) => {
  if (!image) return;
  uni.previewImage({ current: image, urls: [image] });
};

const canEditRecipe = computed(() =>
  Boolean(recipe.value.id && recipe.value.canEdit),
);

const canDeleteRecipe = computed(() =>
  Boolean(recipe.value.id && recipe.value.canDelete),
);

const recommendStatus = computed(() => {
  const status =
    recipe.value.recommendReviewStatus || recipe.value.reviewStatus;

  if (status === "approved") {
    return "shared";
  }

  if (status === "pending") {
    return "pending";
  }

  return "unshared";
});

const canShareToRecommend = computed(
  () => recommendStatus.value === "unshared",
);

const recommendActionText = computed(() => {
  if (recommendStatus.value === "shared") {
    return "已共享";
  }

  if (recommendStatus.value === "pending") {
    return "审核中";
  }

  return "共享";
});

const goToEditRecipe = () => {
  if (!recipe.value.id || !canEditRecipe.value) {
    uni.showToast({ title: "当前食谱不可编辑", icon: "none" });
    return;
  }

  uni.navigateTo({
    url: `/pages/recipes/create?id=${encodeURIComponent(recipe.value.id)}`,
  });
};

const loadCachedRecipe = () => {
  const cached = uni.getStorageSync("current_recipe_detail");
  console.log("czj缓存的是啥", cached);
  if (cached && typeof cached === "object") {
    recipe.value = normalizeRecipe(cached as RecipeApiDetail);
  }
};

const loadRecipeDetail = async (id?: string) => {
  loadCachedRecipe();

  if (!id) {
    return;
  }

  try {
    const res = await getRecipeDetail(id);
    if (res.code === 0 && res.data) {
      recipe.value = normalizeRecipe(res.data as RecipeApiDetail);
      await loadComments();
    }
  } catch (error) {
    console.error("获取食谱详情异常", error);
  }
};

const goBack = () => {
  const pages = getCurrentPages();
  if (pages.length > 1) {
    uni.navigateBack();
    return;
  }

  uni.reLaunch({ url: "/pages/recipes/index" });
};

const toggleCollect = () => {
  isCollected.value = !isCollected.value;
  uni.showToast({
    title: isCollected.value ? "已添加收藏" : "已取消收藏",
    icon: "none",
  });
};

const startCooking = () => {
  uni.showToast({ title: "开始烹饪", icon: "none" });
};

const handleGenerateRecipeImage = async () => {
  if (
    !recipe.value.id ||
    !canEditRecipe.value ||
    isGeneratingRecipeImage.value
  ) {
    return;
  }

  isGeneratingRecipeImage.value = true;
  try {
    const res = await generateRecipeImage(
      recipe.value.id,
      recipeImagePrompt.value.trim(),
    );
    console.log("czj生成的结果是", res);
    const image = typeof res.data?.image === "string" ? res.data.image : "";
    if (res.code !== 0 || !image) {
      uni.showToast({ title: res.msg || "菜谱图生成失败", icon: "none" });
      return;
    }

    recipe.value = { ...recipe.value, aiRecipeImage: image };
    uni.setStorageSync("current_recipe_detail", recipe.value);
    uni.showToast({ title: "菜谱图已生成", icon: "success" });
  } catch (error) {
    console.error("生成 AI 菜谱图失败", error);
    uni.showToast({ title: "生成失败，请稍后再试", icon: "none" });
  } finally {
    isGeneratingRecipeImage.value = false;
  }
};

const previewRecipeImage = () => {
  if (!recipe.value.aiRecipeImage) return;
  uni.previewImage({
    current: recipe.value.aiRecipeImage,
    urls: [recipe.value.aiRecipeImage],
  });
};

const getImageInfo = (src: string) =>
  new Promise<UniApp.GetImageInfoSuccessData | null>((resolve) => {
    if (!src) return resolve(null);
    // 小程序 Canvas 的脚本 API 会按当前页面目录解析本地资源。
    // 详情页位于 pages/recipes，因此需显式回到项目根目录下的 static。
    const canvasImageSrc = src.startsWith("/static/")
      ? `../../${src.slice(1)}`
      : src;
    uni.getImageInfo({
      src: canvasImageSrc,
      success: resolve,
      fail: (error) => {
        console.warn("菜谱海报图片加载失败", canvasImageSrc, error);
        resolve(null);
      },
    });
  });

const splitPosterText = (
  ctx: UniApp.CanvasContext,
  text: string,
  maxWidth: number,
) => {
  const lines: string[] = [];
  let line = "";
  Array.from(text || "").forEach((char) => {
    const next = line + char;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = char;
    } else {
      line = next;
    }
  });
  if (line) lines.push(line);
  return lines.length ? lines : [""];
};

const drawPosterText = (
  ctx: UniApp.CanvasContext,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) => {
  const lines = splitPosterText(ctx, text, maxWidth);
  lines.forEach((line, index) => ctx.fillText(line, x, y + index * lineHeight));
  return y + lines.length * lineHeight;
};

const estimatePosterHeight = () => {
  // Keep this calculation in sync with the vertical offsets in
  // createRecipePoster. The previous rough estimate did not reserve the full
  // footer after long content, so the exported canvas clipped its bottom.
  const bodyCharsPerLine = 22;
  const titleCharsPerLine = 13;
  const textLines = (text: string, charsPerLine: number) =>
    Math.max(1, Math.ceil(Array.from(text || "").length / charsPerLine));

  let height = 440;
  height += textLines(recipe.value.title, titleCharsPerLine) * 60 + 16;
  height += 58;
  height += 56;
  height += recipe.value.ingredients.length * 46 + 42;
  height += 56;
  height += recipe.value.steps.reduce(
    (total, step) => total + textLines(step.text, bodyCharsPerLine) * 40 + 24,
    0,
  );

  if (recipe.value.tips) {
    height += 12 + 56;
    height += textLines(recipe.value.tips, bodyCharsPerLine) * 40 + 30;
  }

  const footerGap = 16;
  const footerHeight = 170;
  return Math.min(7200, height + footerGap + footerHeight);
};

const createRecipePoster = async () => {
  posterHeight.value = estimatePosterHeight();
  await new Promise((resolve) => setTimeout(resolve, 80));

  const ctx = uni.createCanvasContext("recipePoster");
  const width = posterWidth;
  const height = posterHeight.value;
  const padding = 54;
  const contentWidth = width - padding * 2;
  let y = 0;

  ctx.setFillStyle("#f7fbfa");
  ctx.fillRect(0, 0, width, height);

  const cover = await getImageInfo(recipe.value.image);
  if (cover?.path) {
    const targetHeight = 380;
    const sourceRatio = cover.width / cover.height;
    const targetRatio = width / targetHeight;
    let sx = 0;
    let sy = 0;
    let sw = cover.width;
    let sh = cover.height;
    if (sourceRatio > targetRatio) {
      sw = cover.height * targetRatio;
      sx = (cover.width - sw) / 2;
    } else {
      sh = cover.width / targetRatio;
      sy = (cover.height - sh) / 2;
    }
    ctx.drawImage(cover.path, sx, sy, sw, sh, 0, 0, width, targetHeight);
  } else {
    ctx.setFillStyle("#dff4f2");
    ctx.fillRect(0, 0, width, 380);
  }

  y = 440;
  ctx.setFillStyle("#101b1b");
  ctx.setFontSize(46);
  ctx.setTextBaseline("top");
  y = drawPosterText(ctx, recipe.value.title, padding, y, contentWidth, 60) + 16;
  ctx.setFillStyle("#718181");
  ctx.setFontSize(25);
  ctx.fillText(`${recipe.value.servings} · ${recipe.value.cookTime}`, padding, y);
  y += 58;

  const drawSectionTitle = (title: string) => {
    ctx.setFillStyle("#19aeb5");
    ctx.fillRect(padding, y + 5, 8, 30);
    ctx.setFillStyle("#152222");
    ctx.setFontSize(31);
    ctx.fillText(title, padding + 22, y);
    y += 56;
  };

  drawSectionTitle("准备食材");
  ctx.setFontSize(26);
  recipe.value.ingredients.forEach((ingredient, index) => {
    ctx.setFillStyle(index % 2 ? "#eef6f5" : "#f4f9f8");
    ctx.fillRect(padding, y, contentWidth, 46);
    ctx.setFillStyle("#4e5e5e");
    ctx.fillText(ingredient.name, padding + 18, y + 9);
    ctx.setTextAlign("right");
    ctx.fillText(ingredient.amount, width - padding - 18, y + 9);
    ctx.setTextAlign("left");
    y += 46;
  });
  y += 42;

  drawSectionTitle("操作步骤");
  recipe.value.steps.forEach((step, index) => {
    ctx.setFillStyle("#19aeb5");
    ctx.setFontSize(27);
    ctx.fillText(`${index + 1}.`, padding, y);
    ctx.setFillStyle("#4b5959");
    ctx.setFontSize(26);
    y = drawPosterText(ctx, step.text, padding + 42, y, contentWidth - 42, 40) + 24;
  });

  if (recipe.value.tips) {
    y += 12;
    drawSectionTitle("小贴士");
    ctx.setFillStyle("#607070");
    ctx.setFontSize(25);
    y = drawPosterText(ctx, recipe.value.tips, padding, y, contentWidth, 40) + 30;
  }

  const footerY = Math.max(y + 16, height - 170);
  ctx.setFillStyle("#153d3d");
  ctx.fillRect(0, footerY, width, height - footerY);

  // Canvas 矢量绘制品牌图形，避免小程序运行时加载本地 Logo 的路径限制。
  const logoCenterX = padding + 48;
  const logoCenterY = footerY + 78;
  ctx.beginPath();
  ctx.setFillStyle("#e8fbf7");
  ctx.arc(logoCenterX, logoCenterY, 48, 0, Math.PI * 2);
  ctx.fill();
  // 热气
  ctx.setStrokeStyle("#19aeb5");
  ctx.setLineWidth(5);
  ctx.setLineCap("round");
  [logoCenterX - 12, logoCenterX + 8].forEach((steamX, index) => {
    ctx.beginPath();
    ctx.moveTo(steamX, logoCenterY - 17);
    ctx.quadraticCurveTo(
      steamX + (index ? 8 : -8),
      logoCenterY - 28,
      steamX + 2,
      logoCenterY - 37,
    );
    ctx.stroke();
  });
  // 餐碗
  ctx.beginPath();
  ctx.setFillStyle("#19aeb5");
  ctx.moveTo(logoCenterX - 29, logoCenterY - 5);
  ctx.quadraticCurveTo(logoCenterX - 23, logoCenterY + 27, logoCenterX, logoCenterY + 29);
  ctx.quadraticCurveTo(logoCenterX + 23, logoCenterY + 27, logoCenterX + 29, logoCenterY - 5);
  ctx.closePath();
  ctx.fill();
  ctx.setFillStyle("#ffffff");
  ctx.fillRect(logoCenterX - 31, logoCenterY - 9, 62, 7);

  ctx.setFillStyle("#ffffff");
  ctx.setFontSize(34);
  ctx.fillText(APP_NAME, padding + 116, footerY + 38);
  ctx.setFillStyle("#b8d8d5");
  ctx.setFontSize(22);
  ctx.fillText("今天的三餐，有答案了", padding + 116, footerY + 84);
  ctx.setFillStyle("#2b5a58");
  ctx.fillRect(padding + 116, footerY + 116, 124, 34);
  ctx.setFillStyle("#dff7f3");
  ctx.setFontSize(19);
  ctx.fillText("微信小程序", padding + 132, footerY + 123);

  await new Promise<void>((resolve) => ctx.draw(false, () => resolve()));
  return new Promise<string>((resolve, reject) => {
    uni.canvasToTempFilePath(
      {
        canvasId: "recipePoster",
        width,
        height,
        destWidth: width,
        destHeight: height,
        fileType: "jpg",
        quality: 0.92,
        success: (res) => resolve(res.tempFilePath),
        fail: reject,
      },
    );
  });
};

const savePosterFile = (filePath: string) =>
  new Promise<void>((resolve, reject) => {
    uni.saveImageToPhotosAlbum({ filePath, success: () => resolve(), fail: reject });
  });

const saveRecipePoster = async () => {
  if (isSavingPoster.value) return;
  isSavingPoster.value = true;
  uni.showLoading({ title: "正在生成长图", mask: true });
  try {
    const filePath = await createRecipePoster();
    await savePosterFile(filePath);
    uni.showToast({ title: "已保存到相册", icon: "success" });
  } catch (error: any) {
    const message = String(error?.errMsg || error || "");
    if (/auth deny|auth denied|authorize/.test(message)) {
      uni.showModal({
        title: "需要相册权限",
        content: "请在设置中允许保存图片到相册。",
        confirmText: "去设置",
        success: (res) => res.confirm && uni.openSetting({}),
      });
    } else {
      console.error("生成菜谱长图失败", error);
      uni.showToast({ title: "生成失败，请稍后重试", icon: "none" });
    }
  } finally {
    uni.hideLoading();
    isSavingPoster.value = false;
  }
};

const handleShareToRecommend = async () => {
  if (!canShareToRecommend.value) {
    return;
  }

  if (!recipe.value.id) {
    uni.showToast({ title: "食谱信息不完整", icon: "none" });
    return;
  }

  try {
    const res = await shareRecipeToRecommend(recipe.value.id);
    if (res.code !== 0) {
      uni.showToast({ title: res.msg || "分享失败", icon: "none" });
      return;
    }

    recipe.value = {
      ...recipe.value,
      recommendReviewStatus: "pending",
      shareToRecommend: true,
    };
    uni.setStorageSync("current_recipe_detail", recipe.value);
    uni.showToast({ title: "已提交审核", icon: "success" });
  } catch (error) {
    console.error("分享食谱到推荐失败", error);
    uni.showToast({ title: "分享失败，请稍后再试", icon: "none" });
  }
};

const handleDeleteRecipe = () => {
  if (!recipe.value.id || !canDeleteRecipe.value) {
    uni.showToast({ title: "没有删除权限", icon: "none" });
    return;
  }

  uni.showModal({
    title: "删除食谱",
    content: `确定删除「${recipe.value.title}」吗？删除后不可恢复。`,
    confirmText: "删除",
    confirmColor: "#e5484d",
    success: async (modalRes) => {
      if (!modalRes.confirm || !recipe.value.id) return;

      try {
        const res = await deleteRecipe(recipe.value.id);
        if (res.code !== 0) {
          uni.showToast({ title: res.msg || "删除失败", icon: "none" });
          return;
        }

        uni.removeStorageSync("current_recipe_detail");
        uni.showToast({ title: "已删除", icon: "success" });
        setTimeout(goBack, 700);
      } catch (error) {
        console.error("删除食谱失败", error);
        uni.showToast({ title: "删除失败，请稍后再试", icon: "none" });
      }
    },
  });
};

onShareAppMessage(() => ({
  title: `${recipe.value.title}｜${APP_NAME}`,
  path: recipe.value.id
    ? `/pages/recipes/detail?id=${encodeURIComponent(recipe.value.id)}`
    : "/pages/recipes/index",
  imageUrl: recipe.value.image || defaultRecipe.image,
}));

onShareTimeline(() => ({
  title: `${recipe.value.title}｜${APP_NAME}`,
  query: recipe.value.id ? `id=${encodeURIComponent(recipe.value.id)}` : "",
  imageUrl: recipe.value.image || defaultRecipe.image,
}));

onLoad((options) => {
  loadRecipeDetail(options?.id);
});
</script>

<style lang="scss">
page {
  min-height: 100%;
  background: #fff;
}
</style>

<style scoped lang="scss">
.detail-page {
  min-height: 100%;
  background: #fff;
  color: #111;
}

.top-bar {
  position: sticky;
  top: 0;
  z-index: 10;
  display: grid;
  grid-template-columns: 88rpx 1fr 88rpx;
  align-items: center;
  height: 92rpx;
  padding-top: var(--status-bar-height);
  background: rgba(255, 255, 255, 0.96);
}

.nav-title {
  text-align: center;
  font-size: 34rpx;
  font-weight: 700;
  color: #111;
}

.nav-btn {
  position: relative;
  width: 88rpx;
  height: 88rpx;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  border-radius: 0;

  &::after {
    border: 0;
  }
}

.back-btn::before {
  content: "";
  position: absolute;
  left: 36rpx;
  top: 30rpx;
  width: 24rpx;
  height: 24rpx;
  border-left: 4rpx solid #222;
  border-bottom: 4rpx solid #222;
  transform: rotate(45deg);
}

.share-btn::before {
  content: "";
  position: absolute;
  left: 34rpx;
  top: 32rpx;
  width: 22rpx;
  height: 28rpx;
  border: 4rpx solid #222;
  border-top: 0;
  border-radius: 0 0 10rpx 10rpx;
}

.share-btn::after {
  content: "";
  position: absolute;
  left: 42rpx;
  top: 22rpx;
  width: 14rpx;
  height: 14rpx;
  border-left: 4rpx solid #222;
  border-top: 4rpx solid #222;
  transform: rotate(45deg);
}

.detail-scroll {
  height: calc(100vh - 92rpx - var(--status-bar-height));
  padding-bottom: 220rpx;
  box-sizing: border-box;
}

.cover-image {
  width: 100%;
  height: 488rpx;
  background: #ececec;
}

.content {
  padding: 58rpx 48rpx 240rpx;
}

.intro {
  display: block;
  font-size: 30rpx;
  line-height: 1.66;
  font-weight: 700;
  color: #111;
}

.meta-row {
  display: flex;
  gap: 28rpx;
  margin-top: 24rpx;
  font-size: 24rpx;
  color: #999;
}

.section {
  margin-top: 78rpx;
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 20rpx;
}

.section-title {
  display: block;
  font-size: 32rpx;
  line-height: 1.2;
  font-weight: 800;
  color: #111;
}

.section-note {
  font-size: 22rpx;
  color: #b5b5b5;
}

.ingredient-table {
  margin-top: 28rpx;
}

.ingredient-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-height: 52rpx;
  padding: 0 24rpx;
  background: #fafafa;
  font-size: 28rpx;
  color: #666;

  &:nth-child(2n) {
    background: #f7f7f7;
  }
}

.device-row {
  display: grid;
  grid-template-columns: 112rpx 1fr auto 28rpx;
  align-items: center;
  column-gap: 22rpx;
  min-height: 134rpx;
}

.device-image {
  width: 88rpx;
  height: 88rpx;
  justify-self: center;
}

.device-name {
  font-size: 30rpx;
  font-weight: 800;
  color: #111;
}

.buy-text {
  font-size: 24rpx;
  color: #aaa;
}

.chevron {
  font-size: 44rpx;
  color: #aaa;
  line-height: 1;
}

.step-block {
  margin-top: 36rpx;
}

.step-text {
  display: block;
  font-size: 28rpx;
  line-height: 1.55;
  color: #666;
}

.step-image {
  width: 100%;
  height: 430rpx;
  margin-top: 14rpx;
  background: #f0f0f0;
}

.tips-section {
  margin-top: 66rpx;
}

.ai-recipe-section {
  margin-top: 66rpx;
}

.generate-image-btn {
  margin: 0;
  padding: 0 24rpx;
  height: 56rpx;
  border: 0;
  border-radius: 28rpx;
  background: rgba(25, 190, 196, 0.12);
  color: #16aebb;
  font-size: 24rpx;
  font-weight: 700;
  line-height: 56rpx;

  &::after {
    border: 0;
  }
}

.ai-recipe-image {
  display: block;
  width: 100%;
  margin-top: 30rpx;
  border-radius: 16rpx;
  background: #f4f4f4;
  box-shadow: 0 10rpx 28rpx rgba(20, 20, 20, 0.08);
}

.ai-prompt-box {
  position: relative;
  margin-top: 30rpx;
  padding: 22rpx 24rpx 48rpx;
  border: 2rpx solid #d9eeee;
  border-radius: 16rpx;
  background: #f8fdfd;
}

.ai-prompt-input {
  width: 100%;
  height: 112rpx;
  font-size: 26rpx;
  line-height: 38rpx;
  color: #333;
}

.ai-prompt-placeholder {
  color: #9aafaf;
}

.ai-prompt-count {
  position: absolute;
  right: 24rpx;
  bottom: 16rpx;
  color: #9aafaf;
  font-size: 22rpx;
}

.ai-recipe-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 190rpx;
  margin-top: 30rpx;
  padding: 24rpx;
  box-sizing: border-box;
  border: 2rpx dashed #d9eeee;
  border-radius: 16rpx;
  background: #f8fdfd;
  color: #8ba6a7;
  font-size: 26rpx;
  text-align: center;
}

.tips-card {
  margin-top: 30rpx;
  padding: 30rpx 28rpx;
  background: #fafafa;
  font-size: 28rpx;
  line-height: 1.75;
  color: #777;
}

.comment-section {
  padding-top: 8rpx;
  border-top: 2rpx solid #f2f2f2;
}

.comment-editor {
  margin-top: 30rpx;
  padding: 22rpx 24rpx 18rpx;
  border: 2rpx solid transparent;
  border-radius: 12rpx;
  background: #f6f6f6;

  &:focus-within {
    border-color: #19bec4;
    background: #fff;
  }
}

.comment-input {
  width: 100%;
  min-height: 74rpx;
  font-size: 28rpx;
  line-height: 42rpx;
  color: #222;
}

.comment-editor-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
  margin-top: 12rpx;
}

.comment-image-preview {
  position: relative;
  width: 156rpx;
  height: 156rpx;
  margin-top: 20rpx;
}

.comment-image-preview-file {
  width: 100%;
  height: 100%;
  border-radius: 10rpx;
  background: #e9e9e9;
}

.comment-image-remove {
  position: absolute;
  top: -14rpx;
  right: -14rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40rpx;
  height: 40rpx;
  border-radius: 50%;
  background: rgba(20, 20, 20, 0.78);
  color: #fff;
  font-size: 32rpx;
  line-height: 1;
}

.comment-image-picker {
  height: 54rpx;
  margin: 0 auto 0 0;
  padding: 0 16rpx;
  border: 0;
  border-radius: 8rpx;
  background: transparent;
  color: #71838b;
  font-size: 24rpx;
  line-height: 54rpx;

  &::after { border: 0; }
}

.comment-count {
  color: #aaa;
  font-size: 22rpx;
}

.comment-submit {
  width: 112rpx;
  height: 58rpx;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 8rpx;
  background: #19bec4;
  color: #fff;
  font-size: 25rpx;
  line-height: 58rpx;

  &::after { border: 0; }
  &.is-disabled { opacity: 0.45; }
}

.comment-status {
  padding: 54rpx 0 20rpx;
  color: #aaa;
  font-size: 26rpx;
  text-align: center;
}

.comment-list {
  margin-top: 22rpx;
}

.comment-item {
  display: flex;
  gap: 20rpx;
  padding: 28rpx 0;
  border-bottom: 2rpx solid #f4f4f4;
}

.comment-avatar {
  flex: 0 0 68rpx;
  width: 68rpx;
  height: 68rpx;
  border-radius: 8rpx;
  background: #e8eeee;
}

.comment-avatar-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #dff4f5;
  color: #159ca5;
  font-size: 28rpx;
  font-weight: 700;
}

.comment-body {
  flex: 1;
  min-width: 0;
}

.comment-meta {
  display: flex;
  align-items: center;
  gap: 14rpx;
  min-height: 36rpx;
}

.comment-author {
  color: #6f8797;
  font-size: 26rpx;
}

.comment-time {
  color: #aaa;
  font-size: 22rpx;
}

.comment-text {
  display: block;
  margin-top: 10rpx;
  color: #222;
  font-size: 28rpx;
  line-height: 44rpx;
  word-break: break-all;
}

.comment-image {
  display: block;
  width: 180rpx;
  height: 180rpx;
  margin-top: 16rpx;
  border-radius: 10rpx;
  background: #eee;
}

.bottom-actions {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 11;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  padding: 18rpx 32rpx calc(22rpx + env(safe-area-inset-bottom));
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 -12rpx 36rpx rgba(20, 20, 20, 0.08);
}

.quick-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.quick-btn,
.cook-btn {
  margin: 0;
  border-radius: 999rpx;
  padding: 0 12rpx;
  font-weight: 800;
  border: 0;
  white-space: nowrap;

  &::after {
    border: 0;
  }
}

.quick-btn {
  flex: 1 1 calc(33.333% - 12rpx);
  min-width: 0;
  height: 68rpx;
  font-size: 24rpx;
  line-height: 68rpx;
}

.edit-btn {
  background: #111;
  color: #fff;
}

.collect-btn {
  background: #f6f6f6;
  color: #333;
}

.poster-btn {
  background: rgba(25, 190, 196, 0.12);
  color: #159da5;
}

.friend-share-btn {
  background: #19bec4;
  color: #fff;
}

.recommend-btn {
  background: rgba(38, 183, 200, 0.12);
  color: #16aebb;
}

.recommend-btn.is-disabled {
  background: #f6f6f6;
  color: #aaa;
}

.delete-btn {
  background: rgba(229, 72, 77, 0.1);
  color: #e5484d;
}

.cook-btn {
  height: 88rpx;
  background: #19bec4;
  color: #fff;
  font-size: 30rpx;
  line-height: 88rpx;
  box-shadow: 0 12rpx 28rpx rgba(25, 190, 196, 0.24);
}

.recipe-poster-canvas {
  position: fixed;
  left: -10000px;
  top: 0;
  pointer-events: none;
}
</style>
