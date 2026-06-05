// 云函数 api/index.js — 食谱小程序统一后端
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

// ============ 食谱相关 ============

/** 获取食谱列表 */
async function getRecipes(params) {
  const { source, category, keyword, openid } = params
  let query = {}

  if (source === 'mine') {
    if (!openid) return { code: 401, msg: '未登录' }
    query._openid = openid
  }

  if (category && category !== '推荐') {
    query.category = category
  }

  if (keyword) {
    query.name = db.RegExp({ regexp: keyword, options: 'i' })
  }

  const { data } = await db.collection('recipes')
    .where(query)
    .orderBy('collected', 'desc')
    .limit(50)
    .get()

  return { code: 0, data }
}

/** 获取食谱详情 */
async function getRecipeDetail(params) {
  const { id } = params
  const { data } = await db.collection('recipes').doc(id).get()
  return { code: 0, data }
}

/** 创建食谱 */
async function createRecipe(params, openid) {
  const { name, category, duration, difficulty, image, desc, collected } = params
  if (!openid) return { code: 401, msg: '未登录' }

  const result = await db.collection('recipes').add({
    data: {
      _openid: openid,
      name,
      category: category || '家常菜',
      duration: duration || '30分钟',
      difficulty: difficulty || '简单',
      image: image || '',
      desc: desc || '',
      collected: collected || 0,
      createdAt: db.serverDate()
    }
  })

  return { code: 0, data: { _id: result._id } }
}

// ============ 种子数据：我的食谱 ============

async function seedMineRecipes(openid) {
  const col = db.collection('recipes')
  const myRecipes = [
    {
      _openid: openid,
      title: "可乐鸡翅",
      category: "家常菜",
      image: "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=400",
      description: "甜咸可口，孩子最爱的可乐鸡翅，简单易做。",
      ingredients: ["鸡翅中8个", "可乐1罐", "生抽2勺", "老抽1勺", "姜3片", "料酒1勺"],
      steps: ["鸡翅两面划刀，冷水下锅焯水捞出", "锅中少许油，放鸡翅煎至两面金黄", "加姜片、料酒、生抽、老抽翻炒均匀", "倒入可乐没过鸡翅，大火烧开转小火炖15分钟", "大火收汁至浓稠即可"],
      cookTime: "30分钟",
      difficulty: "简单",
      servings: 3,
      isPublic: false,
      collectCount: 0,
      favoriteCount: 0,
      createdAt: db.serverDate()
    },
    {
      _openid: openid,
      title: "番茄炒蛋",
      category: "家常菜",
      image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400",
      description: "最经典的家常菜，酸甜下饭。",
      ingredients: ["番茄2个", "鸡蛋3个", "白糖半勺", "盐适量", "葱花少许"],
      steps: ["番茄切块，鸡蛋打散加少许盐", "锅中多放油，倒入蛋液炒熟盛出", "锅中少许油，放番茄炒出汁", "加白糖、盐调味", "倒回鸡蛋翻炒均匀，撒葱花出锅"],
      cookTime: "15分钟",
      difficulty: "简单",
      servings: 2,
      isPublic: false,
      collectCount: 0,
      favoriteCount: 0,
      createdAt: db.serverDate()
    },
    {
      _openid: openid,
      title: "酸辣土豆丝",
      category: "家常菜",
      image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400",
      description: "开胃下饭，酸辣爽脆的快手菜。",
      ingredients: ["土豆2个", "干辣椒5个", "花椒少许", "醋2勺", "盐适量", "葱花少许"],
      steps: ["土豆去皮切丝，泡水洗去淀粉", "锅中热油，放干辣椒和花椒爆香", "倒入土豆丝大火翻炒", "加醋、盐继续翻炒至断生", "撒葱花出锅"],
      cookTime: "10分钟",
      difficulty: "简单",
      servings: 2,
      isPublic: false,
      collectCount: 0,
      favoriteCount: 0,
      createdAt: db.serverDate()
    },
    {
      _openid: openid,
      title: "电饭煲焖饭",
      category: "主食",
      image: "https://images.unsplash.com/photo-1516684732162-798a0062be99?w=400",
      description: "懒人必备，一锅搞定一餐。",
      ingredients: ["大米2杯", "腊肠1根", "胡萝卜半根", "玉米粒适量", "生抽2勺", "蚝油1勺"],
      steps: ["大米洗净放入电饭煲", "腊肠切片，胡萝卜切丁铺在米上", "加玉米粒", "加入正常水量", "生抽和蚝油调成酱汁倒入", "按煮饭键，跳闸后焖5分钟即可"],
      cookTime: "40分钟",
      difficulty: "简单",
      servings: 2,
      isPublic: false,
      collectCount: 0,
      favoriteCount: 0,
      createdAt: db.serverDate()
    },
    {
      _openid: openid,
      title: "蒜蓉西兰花",
      category: "素菜",
      image: "https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?w=400",
      description: "低脂健康，减脂期首选蔬菜。",
      ingredients: ["西兰花1棵", "蒜5瓣", "蚝油1勺", "盐适量", "食用油适量"],
      steps: ["西兰花掰成小朵，盐水浸泡10分钟洗净", "烧水焯西兰花1分钟捞出", "锅中热油，爆香蒜末", "倒入西兰花翻炒", "加蚝油和盐调味即可"],
      cookTime: "10分钟",
      difficulty: "简单",
      servings: 2,
      isPublic: false,
      collectCount: 0,
      favoriteCount: 0,
      createdAt: db.serverDate()
    }
  ]

  const results = []
  for (const recipe of myRecipes) {
    const res = await col.add({ data: recipe })
    results.push(res._id)
  }
  return { code: 0, success: true, openid, count: results.length, ids: results }
}

// ============ 用户相关 ============

/** 登录 / 获取用户信息 */
async function login(params, openid) {
  if (!openid) return { code: 401, msg: '无法获取openid' }

  // 查询是否已有用户记录
  const { data } = await db.collection('users').where({ _openid: openid }).get()

  if (data.length > 0) {
    return { code: 0, data: data[0] }
  }

  // 新用户，创建记录
  const newUser = {
    _openid: openid,
    nickname: params.nickname || '微信用户',
    avatar: params.avatar || '',
    points: 0,
    checkinDays: 0,
    collectedRecipes: [],
    shoppingCart: [],
    createdAt: db.serverDate()
  }
  const result = await db.collection('users').add({ data: newUser })
  newUser._id = result._id
  return { code: 0, data: newUser }
}

/** 获取用户资料 */
async function getUserProfile(openid) {
  if (!openid) return { code: 401, msg: '未登录' }
  const { data } = await db.collection('users').where({ _openid: openid }).get()
  if (data.length === 0) return { code: 404, msg: '用户不存在' }
  return { code: 0, data: data[0] }
}

/** 每日签到 */
async function checkin(openid) {
  if (!openid) return { code: 401, msg: '未登录' }
  const { data } = await db.collection('users').where({ _openid: openid }).get()
  if (data.length === 0) return { code: 404, msg: '用户不存在' }

  await db.collection('users').doc(data[0]._id).update({
    data: {
      points: _.inc(10),
      checkinDays: _.inc(1)
    }
  })

  return { code: 0, msg: '签到成功 +10积分' }
}

// ============ 主入口 ============

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  const { action, ...params } = event

  try {
    switch (action) {
      case 'getRecipes':
        return await getRecipes({ ...params, openid })
      case 'getRecipeDetail':
        return await getRecipeDetail(params)
      case 'createRecipe':
        return await createRecipe(params, openid)
      case 'login':
        return await login(params, openid)
      case 'getUserProfile':
        return await getUserProfile(openid)
      case 'checkin':
        return await checkin(openid)
      case 'seedMineRecipes':
        return await seedMineRecipes(openid)
      default:
        return { code: 400, msg: `未知action: ${action}` }
    }
  } catch (err) {
    console.error('云函数错误:', err)
    return { code: 500, msg: err.message }
  }
}
