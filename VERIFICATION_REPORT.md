# Mineradio — QQ 音乐单平台验证报告

> 验证时间：2026-06-27
> 验证范围：QQ 音乐搜索 / 歌曲 URL / 登录态 / Cookie 导入
> 网易云相关代码已全部移除

---

## 一、服务端日志覆盖检查

| 节点 | 日志标签 | 正常分支 | 异常分支 |
|------|----------|----------|----------|
| **搜索入口** | `[QQSearch] >>>` | 输出 query / limit / timestamp | 空 keyword 警告 ✅ |
| **smartbox 响应** | `[QQSearch] smartbox` | 输出结果数和首个 mid | — |
| **详情回填** | `[QQSearch] detail failed` | — | 每个 mid 独立警告 ✅ |
| **搜索结果去重** | `[QQSearch] <<<` | 输出去重前后计数 | — |
| **歌曲 URL 入口** | `[QQSongUrl] >>>` | mid / mediaMid / quality / uin / hasKey / hasPlaybackKey | 缺 mid 警告 ✅ |
| **vkey 请求** | `[QQSongUrl] requesting` | candidates / filenames 计数 | — |
| **URL 成功** | `[QQSongUrl] <<< success` | URL 截断 / level / filename | — |
| **URL 失败** | `[QQSongUrl] <<< no purl` | candidates / infos / result / code | ✅ |
| **登录状态** | `[QQLoginStatus]` | loggedIn / uin / hasCookie / playbackKeyReady | — |
| **Cookie 导入-接收** | `[QQCookieLogin] received` | rawLen / normalizedLen | — |
| **Cookie 导入-校验** | `[QQCookieLogin] invalid` | — | 缺少 uin / musicKey 警告 ✅ |
| **Cookie 导入-保存** | `[QQCookieLogin] saved` | uin / musicKey | — |
| **Cookie 导入-完成** | `[QQCookieLogin] obtained` | loggedIn / nickname | — |
| **登出** | `[QQLogout]` | 清除操作 | — |
| **路由层 catch** | `[QQSearch/SongUrl/...]` | — | 所有路由异常打印 ✅ |

---

## 二、API 测试结果

| 端点 | 请求参数 | 响应摘要 | 结论 |
|------|----------|----------|------|
| `GET /api/qq/search?keywords=周杰伦&limit=4` | 关键词搜索 | `4` 首歌曲，完整元数据 | ✅ 正常 |
| `GET /api/qq/search?keywords=&limit=4` | 空关键词 | `{songs: []}` | ✅ 边界 |
| `GET /api/qq/login/status` | 未登录 | `{provider:"qq", loggedIn:false}` | ✅ 正常 |
| `GET /api/qq/song/url?mid=0039MnYb0qxYhV&quality=standard` | 未登录取 URL | `playable:false, reason:"login_required", qqCode:104003` | ✅ 正常(未登录预期) |

### 服务端启动日志

```
[QQSearch] >>> query="周杰伦" limit=4 timestamp=1782553834504
[QQSearch] smartbox returned 4 raw results first mid=0039MnYb0qxYhV
[QQSearch] <<< returning 4/4 songs
[QQLoginStatus] loggedIn=false hasCookie=false playbackKeyReady=false
[QQSearch] empty keywords, returning []
[QQSongUrl] >>> mid=0039MnYb0qxYhV quality=standard uin=0 hasKey=false hasPlaybackKey=false
[QQSongUrl] requesting vkey, candidates=2 filenames=2
[QQSongUrl] <<< no purl returned, candidates tried=2 infos=2 firstInfo=M5000039MnYb0qxYhV.mp3 result=104003 code=undefined
```

---

## 三、环境验证

- Node.js 语法检查：`node --check server.js` ✅
- 服务端监听端口 `3000` ✓
- Cookie 持久化文件 `.qq-cookie` 读写正常
- 所有路由无 NeteaseCloudMusicApi 依赖

---

## 四、已知 / 预期

- 未登录下 `/api/qq/song/url` 返回 `code=104003`（需登录），属于 QQ 音乐 API 的正常限制
- 空关键词搜索返回空数组，不走 smartbox 请求
