const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { EventEmitter } = require("node:events");
const { extractLonger } = require("../cloudfunctions/api/daily-advice");
const snapshot = require("../cloudfunctions/api/advice-snapshot.json");
const longerUrl =
  "https://geekan.github.io/HowToLiveLonger/#lang=zh&view=table";

function service({ failBetter = false, failLonger = false } = {}) {
  const https = {
    get(url, options, callback) {
      const request = new EventEmitter();
      request.destroy = (error) => request.emit("error", error);
      process.nextTick(() => {
        const longer = url.includes("geekan/HowToLiveLonger");
        if (longer ? failLonger : failBetter) {
          request.emit("error", new Error("offline"));
          return;
        }
        let body;
        if (longer)
          body = { records: [{ factor: "睡眠", action: "保持规律作息。" }] };
        else if (url.endsWith("/contents/book"))
          body = [
            {
              type: "file",
              name: "01-生活.md",
              path: "book/01-生活.md",
              git_url: "https://example.com/blob",
            },
          ];
        else
          body = {
            encoding: "base64",
            content: Buffer.from(
              Array.from(
                { length: 50 },
                (_, index) => `### ${index + 1}. 建议${index + 1}`,
              ).join("\n"),
            ).toString("base64"),
          };
        const response = new EventEmitter();
        response.statusCode = 200;
        response.setEncoding = () => {};
        callback(response);
        response.emit("data", JSON.stringify(body));
        response.emit("end");
      });
      return request;
    },
  };
  const context = vm.createContext({
    require: (name) => (name === "https" ? https : snapshot),
    module: { exports: {} },
    Buffer,
    console: { error() {} },
  });
  vm.runInContext(
    fs.readFileSync(
      path.join(__dirname, "../cloudfunctions/api/daily-advice.js"),
      "utf8",
    ),
    context,
  );
  return context.module.exports;
}

function database(items = []) {
  let saved;
  return {
    collection: () => ({
      doc: () => ({
        get: async () => ({ data: { items } }),
        set: async ({ data }) => {
          saved = data;
        },
      }),
    }),
    saved: () => saved,
  };
}

test("延寿指南只提取行动建议，保留来源信息并跳过无效记录", () => {
  const items = extractLonger({
    records: [
      {
        factor: "睡眠",
        action: " 保持规律作息。 ",
        originalClaim: "不应作为建议的原始主张",
      },
      { factor: "空白", action: " " },
      { factor: "超长", action: "长".repeat(161) },
      { action: "缺少主题" },
    ],
  });
  assert.equal(items.length, 1);
  assert.equal(items[0].content, "保持规律作息。");
  assert.equal(items[0].chapter, "睡眠");
  assert.equal(items[0].sourceUrl, longerUrl);
  assert.equal(items[0].sourceAuthor, "geekan");
  assert.equal(items[0].sourceLicense, "Unlicense");
  assert.throws(() => extractLonger({}), /格式/);
});

test("更新合并两个来源，已读原来源后可继续获取新增来源", async () => {
  const api = service();
  const db = database();
  const result = await api.update(db);
  assert.equal(result.code, 0);
  assert.equal(result.data.count, 51);
  assert.equal(result.data.fallback, false);
  const saved = db.saved();
  assert.equal(saved.sources.length, 2);
  const exclude = saved.items
    .slice(0, 50)
    .map((item) => JSON.stringify([item.chapter, item.number, item.content]));
  const next = await api.get(database(saved.items), { exclude });
  assert.equal(next.data.sourceUrl, longerUrl);
  assert.equal(next.data.sourceName, "程序员延寿指南");
});

test("单一来源失败保留该来源已有内容，另一来源正常更新", async () => {
  for (const failLonger of [true, false]) {
    const existing = failLonger
      ? {
          content: "已缓存的延寿建议",
          chapter: "睡眠",
          number: "1",
          sourceUrl: longerUrl,
        }
      : {
          content: "已缓存的生活建议",
          chapter: "生活",
          number: "1",
          sourceUrl:
            "https://github.com/eternity4719/HowToLiveBetter/blob/main/book/01.md",
        };
    const db = database([existing]);
    const result = await service({
      failLonger,
      failBetter: !failLonger,
    }).update(db);
    assert.equal(result.code, 0);
    assert.equal(result.data.fallback, true);
    assert.ok(
      db.saved().items.some((item) => item.content === existing.content),
    );
    assert.ok(
      db
        .saved()
        .items.some(
          (item) =>
            item.sourceAuthor === (failLonger ? "eternity4719" : "geekan"),
        ),
    );
  }
});

test("首次离线使用双来源快照，已有数据时全部失败不覆盖", async () => {
  const api = service({ failBetter: true, failLonger: true });
  const fresh = database();
  assert.equal((await api.update(fresh)).data.fallback, true);
  assert.ok(fresh.saved().items.some((item) => item.sourceAuthor === "geekan"));
  assert.ok(
    fresh.saved().items.some((item) => item.sourceAuthor === "eternity4719"),
  );
  const existing = database(snapshot.slice(0, 2));
  assert.equal((await api.update(existing)).code, 503);
  assert.equal(existing.saved(), undefined);
});
