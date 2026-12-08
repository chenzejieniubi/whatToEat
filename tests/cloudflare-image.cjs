const { test } = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const {
  requestCloudflareImage,
} = require("../cloudfunctions/api/cloudflare-image");

function transportFor(statusCode, body) {
  const calls = {};
  return {
    calls,
    request(url, options, callback) {
      calls.url = url;
      calls.options = options;
      const req = new EventEmitter();
      req.setTimeout = () => {};
      req.write = (data) => {
        calls.payload = JSON.parse(data);
      };
      req.end = () =>
        process.nextTick(() => {
          const response = new EventEmitter();
          response.statusCode = statusCode;
          response.setEncoding = () => {};
          callback(response);
          response.emit("data", body);
          response.emit("end");
        });
      return req;
    },
  };
}

const env = {
  CLOUDFLARE_ACCOUNT_ID: "abc123",
  CLOUDFLARE_API_TOKEN: "test-token",
};

test("调用 Cloudflare 模型并返回可保存的图片", async () => {
  const transport = transportFor(
    200,
    JSON.stringify({ success: true, result: { image: "aW1hZ2U=" } }),
  );
  const result = await requestCloudflareImage(
    "菜".repeat(2100),
    env,
    transport,
  );
  assert.match(
    transport.calls.url,
    /accounts\/abc123\/ai\/run\/@cf\/black-forest-labs\/flux-1-schnell$/,
  );
  assert.equal(
    transport.calls.options.headers.Authorization,
    "Bearer test-token",
  );
  assert.equal(transport.calls.payload.prompt.length, 2048);
  assert.deepEqual(result, { b64: "aW1hZ2U=", extension: "jpg" });
});

test("缺少配置、服务错误和无效响应均被处理", async () => {
  assert.throws(() => requestCloudflareImage("test", {}), /尚未配置/);
  assert.throws(
    () =>
      requestCloudflareImage("test", {
        ...env,
        CLOUDFLARE_ACCOUNT_ID: "invalid/account",
      }),
    /格式无效/,
  );
  await assert.rejects(
    requestCloudflareImage(
      "test",
      env,
      transportFor(429, '{"errors":[{"message":"quota exceeded"}]}'),
    ),
    /quota exceeded/,
  );
  await assert.rejects(
    requestCloudflareImage("test", env, transportFor(200, "{}")),
    /未返回图片/,
  );
  await assert.rejects(
    requestCloudflareImage("test", env, transportFor(200, "bad")),
    /无效响应/,
  );
});
