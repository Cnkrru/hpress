# Hpress

纯 Node 构建期直出的静态文档站生成器：`docs/` 目录即站点，编译期直出静态 HTML，无 Vue / Vite。

## 特性

- **零前端框架**：构建期完成 Markdown 解析、语法高亮、侧栏与目录生成，客户端只加载少量交互脚本
- **Shiki 编译期高亮**：代码块在构建时着色，页面不下载语法库
- **KaTeX 公式**：支持 `$行内$` 与 `$$块级$$`
- **写作组件**：提示块、折叠块、选项卡、代码组、目录树、步骤
- **开箱即用**：内置搜索、亮暗主题、移动端抽屉、图片灯箱、上下篇导航、RSS / sitemap

## 快速开始

```bash
npm i -D @nkrru/hpress
npx hp init my-docs
cd my-docs
npm install
npm run dev
```

`hp init` 会生成 `.hp/hp.config.ts`、`docs/index.md` 与最小 `package.json`。

## 命令

| 命令 | 说明 |
| --- | --- |
| `hp init [dir]` | 初始化文档站项目，默认当前目录；`--force` 覆盖已有文件 |
| `hp dev` | 构建并启动开发服务器，监听变更自动刷新 |
| `hp build` | 构建静态站点到 `dist/` |
| `hp preview` | 预览已构建产物，不监听文件 |

## 配置

站点配置位于 `.hp/hp.config.ts`：

```ts
export default {
  title: '我的文档',
  description: '一句话站点简介',
  siteUrl: 'https://docs.example.com',
  nav: [{ text: '首页', link: '/' }],
}
```

配置 `siteUrl` 后会生成 `sitemap.xml`、`rss.xml` 与页面 canonical。静态资源放在 `.hp/public/`，构建时复制到站点根目录。

## 写作

文档放在 `docs/`，文件名即标题，目录结构即侧栏分组；顶层 `index.md` 作为首页。除标准 Markdown 外还支持：

::: tip 组件语法
`::: tip`、`::: warning` 等提示块，`::: tabs` 选项卡，`::: filetree` 目录树，`::: steps` 步骤，以及代码组与折叠块。
:::

## License

[MIT](./LICENSE)
