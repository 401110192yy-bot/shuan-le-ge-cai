(function (global) {
  const ns = global ? (global.HotpotGame = global.HotpotGame || {}) : {};

  const DEFAULT_IDS = [
    "beefroll",
    "dumpling",
    "broccoli",
    "wonton",
    "beef",
    "sausage",
    "bokchoy",
    "eggplant",
    "ribs",
    "ham",
    "drumstick",
    "shrimp",
    "lotus",
    "shiitake",
    "fishball",
    "tofu",
    "corn",
    "kelp",
    "quail",
    "crabstick",
    "enoki",
    "tripe",
    "duckblood",
    "taro",
    "luncheon",
    "potato",
    "radish",
    "tofuskin",
    "squid",
    "mussel",
    "bamboo",
    "woodear",
    "ricecake",
    "vermicelli",
    "tomato",
    "oyster",
    "duckintestine",
    "beefball",
    "napa",
    "frieddough",
    "scallop",
    "shrimppaste",
    "beancurd",
    "chrysanthemum",
    "lambroll",
    "wintermelon",
    "pumpkin",
    "huanghou",
  ];

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function pickWeighted(entries) {
    let total = 0;
    for (let i = 0; i < entries.length; i++) total += entries[i].weight;
    let r = Math.random() * total;
    for (let i = 0; i < entries.length; i++) {
      r -= entries[i].weight;
      if (r <= 0) return entries[i].value;
    }
    return entries[entries.length - 1].value;
  }

  function getAllIds() {
    if (ns.INGREDIENTS && ns.INGREDIENTS.length) {
      return ns.INGREDIENTS.map((it) => it.id);
    }
    return DEFAULT_IDS;
  }

  function getDifficultyTier(levelNum) {
    const lvl = Math.max(1, Math.floor(levelNum || 1));
    if (lvl <= 20) {
      // 1-5 -> 1, 6-10 -> 2, 11-15 -> 3, 16-20 -> 4
      return Math.floor((lvl - 1) / 5) + 1;
    }
    // 21-30 -> 5, 31-40 -> 6, 41-50 -> 7, ...
    return 4 + Math.floor((lvl - 21) / 10) + 1;
  }

  function getDifficultyConfig(levelNum) {
    const lvl = Math.max(1, Math.floor(levelNum || 1));
    const tier = getDifficultyTier(lvl);
    const isTierUpLevel = lvl > 1 && tier > getDifficultyTier(lvl - 1);
    const offsetInTier = lvl <= 20 ? (lvl - 1) % 5 : (lvl - 21) % 10;

    let name;
    let tag;
    let colorKey;
    let poolSize;
    let orderCount;
    let waveSize;
    let maxChunk;
    let orderWeights;
    let plateWeights;

    if (tier === 1) {
      name = "清汤入门";
      tag = lvl === 1 ? "教学" : "清汤";
      colorKey = "t1";
      poolSize = lvl === 1 ? 3 : 6;
      orderCount = lvl === 1 ? 3 : 10 + Math.min(3, offsetInTier);
      waveSize = 4;
      maxChunk = 2;
      orderWeights = [
        { value: 2, weight: 35 },
        { value: 3, weight: 45 },
        { value: 4, weight: 20 },
      ];
      plateWeights = [
        { value: 1, weight: 14 },
        { value: 2, weight: 30 },
        { value: 3, weight: 34 },
        { value: 4, weight: 22 },
      ];
    } else if (tier === 2) {
      name = "微辣进阶";
      tag = "微辣";
      colorKey = "t2";
      poolSize = 11;
      orderCount = 14 + Math.min(3, offsetInTier);
      waveSize = 5;
      maxChunk = 2;
      orderWeights = [
        { value: 2, weight: 25 },
        { value: 3, weight: 40 },
        { value: 4, weight: 25 },
        { value: 5, weight: 10 },
      ];
      plateWeights = [
        { value: 1, weight: 12 },
        { value: 2, weight: 26 },
        { value: 3, weight: 32 },
        { value: 4, weight: 22 },
        { value: 5, weight: 8 },
      ];
    } else if (tier === 3) {
      name = "中辣挑战";
      tag = "中辣";
      colorKey = "t3";
      poolSize = 16;
      orderCount = 18 + Math.min(3, offsetInTier);
      waveSize = 6;
      maxChunk = 2;
      orderWeights = [
        { value: 2, weight: 18 },
        { value: 3, weight: 37 },
        { value: 4, weight: 30 },
        { value: 5, weight: 15 },
      ];
      plateWeights = [
        { value: 1, weight: 12 },
        { value: 2, weight: 26 },
        { value: 3, weight: 32 },
        { value: 4, weight: 22 },
        { value: 5, weight: 8 },
      ];
    } else if (tier === 4) {
      name = "特辣高手";
      tag = "特辣";
      colorKey = "t4";
      poolSize = 22;
      orderCount = 22 + Math.min(3, offsetInTier);
      waveSize = 7;
      maxChunk = 1;
      orderWeights = [
        { value: 2, weight: 12 },
        { value: 3, weight: 33 },
        { value: 4, weight: 35 },
        { value: 5, weight: 20 },
      ];
      plateWeights = [
        { value: 1, weight: 10 },
        { value: 2, weight: 22 },
        { value: 3, weight: 30 },
        { value: 4, weight: 26 },
        { value: 5, weight: 12 },
      ];
    } else if (tier === 5) {
      name = "爆辣大师";
      tag = "爆辣";
      colorKey = "t5";
      poolSize = 28;
      orderCount = 28 + Math.min(4, Math.floor(offsetInTier / 2));
      waveSize = 8;
      maxChunk = 1;
      orderWeights = [
        { value: 2, weight: 6 },
        { value: 3, weight: 30 },
        { value: 4, weight: 38 },
        { value: 5, weight: 20 },
        { value: 6, weight: 6 },
      ];
      plateWeights = [
        { value: 1, weight: 10 },
        { value: 2, weight: 22 },
        { value: 3, weight: 30 },
        { value: 4, weight: 26 },
        { value: 5, weight: 12 },
      ];
    } else if (tier === 6) {
      name = "魔鬼火锅";
      tag = "魔鬼";
      colorKey = "t6";
      poolSize = 34;
      orderCount = 34 + Math.min(4, Math.floor(offsetInTier / 2));
      waveSize = 9;
      maxChunk = 1;
      orderWeights = [
        { value: 3, weight: 26 },
        { value: 4, weight: 38 },
        { value: 5, weight: 26 },
        { value: 6, weight: 10 },
      ];
      plateWeights = [
        { value: 1, weight: 8 },
        { value: 2, weight: 18 },
        { value: 3, weight: 28 },
        { value: 4, weight: 30 },
        { value: 5, weight: 16 },
      ];
    } else if (tier === 7) {
      name = "厨神炼狱";
      tag = "炼狱";
      colorKey = "t7";
      poolSize = 40;
      orderCount = 40 + Math.min(4, Math.floor(offsetInTier / 2));
      waveSize = 10;
      maxChunk = 1;
      orderWeights = [
        { value: 3, weight: 20 },
        { value: 4, weight: 38 },
        { value: 5, weight: 28 },
        { value: 6, weight: 14 },
      ];
      plateWeights = [
        { value: 1, weight: 8 },
        { value: 2, weight: 18 },
        { value: 3, weight: 28 },
        { value: 4, weight: 30 },
        { value: 5, weight: 16 },
      ];
    } else if (tier === 8) {
      name = "无尽宗师";
      tag = "宗师1";
      colorKey = "t8";
      poolSize = 44;
      orderCount = 44 + Math.min(3, Math.floor(offsetInTier / 3));
      waveSize = 11;
      maxChunk = 1;
      orderWeights = [
        { value: 3, weight: 16 },
        { value: 4, weight: 36 },
        { value: 5, weight: 32 },
        { value: 6, weight: 16 },
      ];
      plateWeights = [
        { value: 1, weight: 8 },
        { value: 2, weight: 18 },
        { value: 3, weight: 28 },
        { value: 4, weight: 30 },
        { value: 5, weight: 16 },
      ];
    } else {
      const extra = tier - 7;
      name = "无尽宗师";
      tag = `宗师${extra}`;
      colorKey = "t8";
      poolSize = 48;
      const baseOrders = Math.min(54, 48 + (tier - 9) * 2);
      orderCount = Math.min(58, baseOrders + Math.min(3, Math.floor(offsetInTier / 3)));
      waveSize = Math.min(12, 10 + extra);
      maxChunk = 1;
      orderWeights = [
        { value: 3, weight: 16 },
        { value: 4, weight: 36 },
        { value: 5, weight: 32 },
        { value: 6, weight: 16 },
      ];
      plateWeights = [
        { value: 1, weight: 8 },
        { value: 2, weight: 18 },
        { value: 3, weight: 28 },
        { value: 4, weight: 30 },
        { value: 5, weight: 16 },
      ];
    }

    return {
      tier,
      name,
      tag,
      colorKey,
      poolSize,
      orderCount,
      waveSize,
      maxChunk,
      orderWeights,
      plateWeights,
      isTierUpLevel,
    };
  }

  /**
   * Lightly cluster-shuffle ingredients so some plates naturally hold 2 identical items
   * on easier tiers; on high tiers (maxChunk === 1), do a pure shuffle for maximum challenge.
   */
  function clusterShuffle(items, maxChunk = 2) {
    if (maxChunk <= 1) {
      return shuffleArray(items.slice());
    }
    const byType = new Map();
    items.forEach((t) => {
      if (!byType.has(t)) byType.set(t, []);
      byType.get(t).push(t);
    });
    const chunks = [];
    byType.forEach((arr) => {
      let i = 0;
      while (i < arr.length) {
        const size = Math.min(arr.length - i, randInt(1, maxChunk));
        chunks.push(arr.slice(i, i + size));
        i += size;
      }
    });
    shuffleArray(chunks);
    const result = [];
    chunks.forEach((c) => {
      c.forEach((item) => result.push(item));
    });
    return result;
  }

  function sliceIntoPlates(items, nextPlateIdRef, nextItemUidRef, plateWeights) {
    const weights = plateWeights || [
      { value: 1, weight: 15 },
      { value: 2, weight: 30 },
      { value: 3, weight: 35 },
      { value: 4, weight: 20 },
    ];
    const plates = [];
    let idx = 0;
    while (idx < items.length) {
      const remaining = items.length - idx;
      let count = pickWeighted(weights);
      if (count > remaining) count = remaining;
      const slice = items.slice(idx, idx + count);
      idx += count;
      const plateItems = slice.map((typeId) => ({
        uid: nextItemUidRef.value++,
        typeId,
      }));
      plates.push({
        id: nextPlateIdRef.value++,
        initialCount: plateItems.length,
        items: plateItems,
      });
    }
    return plates;
  }

  function assertConservation(orders, plates) {
    const demand = Object.create(null);
    const supply = Object.create(null);
    orders.forEach((o) => {
      demand[o.typeId] = (demand[o.typeId] || 0) + o.total;
    });
    plates.forEach((p) => {
      p.items.forEach((it) => {
        supply[it.typeId] = (supply[it.typeId] || 0) + 1;
      });
    });
    const keys = new Set([...Object.keys(demand), ...Object.keys(supply)]);
    for (const k of keys) {
      if ((demand[k] || 0) !== (supply[k] || 0)) {
        throw new Error(
          `Conservation violation for "${k}": demand=${demand[k] || 0}, supply=${supply[k] || 0}`
        );
      }
    }
    return { demand, supply };
  }

  function generateLevel(levelNum) {
    const lvl = Math.max(1, Math.floor(levelNum || 1));
    const allIds = getAllIds();
    const diffCfg = getDifficultyConfig(lvl);
    const nextOrderId = { value: 1 };
    const nextPlateId = { value: 1 };
    const nextItemUid = { value: 1 };

    let orders = [];
    let plates = [];
    let isTutorial = false;

    if (lvl === 1) {
      // 第一关新手引导：3 种手绘 PNG 招牌食材，各随机 2~3 个，每盘一种，清晰直观
      isTutorial = true;
      const tutorialTypes = ["beefroll", "dumpling", "broccoli"];
      const counts = tutorialTypes.map(() => randInt(2, 3));
      orders = tutorialTypes.map((typeId, i) => ({
        id: nextOrderId.value++,
        typeId,
        total: counts[i],
        filled: 0,
        inFlight: 0,
      }));
      plates = tutorialTypes.map((typeId, i) => {
        const items = [];
        for (let k = 0; k < counts[i]; k++) {
          items.push({ uid: nextItemUid.value++, typeId });
        }
        return {
          id: nextPlateId.value++,
          initialCount: items.length,
          items,
        };
      });
    } else {
      const poolSize = Math.min(allIds.length, diffCfg.poolSize);
      const pool = allIds.slice(0, poolSize);
      const orderCount = diffCfg.orderCount;

      // 保证本关食材池内的每种菜至少出现 1 次（高阶关卡真正覆盖全部菜品，显著提升难度）
      const guaranteed = shuffleArray(pool.slice()).slice(0, Math.min(pool.length, orderCount));
      const orderTypes = guaranteed.slice();
      while (orderTypes.length < orderCount) {
        orderTypes.push(pool[randInt(0, pool.length - 1)]);
      }
      shuffleArray(orderTypes);
      // 尽量打散相邻重复订单，并保证开局前 2 口锅不重复
      for (let i = 1; i < orderTypes.length; i++) {
        if (orderTypes[i] === orderTypes[i - 1]) {
          for (let j = i + 1; j < orderTypes.length; j++) {
            if (orderTypes[j] !== orderTypes[i - 1]) {
              const tmp = orderTypes[i];
              orderTypes[i] = orderTypes[j];
              orderTypes[j] = tmp;
              break;
            }
          }
        }
      }
      if (orderTypes.length >= 2 && orderTypes[0] === orderTypes[1]) {
        for (let j = 2; j < orderTypes.length; j++) {
          if (orderTypes[j] !== orderTypes[0]) {
            const tmp = orderTypes[1];
            orderTypes[1] = orderTypes[j];
            orderTypes[j] = tmp;
            break;
          }
        }
      }
      for (let i = 0; i < orderTypes.length; i++) {
        const total = pickWeighted(diffCfg.orderWeights);
        orders.push({
          id: nextOrderId.value++,
          typeId: orderTypes[i],
          total,
          filled: 0,
          inFlight: 0,
        });
      }

      // 将订单分成滚动波次，波次随难度阶梯增大（更多种类同时混在盘子里，策略性更强）
      const waveSize = diffCfg.waveSize;
      for (let wStart = 0; wStart < orders.length; wStart += waveSize) {
        const waveOrders = orders.slice(wStart, wStart + waveSize);
        const waveItems = [];
        waveOrders.forEach((o) => {
          for (let k = 0; k < o.total; k++) waveItems.push(o.typeId);
        });
        const mixed = clusterShuffle(waveItems, diffCfg.maxChunk);
        const wavePlates = sliceIntoPlates(mixed, nextPlateId, nextItemUid, diffCfg.plateWeights);
        shuffleArray(wavePlates);
        wavePlates.forEach((p) => plates.push(p));
      }
    }

    assertConservation(orders, plates);

    const totalIngredients = orders.reduce((sum, o) => sum + o.total, 0);
    // 过关解锁展示食材
    const unlockRewardId = lvl === 1 ? "wonton" : allIds[(lvl + 3) % allIds.length];

    return {
      levelNum: lvl,
      orders,
      plates,
      totalIngredients,
      unlockRewardId,
      isTutorial,
      difficulty: {
        tier: diffCfg.tier,
        name: diffCfg.name,
        tag: diffCfg.tag,
        colorKey: diffCfg.colorKey,
        poolSize: Math.min(allIds.length, diffCfg.poolSize),
        orderCount: orders.length,
        waveSize: diffCfg.waveSize,
        isTierUpLevel: diffCfg.isTierUpLevel,
      },
    };
  }

  ns.getDifficultyTier = getDifficultyTier;
  ns.getDifficultyConfig = getDifficultyConfig;
  ns.generateLevel = generateLevel;
  ns.assertConservation = assertConservation;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { getDifficultyTier, getDifficultyConfig, generateLevel, assertConservation };
  }
})(typeof window !== "undefined" ? window : null);
