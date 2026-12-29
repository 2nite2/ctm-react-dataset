# 组件参考标注

[samples/](samples/) 包含 7 份经独立人工复核的 JSON 标注，编号与[原始组件](../raw-react/samples/)一一对应。

每份标注通过 `sourcePath` 定位 JSX 文件，记录结构树（`structure`）、源码锚点（`anchors`）、外部资源（`resources`）和语义关系（`relations`）。

源码范围左闭右开，行列从 1 开始，偏移量从 0 开始，按 UTF-16 代码单元计数。
