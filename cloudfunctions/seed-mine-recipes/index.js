const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  const col = db.collection('recipes')

  const myRecipes = [
    {
      _openid: openid,
      title: "可乐鸡翅",
      category: "家常菜",
      image: "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=400",
      desc: "甜香入味，孩子最爱的下饭神器。",
      ingredients: ["鸡翅中8个", "可乐1罐", "生抽2勺", "老抽1勺", "姜3片", "料酒1勺", "白芝麻适量"],
      steps: ["鸡翅两面划刀冷水下锅焯水捞出", "锅中少油煎鸡翅至两面金黄", "加姜片、生抽、老抽、料酒翻炒", "倒入可乐没过鸡翅", "大火烧开转小火炖15分钟", "大火收汁撒白芝麻出锅"],
      cookTime: "25分钟",
      difficulty: "简单",
      servings: 3,
      isPublic: true,
      collectCount: 0,
      favoriteCount: 0,
      createdAt: db.serverDate()
    },
    {
      _openid: openid,
      title: "蒜蓉粉丝蒸虾",
      category: "海鲜",
      image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400",
      desc: "鲜嫩多汁，宴客必备硬菜。",
      ingredients: ["大虾12只", "粉丝1把", "蒜末适量", "生抽2勺", "蚝油1勺", "料酒1勺", "小葱适量"],
      steps: ["粉丝温水泡软铺盘底", "虾开背去虾线摆在粉丝上", "蒜末炒香加生抽蚝油料酒", "蒜蓉浇在虾上", "上锅大火蒸8分钟", "撒葱花淋热油出锅"],
      cookTime: "20分钟",
      difficulty: "简单",
      servings: 3,
      isPublic: true,
      collectCount: 0,
      favoriteCount: 0,
      createdAt: db.serverDate()
    },
    {
      _openid: openid,
      title: "酸辣土豆丝",
      category: "家常菜",
      image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400",
      desc: "开胃下饭，百吃不厌的经典家常菜。",
      ingredients: ["土豆2个", "干辣椒5个", "花椒少许", "蒜3瓣", "醋2勺", "盐适量", "葱花适量"],
      steps: ["土豆去皮切丝泡水去淀粉", "锅中热油爆香花椒干辣椒蒜片", "下土豆丝大火翻炒", "加醋盐调味继续翻炒1分钟", "撒葱花出锅装盘"],
      cookTime: "10分钟",
      difficulty: "简单",
      servings: 2,
      isPublic: true,
      collectCount: 0,
      favoriteCount: 0,
      createdAt: db.serverDate()
    },
    {
      _openid: openid,
      title: "蛋炒饭",
      category: "主食",
      image: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400",
      desc: "粒粒分明，简单快手的深夜美食。",
      ingredients: ["隔夜米饭1碗", "鸡蛋2个", "火腿肠1根", "葱花适量", "盐适量", "生抽少许"],
      steps: ["鸡蛋打散，火腿肠切丁", "锅中多油炒蛋盛出", "锅中加油炒米饭至粒粒分明", "加火腿丁鸡蛋翻炒", "加盐生抽调味撒葱花出锅"],
      cookTime: "10分钟",
      difficulty: "简单",
      servings: 1,
      isPublic: true,
      collectCount: 0,
      favoriteCount: 0,
      createdAt: db.serverDate()
    },
    {
      _openid: openid,
      title: "宫保鸡丁",
      category: "家常菜",
      image: "https://images.unsplash.com/photo-1525755662778-989d0524087e?w=400",
      desc: "麻辣鲜香，花生酥脆的经典川菜。",
      ingredients: ["鸡胸肉250g", "花生米50g", "干辣椒6个", "花椒1小把", "葱姜蒜适量", "生抽2勺", "醋1勺", "糖1勺", "淀粉1勺"],
      steps: ["鸡胸肉切丁加料酒淀粉腌制10分钟", "花生米小火炒香备用", "碗汁：生抽醋糖淀粉水调匀", "锅中热油炒鸡丁变色盛出", "爆香花椒干辣椒葱姜蒜", "加鸡丁倒入碗汁翻炒", "加花生米翻匀出锅"],
      cookTime: "20分钟",
      difficulty: "中等",
      servings: 2,
      isPublic: true,
      collectCount: 0,
      favoriteCount: 0,
      createdAt: db.serverDate()
    }
  ]

  try {
    const results = []
    for (const recipe of myRecipes) {
      const res = await col.add({ data: recipe })
      results.push(res._id)
    }
    return { success: true, openid, count: results.length, ids: results }
  } catch (err) {
    return { success: false, error: err.message }
  }
}
