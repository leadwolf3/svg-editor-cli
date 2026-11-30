# SVG 编辑器（CLI）设计与过程记录

## 项目信息

- Git 仓库：<https://github.com/leadwolf3/svg-editor-cli>
- 最终版本（`final` tag）：<https://github.com/leadwolf3/svg-editor-cli/tree/final>
- 开发语言：TypeScript
- 运行入口：`npm run cli`

## 架构方案

### 模块划分

| 模块 | 目录 | 职责 |
|---|---|---|
| Domain | `src/domain` | 图形对象、容器树、文档不变量、多态图形行为和图形工厂 |
| Application | `src/application` | 编辑命令、Command 历史与编辑会话 |
| Infrastructure | `src/infrastructure` | SVG/XML 和文件系统的读取、写入 |
| Presentation | `src/presentation` | CLI 解析、REPL、tree/show/help 输出 |
| Composition Root | `src/main.ts` | 创建并连接各模块对象，不承载业务逻辑 |

```plantuml
@startuml
skinparam componentStyle rectangle
component "Presentation\nCLI" as Presentation
component "Application\nCommands / Session" as Application
component "Domain\nShapes / Document / Factory" as Domain
component "Infrastructure\nSVG Reader / Writer" as Infrastructure
component "Composition Root" as Main

Presentation --> Application
Presentation --> Domain : read-only views
Application --> Domain
Infrastructure --> Domain
Main --> Presentation
Main --> Application
Main --> Infrastructure
@enduml
```

![SVG 编辑器组件图](architecture.svg)

PlantUML 源文件见 [`architecture.puml`](architecture.puml)。

### 设计模式的选择

1. **Command（必选）**：每个编辑操作封装为命令对象，由 `CommandManager` 统一执行、撤销和重做。命令使用文档快照作为 Memento，使 `group`、`delete` 等结构操作也能原子回滚。一条 CLI 编辑命令严格对应一个 undo 单元。
2. **Composite**：`Group` 与叶子图形都实现 `Shape` 抽象接口。`move`、`scale`、`set` 和 `delete` 面向 `Shape` 操作；`Group` 将移动和缩放递归分派给后代。
3. **Visitor**：SVG 序列化与显示通过访问者读取不同图形，避免在 IO 和显示模块中出现 `switch(tag)`。
4. **Factory**：`ShapeFactory` 是唯一允许按图形类型名分派的位置。本阶段采用显式注册表/分派，后续插件化时应替换为 ShapeProvider 注册机制。

CLI 命令名到处理函数的注册表是另一处按名字分派，符合题目允许的命令分发位置。

### 依赖方向规则

- `domain` 不依赖 application、infrastructure 或 presentation；领域规则可独立测试。
- `application` 只能依赖 `domain`；命令不直接读写终端或文件。
- `infrastructure` 依赖 `domain`，完成外部 SVG 与领域对象的转换。
- `presentation` 依赖 `application` 和只读的领域接口，负责输入输出，不修改领域对象内部状态。
- `main.ts` 是组装入口，可以依赖以上模块。
- 禁止 domain 反向依赖 CLI、Node 文件 API 或 XML 库。

任何违反上述方向的 import 都视为待处理架构问题。

### 变化点假设

1. **新增图形类型**最可能变化。本阶段保留 `ShapeFactory` 和 Visitor 扩展点，但没有提前实现 `box` 插件系统，因为 Phase 1 明确不要求。
2. **新增命令**较常见。命令注册表和独立 Command 类允许新增命令而不修改历史管理器。
3. **持久化格式**可能变化。SVG Reader/Writer 被隔离在 infrastructure，领域对象不依赖 XML DOM。
4. **CLI 展示格式**可能调整。tree/show renderer 独立于领域行为。
5. **超大文档的 undo 内存占用**可能成为问题。本阶段选择整文档快照以优先保证结构命令的正确性和原子性；若实际规模增大，再将各命令替换为增量逆操作。

### 规格解释记录

- `front` 将元素移到同级数组末尾，符合 SVG 后绘制元素显示在最前面的规则；`back` 移到开头。
- `group` 的子节点按命令参数顺序排列，新容器插入第一个参数原先所在父容器的位置；参数来自不同父容器时仍采用该规则。
- 成功的 `init/read/save/canvas` 形成历史边界：清空已有 undo/redo 并锁定历史；下一条成功编辑命令建立新的历史并解锁。
- 外部 SVG 中不支持的元素报错，不静默丢弃；缺失 id 自动生成，重复 id 拒绝读取。
- 外部 SVG 的非编辑白名单属性（例如 `transform`、`font-size`）不能通过 `set` 修改，但 Reader/Writer 会原样保留，避免 round-trip 丢失信息。

## 过程记录

### 2026-11-30：范围与实现策略

- 先区分 Phase 1 必做内容和后续插件化目标，确认不实现 `box`。
- AI 初始建议逐命令编写逆操作；复核 `delete/group/ungroup/addto` 后发现恢复父容器和 z-order 容易遗漏，因此改为 Command + Memento。该方案牺牲部分内存，换取可证明的原子性。
- 识别到简单的空格切分无法解析带空格的 text，且任意把 `#` 当注释会破坏颜色值，因此决定实现有引号状态的 Tokenizer，并只把行首 `#` 视为注释。
- 发现题目对跨父容器 `group` 的插入位置没有完全定义，采用“以第一个参数的位置为新组位置、子节点按参数顺序”的确定规则，并记录在方案中。

### 2026-11-30：实现中的检查与纠正

- 第一版 Command 构造器使用了 `#private` 参数属性。TypeScript 类型检查指出该语法不合法；改为标准的 `private readonly` 参数属性后才提交，避免只依赖测试转译器而遗漏编译问题。
- 最初把 `ShapeFactory` 放在 application。实现 SVG Reader 时发现这会迫使 infrastructure 反向依赖 application，因此在继续写 IO 前把工厂移动到 domain，并同步修订模块职责。
- 第一版 Reader 在自身通过 `switch(type)` 提取参数，违反“图形类型分派只在工厂”的规则。后续把 SVG 属性到构造参数的分派也收口到 `ShapeFactory`，Reader 只负责 XML 遍历。
- 自动补 id 最初只检查已经读到的节点；测试发现前方匿名元素可能占用后方显式 id。Reader 现在先收集全文档显式 id，再分配匿名 id。
- `canvas` 初版依次赋值宽高，第二个值非法时可能只改掉宽度。改为先验证两个值，再一次提交修改，并加入失败状态不变测试。
- 构建后 Vitest 曾把 `dist/test` 再扫描一次，造成测试数量翻倍。增加独立 `tsconfig.build.json` 和 `vitest.config.ts` 后，构建只编译源码，测试只扫描 `test/`。
- 对背景示例复核时发现 `transform`、`font-size` 等导入属性不在编辑白名单。最终选择“不可通过 CLI 修改但读写保留”，兼顾白名单约束和 SVG round-trip。

## 一致性自查

1. **模块划分**：实际目录与最终方案一致。早期方案曾把 `ShapeFactory` 列入 application，依赖审查后移动到 domain；上面的模块表和过程记录已同步修订。每个生产类均单独存放在同名文件中。
2. **依赖方向**：未发现违反规则的 import。抽查结果为：domain 无外层模块依赖；application 只依赖 domain；infrastructure 只依赖 domain；presentation 依赖 application/domain；`main.ts` 仅负责组装。图形类型 `switch(type)` 只存在于 `ShapeFactory`，命令名分派只存在于 CLI 注册表。

## 质量保证手段

- `npm test`：5 个测试文件、31 项自动化测试全部通过。
- Domain 测试覆盖全局 id、Composite 递归变换、分组/解组、循环引用和 z-order 所依赖的结构规则。
- Command 测试覆盖快照撤销/重做、复合命令单一 undo 粒度、失败回滚、redo 清空和 IO 历史边界。
- SVG IO 测试覆盖 XML 转义、嵌套 round-trip、匿名 id、后置显式 id、重复 id、不支持元素和扩展属性保留。
- CLI 集成测试覆盖六种内置图形、所有编辑命令、`in` 子句、tree/show、规定错误信息、文件读写和典型会话。
- `npm run typecheck` 通过严格 TypeScript 静态检查。
- `npm run build` 成功生成 `dist/main.js`；同时用真实 stdin 回放命令，生成的 SVG 可再次由 Reader 完整读入。
- 每次关键重构后均重新运行类型检查、测试和构建，而不是只在最后验证。

