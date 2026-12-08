const https = require("https");
const ROOT = "https://api.github.com/repos/eternity4719/HowToLiveBetter";
const LONGER_URL =
  "https://geekan.github.io/HowToLiveLonger/#lang=zh&view=table";
const SOURCES = [
  {
    id: "better",
    url: "https://github.com/eternity4719/HowToLiveBetter",
    name: "高性价比人生指南",
    author: "eternity4719",
    license: "CC BY 4.0",
  },
  {
    id: "longer",
    url: LONGER_URL,
    name: "程序员延寿指南",
    author: "geekan",
    license: "Unlicense",
  },
];
function withSource(item, source) {
  return {
    ...item,
    sourceName: source.name,
    sourceAuthor: source.author,
    sourceLicense: source.license,
  };
}
function belongsTo(item, source) {
  return (
    typeof item.sourceUrl === "string" &&
    item.sourceUrl.startsWith(source.url.split("#")[0])
  );
}
function fetch(url, redirects = 0) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          "User-Agent": "daily-advice-app",
          Accept: "application/vnd.github+json",
        },
        timeout: 12000,
      },
      (res) => {
        if (
          [301, 302, 307, 308].includes(res.statusCode) &&
          res.headers.location &&
          redirects < 3
        ) {
          res.resume();
          return resolve(fetch(res.headers.location, redirects + 1));
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`来源请求失败 (${res.statusCode})`));
        }
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          body += chunk;
          if (body.length > 5000000) req.destroy(new Error("来源内容过大"));
        });
        res.on("end", () => resolve(body));
      },
    );
    req.on("timeout", () => req.destroy(new Error("来源请求超时")));
    req.on("error", reject);
  });
}
function extract(text, path) {
  const chapter = path.replace(/^book\//, "").replace(/\.md$/, "");
  const items = [];
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^###\s+(\d+)[.．、]\s*(.+?)\s*#*\s*$/);
    if (!match) continue;
    const content = match[2]
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[*_`]/g, "")
      .trim();
    if (content && content.length <= 160)
      items.push(
        withSource(
          {
            content,
            chapter,
            number: match[1],
            sourceUrl: `https://github.com/eternity4719/HowToLiveBetter/blob/main/${path.split("/").map(encodeURIComponent).join("/")}`,
          },
          SOURCES[0],
        ),
      );
  }
  return items;
}
function extractLonger(data) {
  if (!data || !Array.isArray(data.records))
    throw new Error("延寿指南数据格式不正确");
  return data.records.flatMap((record, index) => {
    if (
      typeof record.action !== "string" ||
      !record.action.trim() ||
      record.action.length > 160 ||
      typeof record.factor !== "string" ||
      !record.factor.trim()
    )
      return [];
    return [
      withSource(
        {
          content: record.action.trim(),
          chapter: record.factor,
          number: String(index + 1),
          sourceUrl: LONGER_URL,
        },
        SOURCES[1],
      ),
    ];
  });
}
async function fetchLonger() {
  const items = extractLonger(
    JSON.parse(
      await fetch(
        "https://raw.githubusercontent.com/geekan/HowToLiveLonger/main/data/evidence.json",
      ),
    ),
  );
  if (!items.length) throw new Error("延寿指南未提取到建议");
  return items;
}
async function fetchBetter() {
  const listing = JSON.parse(await fetch(`${ROOT}/contents/book`));
  if (!Array.isArray(listing)) throw new Error("来源目录格式不正确");
  const files = listing
    .filter((f) => f.type === "file" && /^\d+-.+\.md$/.test(f.name))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (!files.length) throw new Error("未找到来源章节");
  const items = [];
  // Fetch in bounded batches to keep the cloud invocation within its time limit.
  for (let i = 0; i < files.length; i += 6) {
    const batch = files.slice(i, i + 6);
    const contents = await Promise.all(
      batch.map(async (file) => {
        const blob = JSON.parse(await fetch(file.git_url));
        if (blob.encoding !== "base64" || !blob.content)
          throw new Error("来源章节格式不正确");
        return Buffer.from(blob.content.replace(/\s/g, ""), "base64").toString(
          "utf8",
        );
      }),
    );
    batch.forEach((file, index) =>
      items.push(...extract(contents[index], file.path)),
    );
  }
  if (items.length < 50) throw new Error("提取结果异常，保留原有内容");
  return items;
}
async function update(db) {
  const results = await Promise.allSettled([fetchBetter(), fetchLonger()]);
  const fallback = results.some((result) => result.status === "rejected");
  let existingItems = [];
  if (fallback) {
    results.forEach((result, index) => {
      if (result.status === "rejected")
        console.error(`获取${SOURCES[index].name}失败:`, result.reason.message);
    });
    try {
      const existing = await db.collection("daily_advice").doc("current").get();
      if (existing.data && Array.isArray(existing.data.items))
        existingItems = existing.data.items;
    } catch (readError) {
      if (
        !/document.*not exist|DATABASE_DOCUMENT_NOT_EXIST|-502005/i.test(
          String(readError.message || readError),
        )
      )
        throw readError;
    }
    if (
      results.every((result) => result.status === "rejected") &&
      existingItems.length
    )
      return { code: 503, msg: "获取最新内容失败，已保留原有内容" };
  }
  const items = results.flatMap((result, index) => {
    if (result.status === "fulfilled") return result.value;
    const source = SOURCES[index];
    const cached = existingItems.filter((item) => belongsTo(item, source));
    return (
      cached.length
        ? cached
        : require("./advice-snapshot.json").filter((item) =>
            belongsTo(item, source),
          )
    ).map((item) => withSource(item, source));
  });
  await db
    .collection("daily_advice")
    .doc("current")
    .set({
      data: {
        items,
        updatedAt: new Date(),
        source: SOURCES[0].url,
        sources: SOURCES.map((source) => source.url),
        snapshot: fallback,
      },
    });
  return { code: 0, data: { count: items.length, fallback } };
}
async function get(db, params = {}) {
  let data;
  try {
    ({ data } = await db.collection("daily_advice").doc("current").get());
  } catch (error) {
    if (
      /document.*not exist|DATABASE_DOCUMENT_NOT_EXIST|-502005/i.test(
        String(error.message || error),
      )
    )
      return { code: 404, msg: "暂无建议，请点击更新内容" };
    throw error;
  }
  if (!data || !Array.isArray(data.items) || !data.items.length)
    return { code: 404, msg: "暂无建议，请点击更新内容" };
  const day = Math.floor((Date.now() + 8 * 3600000) / 86400000);
  const offset =
    Number.isSafeInteger(params.offset) && params.offset >= 0
      ? params.offset % data.items.length
      : 0;
  const excluded = new Set(
    Array.isArray(params.exclude)
      ? params.exclude.filter((key) => typeof key === "string")
      : [],
  );
  for (let step = 0; step < data.items.length; step++) {
    const nextOffset = (offset + step) % data.items.length;
    const item = data.items[(day + nextOffset) % data.items.length];
    const key = JSON.stringify([item.chapter, item.number, item.content]);
    if (!excluded.has(key))
      return {
        code: 0,
        data: {
          ...item,
          count: data.items.length,
          updatedAt: data.updatedAt,
          day,
          offset: nextOffset,
          supportsExclude: true,
        },
      };
  }
  return {
    code: 204,
    msg: "已看完全部内容",
    data: { count: data.items.length },
  };
}
module.exports = { update, get, extract, extractLonger };
