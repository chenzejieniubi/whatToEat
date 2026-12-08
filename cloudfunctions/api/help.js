const cloud = require("wx-server-sdk");
const db = cloud.database();
const getPublisherNumbers = require("./help-publisher-numbers")(db);
const MAX = 100000000;
function cents(value) {
  const s = String(value);
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(s)) return 0;
  const n = Math.round(Number(s) * 100);
  return n > 0 && n <= MAX ? n : 0;
}
function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
async function admin(openid) {
  const r = await db
    .collection("users")
    .where({ _openid: openid })
    .limit(1)
    .get();
  return r.data[0] && r.data[0].role === "admin";
}
module.exports = async function (action, p, openid) {
  if (!openid) return { code: 401, msg: "请在微信小程序中使用" };
  const bills = db.collection("help_bills");
  if (action === "helpCreate") {
    const title = clean(p.title, 30),
      description = clean(p.description, 200),
      amount = cents(p.amount),
      image = clean(p.image, 300);
    if (!title || !description || !amount)
      return { code: 400, msg: "请填写标题、说明和有效金额" };
    if (image && !image.startsWith("cloud://"))
      return { code: 400, msg: "凭证图片无效" };
    await getPublisherNumbers([openid]);
    await bills.add({
      data: {
        owner: openid,
        title,
        description,
        amount,
        image,
        status: "pending",
        createdAt: db.serverDate(),
      },
    });
    return { code: 0 };
  }
  if (
    action === "helpList" ||
    action === "helpMine" ||
    action === "helpPending"
  ) {
    if (action === "helpPending" && !(await admin(openid)))
      return { code: 403, msg: "无权限" };
    const where =
      action === "helpMine"
        ? { owner: openid }
        : { status: action === "helpPending" ? "pending" : "published" };
    const result = await bills
      .where(where)
      .orderBy("createdAt", "desc")
      .limit(100)
      .get();
    const numbers = await getPublisherNumbers(
      result.data.map((bill) => bill.owner),
    );
    return {
      code: 0,
      data: result.data.map(
        ({
          _id,
          title,
          description,
          amount,
          image,
          status,
          createdAt,
          owner,
        }) => ({
          _id,
          title,
          description,
          amount,
          image,
          status,
          createdAt,
          isMine: owner === openid,
          publicId: numbers.get(owner) || null,
        }),
      ),
    };
  }
  if (action === "helpWithdraw") {
    const result = await bills
      .where({
        _id: p.id,
        owner: openid,
        status: db.command.in(["pending", "published"]),
      })
      .update({ data: { status: "withdrawn" } });
    return result.stats.updated
      ? { code: 0 }
      : { code: 400, msg: "账单状态已变化" };
  }
  if (action === "helpReview") {
    if (!(await admin(openid))) return { code: 403, msg: "无权限" };
    if (!["published", "rejected"].includes(p.status))
      return { code: 400, msg: "状态无效" };
    const result = await bills
      .where({ _id: p.id, status: "pending" })
      .update({ data: { status: p.status } });
    return result.stats.updated
      ? { code: 0 }
      : { code: 400, msg: "账单状态已变化" };
  }
  if (action === "helpReport") {
    const reason = clean(p.reason, 200);
    if (!reason) return { code: 400, msg: "请填写举报原因" };
    const found = await bills
      .where({ _id: p.id, status: "published" })
      .limit(1)
      .get();
    if (!found.data.length) return { code: 400, msg: "账单不存在或已下架" };
    if (found.data[0].owner === openid)
      return { code: 400, msg: "不能举报自己的账单" };
    await db.collection("help_reports").add({
      data: {
        billId: p.id,
        reporter: openid,
        reason,
        status: "pending",
        createdAt: db.serverDate(),
      },
    });
    return { code: 0 };
  }
  if (action === "helpReports") {
    if (!(await admin(openid))) return { code: 403, msg: "无权限" };
    const result = await db
      .collection("help_reports")
      .where({ status: "pending" })
      .orderBy("createdAt", "desc")
      .limit(100)
      .get();
    const data = await Promise.all(
      result.data.map(async (report) => {
        const bill = await bills.where({ _id: report.billId }).limit(1).get();
        return {
          _id: report._id,
          billId: report.billId,
          reason: report.reason,
          billTitle: bill.data[0]?.title || "账单已不存在",
          billStatus: bill.data[0]?.status || "unavailable",
        };
      }),
    );
    return { code: 0, data };
  }
  if (action === "helpResolveReport") {
    if (!(await admin(openid))) return { code: 403, msg: "无权限" };
    if (!["dismiss", "remove"].includes(p.decision))
      return { code: 400, msg: "处理方式无效" };
    const reports = db.collection("help_reports");
    const found = await reports
      .where({ _id: p.id, status: "pending" })
      .limit(1)
      .get();
    if (!found.data.length) return { code: 400, msg: "举报已处理或不存在" };
    if (p.decision === "remove")
      await bills
        .where({ _id: found.data[0].billId, status: "published" })
        .update({ data: { status: "removed" } });
    const result = await reports
      .where({ _id: p.id, status: "pending" })
      .update({
        data: {
          status: "resolved",
          decision: p.decision,
          resolvedAt: db.serverDate(),
          resolvedBy: openid,
        },
      });
    return result.stats.updated
      ? { code: 0 }
      : { code: 400, msg: "举报已处理" };
  }
  if (action === "helpInterest") {
    const amount = cents(p.amount);
    const r = await bills
      .where({ _id: p.id, status: "published" })
      .limit(1)
      .get();
    const bill = r.data[0];
    if (!bill || bill.owner === openid || !amount || amount > bill.amount)
      return { code: 400, msg: "账单或金额无效" };
    await db.collection("help_interests").add({
      data: {
        billId: bill._id,
        user: openid,
        amount,
        createdAt: db.serverDate(),
      },
    });
    return { code: 0 };
  }
  return { code: 400, msg: "未知操作" };
};
