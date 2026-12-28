# CTM React 小规模跨框架样本

用于检查 React 源码表示和候选边界恢复。两个独立的 Vite 项目，7 个组件，4 个调用位置。与 Vue 的编号分别管理，合并统计时请使用 react:001 等带框架前缀的键。原文件取自指定提交，详见 selected-files.json 和 THIRD_PARTY_NOTICES.md。

| 项目 | 基础样本 | 去组件化样本 |
|---|---|---|
| React-ToDoList | 001 App、002 TodoInput、003 TodoList、004 TodoCard | 001、002 |
| calculator-in-react | 005 App、006 DigitButton、007 OperationButton | 003、004 |

- raw-react/samples/ 保留原始 JSX 以及 meta.json。main.jsx 只负责挂载，未纳入基础样本。
- projects/ 保留前端项目运行所需源码、样式、入口、依赖清单、锁文件及许可证，不包含上游部署脚本。ToDoList 项目根为 projects/React-ToDoList/reactjs-todolist，计算器为 projects/calculator-in-react。使用副本运行 npm ci 和 npm run dev。待办应用图标与字体使用 CDN。
- [annotations/](annotations/README.md) 提供 7 份 JSX 标注与 2 份外置样式标注，按论文第 3.2 节组织。由 AI 结合源码与语法分析完成，未经过独立人工复核。六类关系的统计见 [dataset-summary.json](dataset-summary.json)。
- decomponentized/ 提供用于候选排序的单调用位置内联样本。不要将答案边界或原子组件信息发送给模型。

## 复现与检查

在仓库根目录用 Python 3 和 Node.js 运行以下命令，需可安装 Babel 7。

```sh
python3 tools/build.py
npm install --no-save --package-lock=false @babel/parser@7 @babel/traverse@7
node tools/annotate.cjs
python3 tools/verify.py
```

仅核验已有数据时运行 `python3 tools/verify.py` 即可。重建会覆盖标注，修订时请同步更新生成规则。脚本检查原始文件一致性、JSX 语法、内联区域与 JSX 节点的精确匹配、局部导入路径及锚点范围。未验证运行时交互或 CTM 的端到端兼容性。
