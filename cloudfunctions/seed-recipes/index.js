const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

exports.main = async (event, context) => {
  const db = cloud.database()
  const col = db.collection('recipes')

  const recipes = [
    {
      title: "玉米排骨汤",
      category: "汤羹",
      image: "https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400",
      desc: "清爽不油腻，适合一锅端上桌的家常晚餐。",
      ingredients: ["排骨500g", "玉米1根", "胡萝卜1根", "姜3片", "葱2根", "盐适量", "料酒1勺"],
      steps: ["排骨冷水下锅焯水去血沫，捞出洗净", "玉米切段，胡萝卜滚刀切块", "砂锅加水放入排骨、姜片、料酒", "大火烧开后转小火炖40分钟", "加入玉米和胡萝卜继续炖20分钟", "加盐调味，撒葱花出锅"],
      cookTime: "60分钟",
      difficulty: "简单",
      servings: 4,
      isPublic: true,
      collectCount: 12,
      favoriteCount: 8,
      createdAt: db.serverDate()
    },
    {
      title: "番茄炒蛋",
      category: "家常菜",
      image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400",
      desc: "经典家常菜，酸甜可口，老少皆宜。",
      ingredients: ["番茄2个", "鸡蛋3个", "葱适量", "盐适量", "白糖1小勺", "食用油适量"],
      steps: ["番茄顶部划十字，开水烫后去皮切块", "鸡蛋打散加少许盐搅匀", "锅中多放油，倒入蛋液炒至凝固盛出", "锅中留底油，放入番茄翻炒出汁", "加入白糖和盐调味", "倒回鸡蛋翻炒均匀，撒葱花出锅"],
      cookTime: "15分钟",
      difficulty: "简单",
      servings: 2,
      isPublic: true,
      collectCount: 25,
      favoriteCount: 18,
      createdAt: db.serverDate()
    },
    {
      title: "红烧肉",
      category: "家常菜",
      image: "https://images.unsplash.com/photo-1623689048015-4cbb2d11e1ce?w=400",
      desc: "肥而不腻，入口即化的经典红烧肉。",
      ingredients: ["五花肉500g", "冰糖30g", "生抽2勺", "老抽1勺", "料酒2勺", "姜3片", "八角2个", "桂皮1小块"],
      steps: ["五花肉切3cm方块，冷水下锅焯水", "锅中少油，放入冰糖小火炒至焦糖色", "放入五花肉翻炒均匀上色", "加入姜片、八角、桂皮、料酒、生抽、老抽", "加入热水没过肉，大火烧开转小火炖1小时", "大火收汁至浓稠即可"],
      cookTime: "80分钟",
      difficulty: "中等",
      servings: 4,
      isPublic: true,
      collectCount: 32,
      favoriteCount: 22,
      createdAt: db.serverDate()
    },
    {
      title: "宫保鸡丁",
      category: "家常菜",
      image: "https://images.unsplash.com/photo-1525755662778-989d0524087e?w=400",
      desc: "经典川菜，鸡肉嫩滑，花生酥脆。",
      ingredients: ["鸡胸肉300g", "花生米50g", "干辣椒5个", "花椒适量", "葱2根", "蒜3瓣", "姜3片", "生抽1勺", "醋1勺", "糖1勺", "淀粉适量"],
      steps: ["鸡胸肉切丁，加生抽、料酒、淀粉腌制15分钟", "花生米炸至金黄酥脆备用", "调碗汁：生抽、醋、糖、淀粉、水拌匀", "锅中热油，爆香干辣椒和花椒", "放入鸡丁滑炒至变色", "倒入碗汁翻炒，加入花生米和葱段出锅"],
      cookTime: "25分钟",
      difficulty: "中等",
      servings: 3,
      isPublic: true,
      collectCount: 18,
      favoriteCount: 12,
      createdAt: db.serverDate()
    },
    {
      title: "麻婆豆腐",
      category: "家常菜",
      image: "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=400",
      desc: "麻辣鲜香，米饭杀手。",
      ingredients: ["嫩豆腐1块", "猪肉末100g", "豆瓣酱1勺", "花椒粉适量", "辣椒粉适量", "蒜3瓣", "葱2根", "生抽1勺", "淀粉水适量"],
      steps: ["豆腐切2cm方块，开水加盐焯水2分钟", "锅中热油，炒香肉末至变色", "加入豆瓣酱、蒜末炒出红油", "加入适量水烧开", "放入豆腐轻轻推动，煮3分钟入味", "淋淀粉水勾芡，撒花椒粉和葱花出锅"],
      cookTime: "20分钟",
      difficulty: "中等",
      servings: 2,
      isPublic: true,
      collectCount: 15,
      favoriteCount: 10,
      createdAt: db.serverDate()
    },
    {
      title: "可乐鸡翅",
      category: "家常菜",
      image: "https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=400",
      desc: "甜咸适口，孩子最爱。",
      ingredients: ["鸡翅中8个", "可乐1罐", "生抽2勺", "老抽1勺", "姜3片", "葱2根", "料酒1勺"],
      steps: ["鸡翅两面划刀，冷水下锅焯水", "锅中少油，放入鸡翅煎至两面金黄", "加入姜片、葱段、料酒、生抽、老抽", "倒入可乐没过鸡翅", "大火烧开转小火炖15分钟", "大火收汁至浓稠即可"],
      cookTime: "30分钟",
      difficulty: "简单",
      servings: 3,
      isPublic: true,
      collectCount: 28,
      favoriteCount: 20,
      createdAt: db.serverDate()
    },
    {
      title: "蒜蓉西兰花",
      category: "素菜",
      image: "https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?w=400",
      desc: "清淡爽口，营养丰富的健康素菜。",
      ingredients: ["西兰花1棵", "蒜5瓣", "盐适量", "蚝油1勺", "食用油适量"],
      steps: ["西兰花掰成小朵，淡盐水浸泡10分钟洗净", "烧开水加少许盐和油，焯水1分钟捞出", "锅中热油，爆香蒜末", "放入西兰花快速翻炒", "加蚝油和盐调味，翻炒均匀出锅"],
      cookTime: "10分钟",
      difficulty: "简单",
      servings: 2,
      isPublic: true,
      collectCount: 10,
      favoriteCount: 7,
      createdAt: db.serverDate()
    },
    {
      title: "酸菜鱼",
      category: "汤羹",
      image: "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=400",
      desc: "酸辣开胃，鱼肉嫩滑。",
      ingredients: ["草鱼1条", "酸菜1包", "干辣椒5个", "花椒适量", "姜3片", "蒜5瓣", "蛋清1个", "淀粉适量", "料酒1勺"],
      steps: ["鱼肉片成薄片，加蛋清、淀粉、料酒腌制15分钟", "酸菜切段，锅中热油炒香酸菜", "加入适量水烧开，放入鱼骨煮10分钟", "捞出鱼骨和酸菜铺在碗底", "鱼片逐片放入汤中煮至变色", "捞出鱼片铺在碗中，浇上热汤", "另起锅烧热油，爆香干辣椒和花椒淋在鱼片上"],
      cookTime: "40分钟",
      difficulty: "较难",
      servings: 4,
      isPublic: true,
      collectCount: 20,
      favoriteCount: 15,
      createdAt: db.serverDate()
    },
    {
      title: "蛋炒饭",
      category: "主食",
      image: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400",
      desc: "粒粒分明，简单美味的快手主食。",
      ingredients: ["隔夜米饭1碗", "鸡蛋2个", "葱2根", "盐适量", "食用油适量"],
      steps: ["鸡蛋打散，葱切葱花", "锅中多放油烧热，倒入蛋液快速炒散", "加入米饭，用锅铲压散翻炒", "大火持续翻炒至米饭粒粒分明", "加盐调味，撒入葱花翻炒均匀出锅"],
      cookTime: "10分钟",
      difficulty: "简单",
      servings: 1,
      isPublic: true,
      collectCount: 16,
      favoriteCount: 11,
      createdAt: db.serverDate()
    },
    {
      title: "红烧茄子",
      category: "素菜",
      image: "https://images.unsplash.com/photo-1615485500704-8e990f9900f7?w=400",
      desc: "软糯入味，超级下饭。",
      ingredients: ["茄子2根", "蒜5瓣", "生抽2勺", "老抽半勺", "白糖1勺", "醋1勺", "淀粉适量", "葱适量"],
      steps: ["茄子切滚刀块，撒盐腌制10分钟挤出水分", "调碗汁：生抽、老抽、白糖、醋、淀粉、水拌匀", "锅中多放油，放入茄子煎至两面金黄盛出", "锅中留底油，爆香蒜末", "倒入碗汁烧开，放入茄子翻炒", "收汁后撒葱花出锅"],
      cookTime: "25分钟",
      difficulty: "简单",
      servings: 2,
      isPublic: true,
      collectCount: 14,
      favoriteCount: 9,
      createdAt: db.serverDate()
    },
    {
      title: "糖醋里脊",
      category: "家常菜",
      image: "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=400",
      desc: "外酥里嫩，酸甜可口的经典菜。",
      ingredients: ["猪里脊300g", "淀粉适量", "面粉适量", "鸡蛋1个", "番茄酱3勺", "白糖2勺", "醋2勺", "白芝麻适量"],
      steps: ["里脊切条，加盐、料酒腌制15分钟", "鸡蛋打散，加淀粉和面粉调成糊", "肉条裹糊，入6成热油锅炸至金黄捞出", "油温升高复炸一次至酥脆", "锅中留底油，加番茄酱、糖、醋、少许水烧开", "放入炸好的里脊快速翻炒，撒白芝麻出锅"],
      cookTime: "30分钟",
      difficulty: "中等",
      servings: 3,
      isPublic: true,
      collectCount: 22,
      favoriteCount: 16,
      createdAt: db.serverDate()
    },
    {
      title: "清蒸鲈鱼",
      category: "海鲜",
      image: "https://images.unsplash.com/photo-1534604973900-c43ab4c2e0ab?w=400",
      desc: "原汁原味，鲜嫩可口。",
      ingredients: ["鲈鱼1条", "葱3根", "姜1块", "蒸鱼豉油2勺", "料酒1勺", "食用油适量"],
      steps: ["鲈鱼处理干净，两面划刀", "鱼身抹料酒和盐，肚中塞葱姜腌10分钟", "盘中放筷子架起鱼，铺上葱姜", "水开后上锅大火蒸8分钟", "取出倒掉盘中蒸汁，铺上新葱丝", "淋上蒸鱼豉油，浇上热油激香"],
      cookTime: "20分钟",
      difficulty: "简单",
      servings: 2,
      isPublic: true,
      collectCount: 11,
      favoriteCount: 8,
      createdAt: db.serverDate()
    },
    {
      title: "土豆炖牛肉",
      category: "家常菜",
      image: "https://images.unsplash.com/photo-1588168333986-5078d3ae3976?w=400",
      desc: "软烂入味，暖胃暖心。",
      ingredients: ["牛腩500g", "土豆2个", "胡萝卜1根", "洋葱半个", "番茄酱2勺", "八角2个", "桂皮1小块", "姜3片", "料酒2勺", "盐适量"],
      steps: ["牛腩切块冷水下锅焯水，捞出洗净", "土豆胡萝卜切块，洋葱切块", "锅中热油，炒香洋葱、姜片", "放入牛腩翻炒，加料酒、番茄酱", "加入热水、八角、桂皮，大火烧开转小火炖1小时", "加入土豆胡萝卜继续炖20分钟", "加盐调味，大火收汁即可"],
      cookTime: "90分钟",
      difficulty: "中等",
      servings: 4,
      isPublic: true,
      collectCount: 19,
      favoriteCount: 13,
      createdAt: db.serverDate()
    },
    {
      title: "凉拌黄瓜",
      category: "凉菜",
      image: "https://images.unsplash.com/photo-1449300079323-02e209d9d3a6?w=400",
      desc: "清爽开胃，夏天必备。",
      ingredients: ["黄瓜2根", "蒜5瓣", "小米辣2个", "生抽2勺", "香醋1勺", "白糖半勺", "香油1勺", "盐适量"],
      steps: ["黄瓜洗净拍碎切段", "蒜切末，小米辣切圈", "碗中加生抽、香醋、白糖、香油、盐调汁", "将料汁倒在黄瓜上", "加入蒜末和小米辣拌匀", "冰箱冷藏10分钟更佳"],
      cookTime: "10分钟",
      difficulty: "简单",
      servings: 2,
      isPublic: true,
      collectCount: 13,
      favoriteCount: 9,
      createdAt: db.serverDate()
    },
    {
      title: "咖喱鸡饭",
      category: "主食",
      image: "https://images.unsplash.com/photo-1505253758473-96b7015fcd40?w=400",
      desc: "浓郁咖喱香，一锅搞定。",
      ingredients: ["鸡腿肉300g", "土豆1个", "胡萝卜1根", "洋葱半个", "咖喱块4块", "椰浆100ml", "米饭1碗"],
      steps: ["鸡腿肉切块，土豆胡萝卜切块，洋葱切丁", "锅中热油，炒香洋葱至透明", "放入鸡肉炒至变色", "加入土豆胡萝卜翻炒", "加入水没过食材，大火烧开转小火炖15分钟", "关火放入咖喱块搅至融化", "小火煮5分钟至浓稠，配米饭食用"],
      cookTime: "35分钟",
      difficulty: "简单",
      servings: 2,
      isPublic: true,
      collectCount: 17,
      favoriteCount: 12,
      createdAt: db.serverDate()
    }
  ]

  try {
    // 支持clear参数：先清空再导入
    if (event.clear === true) {
      let deleted = 0
      while (true) {
        const batch = await col.limit(100).get()
        if (batch.data.length === 0) break
        for (const doc of batch.data) {
          await col.doc(doc._id).remove()
        }
        deleted += batch.data.length
      }
    } else {
      const existing = await col.count()
      if (existing.total > 0) {
        return { success: false, message: `recipes集合已有${existing.total}条数据，请传参数 {"clear":true} 先清空再导入` }
      }
    }

    const results = []
    for (const recipe of recipes) {
      const res = await col.add({ data: recipe })
      results.push(res._id)
    }
    return { success: true, count: results.length, ids: results }
  } catch (err) {
    return { success: false, error: err.message }
  }
}
