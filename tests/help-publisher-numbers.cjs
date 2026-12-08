const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const createPublisherNumbers = require("../cloudfunctions/api/help-publisher-numbers");

const copy = (value) => structuredClone(value);

function database(records = []) {
  const rows = new Map(records.map((record) => [record._id, copy(record)]));
  let queue = Promise.resolve();
  let nextId = 0;
  const collection = (name) => {
    assert.equal(name, "help_bills");
    return {
      where(condition) {
        return query(condition);
      },
      field(fields) {
        return query().field(fields);
      },
      doc(id) {
        return {
          get: async () => ({ data: copy(rows.get(id)) }),
          update: async ({ data }) => {
            assert.ok(rows.has(id));
            rows.set(id, { ...rows.get(id), ...copy(data) });
          },
        };
      },
      async add({ data }) {
        const id = data._id || `new-${++nextId}`;
        if (rows.has(id)) throw new Error("duplicate id");
        rows.set(id, { ...copy(data), _id: id });
        return { _id: id };
      },
    };
  };
  function query(condition = {}) {
    let offset = 0;
    let size = Infinity;
    let sort;
    const result = {
      field: () => result,
      orderBy: (key, direction) => {
        sort = { key, direction };
        return result;
      },
      skip: (value) => {
        offset = value;
        return result;
      },
      limit: (value) => {
        size = value;
        return result;
      },
      async get() {
        let selected = [...rows.values()].filter((row) =>
          Object.entries(condition).every(([key, value]) => row[key] === value),
        );
        if (sort) {
          selected = selected
            .filter((row) => row[sort.key] !== undefined)
            .sort((a, b) => {
              const difference = a[sort.key] - b[sort.key];
              return sort.direction === "asc" ? difference : -difference;
            });
        }
        return { data: copy(selected.slice(offset, offset + size)) };
      },
    };
    return result;
  }
  const db = {
    collection,
    serverDate: () => new Date(),
    // 模拟 SDK 的事务串行提交与不同云函数实例共享同一数据库的行为。
    runTransaction(callback) {
      const task = queue.then(() => callback({ collection }));
      queue = task.catch(() => {});
      return task;
    },
  };
  return { db, rows };
}

function handler(db) {
  const module = { exports: {} };
  vm.runInNewContext(
    fs.readFileSync(
      path.join(__dirname, "../cloudfunctions/api/help.js"),
      "utf8",
    ),
    {
      module,
      require: (name) => {
        if (name === "wx-server-sdk") return { database: () => db };
        if (name === "./help-publisher-numbers") return createPublisherNumbers;
        throw new Error(`Unexpected dependency: ${name}`);
      },
    },
  );
  return module.exports;
}

test("历史账单超过一页时，按首次发布补齐序号，包含已撤回和未发布账单", async () => {
  const history = Array.from({ length: 125 }, (_, index) => ({
    _id: `bill-${index}`,
    owner: `owner-${index}`,
    createdAt: new Date(index * 1000),
    status: index === 0 ? "withdrawn" : index === 1 ? "pending" : "published",
  }));
  history.push({ ...history[0], _id: "repeat", createdAt: new Date(200000) });
  const { db } = database(history.reverse());
  const getNumbers = createPublisherNumbers(db);
  const numbers = await getNumbers(["owner-124", "owner-0", "owner-1"]);
  assert.equal(numbers.get("owner-0"), 1);
  assert.equal(numbers.get("owner-1"), 2);
  assert.equal(numbers.get("owner-124"), 125);
});

test("编号持久化，重新加载、账单删除以及补录旧日期账单不改变已分配编号", async () => {
  const { db, rows } = database([
    { _id: "a", owner: "alice", createdAt: new Date(1000) },
    { _id: "b", owner: "bob", createdAt: new Date(2000) },
  ]);
  await createPublisherNumbers(db)(["alice", "bob"]);
  rows.delete("a");
  rows.set("older", { _id: "older", owner: "charlie", createdAt: new Date(0) });
  const numbers = await createPublisherNumbers(db)(["charlie", "bob", "alice"]);
  assert.equal(numbers.get("alice"), 1);
  assert.equal(numbers.get("bob"), 2);
  assert.equal(numbers.get("charlie"), 3);
});

test("多个云函数同时初始化和分号时，每位发布者只有一个唯一序号", async () => {
  const { db } = database();
  const instances = Array.from({ length: 8 }, () => createPublisherNumbers(db));
  await Promise.all(
    instances.map((getNumbers, index) => getNumbers([`owner-${index % 4}`])),
  );
  const numbers = await createPublisherNumbers(db)([
    "owner-0",
    "owner-1",
    "owner-2",
    "owner-3",
  ]);
  assert.equal(new Set(numbers.values()).size, 4);
  assert.deepEqual(
    [...numbers.values()].sort((a, b) => a - b),
    [1, 2, 3, 4],
  );
});

test("创建和列表接口返回数字序号，自己的多笔账单共用编号且不暴露编号表", async () => {
  const { db } = database();
  const help = handler(db);
  const params = {
    title: "测试账单",
    description: "仅测试编号",
    amount: "1.00",
  };
  assert.equal((await help("helpCreate", params, "alice")).code, 0);
  assert.equal((await help("helpCreate", params, "alice")).code, 0);
  assert.equal((await help("helpCreate", params, "bob")).code, 0);
  const alice = await help("helpMine", {}, "alice");
  const bob = await help("helpMine", {}, "bob");
  assert.equal(alice.data.length, 2);
  assert.ok(alice.data.every((bill) => bill.publicId === 1 && bill.isMine));
  assert.equal(bob.data.length, 1);
  assert.equal(bob.data[0].publicId, 2);
  assert.ok(
    alice.data.every(
      (bill) => !("owner" in bill) && !("publisherOwners" in bill),
    ),
  );
  assert.equal((await help("helpList", {}, "visitor")).data.length, 0);
  assert.equal((await help("helpList", {}, "")).code, 401);
});
