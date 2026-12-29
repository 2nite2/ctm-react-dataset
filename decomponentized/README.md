# 去组件化样本

[samples/](samples/) 包含 4 个用于组件边界恢复实验的 JSX 文件。每个文件将父组件中的一处子组件调用替换为对应的 JSX 片段。

[manifest.json](manifest.json) 汇总各样本的元数据。`originalParentCall` 记录原调用，`inlinedRegionInGeneratedFile` 标明内联片段在样本中的起止位置。
