# 自动标注草稿

对照 plusning/ctm-dataset 的结构，用 reactFile 替换 vueFile，增加 annotationStatus。行列从 1 开始，offset 从 0 开始，范围左闭右开，按原始文件的 UTF-16 代码单元计数。

UI 记录元素、组件、片段、非空文本和子表达式，script 记录语句与块。两个域以整个文件为根。外置 CSS 保留于项目中，style 的空数组表示没有内嵌样式树。resource 按静态 import 记录，含未使用导入；reference 和 binding 按 Babel 词法作用域解析，属性成员和跨文件目标不作推断。mapping、support、style-match 未标注。对照 CTM 评估前须人工确认节点粒度、有效导入、关系及外部样式，尤其是 JSX 标签分类、Fragment 和表达式。禁止将自动草稿视为独立人工评价。
