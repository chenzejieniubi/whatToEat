const https = require("https");

function requestCloudflareImage(prompt, env = process.env, transport = https) {
  const accountId = env.CLOUDFLARE_ACCOUNT_ID;
  const token = env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !token)
    throw new Error("Cloudflare 图片服务尚未配置账号 ID 或 API Token");
  if (!/^[a-zA-Z0-9]+$/.test(accountId))
    throw new Error("Cloudflare 账号 ID 格式无效");

  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`;
  const payload = JSON.stringify({
    prompt: Array.from(prompt).slice(0, 2048).join(""),
  });
  return new Promise((resolve, reject) => {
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
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          body += chunk;
        });
        response.on("error", reject);
        response.on("end", () => {
          let result;
          try {
            result = JSON.parse(body);
          } catch (_) {
            return reject(new Error("Cloudflare 图片服务返回了无效响应"));
          }
          if (
            response.statusCode < 200 ||
            response.statusCode >= 300 ||
            result.success === false
          ) {
            return reject(
              new Error(
                result.errors?.[0]?.message || "Cloudflare 图片生成失败",
              ),
            );
          }
          const image = result.result?.image;
          if (typeof image !== "string" || !image)
            return reject(new Error("Cloudflare 图片服务未返回图片"));
          resolve({ b64: image, extension: "jpg" });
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

module.exports = { requestCloudflareImage };
