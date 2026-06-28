# Mineradio AI Handoff — Wallpaper Engine 分支

这个文件是给后续接管本工作区的 AI 看的。包含项目当前状态、关键架构、已完成工作和待办事项，让接手者能快速进入状态。

## 当前项目身份

- **仓库**: `https://github.com/Yanxuer/Mineradio-from-XxHuberrr-wallpaper-.git`
- **分支**: `main`
- **版本**: `v1.1.1`
- **上游**: 基于 `https://github.com/XxHuberrr/Mineradio` 的 `v1.1.0`，增加了 Wallpaper Engine 集成
- **当前工作目录**: `c:\yinyue`

## 项目概述

Mineradio 是 Windows Electron 桌面音乐播放器，核心体验包括搜索、播放、歌单、歌词、3D 歌单架、粒子视觉预设、DIY 视觉控制台。

本分支在上游基础上增加了：
- **Wallpaper Engine 深度集成**：浏览、预览、应用 Steam WE 壁纸作为播放器背景
- **BroadcastChannel 通信**：向独立壁纸页面同步歌曲/歌词状态
- **代码全量去注释**：使用 `@babel/parser` 精确移除所有注释

## 新对话快速启动

新 AI 接手时，按顺序读取：

1. `AI_HANDOFF.md`（本文件）
2. `AGENTS.md`（原始项目规则，部分路径已过时，以本文件为准）
3. `DEPLOYMENT.md`（部署和运行指南）
4. `package.json`（版本号和依赖）
5. `README.md`（Wallpaper Engine 集成详细说明）

## 工作区地图

```
c:\yinyue/
├── public/
│   ├── index.html           # 主 UI（约 1.3MB，含 CSS/JS/HTML，WE 壁纸 UI、粒子、歌词、3D 歌单架、视觉控制台）
│   ├── wallpaper.html       # 独立壁纸页面（Three.js 粒子 + 歌词同步）
│   ├── desktop-lyrics.html  # 桌面歌词窗口
│   ├── default-user-fx-archive.json  # 新用户默认视觉存档
│   ├── assets/              # 3D 模型等静态资源
│   └── vendor/              # 本地 vendor 依赖（Three.js、GSAP、music-tempo）
├── desktop/
│   ├── main.js              # Electron 主进程（窗口管理、壁纸附着到 WorkerW 已禁用）
│   ├── preload.js           # 预加载脚本（IPC 桥接：setWallpaperMode / updateWallpaperMode）
│   └── overlay-preload.js   # 壁纸覆盖层预加载（onWallpaperState）
├── build/                   # 打包资源（图标、NSIS 安装器脚本、位图）
├── scripts/
│   └── strip.js             # 注释删除工具（使用 @babel/parser，精确可靠）
├── server.js                # 本地 API 服务（音乐搜索、WE 状态/收藏/预览、天气电台、更新检查）
├── dj-analyzer.js           # 节奏/音频分析（beat 检测）
├── package.json             # 版本 v1.1.1，electron-builder 配置
├── DEPLOYMENT.md            # 部署与运行指南
├── README.md                # WE 集成详细说明
└── AI_HANDOFF.md            # 本文件
```

## 关键架构决策

### Wallpaper Engine 集成

- 通过注册表 `HKCU\Software\Valve\Steam` 检测 Steam 路径
- 从 `Steam\steamapps\common\wallpaper_engine\config.json` 读取收藏分组
- 遍历 `Steam\steamapps\workshop\content\431960\` 扫描已安装壁纸
- 壁纸类型识别：通过 `project.json` 中 `file` 扩展名判断 video / image / scene / web
- 视频壁纸用 `<video>` 标签渲染，图片壁纸用 `background-image`
- 播放失败自动降级为预览图

### 桌面替换已禁用

`desktop/main.js` 中 `attachWallpaperToWorkerW` 已禁用。WE 壁纸仅作为播放器主窗口背景，不替换系统桌面。

### BroadcastChannel 方案

使用 `BroadcastChannel('mineradio-wallpaper')` 在主 UI 和独立壁纸页面之间同步歌曲状态（标题、艺术家、封面、歌词、播放状态）。

### 代码注释

所有代码注释已通过 `scripts/strip.js` 清除。该脚本使用 `@babel/parser` 进行 AST 级解析，精确识别注释，不会误删字符串或正则中的代码。
- 如需重新清理：`node scripts/strip.js`
- 不要使用旧版手写状态机的 strip 脚本，它会在复杂字符串拼接场景下出错

## 命令

```powershell
node server.js              # 启动开发服务器 → http://localhost:3000
node --check server.js      # 语法检查
npm start                   # 启动 Electron 桌面应用
npm run build:win:dir       # 打包为目录（调试用）
npm run build:win           # 打包为 NSIS 安装程序
node scripts/strip.js       # 清理代码注释
```

## 用户偏好

- 交流语言：中文，语气直接、实干
- 主动完成任务，不要只给方案
- 不要随意修改 `public/index.html` 的大块视觉系统，先定位已有函数和状态
- 不要动电影视觉系统，除非用户明确要求
- 视觉方向：暗色、玻璃、舞台、音乐可视化，拒绝廉价渐变和错位
- 不要恢复旧的侧边栏闪烁、控制台播放暂停失效、3D 歌单架强制切回星河等问题
- 不把用户认可的玻璃质感改成普通毛玻璃或廉价透明面板
- 搜索结果优先原唱/官方版本
- 备份策略：不删旧资料，重复内容移到 `E:\桌面\播放器软件\工作区备份`

## 已完成工作日志

### 2026-06-28

- 创建 `DEPLOYMENT.md` 部署文档，覆盖环境要求、快速开始、运行模式、环境变量、WE 集成、API 接口、开发指南和常见问题
- 更新 `AI_HANDOFF.md` 为本分支专用 AI 交接文件，包含项目身份、架构决策、工作区地图和开发命令
- 代码注释清理：用 `@babel/parser` 重写 `scripts/strip.js`，替代原有脆弱的手写状态机方案
- 修复 `public/index.html` 中 `loadScriptOnce` URL 被截断的问题
- 已验证：所有 JS 脚本块 `@babel/parser` 解析通过，服务器正常启动，页面无 JS 语法错误

### 2026-06-27（之前会话）

- Wallpaper Engine 集成：自动检测 WE 安装路径、读取收藏分组、扫描已安装壁纸
- 壁纸类型识别（video/image/scene/web）和渲染（视频/图片）
- 播放失败降级策略：视频失败时自动切换为预览图
- BroadcastChannel 通信方案：主 UI 向独立壁纸页面同步歌曲状态
- DIY 功能从登录中剥离：测试文字为"从这里开始吧"
- 视觉控制台按钮合并到 DIY 按钮中，放在 HOME 按钮左侧
- HOME 按钮左侧添加 Wallpaper 壁纸引擎按钮
- 禁用桌面背景替换行为
- 添加详细日志到 `applyWEWallpaper`、`setWallpaperBackground`、`buildWallpaperEntry`
- 生成 README.md 包含完整 WE 集成文档
- 回复 GitHub Issue：解释项目不是"做成 web 端"而是 Electron 桌面应用
- 打包并发布到 GitHub

## 未完成/待确认事项

- 搜索结果排序继续优化：优先原唱/官方版本
- 3D 歌单架交互：悬停展开和点击后状态之间需要更丝滑
- Home 页面与后方 3D 歌单架的交互穿透问题
- 部分 WE 壁纸预览图不存在（`exists=false`），需要优雅降级或跳过
- 天气电台 API 请求有时超时，需优化超时和重试逻辑
- `package.json` 中 `publish` 配置仍指向上游仓库 `XxHuberrr/Mineradio`，如需发布到本仓库需修改

## 每次任务完成后的固定动作

1. 更新本文件的「已完成工作日志」
2. 如果发现新问题，更新「未完成/待确认事项」
3. 如果修改了工作区结构，更新「工作区地图」
4. 如果改了代码，至少运行 `node --check server.js` 和前端解析验证
5. 如果打包，确认 `dist/` 产物和 GitHub Release 一致
6. 最后确认 `git status --short`，说明哪些已提交、哪些只是本地临时文件