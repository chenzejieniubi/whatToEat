const REGISTRY_ID = "__help_publisher_numbers__";
const PAGE_SIZE = 100;

module.exports = function createPublisherNumbers(db) {
  const bills = db.collection("help_bills");
  let initialization;

  async function initialize() {
    const existing = await bills.where({ _id: REGISTRY_ID }).limit(1).get();
    if (existing.data.length) return;

    // 按所有历史账单的首次发布时间补号，包含已撤回、未发布的账单。
    const history = [];
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const result = await bills
        .field({ owner: true, createdAt: true })
        .orderBy("createdAt", "asc")
        .skip(offset)
        .limit(PAGE_SIZE)
        .get();
      history.push(...result.data);
      if (result.data.length < PAGE_SIZE) break;
    }
    history.sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime() || 0;
      const dateB = new Date(b.createdAt).getTime() || 0;
      return dateA - dateB || String(a._id).localeCompare(String(b._id));
    });
    const owners = [
      ...new Set(history.map((bill) => bill.owner).filter(Boolean)),
    ];

    try {
      // 元数据不设置 owner、status，不会进入账单列表或“我的账单”。
      await bills.add({ data: { _id: REGISTRY_ID, publisherOwners: owners } });
    } catch (error) {
      // 多个云函数同时初始化时，以成功创建的同一份编号表为准。
      const result = await bills.where({ _id: REGISTRY_ID }).limit(1).get();
      if (!result.data.length) throw error;
    }
  }

  return async function getPublisherNumbers(owners) {
    const requested = [...new Set(owners.filter(Boolean))];
    if (!requested.length) return new Map();

    if (!initialization) {
      initialization = initialize().catch((error) => {
        initialization = undefined;
        throw error;
      });
    }
    await initialization;

    const reference = bills.doc(REGISTRY_ID);
    const existing = await reference.get();
    let registered = existing.data.publisherOwners;
    if (requested.some((owner) => !registered.includes(owner))) {
      // 在同一事务中分配新号，避免并发请求产生重复号或覆盖已有编号。
      await db.runTransaction(async (transaction) => {
        const document = transaction.collection("help_bills").doc(REGISTRY_ID);
        const current = await document.get();
        const next = [...current.data.publisherOwners];
        for (const owner of requested) {
          if (!next.includes(owner)) next.push(owner);
        }
        if (next.length !== current.data.publisherOwners.length) {
          await document.update({ data: { publisherOwners: next } });
        }
      });
      const updated = await reference.get();
      registered = updated.data.publisherOwners;
    }
    return new Map(registered.map((owner, index) => [owner, index + 1]));
  };
};
