const { test } = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const {
  requestSiliconFlowImage,
  downloadImage,
} = require("../cloudfunctions/api/siliconflow-image");

function mockTransport(statusCode, body) {
  const calls = {};
  function makeRequest(url, options, callback) {
    calls.url = url;
    calls.options = options;
    const req = new EventEmitter();
    req.setTimeout = () => {};
    req.write = (payload) => {
      calls.payload = JSON.parse(payload);
    };
    req.destroy = (error) => req.emit("error", error);
    req.end = () =>
      process.nextTick(() => {
        const response = new EventEmitter();
        response.statusCode = statusCode;
        response.setEncoding = () => {};
        response.resume = () => {};
        callback(response);
        response.emit("data", body);
        response.emit("end");
      });
    return req;
  }
  return {
    calls,
    request: makeRequest,
    get(url, callback) {
      const req = makeRequest(url, {}, callback);
      req.end();
      return req;
    },
  };
}

test("硅基流动使用免费 Kolors 模型并解析图片地址", async () => {
  const transport = mockTransport(
    200,
    JSON.stringify({ images: [{ url: "https://example.com/image.png" }] }),
  );
  const result = await requestSiliconFlowImage(
    "番茄炒蛋",
    { SILICONFLOW_API_KEY: "test" },
    transport,
  );
  assert.equal(transport.calls.payload.model, "Kwai-Kolors/Kolors");
  assert.equal(transport.calls.payload.image_size, "1024x1024");
  assert.equal(transport.calls.payload.prompt, "番茄炒蛋");
  assert.equal(result.downloadUrl, "https://example.com/image.png");
});

test("缺失密钥、接口错误和无效响应会失败", async () => {
  assert.throws(() => requestSiliconFlowImage("test", {}), /尚未配置/);
  await assert.rejects(
    requestSiliconFlowImage(
      "test",
      { SILICONFLOW_API_KEY: "test" },
      mockTransport(429, '{"message":"rate limited"}'),
    ),
    /rate limited/,
  );
  await assert.rejects(
    requestSiliconFlowImage(
      "test",
      { SILICONFLOW_API_KEY: "test" },
      mockTransport(200, "{}"),
    ),
    /未返回有效/,
  );
});

test("下载生成图并检查真实文件格式", async () => {
  const image = Buffer.from("89504e470d0a1a0a010203", "hex");
  const result = await downloadImage(
    "https://example.com/image",
    mockTransport(200, image),
  );
  assert.equal(result.extension, "png");
  assert.deepEqual(result.buffer, image);
  await assert.rejects(
    downloadImage(
      "https://example.com/image",
      mockTransport(200, Buffer.from("invalid")),
    ),
    /格式无效/,
  );
  await assert.rejects(
    downloadImage(
      "https://example.com/image",
      mockTransport(403, Buffer.alloc(0)),
    ),
    /下载生成图片失败/,
  );
});
