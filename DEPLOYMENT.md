# Mineradio — 部署与运行指南

本指南说明如何在任意 Windows 机器上从源码运行、开发和打包 Mineradio（Wallpaper Engine 集成版）。

## 环境要求

| 依赖 | 最低版本 | 说明 |
|------|----------|------|
| Windows | 10 / 11 (x64) | 仅支持 Windows |
| Node.js | 18+ | 推荐 20 LTS |
| npm | 9+ | 随 Node.js 安装 |
| Git | 2.30+ | 用于克隆仓库 |

可选依赖：

| 依赖 | 说明 |
|------|------|
| Steam + Wallpaper Engine | 使用 WE 壁纸功能时需要 |
| Electron | 通过 `npm install` 自动安装，无需全局安装 |

## 快速开始

```powershell
git clone https://github.com/Yanxuer/Mineradio-from-XxHuberrr-wallpaper-.git
cd Mineradio-from-XxHuberrr-wallpaper-

npm install

node server.js
```

浏览器打开 `http://localhost:3000` 即可使用。

## 项目结构

```
Mineradio-from-XxHuberrr-wallpaper-/
├── public/
│   ├── index.html           # 主 UI（CSS、歌词、粒子、3D 歌单架、视觉控制台、WE 壁纸 UI）
│   ├── wallpaper.html       # 独立壁纸页面（Three.js 粒子 + 歌词同步）
│   ├── desktop-lyrics.html  # 桌面歌词窗口
│   ├── default-user-fx-archive.json  # 新用户默认视觉存档
│   ├── assets/              # 3D 模型等静态资源
│   └── vendor/              # 本地 vendor 依赖（Three.js、GSAP、music-tempo）
├── desktop/
│   ├── main.js              # Electron 主进程（窗口管理、壁纸附着）
│   ├── preload.js           # 预加载脚本（IPC 桥接）
│   └── overlay-preload.js   # 壁纸覆盖层预加载脚本
├── build/                   # 打包资源（图标、NSIS 安装器脚本、位图）
├── scripts/
│   └── strip.js             # 注释删除工具（使用 @babel/parser）
├── server.js                # 本地 API 服务（音乐源、搜索、WE 状态、天气电台、更新检查）
├── dj-analyzer.js           # 节奏/音频分析
├── package.json             # 版本号、依赖、构建命令
└── DEPLOYMENT.md            # 本文档
```

## 运行模式

### 模式一：浏览器开发模式（推荐调试用）

```powershell
node server.js
```

打开 `http://localhost:3000`。此模式下：
- 所有前端功能可用（搜索、播放、歌单、歌词、粒子视觉、3D 歌单架、视觉控制台、WE 壁纸）
- Wallpaper Engine 壁纸需要本机安装 Steam + WE 才能使用
- 不支持 Electron 专属功能（桌面歌词窗口、系统托盘、自动更新）

### 模式二：Electron 桌面模式

```powershell
npm start
```

此模式下额外支持：
- 桌面歌词独立窗口
- 系统托盘
- 窗口最小化到托盘
- GitHub 自动更新检查

### 模式三：打包为安装程序

```powershell
npm run build:win
```

产物在 `dist/` 目录：
- `Mineradio-{version}-Setup.exe` — NSIS 安装包
- `Mineradio-{version}-Setup.exe.blockmap` — 增量更新块映射

## 环境变量

复制 `.env.example` 为 `.env` 并按需修改。主要变量：

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `PORT` | `3000` | 服务端口 |
| `HOST` | `0.0.0.0` | 监听地址 |
| `MINERADIO_WEATHER_CITY` | `上海` | 天气电台默认城市 |
| `MINERADIO_WEATHER_LAT` | `31.2304` | 默认纬度 |
| `MINERADIO_WEATHER_LNG` | `121.4737` | 默认经度 |
| `MINERADIO_WEATHER_TZ` | `Asia/Shanghai` | 时区 |

完整变量列表见 `.env.example`。

## Wallpaper Engine 集成

本项目深度集成 Steam Wallpaper Engine，支持在播放器主窗口内浏览、预览和应用 WE 壁纸作为背景。

### 前置条件

1. 安装 [Steam](https://store.steampowered.com/) 并登录
2. 在 Steam 中购买并安装 [Wallpaper Engine](https://store.steampowered.com/app/431960/Wallpaper_Engine/)
3. 在 WE 中订阅一些壁纸

### 功能

| 功能 | 说明 |
|------|------|
| 自动检测 WE 安装路径 | 通过注册表 + 常见目录扫描 |
| 读取 WE 收藏分组 | 解析 config.json 中的收藏列表 |
| 扫描全部已安装壁纸 | 遍历 workshop 目录 |
| 壁纸类型识别 | 区分 video / image / scene / web |
| 视频壁纸渲染 | 在主窗口播放视频背景 |
| 图片壁纸渲染 | 在主窗口显示图片背景 |
| 播放失败降级 | 视频失败时自动切换为预览图 |
| BroadcastChannel 通信 | 向独立壁纸页面同步歌曲状态 |

**注意**：桌面壁纸替换功能已禁用，WE 壁纸仅作为播放器主窗口背景，不会影响系统桌面。

## API 接口

所有 API 由 `server.js` 提供，运行在 `http://localhost:3000`。

### WE 壁纸相关

| 端点 | 说明 |
|------|------|
| `GET /api/wallpaper-engine/status` | 检测 WE 状态和收藏分组 |
| `GET /api/wallpaper-engine/favorites` | 获取收藏列表 |
| `GET /api/wallpaper-engine/all` | 获取全部已安装壁纸 |
| `GET /api/wallpaper-engine/preview` | 获取壁纸预览图 |

### 音乐搜索与播放

| 端点 | 说明 |
|------|------|
| `GET /api/search?q=关键词` | 搜索歌曲 |
| `GET /api/song/url?id=歌曲ID` | 获取播放地址 |
| `GET /api/lyric?id=歌曲ID` | 获取歌词 |

### 天气电台

| 端点 | 说明 |
|------|------|
| `GET /api/weather/radio` | 获取天气电台推荐 |
| `GET /api/weather/ip-location` | 通过 IP 获取位置 |

## 开发指南

### 常用命令

```powershell
node server.js

node --check server.js

npm start

npm run build:win:dir

npm run build:win
```

### 注释删除

项目代码已清除所有注释。如需对修改后的代码重新清理注释：

```powershell
node scripts/strip.js
```

该脚本使用 `@babel/parser` 精确识别注释，不会误删代码。

### 前端开发

前端主逻辑在 `public/index.html`（约 1MB 单文件，包含 HTML/CSS/JS）。修改前建议先用搜索定位目标函数和状态，避免大面积重写视觉系统。

## 常见问题

### Q: 启动报 `EADDRINUSE` 端口被占用

```powershell
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### Q: Wallpaper Engine 壁纸不显示

1. 确认 Steam 和 Wallpaper Engine 已安装
2. 确认 WE 中已订阅至少一个壁纸
3. 检查服务器日志中 `[WE]` 前缀的输出

### Q: 打包时提示缺少 electron-builder

```powershell
npm install
npm run build:win
```

### Q: 天气电台请求失败

天气数据来自 open-meteo.com，需要网络连接。如果失败会自动降级为默认推荐歌单。

### Q: QQ 音乐搜索超时

QQ 音乐 API 需要网络连接，搜索超时通常是网络问题。可以尝试：
- 检查网络连接
- 使用代理（设置 `HTTP_PROXY` 环境变量）

## 发布流程

1. 更新 `package.json` 版本号
2. 更新 `CHANGELOG.md`
3. 运行 `node --check server.js` 语法检查
4. 运行 `npm run build:win` 打包
5. 上传 `dist/` 产物到 GitHub Release

## 技术支持

- GitHub Issues: `https://github.com/Yanxuer/Mineradio-from-XxHuberrr-wallpaper-/issues`
- 原始项目: `https://github.com/XxHuberrr/Mineradio`