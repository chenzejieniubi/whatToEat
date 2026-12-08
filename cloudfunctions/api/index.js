// 云函数 api/index.js — 食谱小程序统一后端
const cloud = require("wx-server-sdk");
const https = require("https");
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

function toMillis(value) {
  if (!value) return 0;
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  if (typeof value === "string") return new Date(value).getTime() || 0;
  if (typeof value.toDate === "function") return value.toDate().getTime();
  if (value.$date) return new Date(value.$date).getTime() || 0;
  return 0;
}

function isPendingReviewRecipe(recipe) {
  const reviewStatus =
    recipe.reviewStatus ||
    recipe.status ||
    recipe.auditStatus ||
    recipe.recommendStatus;
  if (["pending", "reviewing", "待审核", "审核中"].includes(reviewStatus))
    return true;
  if (["approved", "rejected", "已通过", "已拒绝"].includes(reviewStatus))
    return false;
  return recipe.shareToRecommend === true || recipe.shareToRecommended === true;
}

function sortByReviewTimeDesc(a, b) {
  return (
    toMillis(b.submittedAt || b.updatedAt || b.createdAt) -
    toMillis(a.submittedAt || a.updatedAt || a.createdAt)
  );
}

async function getCurrentUser(openid) {
  if (!openid) return null;
  const { data } = await db
    .collection("users")
    .where({ _openid: openid })
    .limit(1)
    .get();
  return data[0] || null;
}

function isAdminUser(user) {
  return (user?.role || "user") === "admin";
}

function isRecommendedRecipe(recipe) {
  return (
    recipe.recipeSource === "recommended" ||
    recipe.source === "recommended" ||
    Boolean(recipe.sourceRecipeId)
  );
}

function isLegacyRecommendedRecipe(recipe) {
  return (
    !recipe.recipeSource &&
    !recipe.sourceRecipeId &&
    recipe.reviewStatus === "approved"
  );
}

function isEditableMineRecipe(recipe) {
  return recipe && !isRecommendedRecipe(recipe);
}

function copyRecipeFields(recipe) {
  const title = recipe.title || recipe.name || "";
  const desc = recipe.desc || recipe.description || "";
  const image = recipe.image || recipe.cover || recipe.imageUrl || "";
  const duration = recipe.cookTime || recipe.duration || "";

  return {
    name: title,
    title,
    category: recipe.category || "家常菜",
    duration,
    cookTime: duration,
    difficulty: recipe.difficulty || "简单",
    image,
    cover: image,
    imageUrl: image,
    desc,
    description: desc,
    servings: recipe.servings || "2 人份",
    equipment: recipe.equipment || "",
    ingredients: Array.isArray(recipe.ingredients) ? recipe.ingredients : [],
    steps: Array.isArray(recipe.steps) ? recipe.steps : [],
    tips: recipe.tips || "",
    aiRecipeImage: recipe.aiRecipeImage || "",
    collected: recipe.collected || 0,
    collectCount: recipe.collectCount || 0,
    favoriteCount: recipe.favoriteCount || 0,
    isPublic: true,
  };
}

async function getRecommendedCopy(sourceRecipeId) {
  if (!sourceRecipeId) return null;
  const { data } = await db
    .collection("recipes")
    .where({ sourceRecipeId })
    .limit(20)
    .get();

  if (!data.length) return null;

  const rank = { pending: 3, approved: 2, rejected: 1 };
  return data.sort((a, b) => {
    const statusDiff =
      (rank[b.reviewStatus] || 0) - (rank[a.reviewStatus] || 0);
    if (statusDiff) return statusDiff;
    return (
      toMillis(b.submittedAt || b.updatedAt || b.createdAt) -
      toMillis(a.submittedAt || a.updatedAt || a.createdAt)
    );
  })[0];
}

async function createRecommendedCopy(
  sourceRecipeId,
  recipe,
  status = "pending",
) {
  const copied = copyRecipeFields(recipe);
  const result = await db.collection("recipes").add({
    data: {
      ...copied,
      _openid: recipe._openid,
      recipeSource: "recommended",
      source: "recommended",
      sourceRecipeId,
      shareToRecommend: true,
      shareToRecommended: true,
      reviewStatus: status,
      submittedAt: db.serverDate(),
      createdAt: db.serverDate(),
    },
  });
  return result._id;
}

async function upsertRecommendedCopy(
  sourceRecipeId,
  recipe,
  status = "pending",
) {
  const existing = await getRecommendedCopy(sourceRecipeId);
  if (existing) {
    await db
      .collection("recipes")
      .doc(existing._id)
      .update({
        data: {
          ...copyRecipeFields(recipe),
          recipeSource: "recommended",
          source: "recommended",
          sourceRecipeId,
          shareToRecommend: true,
          shareToRecommended: true,
          reviewStatus: status,
          submittedAt: db.serverDate(),
          updatedAt: db.serverDate(),
        },
      });
    return existing._id;
  }

  return await createRecommendedCopy(sourceRecipeId, recipe, status);
}

async function updateSourceRecommendStatus(
  sourceRecipeId,
  status,
  recommendedRecipeId,
) {
  if (!sourceRecipeId) return;
  const data = {
    recommendReviewStatus: status,
    updatedAt: db.serverDate(),
  };
  if (recommendedRecipeId) data.recommendedRecipeId = recommendedRecipeId;
  if (status === "approved" || status === "pending") {
    data.shareToRecommend = true;
    data.shareToRecommended = true;
  }
  if (status === "rejected") {
    data.shareToRecommend = false;
    data.shareToRecommended = false;
  }
  await db.collection("recipes").doc(sourceRecipeId).update({ data });
}

// ============ 食谱相关 ============

/** 获取食谱列表 */
async function getRecipes(params) {
  const { source, category, keyword, openid } = params;
  let query = {};

  if (source === "mine") {
    if (!openid) return { code: 401, msg: "未登录" };
    query._openid = openid;
  } else if (!category || category === "推荐") {
    // 推荐列表只显示审核通过的食谱；我的食谱不受审核状态影响。
    query.reviewStatus = "approved";
  }

  if (category && category !== "推荐") {
    query.category = category;
  }

  if (keyword) {
    query.name = db.RegExp({ regexp: keyword, options: "i" });
  }

  const collection = db.collection("recipes").where(query);
  const orderField = source === "mine" ? "createdAt" : "collected";
  const { data } = await collection.orderBy(orderField, "desc").limit(50).get();

  const filtered = data.filter((recipe) => {
    if (source === "mine") return isEditableMineRecipe(recipe);
    return isRecommendedRecipe(recipe) || isLegacyRecommendedRecipe(recipe);
  });

  return { code: 0, data: filtered };
}

/** 获取食谱详情 */
async function getRecipeDetail(params, openid) {
  const { id } = params;
  const { data } = await db.collection("recipes").doc(id).get();
  if (!data) return { code: 404, msg: "recipe not found" };

  const user = await getCurrentUser(openid);
  const isOwner = Boolean(openid && data?._openid === openid);
  const isAdmin = isAdminUser(user);
  const isRecommended =
    isRecommendedRecipe(data || {}) || isLegacyRecommendedRecipe(data || {});
  const recommendedCopy = isRecommended
    ? null
    : await getRecommendedCopy(data._id);
  const recommendReviewStatus = isRecommended
    ? data.reviewStatus
    : recommendedCopy?.reviewStatus || data.recommendReviewStatus || null;
  const publicRecipeId = isRecommended
    ? data._id
    : recommendedCopy?._id || data.recommendedRecipeId;
  const canComment = Boolean(
    publicRecipeId && recommendReviewStatus === "approved",
  );

  return {
    code: 0,
    data: {
      ...data,
      recommendReviewStatus,
      recommendedRecipeId: recommendedCopy?._id || data.recommendedRecipeId,
      canEdit: isOwner && !isRecommended,
      canDelete: isRecommended ? isAdmin : isOwner || isAdmin,
      isOwner,
      isAdmin,
      canComment,
      commentRecipeId: canComment ? publicRecipeId : null,
    },
  };
}

/** 获取已发布到公区的菜谱评论 */
async function getRecipeComments(params) {
  const { recipeId } = params;
  if (!recipeId) return { code: 400, msg: "缺少 recipeId" };

  const { data: recipe } = await db.collection("recipes").doc(recipeId).get();
  const canComment = Boolean(
    recipe &&
    (isRecommendedRecipe(recipe) || isLegacyRecommendedRecipe(recipe)) &&
    recipe.reviewStatus === "approved",
  );
  if (!canComment) return { code: 403, msg: "该菜谱尚未发布到公区" };

  const { data } = await db
    .collection("recipe_comments")
    .where({ recipeId, status: "visible" })
    .orderBy("createdAt", "desc")
    .limit(100)
    .get();
  return { code: 0, data };
}

/** 评论已发布到公区的菜谱 */
async function addRecipeComment(params, openid) {
  if (!openid) return { code: 401, msg: "请先登录" };
  const recipeId = String(params.recipeId || "").trim();
  const content = String(params.content || "").trim();
  const image = String(params.image || "").trim();
  if (!recipeId) return { code: 400, msg: "缺少 recipeId" };
  if (!content && !image) return { code: 400, msg: "评论内容不能为空" };
  if (content.length > 300) return { code: 400, msg: "评论最多 300 个字" };
  if (
    image.length > 1024 ||
    (image && !/^(cloud:\/\/|https?:\/\/)/.test(image))
  ) {
    return { code: 400, msg: "评论图片地址无效" };
  }

  const { data: recipe } = await db.collection("recipes").doc(recipeId).get();
  const canComment = Boolean(
    recipe &&
    (isRecommendedRecipe(recipe) || isLegacyRecommendedRecipe(recipe)) &&
    recipe.reviewStatus === "approved",
  );
  if (!canComment) return { code: 403, msg: "该菜谱尚未发布到公区" };

  const user = await getCurrentUser(openid);
  const comment = {
    recipeId,
    _openid: openid,
    content,
    image,
    nickname: user?.nickname || user?.nickName || user?.name || "微信用户",
    avatar: user?.avatar || user?.avatarUrl || "",
    status: "visible",
    createdAt: db.serverDate(),
  };
  const result = await db.collection("recipe_comments").add({ data: comment });
  return {
    code: 0,
    data: { ...comment, _id: result._id, createdAt: new Date() },
  };
}

/** 创建食谱 */
async function createRecipe(params, openid) {
  const {
    name,
    title,
    category,
    duration,
    cookTime,
    difficulty,
    image,
    cover,
    imageUrl,
    desc,
    description,
    servings,
    ingredients,
    steps,
    tips,
    equipment,
    collected,
    collectCount,
    favoriteCount,
    isPublic,
    shareToRecommend,
  } = params;
  if (!openid) return { code: 401, msg: "未登录" };

  const recipeTitle = title || name || "";
  const recipeDesc = desc || description || "";
  const recipeImage = image || cover || imageUrl || "";
  const recipeDuration = cookTime || duration || "30 分钟";

  const result = await db.collection("recipes").add({
    data: {
      _openid: openid,
      recipeSource: "mine",
      source: "mine",
      name: recipeTitle,
      title: recipeTitle,
      category: category || "家常菜",
      duration: recipeDuration,
      cookTime: recipeDuration,
      difficulty: difficulty || "简单",
      image: recipeImage,
      cover: recipeImage,
      imageUrl: recipeImage,
      desc: recipeDesc,
      description: recipeDesc,
      servings: servings || "2 人份",
      equipment: equipment || "",
      ingredients: Array.isArray(ingredients) ? ingredients : [],
      steps: Array.isArray(steps) ? steps : [],
      tips: tips || "",
      collected: collected || 0,
      collectCount: collectCount || 0,
      favoriteCount: favoriteCount || 0,
      isPublic: Boolean(isPublic),
      shareToRecommend: false,
      shareToRecommended: false,
      recommendReviewStatus: shareToRecommend !== false ? "pending" : null,
      reviewStatus: null,
      createdAt: db.serverDate(),
    },
  });

  if (shareToRecommend !== false) {
    const { data: sourceRecipe } = await db
      .collection("recipes")
      .doc(result._id)
      .get();
    const recommendedRecipeId = await createRecommendedCopy(
      result._id,
      sourceRecipe,
      "pending",
    );
    await updateSourceRecommendStatus(
      result._id,
      "pending",
      recommendedRecipeId,
    );
  }

  return { code: 0, data: { _id: result._id } };
}

/** 根据ID获取单条食谱（编辑模式用） */
async function getRecipeById(params, openid) {
  if (!openid) return { code: 401, msg: "未登录" };
  const { recipeId } = params;
  if (!recipeId) return { code: 400, msg: "缺少 recipeId" };

  const { data: recipe } = await db.collection("recipes").doc(recipeId).get();
  if (
    !recipe ||
    recipe._openid !== openid ||
    !isEditableMineRecipe(recipe) ||
    isLegacyRecommendedRecipe(recipe)
  ) {
    return { code: 403, msg: "只能查看自己的食谱" };
  }

  const recommendedCopy = await getRecommendedCopy(recipe._id);

  return {
    code: 0,
    data: {
      ...recipe,
      recommendReviewStatus:
        recommendedCopy?.reviewStatus || recipe.recommendReviewStatus || null,
      recommendedRecipeId: recommendedCopy?._id || recipe.recommendedRecipeId,
    },
  };
}

/** 更新食谱 */
async function updateRecipe(params, openid) {
  if (!openid) return { code: 401, msg: "未登录" };

  const { recipeId, syncToRecommended, ...fields } = params;
  if (!recipeId) return { code: 400, msg: "缺少 recipeId" };

  // 校验所有权
  const { data: existing } = await db.collection("recipes").doc(recipeId).get();
  if (
    !existing ||
    existing._openid !== openid ||
    !isEditableMineRecipe(existing)
  ) {
    return { code: 403, msg: "只能编辑自己的食谱" };
  }

  // 构建更新字段
  const updateData = {};
  const fieldMap = {
    name: "name",
    title: "title",
    category: "category",
    duration: "duration",
    cookTime: "cookTime",
    difficulty: "difficulty",
    image: "image",
    cover: "cover",
    imageUrl: "imageUrl",
    desc: "desc",
    description: "description",
    servings: "servings",
    equipment: "equipment",
    ingredients: "ingredients",
    steps: "steps",
    tips: "tips",
    isPublic: "isPublic",
    shareToRecommend: "shareToRecommend",
    shareToRecommended: "shareToRecommended",
  };
  for (const [src, dst] of Object.entries(fieldMap)) {
    if (fields[src] !== undefined) updateData[dst] = fields[src];
  }
  // 保持 name/title 和 desc/description 同步
  if (updateData.title && !updateData.name) updateData.name = updateData.title;
  if (updateData.name && !updateData.title) updateData.title = updateData.name;
  if (updateData.desc && !updateData.description)
    updateData.description = updateData.desc;
  if (updateData.description && !updateData.desc)
    updateData.desc = updateData.description;
  if (updateData.image && !updateData.cover)
    updateData.cover = updateData.image;
  if (updateData.cover && !updateData.image)
    updateData.image = updateData.cover;

  updateData.updatedAt = db.serverDate();

  const wantsRecommend = fields.shareToRecommend ?? fields.shareToRecommended;
  if (wantsRecommend !== undefined) {
    updateData.shareToRecommend = Boolean(wantsRecommend);
    updateData.shareToRecommended = Boolean(wantsRecommend);
  }

  updateData.recipeSource = existing.recipeSource || "mine";
  updateData.source = existing.source || "mine";

  if (wantsRecommend === false) {
    updateData.recommendReviewStatus = null;
  }

  // 如果用户勾选同步到推荐，且之前已审核通过，则重置审核状态
  if (syncToRecommended) {
    updateData.shareToRecommend = true;
    updateData.shareToRecommended = true;
  }

  await db.collection("recipes").doc(recipeId).update({ data: updateData });

  const recommendedCopy = await getRecommendedCopy(recipeId);
  const shouldCreateRecommendation =
    wantsRecommend === true &&
    (!recommendedCopy || recommendedCopy.reviewStatus === "rejected");
  const shouldSyncRecommendation =
    Boolean(syncToRecommended) && Boolean(recommendedCopy);

  if (shouldCreateRecommendation || shouldSyncRecommendation) {
    const { data: updatedRecipe } = await db
      .collection("recipes")
      .doc(recipeId)
      .get();
    const recommendedRecipeId = await upsertRecommendedCopy(
      recipeId,
      updatedRecipe,
      "pending",
    );
    await updateSourceRecommendStatus(recipeId, "pending", recommendedRecipeId);
  }

  return { code: 0, msg: "更新成功", data: { _id: recipeId } };
}

/** 分享自己的食谱到推荐审核 */
function requestAiImage(prompt) {
  const provider = (
    process.env.RECIPE_AI_IMAGE_PROVIDER || "doubao"
  ).toLowerCase();
  if (provider === "siliconflow") {
    return require("./siliconflow-image").requestSiliconFlowImage(prompt);
  }
  if (provider === "cloudflare") {
    return require("./cloudflare-image").requestCloudflareImage(prompt);
  }
  if (provider !== "doubao") throw new Error("不支持的 AI 图片服务商");
  const apiKey =
    process.env.DOUBAO_API_KEY || process.env.RECIPE_AI_IMAGE_API_KEY;
  const endpoint =
    process.env.RECIPE_AI_IMAGE_API_URL ||
    "https://ark.cn-beijing.volces.com/api/v3/images/generations";
  const model =
    process.env.RECIPE_AI_IMAGE_MODEL || "doubao-seedream-5-0-260128";

  if (!apiKey) throw new Error("豆包图片服务尚未配置");

  const payload = JSON.stringify({
    model,
    prompt,
    sequential_image_generation: "disabled",
    response_format: "b64_json",
    size: "2K",
    stream: false,
    watermark: true,
  });
  return new Promise((resolve, reject) => {
    const request = https.request(
      endpoint,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload),
        },
      },
      (response) => {
        console.log("豆包返回了什么", response);
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          body += chunk;
        });
        response.on("end", () => {
          let result;
          try {
            result = JSON.parse(body);
          } catch (_) {
            reject(new Error("AI 图片服务返回了无效响应"));
            return;
          }
          if (response.statusCode < 200 || response.statusCode >= 300) {
            reject(new Error(result?.error?.message || "AI 图片生成失败"));
            return;
          }
          const image = result?.data?.[0] || result?.output?.[0] || result;
          const url = image?.url || image?.image_url || image?.imageUrl;
          const b64 = image?.b64_json || image?.b64 || image?.base64;
          if (!url && !b64) return reject(new Error("AI 图片服务未返回图片"));
          resolve({ url, b64 });
        });
      },
    );
    request.setTimeout(110000, () =>
      request.destroy(new Error("AI 图片生成超时")),
    );
    request.on("error", reject);
    request.write(payload);
    request.end();
  });
}

function buildRecipeImagePrompt(recipe, userPrompt = "") {
  const ingredients = (
    Array.isArray(recipe.ingredients) ? recipe.ingredients : []
  )
    .map((item) =>
      typeof item === "string"
        ? item
        : `${item?.name || ""} ${item?.amount || ""}`.trim(),
    )
    .filter(Boolean)
    .join("、");
  const steps = (Array.isArray(recipe.steps) ? recipe.steps : [])
    .map((item) =>
      typeof item === "string"
        ? item
        : item?.text || item?.desc || item?.content || "",
    )
    .filter(Boolean)
    .join("；");
  const extraRequirement = String(userPrompt || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  const extraPrompt = extraRequirement
    ? `用户补充要求：${extraRequirement}。请在不改变菜品和烹饪步骤事实的前提下满足该要求。`
    : "";
  return `为中式菜谱《${recipe.title || recipe.name || "家常菜"}》生成一张精致的竖版菜谱图。食材：${ingredients}。烹饪步骤：${steps}。${extraPrompt}画面以完成后的菜品为视觉中心，并用简洁、连贯的小场景展现关键烹饪步骤；为每个关键步骤添加一条清晰、自然的简短中文提示，每条控制在 2 至 6 个汉字，只概括该步骤的核心动作，并与对应小场景就近排版。真实美食摄影质感，摆盘诱人，柔和自然光，干净温暖的背景，构图适合手机阅读。除菜名、步骤提示和平台要求的 AI 标识外，不要生成其他文字、字母、品牌标志或遮挡菜品的人物。`;
}

async function generateRecipeImage(params, openid) {
  if (!openid) return { code: 401, msg: "请先登录后再生成菜谱图" };
  const { recipeId, userPrompt } = params;
  if (!recipeId) return { code: 400, msg: "缺少菜谱 ID" };

  const { data: recipe } = await db.collection("recipes").doc(recipeId).get();
  if (!recipe || recipe._openid !== openid || !isEditableMineRecipe(recipe)) {
    return { code: 403, msg: "仅能为自己的菜谱生成图片" };
  }

  const generated = await requestAiImage(
    buildRecipeImagePrompt(recipe, userPrompt),
  );
  let image = generated.url;
  if (generated.downloadUrl) {
    const downloaded = await require("./siliconflow-image").downloadImage(
      generated.downloadUrl,
    );
    const uploadResult = await cloud.uploadFile({
      cloudPath: `recipe-ai/${recipeId}-${Date.now()}.${downloaded.extension}`,
      fileContent: downloaded.buffer,
    });
    image = uploadResult.fileID;
  }
  if (!image && generated.b64) {
    const uploadResult = await cloud.uploadFile({
      cloudPath: `recipe-ai/${recipeId}-${Date.now()}.${generated.extension || "png"}`,
      fileContent: Buffer.from(generated.b64, "base64"),
    });
    image = uploadResult.fileID;
  }
  if (!image) return { code: 500, msg: "未能保存生成的菜谱图" };

  await db
    .collection("recipes")
    .doc(recipeId)
    .update({
      data: { aiRecipeImage: image, updatedAt: db.serverDate() },
    });
  return { code: 0, data: { image } };
}

async function shareRecipeToRecommend(params, openid) {
  if (!openid) return { code: 401, msg: "未登录" };

  const { recipeId } = params;
  if (!recipeId) return { code: 400, msg: "缺少 recipeId" };

  const { data: recipe } = await db.collection("recipes").doc(recipeId).get();
  if (!recipe || recipe._openid !== openid || !isEditableMineRecipe(recipe)) {
    return { code: 403, msg: "只能分享自己的食谱" };
  }

  const recommendedCopy = await getRecommendedCopy(recipeId);

  if (recommendedCopy?.reviewStatus === "approved") {
    return { code: 0, msg: "该食谱已分享", data: { reviewStatus: "approved" } };
  }

  if (recommendedCopy?.reviewStatus === "pending") {
    return {
      code: 0,
      msg: "该食谱正在审核中",
      data: { reviewStatus: "pending" },
    };
  }

  const recommendedRecipeId = await upsertRecommendedCopy(
    recipeId,
    recipe,
    "pending",
  );
  await updateSourceRecommendStatus(recipeId, "pending", recommendedRecipeId);

  return { code: 0, msg: "已提交推荐审核", data: { reviewStatus: "pending" } };
}

/** 删除食谱 */
async function deleteRecipe(params, openid) {
  if (!openid) return { code: 401, msg: "未登录" };

  const { recipeId } = params;
  if (!recipeId) return { code: 400, msg: "缺少 recipeId" };

  const { data: recipe } = await db.collection("recipes").doc(recipeId).get();
  if (!recipe) return { code: 404, msg: "食谱不存在" };

  const user = await getCurrentUser(openid);
  const isOwner = recipe._openid === openid;
  const isAdmin = isAdminUser(user);
  const isRecommended =
    isRecommendedRecipe(recipe) || isLegacyRecommendedRecipe(recipe);

  if (isRecommended && !isAdmin) {
    return { code: 403, msg: "推荐食谱仅管理员可删除" };
  }

  if (!isOwner && !isAdmin) {
    return { code: 403, msg: "只能删除自己的食谱" };
  }

  await db.collection("recipes").doc(recipeId).remove();

  return { code: 0, msg: "删除成功" };
}

// ============ 种子数据：我的食谱 ============

async function seedMineRecipes(openid) {
  const col = db.collection("recipes");
  const myRecipes = [
    {
      _openid: openid,
      title: "可乐鸡翅",
      category: "家常菜",
      image:
        "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=400",
      description: "甜咸可口，孩子最爱的可乐鸡翅，简单易做。",
      ingredients: [
        "鸡翅中8个",
        "可乐1罐",
        "生抽2勺",
        "老抽1勺",
        "姜3片",
        "料酒1勺",
      ],
      steps: [
        "鸡翅两面划刀，冷水下锅焯水捞出",
        "锅中少许油，放鸡翅煎至两面金黄",
        "加姜片、料酒、生抽、老抽翻炒均匀",
        "倒入可乐没过鸡翅，大火烧开转小火炖15分钟",
        "大火收汁至浓稠即可",
      ],
      cookTime: "30分钟",
      difficulty: "简单",
      servings: 3,
      isPublic: false,
      collectCount: 0,
      favoriteCount: 0,
      createdAt: db.serverDate(),
    },
    {
      _openid: openid,
      title: "番茄炒蛋",
      category: "家常菜",
      image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400",
      description: "最经典的家常菜，酸甜下饭。",
      ingredients: ["番茄2个", "鸡蛋3个", "白糖半勺", "盐适量", "葱花少许"],
      steps: [
        "番茄切块，鸡蛋打散加少许盐",
        "锅中多放油，倒入蛋液炒熟盛出",
        "锅中少许油，放番茄炒出汁",
        "加白糖、盐调味",
        "倒回鸡蛋翻炒均匀，撒葱花出锅",
      ],
      cookTime: "15分钟",
      difficulty: "简单",
      servings: 2,
      isPublic: false,
      collectCount: 0,
      favoriteCount: 0,
      createdAt: db.serverDate(),
    },
    {
      _openid: openid,
      title: "酸辣土豆丝",
      category: "家常菜",
      image:
        "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400",
      description: "开胃下饭，酸辣爽脆的快手菜。",
      ingredients: [
        "土豆2个",
        "干辣椒5个",
        "花椒少许",
        "醋2勺",
        "盐适量",
        "葱花少许",
      ],
      steps: [
        "土豆去皮切丝，泡水洗去淀粉",
        "锅中热油，放干辣椒和花椒爆香",
        "倒入土豆丝大火翻炒",
        "加醋、盐继续翻炒至断生",
        "撒葱花出锅",
      ],
      cookTime: "10分钟",
      difficulty: "简单",
      servings: 2,
      isPublic: false,
      collectCount: 0,
      favoriteCount: 0,
      createdAt: db.serverDate(),
    },
    {
      _openid: openid,
      title: "电饭煲焖饭",
      category: "主食",
      image:
        "https://images.unsplash.com/photo-1516684732162-798a0062be99?w=400",
      description: "懒人必备，一锅搞定一餐。",
      ingredients: [
        "大米2杯",
        "腊肠1根",
        "胡萝卜半根",
        "玉米粒适量",
        "生抽2勺",
        "蚝油1勺",
      ],
      steps: [
        "大米洗净放入电饭煲",
        "腊肠切片，胡萝卜切丁铺在米上",
        "加玉米粒",
        "加入正常水量",
        "生抽和蚝油调成酱汁倒入",
        "按煮饭键，跳闸后焖5分钟即可",
      ],
      cookTime: "40分钟",
      difficulty: "简单",
      servings: 2,
      isPublic: false,
      collectCount: 0,
      favoriteCount: 0,
      createdAt: db.serverDate(),
    },
    {
      _openid: openid,
      title: "蒜蓉西兰花",
      category: "素菜",
      image:
        "https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?w=400",
      description: "低脂健康，减脂期首选蔬菜。",
      ingredients: ["西兰花1棵", "蒜5瓣", "蚝油1勺", "盐适量", "食用油适量"],
      steps: [
        "西兰花掰成小朵，盐水浸泡10分钟洗净",
        "烧水焯西兰花1分钟捞出",
        "锅中热油，爆香蒜末",
        "倒入西兰花翻炒",
        "加蚝油和盐调味即可",
      ],
      cookTime: "10分钟",
      difficulty: "简单",
      servings: 2,
      isPublic: false,
      collectCount: 0,
      favoriteCount: 0,
      createdAt: db.serverDate(),
    },
  ];

  const results = [];
  for (const recipe of myRecipes) {
    const res = await col.add({ data: recipe });
    results.push(res._id);
  }
  return {
    code: 0,
    success: true,
    openid,
    count: results.length,
    ids: results,
  };
}

// ============ 用户相关 ============

/** 登录 / 获取用户信息 */
async function login(params, openid) {
  if (!openid) return { code: 401, msg: "无法获取openid" };

  // 查询是否已有用户记录
  const { data } = await db
    .collection("users")
    .where({ _openid: openid })
    .get();

  if (data.length > 0) {
    // 已有用户：如果传了nickname/avatar则更新
    const updateData = {};
    if (params.nickname) updateData.nickname = params.nickname;
    if (params.avatar) updateData.avatar = params.avatar;
    if (Object.keys(updateData).length > 0) {
      await db
        .collection("users")
        .doc(data[0]._id)
        .update({ data: updateData });
      return { code: 0, data: { user: { ...data[0], ...updateData } } };
    }
    return { code: 0, data: { user: data[0] } };
  }

  // 新用户，创建记录
  const newUser = {
    _openid: openid,
    nickname: params.nickname || "微信用户",
    avatar: params.avatar || "",
    role: "user",
    points: 0,
    checkinDays: 0,
    collectedRecipes: [],
    shoppingCart: [],
    createdAt: db.serverDate(),
  };
  const result = await db.collection("users").add({ data: newUser });
  newUser._id = result._id;
  return { code: 0, data: { user: newUser } };
}

/** 获取用户列表（仅管理员） */
async function getUsers(openid) {
  if (!openid) return { code: 401, msg: "未登录" };

  // 检查权限
  const { data: adminData } = await db
    .collection("users")
    .where({ _openid: openid })
    .get();
  if (adminData.length === 0 || (adminData[0].role || "user") !== "admin") {
    return { code: 403, msg: "权限不足" };
  }

  // 获取所有用户
  const { data: allUsers } = await db
    .collection("users")
    .orderBy("createdAt", "desc")
    .limit(100)
    .get();

  return { code: 0, data: allUsers };
}

/** 设置用户角色（仅管理员） */
async function setUserRole(params, openid) {
  if (!openid) return { code: 401, msg: "未登录" };
  const { userId, newRole } = params;
  if (!userId || !newRole) return { code: 400, msg: "参数缺失" };
  if (!["admin", "user"].includes(newRole))
    return { code: 400, msg: "无效角色" };

  // 检查权限
  const { data: adminData } = await db
    .collection("users")
    .where({ _openid: openid })
    .get();
  if (adminData.length === 0 || (adminData[0].role || "user") !== "admin") {
    return { code: 403, msg: "权限不足" };
  }

  // 不能修改自己的角色
  const { data: targetData } = await db.collection("users").doc(userId).get();
  if (targetData._openid === openid) {
    return { code: 400, msg: "不能修改自己的角色" };
  }

  await db
    .collection("users")
    .doc(userId)
    .update({
      data: { role: newRole },
    });

  return { code: 0, msg: "角色更新成功" };
}

/** 检查当前用户是否为管理员 */
async function checkAdmin(openid) {
  if (!openid) return { code: 401, msg: "未登录" };
  const { data } = await db
    .collection("users")
    .where({ _openid: openid })
    .get();
  if (data.length === 0) return { code: 0, data: { isAdmin: false } };
  return { code: 0, data: { isAdmin: (data[0].role || "user") === "admin" } };
}

/** 获取用户资料 */
async function getUserProfile(openid) {
  if (!openid) return { code: 401, msg: "未登录" };
  const { data } = await db
    .collection("users")
    .where({ _openid: openid })
    .get();
  if (data.length === 0) return { code: 404, msg: "用户不存在" };
  return { code: 0, data: data[0] };
}

/** 每日签到 */
async function checkin(openid) {
  if (!openid) return { code: 401, msg: "未登录" };
  const { data } = await db
    .collection("users")
    .where({ _openid: openid })
    .get();
  if (data.length === 0) return { code: 404, msg: "用户不存在" };

  await db
    .collection("users")
    .doc(data[0]._id)
    .update({
      data: {
        points: _.inc(10),
        checkinDays: _.inc(1),
      },
    });

  return { code: 0, msg: "签到成功 +10积分" };
}

/** 获取待审核食谱列表 */
async function getPendingRecipes(openid) {
  console.log("[getPendingRecipes] openid:", openid);
  if (!openid) return { code: 401, msg: "未登录" };
  // 检查是否管理员
  const { data: userData } = await db
    .collection("users")
    .where({ _openid: openid })
    .get();
  console.log("[getPendingRecipes] userData:", JSON.stringify(userData));
  if (userData.length === 0 || (userData[0].role || "user") !== "admin") {
    console.log("[getPendingRecipes] 权限不足, role:", userData[0]?.role);
    return { code: 403, msg: "无权限" };
  }
  try {
    const queryResults = await Promise.all([
      db
        .collection("recipes")
        .where({ reviewStatus: "pending" })
        .limit(50)
        .get(),
      db
        .collection("recipes")
        .where({ shareToRecommend: true })
        .limit(50)
        .get(),
      db
        .collection("recipes")
        .where({ shareToRecommended: true })
        .limit(50)
        .get(),
    ]);
    const recipeMap = new Map();
    for (const result of queryResults) {
      for (const recipe of result.data || []) {
        if (
          isPendingReviewRecipe(recipe) &&
          (isRecommendedRecipe(recipe) || isLegacyRecommendedRecipe(recipe))
        ) {
          recipeMap.set(recipe._id, recipe);
        }
      }
    }
    let data = Array.from(recipeMap.values())
      .sort(sortByReviewTimeDesc)
      .slice(0, 50);
    // 关联用户昵称
    const openids = [...new Set(data.map((r) => r._openid).filter(Boolean))];
    if (openids.length > 0) {
      const userMap = {};
      for (let i = 0; i < openids.length; i += 20) {
        const batch = openids.slice(i, i + 20);
        const { data: users } = await db
          .collection("users")
          .where({ _openid: _.in(batch) })
          .field({ _openid: true, nickname: true, nickName: true, name: true })
          .get();
        for (const u of users) {
          userMap[u._openid] = u.nickname || u.nickName || u.name || "";
        }
      }
      data = data.map((r) => ({
        ...r,
        authorNickname:
          userMap[r._openid] ||
          r.authorNickname ||
          r.authorNickName ||
          r.nickname ||
          r.nickName ||
          "",
      }));
    }
    console.log("[getPendingRecipes] 结果数量:", data.length);
    return { code: 0, data };
  } catch (err) {
    console.error("[getPendingRecipes] 查询失败:", err.message);
    return { code: 500, msg: err.message };
  }
}

/** 审核通过食谱 */
async function approveRecipe(params, openid) {
  if (!openid) return { code: 401, msg: "未登录" };
  const { data: userData } = await db
    .collection("users")
    .where({ _openid: openid })
    .get();
  if (userData.length === 0 || (userData[0].role || "user") !== "admin") {
    return { code: 403, msg: "无权限" };
  }
  const { recipeId } = params;
  if (!recipeId) return { code: 400, msg: "缺少 recipeId" };
  await db
    .collection("recipes")
    .doc(recipeId)
    .update({
      data: { reviewStatus: "approved" },
    });
  const { data: recipe } = await db.collection("recipes").doc(recipeId).get();
  if (recipe?.sourceRecipeId) {
    await updateSourceRecommendStatus(
      recipe.sourceRecipeId,
      "approved",
      recipeId,
    );
  }
  return { code: 0, msg: "审核通过" };
}

/** 拒绝食谱推荐 */
async function rejectRecipe(params, openid) {
  if (!openid) return { code: 401, msg: "未登录" };
  const { data: userData } = await db
    .collection("users")
    .where({ _openid: openid })
    .get();
  if (userData.length === 0 || (userData[0].role || "user") !== "admin") {
    return { code: 403, msg: "无权限" };
  }
  const { recipeId } = params;
  if (!recipeId) return { code: 400, msg: "缺少 recipeId" };
  await db
    .collection("recipes")
    .doc(recipeId)
    .update({
      data: { reviewStatus: "rejected" },
    });
  const { data: recipe } = await db.collection("recipes").doc(recipeId).get();
  if (recipe?.sourceRecipeId) {
    await updateSourceRecommendStatus(
      recipe.sourceRecipeId,
      "rejected",
      recipeId,
    );
  }
  return { code: 0, msg: "已拒绝" };
}

// 生成进入人生指南页面的小程序码，供分享图使用。
async function getAdviceMiniCode() {
  const result = await cloud.openapi.wxacode.getUnlimited({
    // 页面尚未发布时也允许生成正式版码；正式版包含该页面后才能扫码打开。
    scene: "advice",
    page: "pages/daily/index",
    width: 280,
    checkPath: false,
  });
  if (!result.buffer || !result.buffer.length)
    throw new Error("无法生成小程序码，请确认页面已发布并开启云调用权限");
  const uploaded = await cloud.uploadFile({
    cloudPath: "daily-advice/mini-code.jpg",
    fileContent: result.buffer,
  });
  return { code: 0, data: { fileId: uploaded.fileID } };
}

// ============ 主入口 ============

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const { action, ...params } = event;

  try {
    if (action.startsWith("help"))
      return await require("./help")(action, params, openid);
    switch (action) {
      case "getAdviceMiniCode":
        return await getAdviceMiniCode();
      case "getDailyAdvice":
        return await require("./daily-advice").get(db, params);
      case "updateDailyAdvice":
        return await require("./daily-advice").update(db);
      case "getRecipes":
        return await getRecipes({ ...params, openid });
      case "getRecipeDetail":
        return await getRecipeDetail(params, openid);
      case "getRecipeComments":
        return await getRecipeComments(params);
      case "addRecipeComment":
        return await addRecipeComment(params, openid);
      case "createRecipe":
        return await createRecipe(params, openid);
      case "updateRecipe":
        return await updateRecipe(params, openid);
      case "getRecipeById":
        return await getRecipeById(params, openid);
      case "generateRecipeImage":
        return await generateRecipeImage(params, openid);
      case "generatePhotoRecipe":
        if (!openid) return { code: 401, msg: "请先登录" };
        return {
          code: 0,
          data: await require("./photo-recipe").generatePhotoRecipe(
            params.imageBase64,
          ),
        };
      case "shareRecipeToRecommend":
        return await shareRecipeToRecommend(params, openid);
      case "deleteRecipe":
        return await deleteRecipe(params, openid);
      case "login":
        return await login(params, openid);
      case "getUserProfile":
        return await getUserProfile(openid);
      case "checkAdmin":
        return await checkAdmin(openid);
      case "getUsers":
        return await getUsers(openid);
      case "setUserRole":
        return await setUserRole(params, openid);
      case "getPendingRecipes":
        return await getPendingRecipes(openid);
      case "approveRecipe":
        return await approveRecipe(params, openid);
      case "rejectRecipe":
        return await rejectRecipe(params, openid);
      case "checkin":
        return await checkin(openid);
      case "seedMineRecipes":
        return await seedMineRecipes(openid);
      default:
        return { code: 400, msg: `未知action: ${action}` };
    }
  } catch (err) {
    console.error("云函数错误:", err);
    return { code: 500, msg: err.message };
  }
};
