# 拼音打字板 ⌨️🀄

网页版拼音输入法：**在没有中文输入法的设备上打拼音、拼出中文，再复制粘贴**（典型场景：智能电视、游戏机、车机、旧安卓 WebView 上输入中文账号 / 密码）。

🔒 **全程在本机运行**，你输入的任何内容都不会发送到任何服务器——这是密码场景的硬性要求。字典内嵌在页面里，**断网也能用**。

## 特性

- 纯前端、单文件、零后端、零外发
- 打拼音自动分词（贪心最长匹配），支持连打：`nihao` → 你好
- 候选字按词频排序（取自 Jun Da 现代汉语字频表，6000+ 常用字）
- 数字 `1`-`9` 或点击选字，空格选第一个，`ü` 用 `v`（如 `lv`=绿）
- 经 webpack + Babel + core-js 转译/垫片，CSS 变量在构建期降级——**兼容到 IE11 / 安卓 4.4**

## 目录结构

```
src/
  index.html      页面模板（无内联脚本/样式）
  index.js        IME 引擎（ES5 友好写法）
  styles.css      样式
  dict.json       拼音字典（由 build.py 生成，勿手改）
data/
  char-freq.utf8.txt  字频表源数据（UTF-8）
build.py          由字频表生成 src/dict.json
webpack.config.js 构建：转译 + 垫片 + CSS 降级，产物内联成单文件
babel.config.js   @babel/preset-env + core-js3（按需垫片）
postcss.config.js postcss-preset-env：内联 CSS 变量、补前缀
.browserslistrc   兼容目标（IE11 / 安卓4.4 / 老 Safari/Chrome…）
dist/
  index.html      构建产物：自包含单文件，可直接托管或本地打开
```

## 开发

```bash
npm install          # 装依赖
npm run dict         # （可选）从 data/ 重新生成 src/dict.json
npm run build        # 构建 -> dist/index.html
```

部署：把 `dist/index.html` 放到任意静态服务器，或直接用浏览器打开本地文件即可。

## 兼容性说明

构建产物已做静态校验：无 ES6 语法残留、无 `var(--x)`、已注入 core-js 垫片。
但请在**真实目标设备**上实测一次复制流程——个别老 WebView 的 `document.execCommand('copy')` 行为可能不同。

## 数据来源

字频表：Jun Da《现代汉语单字频率列表》。
