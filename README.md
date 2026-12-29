# CTM React Component Dataset

本数据集用于组件模板挖掘方法 CTM 的 React 组件实验，包含来自 2 个开源项目的 7 个 React 组件、7 份经独立人工复核的参考标注和 4 个父子组件内联样本。

## 目录结构

- [raw-react/](raw-react/) 保存原始组件，每个样本目录包含一个 JSX 文件和一份 `meta.json`。
- [annotations/](annotations/) 保存与原始组件编号一一对应的参考标注。例如，`annotations/samples/001.json` 对应 `raw-react/samples/001/App.jsx`。
- [decomponentized/](decomponentized/) 保存 4 个父子组件内联样本，每个样本目录包含一个 JSX 文件和记录父子组件关系的 `meta.json`。这些样本单独编号，不计入原始组件数量。
- [selected-files.json](selected-files.json) 记录样本来源、固定提交和项目内路径。
- [dataset-summary.json](dataset-summary.json) 记录数据集规模。
- [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 记录第三方项目及许可证信息。

## 标注内容

每份标注记录当前组件的源码结构树、直接父子关系、源码锚点、语义关系及外部资源。7 个组件均无内嵌样式，因此样式结构树为空，直接导入的样式文件按外部资源记录。完整字段说明见 [annotations/README.md](annotations/README.md)。

沿用 Vue 数据集的字段名，`vueFile` 存放 JSX 文件名，`vueSamples` 记录 React 原始组件数量。

## 数据来源

原始组件来自 React-ToDoList 和 calculator-in-react。完整项目源码可按 [selected-files.json](selected-files.json) 中的仓库地址和固定提交获取。
