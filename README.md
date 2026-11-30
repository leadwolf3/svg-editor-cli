# SVG Editor CLI

Lab 1 Phase 1 的 TypeScript 命令行 SVG 编辑器。项目使用 Command、Memento、Composite、Visitor 和 Factory 模式，支持 SVG 文档读写、分组编辑以及 undo/redo。

## 环境与运行

需要 Node.js 20 或更高版本。

```bash
npm install
npm test
npm run typecheck
npm run build
npm run cli
```

启动后可直接输入：

```text
svg> init 400 200
svg> create rect r1 10 20 100 50 #4a90d9
svg> create text t1 20 45 "Hello SVG"
svg> group node r1 t1
svg> tree
svg> save demo.svg
```

输入 `help` 查看全部命令。Phase 1 内置 `rect`、`circle`、`ellipse`、`line`、`text` 和 `g` 六种类型；后续阶段的 `box` 插件不在本阶段实现范围内。

## 项目结构

```text
src/domain          图形模型、文档规则、图形工厂
src/application     编辑命令、历史管理、编辑会话
src/infrastructure  SVG Reader/Writer
src/presentation    CLI、REPL、tree/show 渲染
test                单元测试和 CLI 集成测试
doc                 架构、过程记录与一致性自查
```

完整架构、开发过程与质量保证记录见 [`doc/README.md`](doc/README.md)。

