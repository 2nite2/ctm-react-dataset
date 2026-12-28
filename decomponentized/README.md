# 调用位置级样本

每个样本独立替换原项目的一个父组件文件，按 replaces.parentProjectRelativePath 定位。manifest.json 与 samples 下的 meta.json 同步。originalParentRange 指向原调用，inlinedRegionInGeneratedFile 是替换后的完整 JSX 边界，切片应与 referenceJSX 相等。行列从 1 开始，offset 从 0 开始，UTF-16，左闭右开。

001 将 TodoInput 展开为 header。002 将 TodoList 展开为 ul，保留列表迭代和 TodoCard，显式传入原来的处理函数。003 和 004 分别只展开第一个数字 1 和除号按钮，保留其他同类调用。hasVFor 沿用 Vue 字段，React 无 v-for。每个父文件贡献两个位置，不能视作四个独立项目。两个计算器样本的目标都是单按钮，请确认排序候选未过滤单元素。
