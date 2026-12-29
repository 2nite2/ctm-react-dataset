# 组件参考标注

[samples/](samples/) 包含 7 份经独立人工复核的 JSON 标注，编号与[原始组件](../raw-react/samples/)一一对应。

每份标注通过 `sourcePath` 定位 JSX 文件，记录结构树（`structure`）、源码锚点（`anchors`）、外部资源（`resources`）和语义关系（`relations`）。

源码范围左闭右开，行列从 1 开始，偏移量从 0 开始，按 UTF-16 代码单元计数。

节点按源码域分组，父子边记录在子节点所在域的 `parentEdges` 中。父节点可以来自其他域，查找时按文件内唯一的节点编号定位。`ownerId` 指向完整包含锚点的最深层结构节点。

脚本域的 `documentSymbol` 采用 TypeScript 5.9.3 和 typescript-language-server 5.3.0 返回的 `textDocument/documentSymbol` 中的 `range`。与语句范围相同时仅保留语句节点。文件级容器使用 `block`，与唯一语句范围相同时省略。参与语义关系的参数在定义和使用位置标注锚点。

JSX 属性表达式中的内联事件处理函数作为所属界面节点的一部分，不单独建立脚本节点。对外部脚本成员的绑定记为 `binding`，对回调局部参数的引用记为 `reference`。

`project-file` 的 `path` 以项目根目录为基准，保留完整文件扩展名，与 `meta.json` 中的 `projectRelativePath` 采用相同的路径格式。

`mapping` 连接同一语义成员在不同表示中的源码锚点。解构 `props` 时，若源码中没有对应成员的定义锚点，则不建立该成员到 `props` 对象的映射。
