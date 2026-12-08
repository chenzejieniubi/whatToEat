const https = require("https");

function requestSiliconFlowImage(prompt, env = process.env, transport = https) {
  const apiKey = env.SILICONFLOW_API_KEY;
  if (!apiKey) throw new Error("硅基流动图片服务尚未配置 API Key");

  const payload = JSON.stringify({
    model: "Kwai-Kolors/Kolors",
    prompt,
    image_size: "1024x1024",
    num_inference_steps: 20,
  });
  return new Promise((resolve, reject) => {
    const request = transport.request(
      "https://api.siliconflow.cn/v1/images/generations",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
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
            return reject(new Error("硅基流动返回了无效响应"));
          }
          if (response.statusCode < 200 || response.statusCode >= 300) {
            return reject(new Error(result.message || "硅基流动图片生成失败"));
          }
          const url = result.images?.[0]?.url;
          if (typeof url !== "string" || !url.startsWith("https://")) {
            return reject(new Error("硅基流动未返回有效的图片地址"));
          }
          resolve({ downloadUrl: url });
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

function downloadImage(url, transport = https) {
  return new Promise((resolve, reject) => {
    if (!url.startsWith("https://")) return reject(new Error("图片地址无效"));
    const request = transport.get(url, (response) => {
      if (response.statusCode !== 200) {
        response.resume();
        return reject(new Error("下载生成图片失败"));
      }
      const chunks = [];
      let size = 0;
      response.on("data", (chunk) => {
        size += chunk.length;
        if (size > 10 * 1024 * 1024)
          return request.destroy(new Error("生成图片过大"));
        chunks.push(chunk);
      });
      response.on("error", reject);
      response.on("end", () => {
        const buffer = Buffer.concat(chunks);
        let extension;
        if (
          buffer.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))
        )
          extension = "png";
        else if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff)
          extension = "jpg";
        else if (
          buffer.toString("ascii", 0, 4) === "RIFF" &&
          buffer.toString("ascii", 8, 12) === "WEBP"
        )
          extension = "webp";
        else return reject(new Error("生成图片格式无效"));
        resolve({ buffer, extension });
      });
    });
    request.setTimeout(30000, () =>
      request.destroy(new Error("下载生成图片超时")),
    );
    request.on("error", reject);
  });
}

module.exports = { requestSiliconFlowImage, downloadImage };
