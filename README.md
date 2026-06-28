# Mineradio — Wallpaper Engine 集成

基于 [Mineradio](https://github.com/XxHuberrr/Mineradio) 的沉浸式音乐播放器，深度集成 Steam Wallpaper Engine（壁纸引擎），支持在播放器主窗口内直接浏览、预览和应用 WE 壁纸作为背景。

---

## 目录

- [项目架构](#项目架构)
- [Wallpaper Engine 集成概述](#wallpaper-engine-集成概述)
- [API 接口](#api-接口)
- [前端 UI](#前端-ui)
- [独立壁纸页面](#独立壁纸页面)
- [Electron 桌面集成](#electron-桌面集成)
- [通信方案](#通信方案)
- [文件清单](#文件清单)
- [开发指南](#开发指南)
- [常见问题](#常见问题)

---

## 项目架构

```
mineradio/
├── public/
│   ├── index.html          # 主 UI（含 WE 收藏 UI、壁纸渲染、BroadcastChannel）
│   └── wallpaper.html      # 独立壁纸页面（Three.js 粒子 + 歌词同步）
├── desktop/
│   ├── main.js             # Electron 主进程（壁纸窗口管理，当前已禁用）
│   ├── preload.js          # 预加载脚本（暴露 setWallpaperMode / updateWallpaperMode）
│   └── overlay-preload.js  # 壁纸窗口预加载（暴露 onWallpaperState）
├── server.js               # 本地 API 服务（WE 状态、收藏、预览路由）
├── package.json            # 项目配置（electron-builder 打包）
└── README.md               # 本文档
```

---

## Wallpaper Engine 集成概述

本项目的 WE 集成实现以下能力：

| 功能 | 说明 | 状态 |
|------|------|------|
| 自动检测 WE 安装路径 | 通过注册表 + 常见安装目录扫描 | ✅ |
| 读取 WE 收藏分组 | 解析 config.json 中的收藏列表和最近使用 | ✅ |
| 扫描全部已安装壁纸 | 遍历 workshop 目录，列出所有订阅壁纸 | ✅ |
| 壁纸类型识别 | 区分 video / image / scene / web / unknown | ✅ |
| 视频壁纸渲染 | 在主窗口播放视频背景 | ✅ |
| 图片壁纸渲染 | 在主窗口显示图片背景 | ✅ |
| 播放失败降级 | 视频播放失败时自动切换为预览图 | ✅ |
| BroadcastChannel 通信 | 向独立壁纸页面同步歌曲状态 | ✅ |
| Electron 桌面壁纸窗口 | 附着到 WorkerW（当前已禁用，不替换系统壁纸） | ⛔ 禁用 |

### 禁用桌面替换说明

Electron 版原本支持创建独立 BrowserWindow 并通过 `attachWallpaperToWorkerW` 附着到 Windows 桌面（WorkerW）。该功能会在应用 WE 壁纸时替换系统桌面背景，现已禁用。

- 禁用原因：用户使用 WE 壁纸仅为播放器主窗口背景，不应影响系统桌面
- 禁用的代码：`desktop/main.js` 中 `mineradio-wallpaper-set-enabled` 和 `mineradio-wallpaper-update` 两个 IPC 处理器已改为空操作
- 前端 `setWallpaperBackground` 函数不再设置 `fx.wallpaperMode = true`

---

## API 接口

所有 WE 相关 API 由 `server.js` 提供，运行在 `http://localhost:3000`（Electron 中为动态端口）。

### 1. 检测 WE 状态

```
GET /api/wallpaper-engine/status
```

返回 WE 安装路径、配置信息、收藏分组列表。

**响应示例：**

```json
{
  "installed": true,
  "hasConfig": true,
  "config": {
    "workshopDir": "D:/Steam/steamapps/workshop/content/431960",
    "collections": [
      { "name": "所有壁纸", "count": 120, "_scanAll": true },
      { "name": "我的收藏", "count": 15, "wallpaperIds": [...], "localPaths": [...] }
    ]
  }
}
```

### 2. 读取收藏壁纸列表

```
GET /api/wallpaper-engine/collection?index=0
```

返回指定分组下的壁纸列表，包含壁纸名称、类型、预览图 URL、视频 URL、图片 URL。

**响应示例：**

```json
{
  "index": 0,
  "name": "我的收藏",
  "wallpapers": [
    {
      "id": "1234567890",
      "name": "梦幻星河",
      "type": "video",
      "projectPath": "D:/Steam/.../project.json",
      "previewUrl": "/api/wallpaper-engine/preview?path=...&preview=preview.jpg",
      "videoUrl": "/api/wallpaper-engine/preview?path=...&video=scene.mp4",
      "imageUrl": null
    }
  ]
}
```

### 3. 获取壁纸预览/媒体文件

```
GET /api/wallpaper-engine/preview?path=<project.json路径>&preview=<预览文件名>
GET /api/wallpaper-engine/preview?path=<project.json路径>&video=<视频文件名>
GET /api/wallpaper-engine/preview?path=<project.json路径>&image=<图片文件名>
```

直接返回文件内容，支持 MIME 类型：`image/jpeg`、`image/png`、`image/gif`、`video/mp4`、`video/webm`。

---

## 前端 UI

WE 壁纸 UI 位于 DIY 控制面板的 "Wallpaper Engine" 分区（`public/index.html`）。

### 界面结构

```
┌─ Wallpaper Engine ──────────────────────┐
│  收藏壁纸                                │
│  ┌─ 壁纸网格 (3列) ───────────────────┐ │
│  │ ┌──────┐ ┌──────┐ ┌──────┐        │ │
│  │ │ 缩略图│ │ 缩略图│ │ 缩略图│        │ │
│  │ │ 名称  │ │ 名称  │ │ 名称  │        │ │
│  │ └──────┘ └──────┘ └──────┘        │ │
│  └────────────────────────────────────┘ │
│  [检测 Wallpaper Engine]  已应用: xxx   │
│  需关闭 WE 再读取收藏；仅限本地自用      │
└─────────────────────────────────────────┘
```

### 关键前端函数

| 函数 | 位置（行号） | 说明 |
|------|-------------|------|
| `initWallpaperEngine()` | ~2823 | 请求 WE 状态并初始化 |
| `loadWallpaperCollection(index)` | ~2856 | 加载指定分组的壁纸列表 |
| `renderWallpaperCollectionUI(activeIndex)` | ~2880 | 渲染收藏标签页 + 壁纸网格 |
| `applyWEWallpaper(colIndex, wpIndex)` | ~2958 | 点击壁纸应用到主窗口背景 |
| `setWallpaperBackground(wp)` | ~2994 | 在主窗口渲染视频/图片壁纸 |
| `fallbackToPreview(wp, vid, container)` | ~2975 | 视频播放失败时降级为预览图 |
| `initWallpaperChannel()` | ~2755 | 初始化 BroadcastChannel |
| `broadcastWallpaperState()` | ~2767 | 向壁纸页面广播歌曲状态 |

### CSS 样式

- `.we-tab-row` — 壁纸分组标签页容器（水平滚动）
- `.we-grid` — 壁纸网格布局（3列）
- `.we-item` — 单个壁纸卡片（圆角、悬浮效果）
- `.we-thumb` — 壁纸缩略图容器（16:9）
- `.we-name` — 壁纸名称（单行省略）
- `body.custom-background-override` — 壁纸背景覆盖模式
- `body.custom-background-video` — 视频背景模式
- `body.custom-background-flat` — 纯图片背景模式

### 壁纸渲染逻辑（setWallpaperBackground）

```
收到壁纸对象 wp
  → 清除旧的背景模式（body class + #custom-bg）
  → 判断壁纸类型:
     ├─ type === 'video' 且有 videoUrl
     │    → 创建/设置 <video> 元素
     │    → 尝试播放，失败则 fallbackToPreview()
     ├─ 有 imageUrl 或 previewUrl
     │    → 设置 #custom-bg 的 backgroundImage
     │    → 用 Image() 对象验证加载
     └─ 无可用资源
          → showToast 提示不支持
  → 更新 UI 状态
```

---

## 独立壁纸页面

`public/wallpaper.html` 是一个完全独立的 HTML 页面，专为桌面壁纸场景设计。

### 特性

- **Three.js 粒子系统** — 6000 主粒子 + 200 浮动粒子，自定义 GLSL 着色器
- **音乐同步** — 通过 BroadcastChannel 接收主窗口的歌曲状态（低音、中音、高音、节拍）
- **歌词显示** — 逐字高亮动画，跟随播放进度
- **封面纹理** — 可选的专辑封面映射到粒子
- **WE API 支持** — 在 WE 壳层中运行时支持鼠标交互和音频监听
- **透明背景** — 适合作为桌面壁纸叠加层

### 通信状态

```
 主窗口 (index.html)                   壁纸页面 (wallpaper.html)
        │                                      │
        ├── BroadcastChannel('mineradio-wallpaper') ──→
        │   { type: 'state', playing, bass, ... }     │
        │   { type: 'lyric', text, progress }         │
        │   { type: 'cover', url }                     │
        │   { type: 'ping' }                           │
        │                                      │
        ←── { type: 'pong' } ──────────────────┤
```

### 着色器效果

- **主粒子** — 球体分布，呼吸律动、低频扭曲、中频波动、鼠标交互
- **浮动粒子** — 空间漂浮，柔和闪烁
- **颜色** — 基于时间的色相循环 + 音乐色调混合
- **辉光** — 节拍触发的脉冲辉光

---

## Electron 桌面集成

### 已禁用功能

以下功能在 `desktop/main.js` 中已存在但被禁用：

| 函数 | 说明 |
|------|------|
| `createWallpaperWindow(payload)` | 创建独立的 BrowserWindow 并附着到桌面 |
| `closeWallpaperWindow()` | 关闭壁纸窗口 |
| `attachWallpaperToWorkerW(win)` | 通过 PowerShell 脚本将窗口附着到 WorkerW |
| `positionWallpaperWindow()` | 将壁纸窗口铺满显示器 |
| `sendWallpaperState()` | 向壁纸窗口发送状态 |

### IPC 通道（已禁用）

| 通道 | 预加载暴露 | 说明 |
|------|-----------|------|
| `mineradio-wallpaper-set-enabled` | `desktopWindow.setWallpaperMode(enabled, payload)` | 已禁用 |
| `mineradio-wallpaper-update` | `desktopWindow.updateWallpaperMode(payload)` | 已禁用 |

### WorkerW 附着原理

`attachWallpaperToWorkerW` 通过 PowerShell 调用 Win32 API：
1. 查找 `Progman` 窗口，发送 `0x052C` 消息
2. 枚举子窗口找到 `SHELLDLL_DefView`
3. 定位 `WorkerW` 窗口
4. 将 Electron 窗口的父窗口设为 WorkerW（嵌入桌面）

> 该功能已禁用，不会影响系统桌面背景。

---

## 通信方案

项目采用 **方案 C（BroadcastChannel）** 作为主窗口与壁纸页面间的通信方式。

### 数据流

```
主窗口 (index.html)
  │
  ├─ fx.wallpaperMode 控制开关
  │
  ├─ initWallpaperChannel()
  │    → 创建 BroadcastChannel('mineradio-wallpaper')
  │
  ├─ broadcastWallpaperState() [每 320ms]
  │    → 发送 { type: 'state', playing, songName, bass, mid, treble, beat, ... }
  │
  ├─ 歌词更新时 [每 80ms 节流]
  │    → 发送 { type: 'lyric', text, progress }
  │
  └─ 封面更新时 [每 60 次节流]
       → 发送 { type: 'cover', url }

壁纸页面 (wallpaper.html)
  │
  ├─ channel.onmessage 接收所有消息
  │
  ├─ 状态更新: wpState 对象 (playing, bass, lyric, coverUrl...)
  │
  ├─ 连接看门狗: 每 3s 检查，超时 8s 标记断连
  │
  └─ 响应 ping → pong
```

### 消息格式

```typescript
// 状态同步
{ type: 'state', playing: boolean, songName: string, artist: string,
  bass: number, mid: number, treble: number, beat: number, energy: number,
  tintColor: string }

// 歌词
{ type: 'lyric', text: string, progress: number }

// 封面
{ type: 'cover', url: string }

// 心跳
{ type: 'ping' | 'pong' }
```

---

## 文件清单

| 文件 | 行数 | 角色 |
|------|------|------|
| `public/index.html` | ~27000+ | 主 UI：WE 收藏 UI、壁纸渲染、BroadcastChannel |
| `public/wallpaper.html` | ~514 | 独立壁纸页面：Three.js 粒子、歌词、WE API |
| `server.js` | ~3450 | 服务端：WE 路由、路径检测、收藏读取、预览代理 |
| `desktop/main.js` | ~1300+ | Electron 主进程：壁纸窗口（已禁用） |
| `desktop/preload.js` | ~60 | 预加载：暴露 wallpaper IPC 接口 |
| `desktop/overlay-preload.js` | ~19 | 壁纸窗口预加载：暴露状态监听 |
| `package.json` | ~95 | 项目配置、构建脚本 |

---

## 开发指南

### 环境要求

- Node.js 18+
- npm
- Steam Wallpaper Engine（可选，用于测试壁纸读取）
- Windows 10/11（WorkerW 附着仅限 Windows）

### 启动开发

```bash
# 安装依赖
npm install

# 启动本地服务器（浏览器访问 http://localhost:3000）
node server.js

# 或启动 Electron 应用
npm start
```

### WE 模拟模式

设置环境变量 `WE_MOCK_MODE=1` 可模拟 WE 未安装状态，方便在没有安装 WE 的环境下开发：

```bash
$env:WE_MOCK_MODE="1"; node server.js
```

### 打包

```bash
# 目录打包（免安装）
npm run build:win:dir

# NSIS 安装包（跳过 GitHub 发布）
npx electron-builder --win nsis --publish=never

# 完整打包（含 GitHub 发布，需要 GH_TOKEN）
npm run build:win
```

---

## 常见问题

### Q: 点击壁纸后桌面背景被替换了？

A: 该行为已在 v1.1.1 中修复并禁用。WE 壁纸仅作为播放器主窗口背景渲染，不再影响系统桌面。如果你仍遇到此问题，请确认使用的是最新打包版本。

### Q: 为什么看不到我的 WE 收藏？

A: 请先关闭 Wallpaper Engine 程序，然后点击 "检测 Wallpaper Engine" 按钮。WE 的 config.json 文件只在 WE 关闭时才会更新。

### Q: 视频壁纸显示为静态预览图？

A: 部分视频文件可能过大（>100MB）导致浏览器解码失败。系统会自动降级为预览图。可在控制台查看详细日志。

### Q: 支持哪些壁纸类型？

A: 支持 video（视频）、image（图片）、scene（场景，显示预览图）、web（网页，显示预览图）。3D 场景和网页壁纸仅显示预览图。

### Q: BroadcastChannel 有什么用？

A: BroadcastChannel 用于主窗口向独立壁纸页面（wallpaper.html）同步歌曲播放状态、歌词和节拍数据，实现音乐驱动的粒子动画。

---

## 许可证

本项目基于 Mineradio 项目修改，WE 壁纸内容版权归原作者所有，仅限本地自用。