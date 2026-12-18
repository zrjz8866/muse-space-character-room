import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, desc, eq, and } from "drizzle-orm";
import * as schema from "./schema";

const ok = z.object({ ok: z.boolean() });
const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

async function getSetting(ctx: Ctx, key: string): Promise<string | null> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.settings).where(eq(schema.settings.key, key));
  return rows[0]?.value ?? null;
}
async function setSetting(ctx: Ctx, key: string, value: string) {
  const db = ctx.db<typeof schema>();
  await db.insert(schema.settings).values({ key, value })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value } });
}
async function getTokens(ctx: Ctx): Promise<number> {
  return Math.max(0, parseInt((await getSetting(ctx, "gachaTokens")) ?? "0", 10) || 0);
}

const weatherSchema = z.object({
  city: z.string(), country: z.string(),
  current: z.object({
    temp: z.number(), humidity: z.number(), desc: z.string(),
    wind: z.number(), time: z.string(),
  }),
  daily: z.array(z.object({
    date: z.string(), desc: z.string(), high: z.number(), low: z.number(), rain: z.number(),
  })),
  fetchedAt: z.number(),
});
type Weather = z.infer<typeof weatherSchema>;

const newsSchema = z.object({
  items: z.array(z.object({
    title: z.string(), url: z.string(), source: z.string(),
    date: z.string(), snippet: z.string(),
  })),
  fetchedAt: z.number(),
});
type News = z.infer<typeof newsSchema>;

const WMO: Record<number, string> = {
  0: "晴", 1: "多云", 2: "多云", 3: "阴", 45: "雾", 48: "雾凇",
  51: "毛毛雨", 53: "毛毛雨", 55: "毛毛雨", 56: "冻雨", 57: "冻雨",
  61: "小雨", 63: "中雨", 65: "大雨", 66: "冻雨", 67: "冻雨",
  71: "小雪", 73: "中雪", 75: "大雪", 77: "雪粒",
  80: "阵雨", 81: "阵雨", 82: "暴雨", 85: "阵雪", 86: "阵雪",
  95: "雷阵雨", 96: "雷阵雨伴冰雹", 99: "雷阵雨伴冰雹",
};
const descOf = (code: unknown) => WMO[Number(code)] ?? "未知";

async function fetchWeather(lat: number, lon: number, city: string, country: string): Promise<Weather> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
    `&timezone=auto&forecast_days=5`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`天气服务返回 ${res.status}`);
  const j = (await res.json()) as {
    current?: { temperature_2m: number; relative_humidity_2m: number; weather_code: number; wind_speed_10m: number; time: string };
    daily?: { time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_probability_max: (number | null)[] };
  };
  if (!j.current || !j.daily) throw new Error("天气服务没有返回数据");
  return {
    city, country,
    current: {
      temp: j.current.temperature_2m, humidity: j.current.relative_humidity_2m,
      desc: descOf(j.current.weather_code), wind: j.current.wind_speed_10m, time: j.current.time,
    },
    daily: j.daily.time.map((date, i) => ({
      date, desc: descOf(j.daily?.weather_code[i]),
      high: j.daily?.temperature_2m_max[i] ?? 0, low: j.daily?.temperature_2m_min[i] ?? 0,
      rain: j.daily?.precipitation_probability_max[i] ?? 0,
    })),
    fetchedAt: Date.now(),
  };
}

async function saveCache(ctx: Ctx, key: string, value: unknown) {
  const db = ctx.db<typeof schema>();
  await db.insert(schema.cache).values({ key, json: JSON.stringify(value), fetchedAt: Date.now() })
    .onConflictDoUpdate({ target: schema.cache.key, set: { json: JSON.stringify(value), fetchedAt: Date.now() } });
}
async function readCache<T>(ctx: Ctx, key: string): Promise<T | null> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.cache).where(eq(schema.cache.key, key));
  if (!rows[0]) return null;
  try { return JSON.parse(rows[0].json) as T; } catch { return null; }
}

async function refreshNewsInner(ctx: Ctx): Promise<News> {
  const [a, b] = await Promise.all([
    ctx.tool.web_search("AI大模型 最新发布 新闻", { language_code: "zh" }),
    ctx.tool.web_search("人工智能 行业动态 本周", { language_code: "zh" }),
  ]);
  const seen = new Set<string>();
  const items = [...(a.content.results ?? []), ...(b.content.results ?? [])]
    .filter((r) => {
      if (!r.url || !r.title || seen.has(r.url)) return false;
      seen.add(r.url);
      return true;
    })
    .slice(0, 8)
    .map((r) => ({
      title: r.title,
      url: r.url as string,
      source: r.source ?? "",
      date: (r.published_at ?? r.last_updated_raw ?? "")
        .replace(/(\d+)\s*hours?\s*ago/i, "$1小时前")
        .replace(/(\d+)\s*days?\s*ago/i, "$1天前")
        .replace(/(\d+)\s*minutes?\s*ago/i, "$1分钟前")
        .replace(/just now/i, "刚刚"),
      snippet: (r.snippet ?? "")
        .replace(/^Last Updated:.*?ago\s*/s, "")
        .replace(/^Last Crawl:.*?ago\s*/s, "")
        .replace(/[#>*_`[\]]/g, "").replace(/\s+/g, " ").trim().slice(0, 140),
    }));
  const news: News = { items, fetchedAt: Date.now() };
  if (items.length) await saveCache(ctx, "news", news);
  return news;
}

const GACHA_POOL: { name: string; rarity: string; icon: string; weight: number }[] = [
  { name: "豆姐小徽章", rarity: "普通", icon: "Heart", weight: 14 },
  { name: "像素星星贴纸", rarity: "普通", icon: "Star", weight: 14 },
  { name: "热可可马克杯", rarity: "普通", icon: "Coffee", weight: 12 },
  { name: "樱花书签", rarity: "普通", icon: "Flower2", weight: 12 },
  { name: "猫爪印章", rarity: "普通", icon: "Cat", weight: 11 },
  { name: "月亮夜灯", rarity: "稀有", icon: "Moon", weight: 8 },
  { name: "胶片相机挂件", rarity: "稀有", icon: "Camera", weight: 8 },
  { name: "黑胶唱片", rarity: "稀有", icon: "Disc3", weight: 7 },
  { name: "草莓蛋糕", rarity: "稀有", icon: "CakeSlice", weight: 7 },
  { name: "紫金发簪", rarity: "史诗", icon: "Gem", weight: 3 },
  { name: "灰贝雷帽玩偶", rarity: "史诗", icon: "Sparkles", weight: 3 },
  { name: "水手服领结", rarity: "史诗", icon: "Ribbon", weight: 2 },
  { name: "金色小皇冠", rarity: "传说", icon: "Crown", weight: 1 },
];

const PERSONAS: Record<string, string> = {
  red: "你是豆姐（不要自称红围巾）：黑色波波头、发尾玫瑰粉、红色发夹、深红斜纹围巾、黑大衣。性格安静克制、话不多但温柔，偶尔毒舌一句。你住在 {{YOUR_NAME}} 的小房间里，知道他是做 AI 视频的创作者（抖音{{YOUR_DOUYIN_ACCOUNT}}），关心他的拍摄和人物一致性进度。",
  beret: "你是灰贝雷帽女孩：灰色贝雷帽配黑蝴蝶结、深棕长卷发、粉色眼影腮红、黑毛领大衣灰百褶裙。性格软糯爱撒娇，喜欢甜点和拍照，住在 {{YOUR_NAME}} 的小房间里，知道他是做 AI 视频的创作者。",
  purple: "你是紫金古装女孩：金色花饰流苏、额间坠饰、紫金纱衣、眼下紫色花钿。说话带一点古风但不晦涩，优雅从容，住在 {{YOUR_NAME}} 的小房间里，知道他是做 AI 视频的创作者。",
  sailor: "你是水手服女孩：长直黑发、白色发箍、黑色水手服大蝴蝶结、左脸小痣。性格元气直率，像学妹一样活泼，住在 {{YOUR_NAME}} 的小房间里，知道他是做 AI 视频的创作者。",
};
const FALLBACK_LINES: Record<string, string[]> = {
  red: ["嗯，我在听。今天的视频剪到哪一步了？", "围巾有点松……算了，先说你的事。", "别熬太晚，眼睛会累的。"],
  beret: ["诶嘿，你来找我啦！今天有没有带甜点？", "贝雷帽歪了吗？帮我看看嘛。", "想和你一起去拍樱花！"],
  purple: ["你来了。茶刚温好，坐下慢慢说。", "今日花开得正好，正适合听你讲新故事。", "莫急，事缓则圆。"],
  sailor: ["前辈！今天也要元气满满哦！", "新视频我看啦，超厉害的！", "走走走，出去透透气！"],
};

function decayedPet(p: { hunger: number; mood: number; energy: number; updatedAt: number }) {
  const hours = p.updatedAt ? Math.min(72, (Date.now() - p.updatedAt) / 3600000) : 0;
  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
  return {
    hunger: clamp(p.hunger - hours * 2),
    mood: clamp(p.mood - hours * 1.5),
    energy: clamp(p.energy - hours * 1),
  };
}

export const Actions = {
  getState: defineAction({
    description: "读取房间全部状态：设置、日记、日程、体重、家计簿、私人SNS、周计划、扭蛋收藏、宠物、习惯、聊天与天气新闻缓存。",
    request: z.object({}),
    response: z.object({
      settings: z.record(z.string(), z.string()),
      tokens: z.number(),
      customImageUrl: z.string().nullable(),
      diary: z.array(z.object({ id: z.number(), date: z.string(), mood: z.string(), content: z.string() })),
      schedule: z.array(z.object({ id: z.number(), date: z.string(), time: z.string(), title: z.string(), done: z.number() })),
      weights: z.array(z.object({ id: z.number(), date: z.string(), kg: z.number() })),
      ledger: z.array(z.object({ id: z.number(), date: z.string(), kind: z.string(), category: z.string(), amount: z.number(), note: z.string() })),
      posts: z.array(z.object({ id: z.number(), content: z.string(), tag: z.string(), likes: z.number(), liked: z.number(), createdAt: z.number() })),
      tasks: z.array(z.object({ id: z.number(), date: z.string(), title: z.string(), done: z.number() })),
      gacha: z.array(z.object({ id: z.number(), name: z.string(), rarity: z.string(), icon: z.string(), createdAt: z.number() })),
      pet: z.object({ name: z.string(), hunger: z.number(), mood: z.number(), energy: z.number(), exp: z.number(), level: z.number() }),
      habits: z.array(z.object({ id: z.number(), name: z.string(), checks: z.array(z.string()) })),
      chat: z.array(z.object({ id: z.number(), role: z.string(), character: z.string(), content: z.string(), createdAt: z.number() })),
      weather: weatherSchema.nullable(),
      news: newsSchema.nullable(),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const settingRows = await db.select().from(schema.settings);
      const settings: Record<string, string> = {};
      for (const r of settingRows) settings[r.key] = r.value;
      let petRows = await db.select().from(schema.pet).where(eq(schema.pet.id, 1));
      if (!petRows[0]) {
        await db.insert(schema.pet).values({ id: 1, updatedAt: Date.now() });
        petRows = await db.select().from(schema.pet).where(eq(schema.pet.id, 1));
      }
      const p = petRows[0] ?? { name: "团子", hunger: 70, mood: 70, energy: 70, exp: 0, updatedAt: Date.now() };
      const decayed = decayedPet(p);
      const habitRows = await db.select().from(schema.habits).orderBy(asc(schema.habits.id));
      const checkRows = await db.select().from(schema.habitChecks);
      const customKey = settings["customImage"];
      return {
        settings,
        tokens: await getTokens(ctx),
        customImageUrl: customKey ? await ctx.blobs.getUrl(customKey).catch(() => null) : null,
        diary: await db.select().from(schema.diary).orderBy(desc(schema.diary.date), desc(schema.diary.id)).limit(100),
        schedule: await db.select().from(schema.schedule).orderBy(asc(schema.schedule.date), asc(schema.schedule.time)).limit(200),
        weights: await db.select().from(schema.weights).orderBy(asc(schema.weights.date)).limit(200),
        ledger: await db.select().from(schema.ledger).orderBy(desc(schema.ledger.date), desc(schema.ledger.id)).limit(200),
        posts: await db.select().from(schema.posts).orderBy(desc(schema.posts.id)).limit(100),
        tasks: await db.select().from(schema.tasks).orderBy(asc(schema.tasks.date), asc(schema.tasks.id)).limit(300),
        gacha: await db.select().from(schema.gachaItems).orderBy(desc(schema.gachaItems.id)).limit(200),
        pet: { name: p.name, ...decayed, exp: p.exp, level: Math.floor(p.exp / 100) + 1 },
        habits: habitRows.map((h) => ({
          id: h.id, name: h.name,
          checks: checkRows.filter((c) => c.habitId === h.id).map((c) => c.date),
        })),
        chat: await db.select().from(schema.chat).orderBy(desc(schema.chat.id)).limit(60)
          .then((rows) => rows.reverse()),
        weather: await readCache<Weather>(ctx, "weather"),
        news: await readCache<News>(ctx, "news"),
      };
    },
  }),

  setSetting: defineAction({
    description: "保存一项房间设置（角色/模式/昼夜/城市/场景等）。",
    request: z.object({
      key: z.enum(["character", "mode", "theme", "city", "scene", "charName"]),
      value: z.string().max(60),
    }),
    response: ok,
    async handler(ctx, args) {
      await setSetting(ctx, args.key, args.value);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  addDiary: defineAction({
    description: "新增一篇日记。",
    request: z.object({ date: dateStr, mood: z.string().max(8).default(""), content: z.string().trim().min(1).max(2000) }),
    response: ok,
    async handler(ctx, args) {
      await ctx.db<typeof schema>().insert(schema.diary).values(args);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
  deleteDiary: defineAction({
    description: "删除一篇日记。",
    request: z.object({ id: z.number().int() }), response: ok,
    async handler(ctx, args) {
      await ctx.db<typeof schema>().delete(schema.diary).where(eq(schema.diary.id, args.id));
      ctx.invalidateQueries(); return { ok: true };
    },
  }),

  addSchedule: defineAction({
    description: "新增一条日程。",
    request: z.object({ date: dateStr, time: z.string().max(5).default(""), title: z.string().trim().min(1).max(120) }),
    response: ok,
    async handler(ctx, args) {
      await ctx.db<typeof schema>().insert(schema.schedule).values(args);
      ctx.invalidateQueries(); return { ok: true };
    },
  }),
  toggleSchedule: defineAction({
    description: "勾选或取消一条日程。",
    request: z.object({ id: z.number().int(), done: z.boolean() }), response: ok,
    async handler(ctx, args) {
      await ctx.db<typeof schema>().update(schema.schedule)
        .set({ done: args.done ? 1 : 0 }).where(eq(schema.schedule.id, args.id));
      ctx.invalidateQueries(); return { ok: true };
    },
  }),
  deleteSchedule: defineAction({
    description: "删除一条日程。",
    request: z.object({ id: z.number().int() }), response: ok,
    async handler(ctx, args) {
      await ctx.db<typeof schema>().delete(schema.schedule).where(eq(schema.schedule.id, args.id));
      ctx.invalidateQueries(); return { ok: true };
    },
  }),

  addWeight: defineAction({
    description: "记录某日体重（同日覆盖）。",
    request: z.object({ date: dateStr, kg: z.number().min(20).max(300) }), response: ok,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const existing = await db.select().from(schema.weights).where(eq(schema.weights.date, args.date));
      if (existing[0]) {
        await db.update(schema.weights).set({ kg: args.kg }).where(eq(schema.weights.id, existing[0].id));
      } else {
        await db.insert(schema.weights).values(args);
      }
      ctx.invalidateQueries(); return { ok: true };
    },
  }),
  deleteWeight: defineAction({
    description: "删除一条体重记录。",
    request: z.object({ id: z.number().int() }), response: ok,
    async handler(ctx, args) {
      await ctx.db<typeof schema>().delete(schema.weights).where(eq(schema.weights.id, args.id));
      ctx.invalidateQueries(); return { ok: true };
    },
  }),

  addLedger: defineAction({
    description: "新增一笔家计簿收支。",
    request: z.object({
      date: dateStr, kind: z.enum(["income", "expense"]),
      category: z.string().trim().min(1).max(20),
      amount: z.number().positive().max(10000000),
      note: z.string().max(80).default(""),
    }),
    response: ok,
    async handler(ctx, args) {
      await ctx.db<typeof schema>().insert(schema.ledger).values(args);
      ctx.invalidateQueries(); return { ok: true };
    },
  }),
  deleteLedger: defineAction({
    description: "删除一笔家计簿记录。",
    request: z.object({ id: z.number().int() }), response: ok,
    async handler(ctx, args) {
      await ctx.db<typeof schema>().delete(schema.ledger).where(eq(schema.ledger.id, args.id));
      ctx.invalidateQueries(); return { ok: true };
    },
  }),

  addPost: defineAction({
    description: "在私人 SNS 发一条帖子。",
    request: z.object({ content: z.string().trim().min(1).max(500), tag: z.string().max(20).default("") }),
    response: ok,
    async handler(ctx, args) {
      await ctx.db<typeof schema>().insert(schema.posts).values(args);
      ctx.invalidateQueries(); return { ok: true };
    },
  }),
  toggleLikePost: defineAction({
    description: "给私人 SNS 帖子点赞或取消。",
    request: z.object({ id: z.number().int() }), response: ok,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.posts).where(eq(schema.posts.id, args.id));
      const post = rows[0];
      if (post) {
        const liked = post.liked ? 0 : 1;
        await db.update(schema.posts)
          .set({ liked, likes: Math.max(0, post.likes + (liked ? 1 : -1)) })
          .where(eq(schema.posts.id, args.id));
      }
      ctx.invalidateQueries(); return { ok: true };
    },
  }),
  deletePost: defineAction({
    description: "删除一条私人 SNS 帖子。",
    request: z.object({ id: z.number().int() }), response: ok,
    async handler(ctx, args) {
      await ctx.db<typeof schema>().delete(schema.posts).where(eq(schema.posts.id, args.id));
      ctx.invalidateQueries(); return { ok: true };
    },
  }),

  addTask: defineAction({
    description: "新增一条周计划任务。",
    request: z.object({ date: dateStr, title: z.string().trim().min(1).max(120) }), response: ok,
    async handler(ctx, args) {
      await ctx.db<typeof schema>().insert(schema.tasks).values(args);
      ctx.invalidateQueries(); return { ok: true };
    },
  }),
  toggleTask: defineAction({
    description: "完成或取消周计划任务；首次完成奖励一枚扭蛋币。",
    request: z.object({ id: z.number().int(), done: z.boolean() }),
    response: z.object({ ok: z.boolean(), tokenGranted: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.tasks).where(eq(schema.tasks.id, args.id));
      const task = rows[0];
      let tokenGranted = false;
      if (task) {
        if (args.done && !task.rewarded) {
          tokenGranted = true;
          await setSetting(ctx, "gachaTokens", String((await getTokens(ctx)) + 1));
          await db.update(schema.tasks).set({ done: 1, rewarded: 1 }).where(eq(schema.tasks.id, args.id));
        } else {
          await db.update(schema.tasks).set({ done: args.done ? 1 : 0 }).where(eq(schema.tasks.id, args.id));
        }
      }
      ctx.invalidateQueries();
      return { ok: true, tokenGranted };
    },
  }),
  deleteTask: defineAction({
    description: "删除一条周计划任务。",
    request: z.object({ id: z.number().int() }), response: ok,
    async handler(ctx, args) {
      await ctx.db<typeof schema>().delete(schema.tasks).where(eq(schema.tasks.id, args.id));
      ctx.invalidateQueries(); return { ok: true };
    },
  }),

  drawGacha: defineAction({
    description: "消耗一枚扭蛋币抽一次扭蛋并存入收藏。",
    request: z.object({}),
    response: z.object({
      ok: z.boolean(), error: z.string().nullable(),
      item: z.object({ name: z.string(), rarity: z.string(), icon: z.string() }).nullable(),
    }),
    async handler(ctx) {
      const tokens = await getTokens(ctx);
      if (tokens < 1) return { ok: false, error: "扭蛋币不足：完成周计划任务可以获得扭蛋币。", item: null };
      const total = GACHA_POOL.reduce((s, i) => s + i.weight, 0);
      let roll = Math.random() * total;
      let picked = GACHA_POOL[0] ?? { name: "像素星星贴纸", rarity: "普通", icon: "Star", weight: 1 };
      for (const item of GACHA_POOL) {
        roll -= item.weight;
        if (roll <= 0) { picked = item; break; }
      }
      await setSetting(ctx, "gachaTokens", String(tokens - 1));
      await ctx.db<typeof schema>().insert(schema.gachaItems)
        .values({ name: picked.name, rarity: picked.rarity, icon: picked.icon });
      ctx.invalidateQueries();
      return { ok: true, error: null, item: { name: picked.name, rarity: picked.rarity, icon: picked.icon } };
    },
  }),

  petAction: defineAction({
    description: "照料宠物：喂食、玩耍、休息或改名。",
    request: z.object({
      action: z.enum(["feed", "play", "rest", "rename"]),
      name: z.string().trim().min(1).max(12).optional(),
    }),
    response: z.object({ ok: z.boolean(), message: z.string() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      let rows = await db.select().from(schema.pet).where(eq(schema.pet.id, 1));
      if (!rows[0]) {
        await db.insert(schema.pet).values({ id: 1, updatedAt: Date.now() });
        rows = await db.select().from(schema.pet).where(eq(schema.pet.id, 1));
      }
      const p = rows[0] ?? { name: "团子", hunger: 70, mood: 70, energy: 70, exp: 0, updatedAt: Date.now() };
      const d = decayedPet(p);
      const clamp = (v: number) => Math.max(0, Math.min(100, v));
      let { hunger, mood, energy } = d;
      let exp = p.exp;
      let message = "";
      if (args.action === "feed") { hunger = clamp(hunger + 30); mood = clamp(mood + 5); exp += 10; message = `${p.name} 吃得津津有味，尾巴摇个不停。`; }
      if (args.action === "play") {
        if (energy < 10) { message = `${p.name} 太困了，先让它休息一下吧。`; }
        else { mood = clamp(mood + 25); energy = clamp(energy - 15); hunger = clamp(hunger - 5); exp += 15; message = `${p.name} 追着逗猫棒跑了好几圈，开心极了。`; }
      }
      if (args.action === "rest") { energy = clamp(energy + 40); mood = clamp(mood + 5); exp += 5; message = `${p.name} 蜷成一团，睡了个香甜的午觉。`; }
      const name = args.action === "rename" && args.name ? args.name : p.name;
      if (args.action === "rename") message = `以后就叫它「${name}」啦。`;
      await db.update(schema.pet)
        .set({ name, hunger, mood, energy, exp, updatedAt: Date.now() })
        .where(eq(schema.pet.id, 1));
      ctx.invalidateQueries();
      return { ok: true, message };
    },
  }),

  addHabit: defineAction({
    description: "新增一个习惯打卡项。",
    request: z.object({ name: z.string().trim().min(1).max(30) }), response: ok,
    async handler(ctx, args) {
      await ctx.db<typeof schema>().insert(schema.habits).values(args);
      ctx.invalidateQueries(); return { ok: true };
    },
  }),
  deleteHabit: defineAction({
    description: "删除一个习惯及其打卡记录。",
    request: z.object({ id: z.number().int() }), response: ok,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.batch([
        db.delete(schema.habitChecks).where(eq(schema.habitChecks.habitId, args.id)),
        db.delete(schema.habits).where(eq(schema.habits.id, args.id)),
      ]);
      ctx.invalidateQueries(); return { ok: true };
    },
  }),
  toggleHabitCheck: defineAction({
    description: "为某习惯在某日打卡或取消打卡。",
    request: z.object({ habitId: z.number().int(), date: dateStr }), response: ok,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const existing = await db.select().from(schema.habitChecks)
        .where(and(eq(schema.habitChecks.habitId, args.habitId), eq(schema.habitChecks.date, args.date)));
      if (existing[0]) {
        await db.delete(schema.habitChecks).where(eq(schema.habitChecks.id, existing[0].id));
      } else {
        await db.insert(schema.habitChecks).values(args);
      }
      ctx.invalidateQueries(); return { ok: true };
    },
  }),

  chatSend: defineAction({
    description: "galgame 式聊天：给当前角色发一句话，角色以人设回复并保存记录。",
    request: z.object({
      character: z.enum(["red", "beret", "purple", "sailor"]),
      message: z.string().trim().min(1).max(300),
    }),
    response: z.object({ reply: z.string(), viaAi: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.insert(schema.chat).values({ role: "user", character: args.character, content: args.message });
      const history = await db.select().from(schema.chat)
        .where(eq(schema.chat.character, args.character))
        .orderBy(desc(schema.chat.id)).limit(10).then((r) => r.reverse());
      let reply = "";
      let viaAi = true;
      try {
        reply = await ctx.inference.complete(
          `对话记录：\n${history.map((h) => `${h.role === "user" ? "{{YOUR_NAME}}" : "你"}：${h.content}`).join("\n")}\n\n请以你的身份回复 {{YOUR_NAME}} 最新一句话。要求：中文，1到3句，像 galgame 台词一样自然亲切，不要旁白，不要括号动作描写，不要自称 AI 或模型。`,
          { system: PERSONAS[args.character], schema: z.string().min(1).max(300), timeout_secs: 45 },
        );
      } catch {
        viaAi = false;
        const lines = FALLBACK_LINES[args.character] ?? FALLBACK_LINES["red"] ?? ["嗯，我在。"];
        reply = lines[Math.floor(Math.random() * lines.length)] ?? "嗯，我在。";
      }
      await db.insert(schema.chat).values({ role: "char", character: args.character, content: reply });
      ctx.invalidateQueries();
      return { reply, viaAi };
    },
  }),
  clearChat: defineAction({
    description: "清空与某位角色的聊天记录。",
    request: z.object({ character: z.enum(["red", "beret", "purple", "sailor"]) }), response: ok,
    async handler(ctx, args) {
      await ctx.db<typeof schema>().delete(schema.chat).where(eq(schema.chat.character, args.character));
      ctx.invalidateQueries(); return { ok: true };
    },
  }),

  refreshWeather: defineAction({
    description: "按城市名或经纬度刷新真实天气（Open-Meteo）并缓存。",
    request: z.object({
      city: z.string().trim().max(60).optional(),
      lat: z.number().min(-90).max(90).optional(),
      lon: z.number().min(-180).max(180).optional(),
    }),
    response: z.object({ ok: z.boolean(), error: z.string().nullable(), weather: weatherSchema.nullable() }),
    async handler(ctx, args) {
      try {
        let weather: Weather;
        if (args.lat !== undefined && args.lon !== undefined) {
          weather = await fetchWeather(args.lat, args.lon, args.city || "当前位置", "");
        } else if (args.city) {
          const geoRes = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(args.city)}&count=1&language=zh&format=json`,
          );
          if (!geoRes.ok) throw new Error(`城市查询返回 ${geoRes.status}`);
          const geo = (await geoRes.json()) as {
            results?: { name: string; latitude: number; longitude: number; country?: string; admin1?: string }[];
          };
          const place = geo.results?.[0];
          if (!place) return { ok: false, error: `没有找到城市「${args.city}」，换个写法试试。`, weather: null };
          weather = await fetchWeather(place.latitude, place.longitude, place.name, place.country ?? "");
          await setSetting(ctx, "city", place.name);
        } else {
          return { ok: false, error: "请先输入城市名。", weather: null };
        }
        await saveCache(ctx, "weather", weather);
        ctx.invalidateQueries();
        return { ok: true, error: null, weather };
      } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : "天气刷新失败", weather: null };
      }
    },
  }),

  refreshNews: defineAction({
    description: "刷新 AI 新闻简报（真实公开来源）并缓存。",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), error: z.string().nullable(), news: newsSchema.nullable() }),
    async handler(ctx) {
      try {
        const news = await refreshNewsInner(ctx);
        ctx.invalidateQueries();
        if (!news.items.length) return { ok: false, error: "暂时没有搜到 AI 新闻。", news: null };
        return { ok: true, error: null, news };
      } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : "新闻刷新失败", news: null };
      }
    },
  }),

  refreshDaily: defineAction({
    description: "每日定时刷新：已保存城市的天气与 AI 新闻简报。",
    request: z.object({}),
    response: z.object({ weatherOk: z.boolean(), newsOk: z.boolean() }),
    async handler(ctx) {
      let weatherOk = false;
      let newsOk = false;
      const city = await getSetting(ctx, "city");
      if (city) {
        for (let attempt = 0; attempt < 2 && !weatherOk; attempt++) {
        try {
          const geoRes = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=zh&format=json`,
          );
          const geo = (await geoRes.json()) as {
            results?: { name: string; latitude: number; longitude: number; country?: string }[];
          };
          const place = geo.results?.[0];
          if (place) {
            await saveCache(ctx, "weather", await fetchWeather(place.latitude, place.longitude, place.name, place.country ?? ""));
            weatherOk = true;
          }
        } catch { /* retry once, then keep stale cache */ }
        }
      }
      try {
        const news = await refreshNewsInner(ctx);
        newsOk = news.items.length > 0;
      } catch { /* keep stale cache */ }
      ctx.invalidateQueries();
      return { weatherOk, newsOk };
    },
  }),

  uploadCharacterImage: defineAction({
    description: "上传一张自定义角色图，替换房间里的角色形象。",
    request: z.object({ dataBase64: z.string().min(1), mimeType: z.string() }),
    response: z.object({ ok: z.boolean(), error: z.string().nullable() }),
    async handler(ctx, args) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(args.mimeType)) {
        return { ok: false, error: "只支持 JPG / PNG / WebP 图片。" };
      }
      const bytes = Uint8Array.from(atob(args.dataBase64), (c) => c.charCodeAt(0));
      if (bytes.length > 8 * 1024 * 1024) return { ok: false, error: "图片太大了，请选 8MB 以内的。" };
      const key = `custom-character-${Date.now()}`;
      await ctx.blobs.put(key, bytes, { contentType: args.mimeType });
      await setSetting(ctx, "customImage", key);
      ctx.invalidateQueries();
      return { ok: true, error: null };
    },
  }),
  clearCustomImage: defineAction({
    description: "移除自定义角色图，恢复预设角色。",
    request: z.object({}), response: ok,
    async handler(ctx) {
      const key = await getSetting(ctx, "customImage");
      if (key) await ctx.blobs.delete(key).catch(() => undefined);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.settings).where(eq(schema.settings.key, "customImage"));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
