# 风屿来信 · Windward Letters

[在线游玩](https://windward-letters.ond6468.chatgpt.site/) · [离线版单文件](dist/index.html) · [手机扫码](docs/play.png)

一封退信，地址只剩下「天上」两个字。七岁那年，阿梨把小红伞借给了一条鲸。如今她搬了家，想请你去点亮五座灯塔，给鲸指一条回来的路。

![云鲸背着小红伞飞过晴帆港](docs/prologue.jpg)

### 安卓安装包

扫描下方二维码或打开 [最新版 APK 下载链接](https://github.com/HuangWeiTao-beep/windward-letters/releases/latest/download/Windward-Letters.apk)，下载后点开安装。需要 Android 8.0 或以上系统和支持 WebGL 2 的系统 WebView。首次安装时按 Android 提示允许安装应用即可。游戏可以离线运行。

![下载《风屿来信》安卓版](docs/android.png)

每次向 `main` 分支更新游戏，GitHub Actions 会重新构建、签名并发布最新版。签名证书由 GitHub Actions 密钥保存，后续 APK 可覆盖安装旧版。

安卓版标题页的书签按钮打开「版本更新」，说明 1.0.1 与 1.0.0 的差别。1.0.1 修复了手机返回键行为，现在返回键会打开暂停菜单。

## 开始航行

从晴帆港出发，开船、登岛，或者从高处展开滑翔翼。灯塔可以按任意顺序点亮，每亮一盏，信封背面就会浮出一处笔迹。在「航海手记 → 旧信」里可以重看序章，也可以标记下一座灯塔。

想在家过一天，就选「去小院」。翻土、播种、浇水，去鸡舍捡一枚暖壳蛋，再到灶台做份早餐。天黑后回小屋，点床睡到第二天。

**手机**默认横屏。左手摇杆移动，右手拖动转向，点金色按钮互动。系统锁定竖屏时，游戏会自行旋转画面。

| 电脑按键 | 操作 |
| --- | --- |
| W A S D、鼠标拖动 | 移动或开船、环顾四周 |
| E、R | 互动、回船或调头 |
| 空格、Shift | 跳跃或滑翔、冲刺 |
| V | 切换户外视角。小屋内固定为第一人称 |
| M、J、B | 海图、航海手记、小院与行囊 |
| Q、P、Esc | 钓鱼、拍照、暂停 |

## 离线游玩与存档

下载仓库 ZIP 并解压，用支持 WebGL 2 的浏览器打开 `dist/index.html`。游戏和音频已打包在同一个文件里，游玩时无需安装 Node.js。

进度保存在当前设备的浏览器里。在线版与离线版分别保存。换设备或切换版本前，先在暂停菜单选择「导出存档」，再到另一端选择「载入存档」。

## 从源码构建

使用 Node.js 和 npm。在仓库根目录执行以下命令，已在 Node.js 24 下验证。

```sh
npm ci
npm run build
```

- `npm run build` 生成可独立运行的 `dist/index.html`。
- `npm run dev` 生成本地调试用的 `game.html`，改动源码后重新运行即可。
- `npm test` 检查存档、碰撞和可达性。
- `npm run test:mobile` 构建正式版，用本机 Chrome 模拟手机触屏，检查横屏、序章、室内交互和旧存档。运行前请先安装 Chrome。
- `node checks/android.mjs` 验证安卓应用需要的存档导入导出和照片保存桥接。

代码位于 `src/`。场景使用 Three.js 渲染，构建由 esbuild 完成。Three.js 的许可声明随构建产物保留。
