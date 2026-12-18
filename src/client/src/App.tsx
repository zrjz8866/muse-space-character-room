import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim, fileToBase64 } from "@hatch/space-sdk/client";
import {
AtSign, CakeSlice, CalendarCheck, Camera, Cat, Check, ChevronLeft, ChevronRight,
CloudSun, Coffee, Coins, Crown, Disc3, Fish, Flame, Flower2, Gem, Gift, Heart,
HeartPulse, Home, ImagePlus, MapPin, MessageCircle, Moon, Newspaper, NotebookPen,
PawPrint, Plus, RefreshCw, Ribbon, Scale, Send, Shirt, Sparkles, Sprout, Star,
Sun, Trash2, Wallet, X, Footprints, Eraser, BookOpen, Lamp, Armchair,
} from "lucide-react";
import { api, type ApiResponse } from "./api";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import charRed from "./assets/char-red.jpg";
import charBeret from "./assets/char-beret.jpg";
import charPurple from "./assets/char-purple.jpg";
import charSailor from "./assets/char-sailor.jpg";

const FIELDS = actionFields<typeof Actions>();

type State = ApiResponse<typeof api, "getState">;
type CharId = "red" | "beret" | "purple" | "sailor";
type Panel = "diary" | "sns" | "wardrobe" | "life" | "plan" | "news" | "chat" | null;

const CHARACTERS: Record<CharId, {
  name: string; title: string; desc: string; img: string; color: string; lines: string[];
}> = {
  red: {
    name: "豆姐", title: "黑发波波头 · 深红围巾",
    desc: "中分黑发波波头，发尾玫瑰粉，红色发夹在左侧，左眼下小痣；深红斜纹围巾配黑色双排扣长大衣。",
    img: charRed, color: "#9e1b32",
    lines: [
      "嗯，你来了。我是豆姐，今天想先做哪件事？",
      "围巾我一直戴着，你给的嘛。",
      "新视频的人物锁定还顺利吗？别一个人硬扛。",
      "点我点上瘾了？……也不是不行。",
      "记得喝水。剪视频的时候最容易忘了。",
      "今晚的房间很安静，适合写日记。",
    ],
  },
  beret: {
    name: "灰贝雷帽", title: "灰贝雷帽 · 粉色妆容",
    desc: "灰色羊毛贝雷帽配黑色丝绒蝴蝶结，深棕长卷发，粉色眼影腮红；黑毛领大衣、灰百褶裙、白堆堆袜。",
    img: charBeret, color: "#b04a63",
    lines: [
      "诶嘿，你来找我啦！",
      "贝雷帽歪了吗？帮我扶一下嘛。",
      "今天想吃草莓蛋糕，你呢？",
      "拍照的时候记得用我最可爱的角度哦。",
      "卷发又蓬起来了……都是因为想你。",
      "陪我去窗边看一会儿云吧。",
    ],
  },
  purple: {
    name: "紫金古装", title: "紫金纱衣 · 花饰流苏",
    desc: "金色花饰与流苏发簪，额间坠饰，眼下紫色花钿，冷白肌肤；紫金渐变薄纱古装。",
    img: charPurple, color: "#7a4a9e",
    lines: [
      "你来了，茶刚温好。",
      "今日花开正好，宜听你讲新故事。",
      "莫急，事缓则圆。",
      "这身紫金纱衣，可是为你留的。",
      "若累了，便在此处歇一歇。",
      "月下对弈，还是听你说说今日见闻？",
    ],
  },
  sailor: {
    name: "水手服", title: "长直黑发 · 黑色水手服",
    desc: "长直黑发配空气刘海与白色发箍，左脸小痣；黑色水手服双白条纹与大蝴蝶结。",
    img: charSailor, color: "#2c4a7c",
    lines: [
      "前辈！今天也要元气满满哦！",
      "新视频我看啦，超厉害的！",
      "走走走，出去透透气！",
      "作业……啊不，选题做完了吗？",
      "笑一个嘛，我给你加油！",
      "放学后一起去便利店吧！",
    ],
  },
};

const SCENES = [
  { id: "street", name: "夜晚街道", sky: "linear-gradient(180deg,#2b3358 0%,#4a3a5e 55%,#7a4a52 100%)" },
  { id: "sakura", name: "樱花小路", sky: "linear-gradient(180deg,#bfe3f2 0%,#f6d9e2 60%,#f3c6d3 100%)" },
  { id: "seaside", name: "海边步道", sky: "linear-gradient(180deg,#8fd0e8 0%,#cdeef2 55%,#f6e8c8 100%)" },
  { id: "cafe", name: "咖啡馆窗边", sky: "linear-gradient(180deg,#e8c9a0 0%,#d9a877 60%,#a9744f 100%)" },
];

const GACHA_ICONS: Record<string, ReactNode> = {
  Heart: <Heart size={22} />, Star: <Star size={22} />, Coffee: <Coffee size={22} />,
  Flower2: <Flower2 size={22} />, Cat: <Cat size={22} />, Moon: <Moon size={22} />,
  Camera: <Camera size={22} />, Disc3: <Disc3 size={22} />, CakeSlice: <CakeSlice size={22} />,
  Gem: <Gem size={22} />, Sparkles: <Sparkles size={22} />, Ribbon: <Ribbon size={22} />,
  Crown: <Crown size={22} />,
};
const RARITY_COLOR: Record<string, string> = {
  "普通": "#8a7663", "稀有": "#2c7c9e", "史诗": "#7a4a9e", "传说": "#c98a12",
};

function pad(n: number) { return String(n).padStart(2, "0"); }
function dateStr(d: Date) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function today() { return dateStr(new Date()); }
function addDays(base: string, n: number) {
  const d = new Date(`${base}T00:00:00`);
  d.setDate(d.getDate() + n);
  return dateStr(d);
}
const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
function weekdayOf(ds: string) { return WEEKDAYS[new Date(`${ds}T00:00:00`).getDay()] ?? ""; }
function mondayOf(ds: string) {
  const d = new Date(`${ds}T00:00:00`);
  const diff = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - diff);
  return dateStr(d);
}
function fmtTime(ts: number) {
  const d = new Date(ts);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function App() {
  const queryClient = useQueryClient();
  const stateQ = useQuery({ queryKey: ["state"], queryFn: () => api.getState({}) });
  const data = stateQ.data;
  const [panel, setPanel] = useState<Panel>(null);
  const [toast, setToast] = useState("");
  const [bubble, setBubble] = useState<string | null>(null);
  const [hearts, setHearts] = useState<{ id: number; x: number }[]>([]);
  const [now, setNow] = useState(new Date());
  const lineIdx = useRef(0);
  const autoRefreshed = useRef(false);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["state"] });
  async function run(fn: () => Promise<unknown>, msg?: string) {
    try {
      const r = await fn();
      await invalidate();
      if (msg) setToast(msg);
      return r;
    } catch (e) {
      setToast(e instanceof Error ? e.message : "操作失败，请重试");
      return null;
    }
  }

  const settings = data?.settings ?? {};
  const charId = (["red", "beret", "purple", "sailor"].includes(settings["character"] ?? "")
    ? settings["character"] : "red") as CharId;
  const character = CHARACTERS[charId];
  const storedCharName = settings["charName"];
  const charName = storedCharName === "红围巾" ? "豆姐" : storedCharName || character.name;
  const mode = settings["mode"] === "out" ? "out" : "home";
  const scene = SCENES.find((s) => s.id === settings["scene"]) ?? SCENES[0]!;
  const hour = now.getHours();
  const isNight = settings["theme"] === "night" ? true
    : settings["theme"] === "day" ? false
    : hour < 6 || hour >= 18;
  const charImg = data?.customImageUrl || character.img;

  // 打开时若新闻/天气缓存过期，自动刷新一次
  useEffect(() => {
    if (!data || autoRefreshed.current) return;
    autoRefreshed.current = true;
    const newsStale = !data.news || Date.now() - data.news.fetchedAt > 12 * 3600000;
    const weatherStale = settings["city"] && (!data.weather || Date.now() - data.weather.fetchedAt > 6 * 3600000);
    if (newsStale) void api.refreshNews({}).then(invalidate).catch(() => undefined);
    if (weatherStale) void api.refreshWeather({ city: settings["city"] }).then(invalidate).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const greeting = useMemo(() => {
    if (hour < 6) return "夜深了，还没睡吗？";
    if (hour < 9) return "早上好，今天也要加油。";
    if (hour < 12) return "上午好，拍摄计划定了吗？";
    if (hour < 14) return "中午好，记得吃饭。";
    if (hour < 18) return "下午好，来房间坐坐。";
    if (hour < 23) return "晚上好，今天辛苦了。";
    return "夜深了，早点休息。";
  }, [hour]);

  useEffect(() => { setBubble(greeting); }, [greeting, charId]);

  function tapCharacter() {
    lineIdx.current = (lineIdx.current + 1) % character.lines.length;
    setBubble(character.lines[lineIdx.current] ?? greeting);
    const burst = Array.from({ length: 5 }, (_, i) => ({
      id: Date.now() + i, x: 38 + Math.random() * 24,
    }));
    setHearts((h) => [...h, ...burst]);
    setTimeout(() => setHearts((h) => h.filter((x) => !burst.some((b) => b.id === x.id))), 1400);
  }

  const todaySchedule = data?.schedule.filter((s) => s.date === today()) ?? [];
  const todayTasks = data?.tasks.filter((t) => t.date === today()) ?? [];
  const habitDone = data?.habits.filter((h) => h.checks.includes(today())).length ?? 0;
  const affinity = Math.min(5, 1 + Math.floor(
    ((data?.chat.length ?? 0) + (data?.gacha.length ?? 0) * 2 +
      (data?.posts.reduce((s, p) => s + p.likes, 0) ?? 0)) / 8,
  ));

  if (stateQ.isPending) {
    return (
      <div className="flex h-dvh items-center justify-center text-[#f6ead9]">
        <SafeAreaTopScrim backgroundColor="#241a12" />
        <p className="animate-pulse text-sm">正在推开房间的门…</p>
      </div>
    );
  }
  if (stateQ.error || !data) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-3 px-6 text-center text-[#f6ead9]">
        <p>房间暂时打不开。</p>
        <button type="button" onClick={() => stateQ.refetch()}
          className="rounded-full bg-[#9e1b32] px-5 py-2 text-sm text-white">重试</button>
      </div>
    );
  }

  const leftButtons: { panel: Panel; label: string; icon: ReactNode }[] = [
    { panel: "diary", label: "日记日程", icon: <NotebookPen size={21} /> },
    { panel: "sns", label: "私人SNS", icon: <AtSign size={21} /> },
    { panel: "wardrobe", label: "衣柜换装", icon: <Shirt size={21} /> },
  ];
  const rightButtons: { panel: Panel; label: string; icon: ReactNode }[] = [
    { panel: "life", label: "生活记录", icon: <HeartPulse size={21} /> },
    { panel: "plan", label: "周计划扭蛋宠物", icon: <CalendarCheck size={21} /> },
    { panel: "news", label: "天气与AI新闻", icon: <Newspaper size={21} /> },
    { panel: "chat", label: "和她聊天", icon: <MessageCircle size={21} /> },
  ];

  return (
    <div className="mx-auto flex h-dvh w-full max-w-[480px] flex-col sm:my-0 sm:shadow-[0_0_60px_rgba(0,0,0,.55)]">
      <SafeAreaTopScrim backgroundColor={isNight ? "#1d2440" : "#f6ead9"} />
      <div className="relative flex-1 overflow-hidden">
        <RoomScene isNight={isNight} mode={mode} sceneSky={scene.sky} sceneName={scene.name} petName={data.pet.name} />

        {/* 顶部：时钟日期 + 天气 + 模式/昼夜 */}
        <header className="absolute inset-x-0 top-0 z-20 px-4 pt-safe">
          <div className="mt-2 flex items-start justify-between gap-2">
            <div className={isNight || mode === "out" ? "text-white" : "text-[#2b2118]"}>
              <div className="font-mono text-[34px] font-bold leading-none tracking-tight drop-shadow">
                {pad(now.getHours())}:{pad(now.getMinutes())}
                <span className="text-base opacity-70">:{pad(now.getSeconds())}</span>
              </div>
              <div className="mt-1 text-xs font-medium opacity-90">
                {now.getFullYear()}年{now.getMonth() + 1}月{now.getDate()}日 {WEEKDAYS[now.getDay()]}
                {mode === "out" ? ` · 外出中 · ${scene.name}` : " · 在房间里"}
              </div>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <button type="button" aria-label="查看天气" onClick={() => setPanel("news")}
                className="flex items-center gap-1 rounded-full bg-black/25 px-3 py-1 text-xs font-medium text-white backdrop-blur">
                <CloudSun size={14} />
                {data.weather
                  ? `${data.weather.city} ${Math.round(data.weather.current.temp)}° ${data.weather.current.desc}`
                  : "设置城市看天气"}
              </button>
              <div className="flex gap-1.5">
                <button type="button" aria-label={mode === "home" ? "切换到外出模式" : "切换到在家模式"}
                  onClick={() => run(() => api.setSetting({ key: "mode", value: mode === "home" ? "out" : "home" }),
                    mode === "home" ? "出门啦，去外面走走" : "回到房间了")}
                  className="flex items-center gap-1 rounded-full bg-black/25 px-3 py-1 text-xs font-medium text-white backdrop-blur">
                  {mode === "home" ? <Footprints size={14} /> : <Home size={14} />}
                  {mode === "home" ? "外出" : "回家"}
                </button>
                <button type="button" aria-label={isNight ? "切换到白天氛围" : "切换到夜晚氛围"}
                  onClick={() => run(() => api.setSetting({ key: "theme", value: isNight ? "day" : "night" }))}
                  className="flex items-center gap-1 rounded-full bg-black/25 px-3 py-1 text-xs font-medium text-white backdrop-blur">
                  {isNight ? <Sun size={14} /> : <Moon size={14} />}
                  {isNight ? "白天" : "夜晚"}
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* 角色 */}
        <div className="absolute inset-x-0 top-[15%] z-10 flex flex-col items-center">
          {bubble && (
            <div key={bubble} className="anim-bubble relative z-20 mx-16 mb-2 max-w-[300px] rounded-2xl bg-white/95 px-4 py-2.5 text-center text-sm font-medium text-[#2b2118] shadow-lg">
              {bubble}
              <span className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-white/95" />
            </div>
          )}
          <button type="button" aria-label={`和${charName}互动`} onClick={tapCharacter}
            className="anim-sway relative block w-[58%] max-w-[260px] cursor-pointer">
            <span className="anim-breathe block overflow-hidden rounded-t-[130px] rounded-b-[28px] border-4 border-white/80 shadow-[0_18px_40px_rgba(43,33,24,.35)]">
              <img src={charImg} alt={charName} className="aspect-[3/4.1] w-full object-cover object-top" />
            </span>
            {hearts.map((h) => (
              <Heart key={h.id} size={20} fill="#e5486c" color="#e5486c"
                className="pointer-events-none absolute top-[30%]"
                style={{ left: `${h.x}%`, animation: "heartFloat 1.3s ease-out forwards" }} />
            ))}
          </button>
          <div className="mt-3 flex items-center gap-2 rounded-full bg-black/30 px-4 py-1.5 text-white backdrop-blur">
            <span className="text-sm font-bold">{charName}</span>
            <span className="flex gap-0.5" aria-label={`好感度 ${affinity} 颗心`}>
              {[1, 2, 3, 4, 5].map((i) => (
                <Heart key={i} size={13} fill={i <= affinity ? "#ff7d9c" : "transparent"}
                  color={i <= affinity ? "#ff7d9c" : "rgba(255,255,255,.6)"} />
              ))}
            </span>
          </div>
        </div>

        {/* 左右圆形按钮 */}
        <nav aria-label="房间功能" className="absolute left-3 top-[38%] z-20 flex flex-col gap-3">
          {leftButtons.map((b) => (
            <RoundButton key={b.label} {...b} active={panel === b.panel}
              onClick={() => setPanel(panel === b.panel ? null : b.panel)} />
          ))}
        </nav>
        <nav aria-label="生活功能" className="absolute right-3 top-[38%] z-20 flex flex-col gap-3">
          {rightButtons.map((b) => (
            <RoundButton key={b.label} {...b} active={panel === b.panel}
              onClick={() => setPanel(panel === b.panel ? null : b.panel)} />
          ))}
        </nav>

        {/* 底部今日速览 */}
        {!panel && (
          <button type="button" aria-label="查看今日计划" onClick={() => setPanel("plan")}
            className="absolute inset-x-4 bottom-4 z-20 mb-safe flex items-center justify-between rounded-2xl bg-white/90 px-4 py-3 text-left shadow-lg backdrop-blur">
            <span className="text-xs leading-relaxed text-[#2b2118]">
              <b>今日</b> · 日程 {todaySchedule.filter((s) => s.done).length}/{todaySchedule.length}
              {" · "}任务 {todayTasks.filter((t) => t.done).length}/{todayTasks.length}
              {" · "}习惯打卡 {habitDone}/{data.habits.length}
            </span>
            <span className="flex items-center gap-1 text-xs font-bold text-[#9e1b32]">
              <Coins size={15} /> 扭蛋币 {data.tokens}
            </span>
          </button>
        )}

        {toast && (
          <div role="status" className="absolute left-1/2 top-[11%] z-40 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#2b2118]/90 px-4 py-2 text-xs font-medium text-white shadow-lg">
            {toast}
          </div>
        )}

        {/* 下半屏面板：不挡角色脸 */}
        {panel && (
          <section aria-label="功能面板"
            className="anim-sheet absolute inset-x-0 bottom-0 z-30 flex h-[63%] flex-col rounded-t-[26px] bg-[#fffaf2] shadow-[0_-12px_40px_rgba(43,33,24,.35)]">
            <div className="relative flex items-center justify-center pb-1 pt-2.5">
              <span className="h-1.5 w-12 rounded-full bg-[#e3d3ba]" />
              <button type="button" aria-label="关闭面板" onClick={() => setPanel(null)}
                className="absolute right-3 top-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-[#f6ead9] text-[#2b2118]">
                <X size={18} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-safe">
              <div className="pb-6">
                {panel === "diary" && <DiaryPanel data={data} run={run} />}
                {panel === "sns" && <SnsPanel data={data} run={run} charImg={charImg} charName={charName} />}
                {panel === "wardrobe" && (
                  <WardrobePanel data={data} run={run} charId={charId} charName={charName}
                    mode={mode} sceneId={scene.id} />
                )}
                {panel === "life" && <LifePanel data={data} run={run} />}
                {panel === "plan" && <PlanPanel data={data} run={run} setToast={setToast} />}
                {panel === "news" && <NewsPanel data={data} run={run} setToast={setToast} />}
                {panel === "chat" && (
                  <ChatPanel data={data} run={run} charId={charId} charName={charName} charImg={charImg} />
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function RoundButton({ label, icon, active, onClick }: {
  label: string; icon: ReactNode; active: boolean; onClick: () => void;
}) {
  return (
    <button type="button" aria-label={label} aria-pressed={active} onClick={onClick}
      className={`flex h-[52px] w-[52px] flex-col items-center justify-center rounded-full shadow-lg backdrop-blur transition ${
        active ? "bg-[#9e1b32] text-white" : "bg-white/92 text-[#5b4632]"}`}>
      {icon}
      <span className="mt-0.5 text-[9px] font-bold leading-none">
        {label.replace("周计划扭蛋宠物", "计划").replace("天气与AI新闻", "资讯")
          .replace("日记日程", "日记").replace("私人SNS", "SNS").replace("衣柜换装", "衣柜")
          .replace("生活记录", "生活").replace("和她聊天", "聊天")}
      </span>
    </button>
  );
}

function RoomScene({ isNight, mode, sceneSky, sceneName, petName }: {
  isNight: boolean; mode: string; sceneSky: string; sceneName: string; petName: string;
}) {
  if (mode === "out") {
    return (
      <div className="absolute inset-0" style={{ background: sceneSky }} aria-hidden>
        <div className="absolute left-[12%] top-[22%] h-14 w-14 rounded-full bg-[#ffe9a8] shadow-[0_0_50px_#ffe9a8]" />
        {Array.from({ length: 26 }).map((_, i) => (
          <span key={i} className="absolute h-1.5 w-1.5 rounded-full bg-white/70"
            style={{
              left: `${(i * 37) % 100}%`, top: `${8 + ((i * 23) % 45)}%`,
              animation: `twinkle ${2 + (i % 3)}s ease-in-out ${i * 0.2}s infinite`,
            }} />
        ))}
        <div className="absolute inset-x-0 bottom-0 h-[26%] bg-gradient-to-t from-black/35 to-transparent" />
        <div className="absolute bottom-[16%] left-0 right-0 flex justify-between px-6 opacity-70">
          <Sprout size={44} color="#3d6b4f" /><Sprout size={34} color="#3d6b4f" />
        </div>
        <p className="absolute bottom-[30%] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/20 px-3 py-1 text-[11px] font-medium text-white">
          {sceneName}
        </p>
      </div>
    );
  }
  return (
    <div className="absolute inset-0" aria-hidden
      style={{ background: isNight ? "linear-gradient(180deg,#232a4a 0%,#2e3358 62%,#4a3a30 62.2%,#5b4632 100%)" : "linear-gradient(180deg,#f6ead9 0%,#f1dfc6 62%,#c99a68 62.2%,#b07a4f 100%)" }}>
      {/* 像素墙纸点 */}
      <div className="absolute inset-x-0 top-0 h-[62%] opacity-40"
        style={{ backgroundImage: `radial-gradient(${isNight ? "#8fa0d8" : "#e0c298"} 1.6px, transparent 1.6px)`, backgroundSize: "26px 26px" }} />
      {/* 窗户 */}
      <div className={`absolute left-[7%] top-[16%] h-[30%] w-[30%] overflow-hidden rounded-t-[60px] border-[6px] ${isNight ? "border-[#3a4066]" : "border-[#a9744f]"}`}
        style={{ background: isNight ? "linear-gradient(180deg,#141a38,#2b3358)" : "linear-gradient(180deg,#a8d8f0,#e6f4fb)" }}>
        {isNight
          ? <>
              <span className="absolute right-3 top-3 h-7 w-7 rounded-full bg-[#f6ead9] shadow-[0_0_24px_#f6ead9]" />
              {Array.from({ length: 14 }).map((_, i) => (
                <span key={i} className="absolute h-1 w-1 bg-white"
                  style={{ left: `${(i * 29) % 90}%`, top: `${(i * 17) % 80}%`, animation: `twinkle ${1.8 + (i % 3)}s infinite ${i * 0.15}s` }} />
              ))}
            </>
          : <span className="absolute left-3 top-3 h-9 w-9 rounded-full bg-[#ffd94d] shadow-[0_0_30px_#ffd94d]" />}
        <span className={`absolute inset-y-0 left-1/2 w-1 ${isNight ? "bg-[#3a4066]" : "bg-[#a9744f]"}`} />
        <span className={`absolute inset-x-0 top-1/2 h-1 ${isNight ? "bg-[#3a4066]" : "bg-[#a9744f]"}`} />
      </div>
      {/* 书架 */}
      <div className="absolute right-[6%] top-[18%] w-[24%]">
        <div className={`flex items-end gap-1 border-b-[6px] pb-0 ${isNight ? "border-[#3a4066]" : "border-[#a9744f]"}`}>
          {["#9e1b32", "#2c7c9e", "#d9a441", "#7a4a9e", "#3d6b4f"].map((c, i) => (
            <span key={c} className="w-3 rounded-t-sm" style={{ background: c, height: 34 + (i % 3) * 7 }} />
          ))}
        </div>
        <div className={`mt-2 flex items-center gap-1 border-b-[6px] pb-1 ${isNight ? "border-[#3a4066]" : "border-[#a9744f]"}`}>
          <BookOpen size={18} color={isNight ? "#c8d2f2" : "#8a5a34"} />
          <Sprout size={18} color="#3d6b4f" />
        </div>
      </div>
      {/* 台灯与沙发 */}
      <div className="absolute bottom-[30%] left-[5%] flex flex-col items-center">
        <Lamp size={40} color={isNight ? "#ffd94d" : "#8a5a34"}
          className={isNight ? "drop-shadow-[0_0_16px_#ffd94d]" : ""} />
      </div>
      <div className="absolute bottom-[24%] right-[5%]">
        <Armchair size={52} color={isNight ? "#5a6390" : "#b04a63"} />
      </div>
      {/* 地毯 + 猫 */}
      <div className={`absolute bottom-[7%] left-1/2 h-[13%] w-[78%] -translate-x-1/2 rounded-[50%] ${isNight ? "bg-[#3a2f4a]" : "bg-[#e8b4b8]"}`} />
      <div className="absolute bottom-[17%] right-[15%] flex flex-col items-center">
        <Cat size={34} color={isNight ? "#e8dcc8" : "#5b4632"} className="anim-pet" />
        <span className={`text-[10px] font-medium ${isNight ? "text-[#c8d2f2]" : "text-[#8a5a34]"}`}>{petName}</span>
      </div>
      {/* 地板木纹 */}
      <div className="absolute inset-x-0 bottom-0 h-[38%] opacity-25"
        style={{ backgroundImage: "repeating-linear-gradient(90deg, transparent 0 46px, rgba(43,33,24,.5) 46px 48px)" }} />
    </div>
  );
}

type RunFn = (fn: () => Promise<unknown>, msg?: string) => Promise<unknown>;

function PanelTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-3 mt-1">
      <h2 className="text-lg font-bold text-[#2b2118]">{title}</h2>
      {sub && <p className="text-xs text-[#8a7663]">{sub}</p>}
    </div>
  );
}
function Tabs({ tabs, value, onChange }: {
  tabs: { id: string; label: string }[]; value: string; onChange: (v: string) => void;
}) {
  return (
    <div className="mb-4 flex gap-1.5" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${
            value === t.id ? "bg-[#9e1b32] text-white" : "bg-[#f6ead9] text-[#5b4632]"}`}>
          {t.label}
        </button>
      ))}
    </div>
  );
}
const inputCls = "w-full rounded-xl border border-[#ecdfcd] bg-white px-3 py-2 text-sm text-[#2b2118] outline-none focus:border-[#9e1b32]";
const primaryBtn = "rounded-xl bg-[#9e1b32] px-4 py-2 text-sm font-bold text-white disabled:opacity-50";
function Empty({ text }: { text: string }) {
  return <p className="rounded-2xl bg-[#f6ead9] px-4 py-6 text-center text-sm text-[#8a7663]">{text}</p>;
}
function DeleteBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#c4a582] hover:text-[#9e1b32]">
      <Trash2 size={15} />
    </button>
  );
}

function DiaryPanel({ data, run }: { data: State; run: RunFn }) {
  const [tab, setTab] = useState("diary");
  const [date, setDate] = useState(today());
  const [mood, setMood] = useState("平静");
  const [content, setContent] = useState("");
  const [err, setErr] = useState("");
  const [sDate, setSDate] = useState(today());
  const [sTime, setSTime] = useState("");
  const [sTitle, setSTitle] = useState("");
  const moods = ["开心", "平静", "兴奋", "疲惫", "低落", "期待"];
  return (
    <div>
      <PanelTitle title="日记与日程" sub="把每天留在这个小房间里" />
      <Tabs tabs={[{ id: "diary", label: "日记" }, { id: "schedule", label: "日程" }]}
        value={tab} onChange={setTab} />
      {tab === "diary" ? (
        <div>
          <div className="mb-3 rounded-2xl bg-white p-3 shadow-sm">
            <div className="mb-2 flex items-center gap-2">
              <input aria-label="日记日期" type="date" value={date} onChange={(e) => setDate(e.target.value)}
                className="rounded-lg border border-[#ecdfcd] px-2 py-1.5 text-sm" />
              <div className="flex flex-wrap gap-1">
                {moods.map((m) => (
                  <button key={m} type="button" aria-label={`心情${m}`} aria-pressed={mood === m}
                    onClick={() => setMood(m)}
                    className={`rounded-full px-2.5 py-1 text-xs ${mood === m ? "bg-[#9e1b32] text-white" : "bg-[#f6ead9] text-[#5b4632]"}`}>
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <textarea aria-label="日记内容" value={content} onChange={(e) => setContent(e.target.value)}
              placeholder="今天发生了什么？拍摄、选题、或者只是想说的话…" rows={3} {...FIELDS.addDiary.content}
              className={inputCls} />
            {err && <p className="mt-1 text-xs text-[#9e1b32]">{err}</p>}
            <button type="button" className={`${primaryBtn} mt-2 w-full`}
              onClick={async () => {
                if (!content.trim()) { setErr("先写一点内容再保存吧。"); return; }
                setErr("");
                await run(() => api.addDiary({ date, mood, content: content.trim() }), "日记保存好了");
                setContent("");
              }}>保存日记</button>
          </div>
          {data.diary.length === 0
            ? <Empty text="还没有日记。写下第一篇，她会在旁边陪你。" />
            : <ul className="space-y-2">
                {data.diary.map((d) => (
                  <li key={d.id} className="rounded-2xl bg-white p-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-[#9e1b32]">
                        {d.date} {weekdayOf(d.date)}{d.mood ? ` · ${d.mood}` : ""}
                      </p>
                      <DeleteBtn label="删除这篇日记" onClick={() => run(() => api.deleteDiary({ id: d.id }))} />
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{d.content}</p>
                  </li>
                ))}
              </ul>}
        </div>
      ) : (
        <div>
          <div className="mb-3 rounded-2xl bg-white p-3 shadow-sm">
            <div className="flex gap-2">
              <input aria-label="日程日期" type="date" value={sDate} onChange={(e) => setSDate(e.target.value)}
                className="rounded-lg border border-[#ecdfcd] px-2 py-1.5 text-sm" />
              <input aria-label="日程时间" type="time" value={sTime} onChange={(e) => setSTime(e.target.value)}
                className="rounded-lg border border-[#ecdfcd] px-2 py-1.5 text-sm" />
            </div>
            <div className="mt-2 flex gap-2">
              <input aria-label="日程内容" value={sTitle} onChange={(e) => setSTitle(e.target.value)}
                placeholder="比如：拍 Muse Video 2 实测" {...FIELDS.addSchedule.title} className={inputCls} />
              <button type="button" aria-label="添加日程" className={primaryBtn}
                onClick={async () => {
                  if (!sTitle.trim()) { setErr("先写日程内容再添加。"); return; }
                  setErr("");
                  await run(() => api.addSchedule({ date: sDate, time: sTime, title: sTitle.trim() }), "日程加上了");
                  setSTitle("");
                }}><Plus size={18} /></button>
            </div>
          </div>
          {data.schedule.length === 0
            ? <Empty text="暂无日程。把拍摄、发布、复盘都排进来吧。" />
            : <ul className="space-y-2">
                {data.schedule.map((s) => (
                  <li key={s.id} className="flex items-center gap-2 rounded-2xl bg-white p-3 shadow-sm">
                    <button type="button" aria-label={s.done ? "取消完成" : "标记完成"}
                      onClick={() => run(() => api.toggleSchedule({ id: s.id, done: !s.done }))}
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${
                        s.done ? "border-[#9e1b32] bg-[#9e1b32] text-white" : "border-[#e3d3ba] text-transparent"}`}>
                      <Check size={15} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-sm font-medium ${s.done ? "text-[#c4a582] line-through" : ""}`}>{s.title}</p>
                      <p className="text-xs text-[#8a7663]">{s.date} {weekdayOf(s.date)}{s.time ? ` ${s.time}` : ""}</p>
                    </div>
                    <DeleteBtn label="删除这条日程" onClick={() => run(() => api.deleteSchedule({ id: s.id }))} />
                  </li>
                ))}
              </ul>}
        </div>
      )}
    </div>
  );
}

function SnsPanel({ data, run, charImg, charName }: {
  data: State; run: RunFn; charImg: string; charName: string;
}) {
  const [content, setContent] = useState("");
  const [tag, setTag] = useState("");
  const [err, setErr] = useState("");
  const reactions = [
    "发出去啦——只给房间里的人看哦。",
    "记下了，这条我很喜欢。",
    "嗯，这条值得留着。",
    "已存进我们的小小时间线。",
  ];
  const [reaction, setReaction] = useState("");
  return (
    <div>
      <PanelTitle title="私人 SNS" sub={`只有你和${charName}能看到的时间线`} />
      <div className="mb-3 rounded-2xl bg-white p-3 shadow-sm">
        <div className="flex gap-2.5">
          <img src={charImg} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover object-top" />
          <textarea aria-label="帖子内容" value={content} onChange={(e) => setContent(e.target.value)}
            placeholder="此刻在想什么？" rows={2} {...FIELDS.addPost.content} className={inputCls} />
        </div>
        <div className="mt-2 flex gap-2">
          <input aria-label="话题标签" value={tag} onChange={(e) => setTag(e.target.value)}
            placeholder="话题（可选）如：拍摄日常" {...FIELDS.addPost.tag} className={inputCls} />
          <button type="button" className={`${primaryBtn} shrink-0`}
            onClick={async () => {
              if (!content.trim()) { setErr("写点什么再发布吧。"); return; }
              setErr("");
              await run(() => api.addPost({ content: content.trim(), tag: tag.trim() }));
              setContent(""); setTag("");
              setReaction(reactions[Math.floor(Math.random() * reactions.length)] ?? reactions[0]!);
            }}>发布</button>
        </div>
        {err && <p className="mt-1 text-xs text-[#9e1b32]">{err}</p>}
        {reaction && <p className="mt-2 text-xs text-[#9e1b32]">{charName}：{reaction}</p>}
      </div>
      {data.posts.length === 0
        ? <Empty text="时间线还空着。发第一条吧，比如今天的拍摄进度。" />
        : <ul className="space-y-2">
            {data.posts.map((p) => (
              <li key={p.id} className="rounded-2xl bg-white p-3 shadow-sm">
                <div className="flex gap-2.5">
                  <img src={charImg} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover object-top" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">{{YOUR_NAME}} <span className="ml-1 text-xs font-normal text-[#8a7663]">{fmtTime(p.createdAt)}</span></p>
                    <p className="mt-0.5 whitespace-pre-wrap text-sm leading-relaxed">{p.content}</p>
                    {p.tag && <p className="mt-1 text-xs font-medium text-[#2c7c9e]">#{p.tag}</p>}
                    <div className="mt-2 flex items-center gap-4">
                      <button type="button" aria-label={p.liked ? "取消点赞" : "点赞"}
                        onClick={() => run(() => api.toggleLikePost({ id: p.id }))}
                        className="flex items-center gap-1 text-xs font-medium text-[#8a7663]">
                        <Heart size={16} fill={p.liked ? "#e5486c" : "transparent"}
                          color={p.liked ? "#e5486c" : "#8a7663"} />
                        {p.likes}
                      </button>
                      <DeleteBtn label="删除这条帖子" onClick={() => run(() => api.deletePost({ id: p.id }))} />
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>}
    </div>
  );
}

function WardrobePanel({ data, run, charId, charName, mode, sceneId }: {
  data: State; run: RunFn; charId: CharId; charName: string; mode: string; sceneId: string;
}) {
  const [name, setName] = useState(charName);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadErr, setUploadErr] = useState("");

  async function onFile(file: File) {
    setUploadErr("");
    if (file.size > 8 * 1024 * 1024) { setUploadErr("图片太大了，请选 8MB 以内的。"); return; }
    const { dataBase64, mimeType } = await fileToBase64(file);
    const r = await run(
      () => api.uploadCharacterImage({ dataBase64, mimeType }),
      "角色图换好了",
    ) as { ok: boolean; error: string | null } | null;
    if (r && !r.ok && r.error) setUploadErr(r.error);
  }

  return (
    <div>
      <PanelTitle title="衣柜" sub="四位角色轮换住进房间，也可以换上你自己的图" />
      <div className="grid grid-cols-2 gap-2.5">
        {(Object.keys(CHARACTERS) as CharId[]).map((id) => {
          const c = CHARACTERS[id];
          const active = id === charId && !data.customImageUrl;
          return (
            <button key={id} type="button" aria-label={`切换为${c.name}`} aria-pressed={active}
              onClick={() => run(async () => {
                if (data.customImageUrl) await api.clearCustomImage({});
                await api.setSetting({ key: "character", value: id });
                await api.setSetting({ key: "charName", value: "" });
              }, `${c.name} 来到房间了`)}
              className={`overflow-hidden rounded-2xl bg-white text-left shadow-sm ring-2 ${active ? "ring-[#9e1b32]" : "ring-transparent"}`}>
              <img src={c.img} alt={c.name} className="aspect-[4/3] w-full object-cover object-top" />
              <span className="block p-2.5">
                <span className="flex items-center justify-between text-sm font-bold">
                  {c.name}
                  {active && <Check size={15} color="#9e1b32" />}
                </span>
                <span className="mt-0.5 block text-[11px] leading-snug text-[#8a7663]">{c.title}</span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 rounded-2xl bg-white p-3 text-xs leading-relaxed text-[#5b4632] shadow-sm">
        <b>{CHARACTERS[charId].name}</b>：{CHARACTERS[charId].desc}
      </p>

      <div className="mt-3 rounded-2xl bg-white p-3 shadow-sm">
        <p className="mb-2 text-sm font-bold">给她起个名字</p>
        <div className="flex gap-2">
          <input aria-label="角色名字" value={name} onChange={(e) => setName(e.target.value)}
            {...FIELDS.setSetting.value} className={inputCls} />
          <button type="button" className={`${primaryBtn} shrink-0`}
            onClick={() => run(() => api.setSetting({ key: "charName", value: name.trim() }), "名字记住了")}>
            保存
          </button>
        </div>
      </div>

      <div className="mt-3 rounded-2xl bg-white p-3 shadow-sm">
        <p className="mb-1 text-sm font-bold">自定义角色图</p>
        <p className="mb-2 text-xs text-[#8a7663]">上传你生成的角色图（JPG/PNG/WebP，8MB 内），会替换房间中央的形象。</p>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
          aria-label="选择角色图片"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f); e.target.value = ""; }} />
        <div className="flex gap-2">
          <button type="button" className="flex items-center gap-1.5 rounded-xl bg-[#f6ead9] px-4 py-2 text-sm font-bold text-[#5b4632]"
            onClick={() => fileRef.current?.click()}>
            <ImagePlus size={16} /> 上传换图
          </button>
          {data.customImageUrl && (
            <button type="button" className="flex items-center gap-1.5 rounded-xl bg-[#f6ead9] px-4 py-2 text-sm font-bold text-[#5b4632]"
              onClick={() => run(() => api.clearCustomImage({}), "已恢复预设角色")}>
              <Eraser size={16} /> 恢复预设
            </button>
          )}
        </div>
        {uploadErr && <p className="mt-1 text-xs text-[#9e1b32]">{uploadErr}</p>}
      </div>

      <div className="mt-3 rounded-2xl bg-white p-3 shadow-sm">
        <p className="mb-2 text-sm font-bold">外出场景</p>
        <div className="flex flex-wrap gap-1.5">
          {SCENES.map((s) => (
            <button key={s.id} type="button" aria-label={`外出场景${s.name}`}
              aria-pressed={mode === "out" && sceneId === s.id}
              onClick={() => run(async () => {
                await api.setSetting({ key: "scene", value: s.id });
                await api.setSetting({ key: "mode", value: "out" });
              }, `去${s.name}啦`)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                mode === "out" && sceneId === s.id ? "bg-[#9e1b32] text-white" : "bg-[#f6ead9] text-[#5b4632]"}`}>
              {s.name}
            </button>
          ))}
          <button type="button" aria-label="回到房间"
            onClick={() => run(() => api.setSetting({ key: "mode", value: "home" }), "回到房间了")}
            className={`rounded-full px-3 py-1.5 text-xs font-medium ${
              mode === "home" ? "bg-[#9e1b32] text-white" : "bg-[#f6ead9] text-[#5b4632]"}`}>
            回房间
          </button>
        </div>
      </div>
    </div>
  );
}

function LifePanel({ data, run }: { data: State; run: RunFn }) {
  const [tab, setTab] = useState("weight");
  return (
    <div>
      <PanelTitle title="生活记录" sub="体重、家计簿与习惯打卡" />
      <Tabs tabs={[
        { id: "weight", label: "体重" }, { id: "ledger", label: "家计簿" }, { id: "habit", label: "习惯打卡" },
      ]} value={tab} onChange={setTab} />
      {tab === "weight" && <WeightSection data={data} run={run} />}
      {tab === "ledger" && <LedgerSection data={data} run={run} />}
      {tab === "habit" && <HabitSection data={data} run={run} />}
    </div>
  );
}

function WeightSection({ data, run }: { data: State; run: RunFn }) {
  const [date, setDate] = useState(today());
  const [kg, setKg] = useState("");
  const [err, setErr] = useState("");
  const list = data.weights;
  const latest = list[list.length - 1];
  const prev = list[list.length - 2];
  const diff = latest && prev ? latest.kg - prev.kg : null;
  const max = Math.max(...list.map((w) => w.kg), 1);
  const min = Math.min(...list.map((w) => w.kg), max);
  return (
    <div>
      <div className="mb-3 flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
        <Scale size={30} color="#9e1b32" />
        <div>
          <p className="text-xl font-bold">
            {latest ? `${latest.kg} kg` : "还没有记录"}
            {diff !== null && (
              <span className={`ml-2 text-xs font-medium ${diff <= 0 ? "text-[#3d6b4f]" : "text-[#9e1b32]"}`}>
                较上次 {diff > 0 ? "+" : ""}{diff.toFixed(1)} kg
              </span>
            )}
          </p>
          <p className="text-xs text-[#8a7663]">{latest ? `最近记录 ${latest.date}` : "记录后这里会显示趋势"}</p>
        </div>
      </div>
      {list.length > 1 && (
        <div className="mb-3 flex h-24 items-end gap-1 rounded-2xl bg-white p-3 shadow-sm" aria-label="体重趋势图">
          {list.slice(-14).map((w) => (
            <div key={w.id} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-[9px] text-[#8a7663]">{w.kg}</span>
              <div className="w-full rounded-t-md bg-[#e8b4b8]"
                style={{ height: `${18 + ((w.kg - min) / Math.max(1, max - min)) * 52}px` }} />
              <span className="text-[9px] text-[#8a7663]">{w.date.slice(5)}</span>
            </div>
          ))}
        </div>
      )}
      <div className="mb-3 rounded-2xl bg-white p-3 shadow-sm">
        <div className="flex gap-2">
          <input aria-label="体重日期" type="date" value={date} onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-[#ecdfcd] px-2 py-1.5 text-sm" />
          <input aria-label="体重公斤" type="number" inputMode="decimal" {...FIELDS.addWeight.kg}
            value={kg} onChange={(e) => setKg(e.target.value)} placeholder="公斤，如 62.5" className={inputCls} />
          <button type="button" className={`${primaryBtn} shrink-0`}
            onClick={async () => {
              const v = parseFloat(kg);
              if (!v || v < 20 || v > 300) { setErr("请输入 20–300 之间的公斤数。"); return; }
              setErr("");
              await run(() => api.addWeight({ date, kg: v }), "体重记好了");
              setKg("");
            }}>记录</button>
        </div>
        {err && <p className="mt-1 text-xs text-[#9e1b32]">{err}</p>}
      </div>
      {list.length === 0
        ? <Empty text="暂无体重记录，从今天开始吧。" />
        : <ul className="space-y-1.5">
            {[...list].reverse().slice(0, 20).map((w) => (
              <li key={w.id} className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-sm shadow-sm">
                <span>{w.date} {weekdayOf(w.date)}</span>
                <span className="flex items-center gap-1 font-bold">{w.kg} kg
                  <DeleteBtn label="删除这条体重" onClick={() => run(() => api.deleteWeight({ id: w.id }))} />
                </span>
              </li>
            ))}
          </ul>}
    </div>
  );
}

function LedgerSection({ data, run }: { data: State; run: RunFn }) {
  const [kind, setKind] = useState<"income" | "expense">("expense");
  const [date, setDate] = useState(today());
  const [category, setCategory] = useState("餐饮");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const month = today().slice(0, 7);
  const monthRows = data.ledger.filter((l) => l.date.startsWith(month));
  const income = monthRows.filter((l) => l.kind === "income").reduce((s, l) => s + l.amount, 0);
  const expense = monthRows.filter((l) => l.kind === "expense").reduce((s, l) => s + l.amount, 0);
  const cats = kind === "expense"
    ? ["餐饮", "交通", "购物", "拍摄器材", "订阅", "娱乐", "其他"]
    : ["工资", "抖音收益", "接单", "其他"];
  return (
    <div>
      <div className="mb-3 grid grid-cols-3 gap-2 text-center">
        {[
          { label: "本月收入", value: income, color: "#3d6b4f" },
          { label: "本月支出", value: expense, color: "#9e1b32" },
          { label: "结余", value: income - expense, color: "#2b2118" },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl bg-white p-3 shadow-sm">
            <p className="text-[11px] text-[#8a7663]">{s.label}</p>
            <p className="mt-0.5 text-base font-bold" style={{ color: s.color }}>
              ¥{s.value.toLocaleString("zh-CN", { maximumFractionDigits: 2 })}
            </p>
          </div>
        ))}
      </div>
      <div className="mb-3 rounded-2xl bg-white p-3 shadow-sm">
        <div className="mb-2 flex gap-1.5">
          {(["expense", "income"] as const).map((k) => (
            <button key={k} type="button" aria-label={k === "expense" ? "支出" : "收入"}
              aria-pressed={kind === k}
              onClick={() => { setKind(k); setCategory(k === "expense" ? "餐饮" : "工资"); }}
              className={`flex-1 rounded-xl py-2 text-sm font-bold ${kind === k ? "bg-[#9e1b32] text-white" : "bg-[#f6ead9] text-[#5b4632]"}`}>
              {k === "expense" ? "支出" : "收入"}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {cats.map((c) => (
            <button key={c} type="button" aria-label={`分类${c}`} aria-pressed={category === c}
              onClick={() => setCategory(c)}
              className={`rounded-full px-2.5 py-1 text-xs ${category === c ? "bg-[#2b2118] text-white" : "bg-[#f6ead9] text-[#5b4632]"}`}>
              {c}
            </button>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <input aria-label="账目日期" type="date" value={date} onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-[#ecdfcd] px-2 py-1.5 text-sm" />
          <input aria-label="金额" type="number" inputMode="decimal" {...FIELDS.addLedger.amount}
            value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="金额 ¥" className={inputCls} />
        </div>
        <div className="mt-2 flex gap-2">
          <input aria-label="备注" value={note} onChange={(e) => setNote(e.target.value)}
            placeholder="备注（可选）" {...FIELDS.addLedger.note} className={inputCls} />
          <button type="button" className={`${primaryBtn} shrink-0`}
            onClick={async () => {
              const v = parseFloat(amount);
              if (!v || v <= 0) { setErr("请输入大于 0 的金额。"); return; }
              setErr("");
              await run(() => api.addLedger({ date, kind, category, amount: v, note: note.trim() }), "记账成功");
              setAmount(""); setNote("");
            }}>记一笔</button>
        </div>
        {err && <p className="mt-1 text-xs text-[#9e1b32]">{err}</p>}
      </div>
      {data.ledger.length === 0
        ? <Empty text="家计簿还空着。记下第一笔收支吧。" />
        : <ul className="space-y-1.5">
            {data.ledger.slice(0, 30).map((l) => (
              <li key={l.id} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm shadow-sm">
                <Wallet size={16} color={l.kind === "income" ? "#3d6b4f" : "#9e1b32"} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{l.category}{l.note ? ` · ${l.note}` : ""}</p>
                  <p className="text-[11px] text-[#8a7663]">{l.date}</p>
                </div>
                <span className="font-bold" style={{ color: l.kind === "income" ? "#3d6b4f" : "#9e1b32" }}>
                  {l.kind === "income" ? "+" : "-"}¥{l.amount.toLocaleString("zh-CN", { maximumFractionDigits: 2 })}
                </span>
                <DeleteBtn label="删除这笔账" onClick={() => run(() => api.deleteLedger({ id: l.id }))} />
              </li>
            ))}
          </ul>}
    </div>
  );
}

function HabitSection({ data, run }: { data: State; run: RunFn }) {
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const week = Array.from({ length: 7 }, (_, i) => addDays(mondayOf(today()), i));
  function streak(checks: string[]) {
    let s = 0;
    let d = checks.includes(today()) ? today() : addDays(today(), -1);
    while (checks.includes(d)) { s++; d = addDays(d, -1); }
    return s;
  }
  return (
    <div>
      <div className="mb-3 flex gap-2 rounded-2xl bg-white p-3 shadow-sm">
        <input aria-label="新习惯名称" value={name} onChange={(e) => setName(e.target.value)}
          placeholder="新习惯，如：每天剪一条视频" {...FIELDS.addHabit.name} className={inputCls} />
        <button type="button" aria-label="添加习惯" className={primaryBtn}
          onClick={async () => {
            if (!name.trim()) { setErr("先写习惯名称再添加。"); return; }
            setErr("");
            await run(() => api.addHabit({ name: name.trim() }), "习惯添加好了");
            setName("");
          }}><Plus size={18} /></button>
      </div>
      {err && <p className="mb-2 text-xs text-[#9e1b32]">{err}</p>}
      {data.habits.length === 0
        ? <Empty text="还没有习惯。加一个想坚持的小事，每天来打卡。" />
        : <ul className="space-y-2">
            {data.habits.map((h) => {
              const doneToday = h.checks.includes(today());
              return (
                <li key={h.id} className="rounded-2xl bg-white p-3 shadow-sm">
                  <div className="flex items-center gap-2">
                    <button type="button" aria-label={doneToday ? `取消${h.name}今日打卡` : `${h.name}今日打卡`}
                      aria-pressed={doneToday}
                      onClick={() => run(() => api.toggleHabitCheck({ habitId: h.id, date: today() }),
                        doneToday ? undefined : "打卡成功，继续保持")}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                        doneToday ? "bg-[#9e1b32] text-white" : "bg-[#f6ead9] text-[#c4a582]"}`}>
                      <Check size={18} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{h.name}</p>
                      <p className="flex items-center gap-1 text-[11px] text-[#8a7663]">
                        <Flame size={12} color="#d96c2c" /> 连续 {streak(h.checks)} 天 · 累计 {h.checks.length} 次
                      </p>
                    </div>
                    <DeleteBtn label={`删除习惯${h.name}`} onClick={() => run(() => api.deleteHabit({ id: h.id }))} />
                  </div>
                  <div className="mt-2 flex justify-between px-1">
                    {week.map((d) => (
                      <button key={d} type="button" aria-label={`${h.name} ${d} 打卡`}
                        aria-pressed={h.checks.includes(d)}
                        onClick={() => run(() => api.toggleHabitCheck({ habitId: h.id, date: d }))}
                        className="flex flex-col items-center gap-0.5">
                        <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] ${
                          h.checks.includes(d) ? "bg-[#e8b4b8] font-bold text-[#9e1b32]"
                            : d === today() ? "border-2 border-[#9e1b32] text-[#9e1b32]" : "bg-[#f6ead9] text-[#c4a582]"}`}>
                          {Number(d.slice(8))}
                        </span>
                        <span className="text-[9px] text-[#8a7663]">{weekdayOf(d).slice(1)}</span>
                      </button>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>}
    </div>
  );
}

function PlanPanel({ data, run, setToast }: {
  data: State; run: RunFn; setToast: (s: string) => void;
}) {
  const [tab, setTab] = useState("week");
  return (
    <div>
      <PanelTitle title="周计划 · 扭蛋 · 宠物" sub="完成任务得扭蛋币，抽收藏，照顾小猫" />
      <Tabs tabs={[
        { id: "week", label: "周计划" }, { id: "gacha", label: `扭蛋 (${data.tokens})` },
        { id: "pet", label: "宠物" },
      ]} value={tab} onChange={setTab} />
      {tab === "week" && <WeekSection data={data} run={run} setToast={setToast} />}
      {tab === "gacha" && <GachaSection data={data} run={run} setToast={setToast} />}
      {tab === "pet" && <PetSection data={data} run={run} setToast={setToast} />}
    </div>
  );
}

function WeekSection({ data, run, setToast }: {
  data: State; run: RunFn; setToast: (s: string) => void;
}) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [selected, setSelected] = useState(today());
  const [title, setTitle] = useState("");
  const [err, setErr] = useState("");
  const monday = addDays(mondayOf(today()), weekOffset * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const weekTasks = data.tasks.filter((t) => days.includes(t.date));
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" aria-label="上一周" onClick={() => setWeekOffset(weekOffset - 1)}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f6ead9]"><ChevronLeft size={18} /></button>
        <p className="text-sm font-bold">
          {monday.slice(5)} ~ {days[6]?.slice(5)}
          <span className="ml-2 text-xs font-normal text-[#8a7663]">
            完成 {weekTasks.filter((t) => t.done).length}/{weekTasks.length}
          </span>
        </p>
        <button type="button" aria-label="下一周" onClick={() => setWeekOffset(weekOffset + 1)}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f6ead9]"><ChevronRight size={18} /></button>
      </div>
      {weekOffset !== 0 && (
        <button type="button" onClick={() => { setWeekOffset(0); setSelected(today()); }}
          className="mb-2 text-xs font-medium text-[#9e1b32]">回到本周</button>
      )}
      <div className="mb-3 grid grid-cols-7 gap-1">
        {days.map((d) => {
          const count = data.tasks.filter((t) => t.date === d).length;
          const done = data.tasks.filter((t) => t.date === d && t.done).length;
          return (
            <button key={d} type="button" aria-label={`选择${d}`} aria-pressed={selected === d}
              onClick={() => setSelected(d)}
              className={`rounded-xl py-2 text-center ${selected === d ? "bg-[#9e1b32] text-white" : "bg-white text-[#5b4632] shadow-sm"}`}>
              <span className="block text-[10px]">{weekdayOf(d).slice(1)}</span>
              <span className="block text-sm font-bold">{Number(d.slice(8))}</span>
              <span className="block text-[9px] opacity-80">{count ? `${done}/${count}` : "·"}</span>
            </button>
          );
        })}
      </div>
      <div className="mb-3 flex gap-2 rounded-2xl bg-white p-3 shadow-sm">
        <input aria-label="新任务" value={title} onChange={(e) => setTitle(e.target.value)}
          placeholder={`给 ${selected.slice(5)} ${weekdayOf(selected)} 加个任务`} {...FIELDS.addTask.title} className={inputCls} />
        <button type="button" aria-label="添加任务" className={primaryBtn}
          onClick={async () => {
            if (!title.trim()) { setErr("先写任务内容再添加。"); return; }
            setErr("");
            await run(() => api.addTask({ date: selected, title: title.trim() }));
            setTitle("");
          }}><Plus size={18} /></button>
      </div>
      {err && <p className="mb-2 text-xs text-[#9e1b32]">{err}</p>}
      {days.map((d) => {
        const dayTasks = data.tasks.filter((t) => t.date === d);
        if (!dayTasks.length) return null;
        return (
          <div key={d} className="mb-2">
            <p className="mb-1 text-xs font-bold text-[#8a7663]">
              {d.slice(5)} {weekdayOf(d)}{d === today() ? " · 今天" : ""}
            </p>
            <ul className="space-y-1.5">
              {dayTasks.map((t) => (
                <li key={t.id} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 shadow-sm">
                  <button type="button" aria-label={t.done ? "取消完成任务" : "完成任务得扭蛋币"}
                    onClick={async () => {
                      const r = await run(() => api.toggleTask({ id: t.id, done: !t.done })) as
                        { tokenGranted: boolean } | null;
                      if (r?.tokenGranted) setToast("任务完成！获得 1 枚扭蛋币");
                    }}
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${
                      t.done ? "border-[#9e1b32] bg-[#9e1b32] text-white" : "border-[#e3d3ba] text-transparent"}`}>
                    <Check size={15} />
                  </button>
                  <span className={`min-w-0 flex-1 truncate text-sm ${t.done ? "text-[#c4a582] line-through" : "font-medium"}`}>
                    {t.title}
                  </span>
                  <DeleteBtn label="删除这个任务" onClick={() => run(() => api.deleteTask({ id: t.id }))} />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {weekTasks.length === 0 && <Empty text="本周还没有任务。排好拍摄和发布，完成后能抽扭蛋。" />}
    </div>
  );
}

function GachaSection({ data, run, setToast }: {
  data: State; run: RunFn; setToast: (s: string) => void;
}) {
  const [shaking, setShaking] = useState(false);
  const [result, setResult] = useState<{ name: string; rarity: string; icon: string } | null>(null);
  const [err, setErr] = useState("");
  return (
    <div>
      <div className="mb-3 rounded-2xl bg-white p-4 text-center shadow-sm">
        <div className={shaking ? "anim-gacha inline-block" : "inline-block"}>
          <Gift size={64} color="#9e1b32" />
        </div>
        <p className="mt-1 flex items-center justify-center gap-1 text-sm font-bold">
          <Coins size={16} color="#c98a12" /> 扭蛋币 {data.tokens} 枚
        </p>
        <p className="text-xs text-[#8a7663]">完成周计划任务 +1 枚 · 抽一次消耗 1 枚</p>
        {result && (
          <div className="anim-bubble mx-auto mt-3 flex max-w-[260px] items-center gap-3 rounded-2xl bg-[#f6ead9] p-3 text-left">
            <span style={{ color: RARITY_COLOR[result.rarity] }}>{GACHA_ICONS[result.icon] ?? <Star size={22} />}</span>
            <span>
              <span className="block text-sm font-bold">{result.name}</span>
              <span className="text-xs font-medium" style={{ color: RARITY_COLOR[result.rarity] }}>
                {result.rarity} · 已存入收藏
              </span>
            </span>
          </div>
        )}
        {err && <p className="mt-2 text-xs text-[#9e1b32]">{err}</p>}
        <button type="button" disabled={shaking} className={`${primaryBtn} mt-3 w-full`}
          onClick={async () => {
            setErr(""); setResult(null); setShaking(true);
            const r = await run(() => api.drawGacha({})) as
              { ok: boolean; error: string | null; item: { name: string; rarity: string; icon: string } | null } | null;
            setTimeout(() => setShaking(false), 700);
            if (r?.ok && r.item) {
              setResult(r.item);
              if (r.item.rarity === "传说" || r.item.rarity === "史诗") setToast(`抽到了${r.item.rarity}！`);
            } else if (r?.error) setErr(r.error);
          }}>
          {shaking ? "扭蛋转动中…" : "抽一次扭蛋"}
        </button>
      </div>
      <p className="mb-2 text-sm font-bold">收藏柜（{data.gacha.length}）</p>
      {data.gacha.length === 0
        ? <Empty text="收藏柜还空着。完成任务攒扭蛋币，来抽第一件吧。" />
        : <div className="grid grid-cols-3 gap-2">
            {data.gacha.map((g) => (
              <div key={g.id} className="rounded-2xl bg-white p-3 text-center shadow-sm">
                <span className="flex justify-center" style={{ color: RARITY_COLOR[g.rarity] }}>
                  {GACHA_ICONS[g.icon] ?? <Star size={22} />}
                </span>
                <p className="mt-1 text-xs font-bold leading-tight">{g.name === "红围巾小徽章" ? "豆姐小徽章" : g.name}</p>
                <p className="text-[10px] font-medium" style={{ color: RARITY_COLOR[g.rarity] }}>
                  {g.rarity} · {fmtTime(g.createdAt).split(" ")[0]}
                </p>
              </div>
            ))}
          </div>}
    </div>
  );
}

function PetSection({ data, run, setToast }: {
  data: State; run: RunFn; setToast: (s: string) => void;
}) {
  const pet = data.pet;
  const [name, setName] = useState(pet.name);
  const [message, setMessage] = useState("");
  const moodText = pet.hunger < 30 ? "肚子饿得咕咕叫"
    : pet.energy < 25 ? "困得眼睛都睁不开了"
    : pet.mood < 35 ? "有点闷闷不乐"
    : pet.mood > 75 ? "心情超好，尾巴竖得高高的" : "安安静静陪着你";
  async function act(action: "feed" | "play" | "rest" | "rename") {
    const r = await run(() => api.petAction(
      action === "rename" ? { action, name: name.trim() } : { action },
    )) as { message: string } | null;
    if (r?.message) { setMessage(r.message); setToast(r.message); }
  }
  const bars = [
    { label: "饱腹", value: pet.hunger, color: "#d96c2c" },
    { label: "心情", value: pet.mood, color: "#e5486c" },
    { label: "精力", value: pet.energy, color: "#2c7c9e" },
  ];
  return (
    <div>
      <div className="mb-3 rounded-2xl bg-white p-4 text-center shadow-sm">
        <Cat size={84} color="#5b4632" className="anim-pet mx-auto" />
        <p className="mt-1 text-base font-bold">{pet.name}
          <span className="ml-2 rounded-full bg-[#f6ead9] px-2 py-0.5 text-xs text-[#8a5a34]">
            Lv.{pet.level} · 经验 {pet.exp}
          </span>
        </p>
        <p className="text-xs text-[#8a7663]">{moodText} · 状态会随时间慢慢变化</p>
        <div className="mx-auto mt-3 max-w-[300px] space-y-2 text-left">
          {bars.map((b) => (
            <div key={b.label} className="flex items-center gap-2">
              <span className="w-8 text-xs font-medium">{b.label}</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#f6ead9]">
                <div className="h-full rounded-full transition-all" style={{ width: `${b.value}%`, background: b.color }} />
              </div>
              <span className="w-8 text-right text-xs text-[#8a7663]">{b.value}</span>
            </div>
          ))}
        </div>
        {message && <p className="mt-3 text-xs text-[#9e1b32]">{message}</p>}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button type="button" onClick={() => act("feed")}
            className="flex flex-col items-center gap-1 rounded-2xl bg-[#f6ead9] py-3 text-sm font-bold text-[#5b4632]">
            <Fish size={20} /> 喂食
          </button>
          <button type="button" onClick={() => act("play")}
            className="flex flex-col items-center gap-1 rounded-2xl bg-[#f6ead9] py-3 text-sm font-bold text-[#5b4632]">
            <PawPrint size={20} /> 玩耍
          </button>
          <button type="button" onClick={() => act("rest")}
            className="flex flex-col items-center gap-1 rounded-2xl bg-[#f6ead9] py-3 text-sm font-bold text-[#5b4632]">
            <Moon size={20} /> 休息
          </button>
        </div>
      </div>
      <div className="flex gap-2 rounded-2xl bg-white p-3 shadow-sm">
        <input aria-label="宠物名字" value={name} onChange={(e) => setName(e.target.value)}
          {...FIELDS.petAction.name} className={inputCls} />
        <button type="button" className={`${primaryBtn} shrink-0`}
          onClick={() => name.trim() && act("rename")}>改名</button>
      </div>
    </div>
  );
}

function NewsPanel({ data, run, setToast }: {
  data: State; run: RunFn; setToast: (s: string) => void;
}) {
  const [tab, setTab] = useState("weather");
  const [city, setCity] = useState(data.settings["city"] ?? "");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const weather = data.weather;
  const news = data.news;

  async function refreshWeather(args: { city?: string; lat?: number; lon?: number }) {
    setBusy("weather"); setErr("");
    const r = await run(() => api.refreshWeather(args)) as
      { ok: boolean; error: string | null } | null;
    setBusy("");
    if (r?.ok) setToast("天气更新好了");
    else if (r?.error) setErr(r.error);
  }
  function locate() {
    if (!navigator.geolocation) { setErr("这个设备不支持定位，请手动输入城市。"); return; }
    setBusy("locate"); setErr("");
    navigator.geolocation.getCurrentPosition(
      (pos) => { void refreshWeather({ lat: pos.coords.latitude, lon: pos.coords.longitude, city: "当前位置" }); },
      () => { setBusy(""); setErr("定位失败，请手动输入城市名。"); },
      { timeout: 8000 },
    );
  }

  return (
    <div>
      <PanelTitle title="天气与 AI 新闻" sub="出门前看天气，拍摄前看行业动态" />
      <Tabs tabs={[{ id: "weather", label: "天气预报" }, { id: "news", label: "AI 新闻" }]}
        value={tab} onChange={setTab} />
      {tab === "weather" ? (
        <div>
          <div className="mb-3 flex gap-2">
            <input aria-label="城市名" value={city} onChange={(e) => setCity(e.target.value)}
              placeholder="输入城市，如：上海" {...FIELDS.refreshWeather.city} className={inputCls} />
            <button type="button" className={`${primaryBtn} shrink-0`} disabled={busy === "weather"}
              onClick={() => city.trim() ? refreshWeather({ city: city.trim() }) : setErr("先输入城市名。")}>
              {busy === "weather" ? "查询中…" : "查询"}
            </button>
            <button type="button" aria-label="使用当前位置" disabled={busy === "locate"}
              onClick={locate}
              className="flex shrink-0 items-center gap-1 rounded-xl bg-[#f6ead9] px-3 py-2 text-sm font-bold text-[#5b4632]">
              <MapPin size={16} /> 定位
            </button>
          </div>
          {err && <p className="mb-2 text-xs text-[#9e1b32]">{err}</p>}
          {weather ? (
            <div>
              <div className="mb-3 rounded-2xl bg-gradient-to-br from-[#2c7c9e] to-[#4aa3c4] p-4 text-white shadow-sm">
                <p className="flex items-center gap-1 text-sm font-medium">
                  <MapPin size={14} /> {weather.city}{weather.country ? ` · ${weather.country}` : ""}
                </p>
                <p className="mt-1 text-5xl font-bold">{Math.round(weather.current.temp)}°</p>
                <p className="mt-1 text-sm">
                  {weather.current.desc} · 湿度 {weather.current.humidity}% · 风速 {Math.round(weather.current.wind)} km/h
                </p>
                <p className="mt-2 text-[11px] opacity-80">
                  数据来源 Open-Meteo · 更新于 {fmtTime(weather.fetchedAt)}
                </p>
              </div>
              <ul className="space-y-1.5">
                {weather.daily.map((d, i) => (
                  <li key={d.date} className="flex items-center justify-between rounded-xl bg-white px-3 py-2.5 text-sm shadow-sm">
                    <span className="font-medium">{i === 0 ? "今天" : `${d.date.slice(5)} ${weekdayOf(d.date)}`}</span>
                    <span className="text-[#5b4632]">{d.desc}</span>
                    <span className="text-xs text-[#8a7663]">降水 {Math.round(d.rain)}%</span>
                    <span className="font-bold">{Math.round(d.low)}° ~ {Math.round(d.high)}°</span>
                  </li>
                ))}
              </ul>
              <button type="button" disabled={busy === "weather"}
                onClick={() => refreshWeather({ city: weather.city })}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#f6ead9] py-2.5 text-sm font-bold text-[#5b4632]">
                <RefreshCw size={15} className={busy === "weather" ? "animate-spin" : ""} /> 刷新天气
              </button>
            </div>
          ) : (
            <Empty text="暂无天气数据。输入城市或点定位，马上为你查真实天气。" />
          )}
        </div>
      ) : (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs text-[#8a7663]">
              {news ? `更新于 ${fmtTime(news.fetchedAt)} · 每日自动刷新` : "尚未获取"}
            </p>
            <button type="button" disabled={busy === "news"}
              onClick={async () => {
                setBusy("news"); setErr("");
                const r = await run(() => api.refreshNews({})) as
                  { ok: boolean; error: string | null } | null;
                setBusy("");
                if (r?.ok) setToast("AI 新闻更新好了");
                else if (r?.error) setErr(r.error);
              }}
              className="flex items-center gap-1 rounded-full bg-[#f6ead9] px-3 py-1.5 text-xs font-bold text-[#5b4632]">
              <RefreshCw size={13} className={busy === "news" ? "animate-spin" : ""} />
              {busy === "news" ? "搜集中…" : "刷新新闻"}
            </button>
          </div>
          {err && <p className="mb-2 text-xs text-[#9e1b32]">{err}</p>}
          {!news || news.items.length === 0
            ? <Empty text="暂无 AI 新闻。点右上角刷新，从公开来源搜集最新动态。" />
            : <ul className="space-y-2">
                {news.items.map((n, i) => (
                  <li key={`${n.url}-${i}`} className="rounded-2xl bg-white p-3 shadow-sm">
                    <a href={n.url} target="_blank" rel="noreferrer"
                      className="text-sm font-bold leading-snug text-[#2b2118] underline decoration-[#e8b4b8] decoration-2 underline-offset-2">
                      {n.title}
                    </a>
                    {n.snippet && <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#8a7663]">{n.snippet}</p>}
                    <p className="mt-1.5 text-[11px] font-medium text-[#2c7c9e]">
                      {n.source}{n.date ? ` · ${n.date}` : ""}
                    </p>
                  </li>
                ))}
              </ul>}
        </div>
      )}
    </div>
  );
}

function ChatPanel({ data, run, charId, charName, charImg }: {
  data: State; run: RunFn; charId: CharId; charName: string; charImg: string;
}) {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [pending, setPending] = useState("");
  const messages = data.chat.filter((m) => m.character === charId);
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, sending]);

  async function send(text: string) {
    const msg = text.trim();
    if (!msg || sending) return;
    setInput("");
    setPending(msg);
    setSending(true);
    await run(() => api.chatSend({ character: charId, message: msg }));
    setPending("");
    setSending(false);
  }
  const choices = ["今天拍摄顺利吗，陪我复盘一下", "帮我想个抖音选题", "夸夸我，给我打打气"];

  return (
    <div className="flex min-h-[46dvh] flex-col">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img src={charImg} alt="" className="h-11 w-11 rounded-full object-cover object-top ring-2 ring-[#e8b4b8]" />
          <div>
            <p className="text-base font-bold leading-tight">{charName}</p>
            <p className="text-[11px] text-[#8a7663]">{CHARACTERS[charId].title}</p>
          </div>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={() => run(() => api.clearChat({ character: charId }), "聊天记录清空了")}
            className="text-xs font-medium text-[#c4a582]">清空记录</button>
        )}
      </div>
      <div ref={scrollRef} className="max-h-[34dvh] min-h-[180px] flex-1 space-y-2.5 overflow-y-auto rounded-2xl bg-white/70 p-3">
        {messages.length === 0 && !pending && (
          <div className="rounded-2xl bg-[#2b2118]/85 p-3.5 text-white">
            <p className="text-xs font-bold text-[#e8b4b8]">{charName}</p>
            <p className="mt-1 text-sm leading-relaxed">
              {CHARACTERS[charId].lines[0]} 有什么想聊的，或者选下面的话题开始。
            </p>
          </div>
        )}
        {messages.map((m) => m.role === "char" ? (
          <div key={m.id} className="max-w-[88%] rounded-2xl bg-[#2b2118]/85 p-3 text-white">
            <p className="text-[11px] font-bold text-[#e8b4b8]">{charName}</p>
            <p className="mt-0.5 text-sm leading-relaxed">{m.content}</p>
          </div>
        ) : (
          <div key={m.id} className="ml-auto max-w-[85%] rounded-2xl bg-[#9e1b32] p-3 text-white">
            <p className="text-sm leading-relaxed">{m.content}</p>
          </div>
        ))}
        {pending && (
          <div className="ml-auto max-w-[85%] rounded-2xl bg-[#9e1b32]/70 p-3 text-white">
            <p className="text-sm leading-relaxed">{pending}</p>
          </div>
        )}
        {sending && (
          <p className="animate-pulse text-xs text-[#8a7663]">{charName} 正在想怎么回你…</p>
        )}
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {choices.map((c) => (
          <button key={c} type="button" disabled={sending} onClick={() => send(c)}
            className="rounded-full bg-[#f6ead9] px-3 py-1.5 text-xs font-medium text-[#5b4632] disabled:opacity-50">
            {c}
          </button>
        ))}
      </div>
      <form className="mt-2.5 flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
        <input aria-label="想对她说的话" value={input} onChange={(e) => setInput(e.target.value)}
          placeholder={`对${charName}说点什么…`} {...FIELDS.chatSend.message} className={inputCls} />
        <button type="submit" aria-label="发送" disabled={sending || !input.trim()}
          className={`${primaryBtn} flex shrink-0 items-center gap-1`}>
          <Send size={16} /> 发送
        </button>
      </form>
    </div>
  );
}
