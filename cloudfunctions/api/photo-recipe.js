const https = require("https");

function parseRecipe(text) {
  const clean = String(text || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  let recipe;
  try {
    recipe = JSON.parse(clean);
  } catch (_) {
    throw new Error("AI 返回的菜谱格式不正确，请重试");
  }
  const safe = (value, max = 200) =>
    typeof value === "string" ? value.trim().slice(0, max) : "";
  const ingredients = Array.isArray(recipe.ingredients)
    ? recipe.ingredients
        .slice(0, 30)
        .map((item) => ({
          name: safe(item?.name, 60),
          amount: safe(item?.amount, 60),
        }))
        .filter((item) => item.name)
    : [];
  const steps = Array.isArray(recipe.steps)
    ? recipe.steps
        .slice(0, 20)
        .map((item) => ({
          text: safe(typeof item === "string" ? item : item?.text, 500),
          image: "",
        }))
        .filter((item) => item.text)
    : [];
  const title = safe(recipe.title, 80);
  if (!title || !ingredients.length || !steps.length)
    throw new Error("未能从照片生成完整菜谱，请换一张照片重试");
  return {
    title,
    desc: safe(recipe.desc),
    category: safe(recipe.category, 30),
    difficulty: safe(recipe.difficulty, 30),
    servings: safe(recipe.servings, 30),
    cookTime: safe(recipe.cookTime, 30),
    equipment: safe(recipe.equipment, 100),
    tips: safe(recipe.tips, 500),
    ingredients,
    steps,
  };
}

function generatePhotoRecipe(
  imageBase64,
  env = process.env,
  transport = https,
) {
  const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = env;
  if (!account || !token)
    throw new Error("请先配置 Cloudflare 账号 ID 和 API Token");
  if (!/^[a-zA-Z0-9]+$/.test(account))
    throw new Error("Cloudflare 账号 ID 格式无效");
  if (
    typeof imageBase64 !== "string" ||
    imageBase64.length > 2000000 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(imageBase64)
  )
    throw new Error("照片无效或过大，请重新选择小于 1.5 MB 的照片");
  const bytes = Buffer.from(imageBase64, "base64");
  let mime;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    mime = "image/jpeg";
  else if (bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")))
    mime = "image/png";
  else throw new Error("请使用 JPG 或 PNG 照片");
  const prompt =
    "观察照片中的一道菜，估计菜名并生成一份可在家复做的中文菜谱。照片不能确定的食材、用量和步骤都是推测，不要声称知道餐厅配方；无法识别菜品时不要编造。只返回 JSON 对象，不要 Markdown，字段为 title、desc、category、difficulty、servings、cookTime、equipment、tips、ingredients（对象数组，每项 name 和 amount）、steps（字符串数组）。";
  const payload = JSON.stringify({
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: prompt },
          {
            type: "image_url",
            image_url: { url: `data:${mime};base64,${imageBase64}` },
          },
        ],
      },
    ],
    max_completion_tokens: 2048,
    reasoning_effort: "low",
  });
  const url = `https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/@cf/qwen/qwen3.8-27b`;
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const log = (stage) =>
      console.log(`[photo-recipe] ${stage} elapsed=${Date.now() - started}ms`);
    let timer;
    const finish = (error, value) => {
      clearTimeout(timer);
      if (error) reject(error);
      else resolve(value);
    };
    log("request started");
    const request = transport.request(
      url,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload),
        },
      },
      (response) => {
        log(`response received status=${response.statusCode}`);
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          body += chunk;
        });
        response.on("error", (error) => {
          log(`response error code=${error.code || "unknown"}`);
          finish(error);
        });
        response.on("end", () => {
          log("response complete");
          try {
            const result = JSON.parse(body);
            if (
              response.statusCode < 200 ||
              response.statusCode >= 300 ||
              result.success === false
            )
              throw new Error(result.errors?.[0]?.message || "AI 服务暂不可用");
            const text =
              result.result?.choices?.[0]?.message?.content ||
              result.result?.response;
            finish(null, parseRecipe(text));
          } catch (error) {
            finish(
              error instanceof SyntaxError
                ? new Error("AI 服务返回了无效响应")
                : error,
            );
          }
        });
      },
    );
    request.on("socket", (socket) => {
      log("socket assigned");
      socket.once("lookup", (error) =>
        log(
          error ? `DNS error code=${error.code || "unknown"}` : "DNS resolved",
        ),
      );
      socket.once("connect", () => log("TCP connected"));
      socket.once("secureConnect", () => log("TLS connected"));
    });
    request.on("error", (error) => {
      log(`request error code=${error.code || "unknown"}`);
      finish(error);
    });
    timer = setTimeout(() => {
      log("request deadline exceeded");
      request.destroy(new Error("AI 识别超过 50 秒，请稍后重试"));
    }, 50000);
    request.write(payload);
    request.end();
  });
}

module.exports = { generatePhotoRecipe, parseRecipe };
