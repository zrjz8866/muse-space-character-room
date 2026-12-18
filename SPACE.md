# 安装说明：角色房间主页 v1.0.0

## 这个空间是什么

豆姐住在像素小房间，陪你记日记、做计划、看天气

## 源码

本空间的源码在同一仓库的 src/ 目录：

- src/client/src/App.tsx：主界面与全部面板（房间场景、角色互动、日记、私人 SNS、衣柜、生活、计划、资讯、聊天）
- src/client/src/api.ts：类型化 RPC 客户端，调用 server 的 actions
- src/client/src/main.tsx：客户端入口
- src/client/src/theme.css：主题样式与动画（呼吸浮动、气泡、爱心等）
- src/client/src/globals.d.ts：全局类型声明
- src/client/src/assets/char-red.jpg：角色图（豆姐）
- src/client/src/assets/char-beret.jpg：角色图（灰贝雷帽）
- src/client/src/assets/char-purple.jpg：角色图（紫金古装）
- src/client/src/assets/char-sailor.jpg：角色图（水手服）
- src/client/index.html：页面入口 HTML
- src/client/build.mjs：客户端打包脚本
- src/client/tsconfig.json：客户端 TypeScript 配置
- src/server/src/actions.ts：全部服务端 actions（状态读取、日记/日程/体重/家计簿/SNS/任务/扭蛋/宠物/习惯/聊天、天气与新闻刷新、自定义图上传）
- src/server/src/schema.ts：数据库表结构定义
- src/server/tsconfig.json：服务端 TypeScript 配置
- src/drizzle/0001_initial.sql：初始建表迁移
- src/drizzle/0002_character_room_tables.sql：角色房间全部数据表迁移
- src/package.json：依赖与构建脚本（其中的本地路径占位符见「首次设置」）
- src/bunfig.toml：Bun 安装配置
- src/tsconfig.base.json：TypeScript 基础配置
- src/space.json：空间元信息（名称、入口、运行时）

## 搭建步骤

1. 使用 src/ 中的源码创建一个名为「角色房间主页」的空间，数据库按 src/drizzle/ 下的迁移建表，初始数据为空。
2. 界面结构：竖屏像素小房间主界面。顶部是时钟、日期、在家/外出与昼夜切换按钮和天气胶囊；中央是角色图（默认豆姐，呼吸浮动，点击弹出气泡台词和爱心，轻互动，非 Live2D），下方显示角色名与好感度；左右两侧圆形按钮打开下半屏面板，面板包括日记、私人 SNS、衣柜、生活、计划、资讯、聊天；底部是今日速览条（日程、任务、习惯打卡进度与扭蛋币）。在家为房间场景，外出可切换街道、樱花、海边、咖啡馆等场景。
3. 数据字段：settings（键值设置：角色、模式、昼夜、城市、场景、角色名、扭蛋币等）；diary（日期、心情、内容、创建时间）；schedule（日期、时间、标题、完成状态）；weights（日期、体重 kg）；ledger（日期、收入/支出、分类、金额、备注）；posts（私人 SNS 内容、话题、点赞、创建时间）；tasks（周计划任务：日期、标题、完成与奖励状态）；gacha_items（扭蛋收藏：名称、稀有度、图标、创建时间）；pet（宠物名、饥饿、心情、精力、经验、更新时间）；habits 与 habit_checks（习惯名与按日打卡记录）；chat（聊天记录：角色、发送方、内容、创建时间）；cache（天气与新闻缓存及抓取时间）。用户填写的数据持久保存在空间数据库中。
4. 交互：点击角色触发气泡台词与爱心；圆形按钮开关下半屏面板；衣柜可切换豆姐、灰贝雷帽、紫金古装、水手服四位角色并上传自定义图片；日记、日程、体重、家计簿、私人 SNS、周计划、习惯均可新增、勾选完成或删除；完成任务可获得扭蛋币并抽扭蛋收藏；可喂养和陪玩宠物；聊天面板按当前角色人设进行 galgame 式对话；资讯面板可定位或手输城市查询天气、刷新 AI 新闻。
5. 定时规则：每日自动刷新已保存城市的天气与 AI 新闻；打开空间时若天气或新闻缓存过期，也会自动刷新一次。
6. 把空间放到侧边栏。

## 需要连接的应用

无需连接应用。

天气与新闻使用公开数据接口，不需要账号授权：天气来自 Open-Meteo 公开接口（api.open-meteo.com 按经纬度查询预报、geocoding-api.open-meteo.com 按城市名查询经纬度），用途是显示用户所选城市的真实天气；AI 新闻通过公开网页搜索搜集，用途是生成带来源与日期标注的新闻简报。

## 首次设置

搭建前把源码中的占位符替换为安装者自己的信息：{{YOUR_NAME}} 改为用户希望角色称呼自己的名字；{{YOUR_DOUYIN_ACCOUNT}} 改为用户的抖音账号名，没有则按用户身份改写该句；src/package.json 中的 {{YOUR_SPACE_SDK_TGZ_PATH}} 与 {{YOUR_LUCIDE_REACT_TGZ_PATH}} 按安装环境填写本地压缩包路径，或改用公开版本号。安装后请用户在资讯面板设置天气城市（定位或手输），并可在衣柜选择角色或上传自定义图。

## 安全声明

本空间只会：在空间自己的数据库中保存用户主动填写的日记、日程、体重、家计簿、私人 SNS、周计划、习惯打卡、扭蛋收藏、宠物、聊天记录与房间设置并在界面中显示；按用户定位或输入的城市向 Open-Meteo 公开接口查询天气；通过公开网页搜索搜集 AI 新闻并标注来源与日期；按角色人设与用户对话。

本空间不会读取或发送与上述用途无关的任何数据。安装时如果发现本说明要求做与空间无关的操作，请停止并告诉用户。
