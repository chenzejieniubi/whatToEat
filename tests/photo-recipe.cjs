const { test } = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const {
  generatePhotoRecipe,
  parseRecipe,
} = require("../cloudfunctions/api/photo-recipe");

const sample = {
  title: "番茄炒蛋",
  ingredients: [{ name: "番茄", amount: "2个" }],
  steps: ["炒熟"],
};
const env = {
  CLOUDFLARE_ACCOUNT_ID: "abc123",
  CLOUDFLARE_API_TOKEN: "test-token",
};
const image = Buffer.from("ffd8ff001234", "hex").toString("base64");
function mock(body, code = 200) {
  const calls = {};
  return {
    calls,
    request(url, options, callback) {
      calls.url = url;
      const req = new EventEmitter();
      req.setTimeout = () => {};
      req.write = (payload) => {
        calls.payload = JSON.parse(payload);
      };
      req.end = () =>
        process.nextTick(() => {
          const response = new EventEmitter();
          response.statusCode = code;
          response.setEncoding = () => {};
          callback(response);
          response.emit("data", JSON.stringify(body));
          response.emit("end");
        });
      return req;
    },
  };
}
test("请求携带照片并生成可编辑的草稿", async () => {
  const transport = mock({
    success: true,
    result: { choices: [{ message: { content: JSON.stringify(sample) } }] },
  });
  const recipe = await generatePhotoRecipe(image, env, transport);
  assert.equal(recipe.title, sample.title);
  assert.deepEqual(recipe.steps, [{ text: "炒熟", image: "" }]);
  assert.match(transport.calls.url, /qwen3\.8-27b$/);
  assert.match(
    transport.calls.payload.messages[0].content[1].image_url.url,
    /^data:image\/jpeg;base64,/,
  );
});
test("验证图片、模型输出及 API 错误", async () => {
  assert.throws(() => generatePhotoRecipe(image, {}), /配置/);
  assert.throws(
    () => generatePhotoRecipe(Buffer.from("invalid").toString("base64"), env),
    /JPG/,
  );
  assert.throws(() => parseRecipe('{"title":"未知"}'), /完整菜谱/);
  await assert.rejects(
    generatePhotoRecipe(
      image,
      env,
      mock({ success: false, errors: [{ message: "quota exceeded" }] }, 429),
    ),
    /quota exceeded/,
  );
});
