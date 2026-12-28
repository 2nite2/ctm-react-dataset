# React 参考标注

对应论文第三章第 3.2 节。标注范围为 selected-files.json 固定的 7 个原始组件和项目实际引入的 2 份 CSS。4 个去组件化文件另有候选边界，未重复计入。标注依据源码和逐文件规则生成，使用 Babel 解析 JSX。本版本的 7 份 JSX 标注和 2 份外置样式标注均已完成独立人工复核，样本及汇总文件中的 `annotationStatus` 统一为 `independently-human-reviewed`。重新生成时，只有标注内容与本次复核版本一致才保留该状态。

## 结构与定位

- samples/ 中每个文件对应同编号 JSX。ui 以返回的 JSX 为根，Fragment 记为 block，原生标签和组件分别记为 element 和 component，保留非空文本 text 和子表达式 interpolation。属性表达式归属所在标签，忽略注释和排版空白。
- script 记录外围声明与语句 statement、代码块 block，以及模块、导入项、函数、变量、形参、解构成员和具名对象属性 documentSymbol。匿名回调保留代码块或所属表达式。parentEdges 连接同域直接父子节点。
- 两个项目均无内嵌样式，样本内 style 为空。styles/ 按实际 CSS 文件分别记录文档根、规则 rule、条件规则 atRule、声明 declaration 及其父子关系。共享样式只统计一次。
- range 按 sourcePath 定位，行列从 1 开始，offset 从 0 开始，采用 UTF-16 代码单元，左闭右开。ownerId 指向所在域内包含锚点的最细结构节点。ID 在各自文件内有效。

## 关系方向及判定

| 类型 | from → to |
|---|---|
| reference | 脚本读写位置或 JSX 内局部变量使用位置 → 词法定义。包括 001 第 44 行 localTodos 的赋值左侧。 |
| binding | JSX 中的组件标签、事件、属性和展示表达式使用位置 → 脚本定义。005 的 actions 同时定位对象和返回对象中的具体处理函数。 |
| mapping | 当前表示 → 来源。包括组件属性透传、props 解构、005 的状态字段及 dispatch 传参。简写解构用 property 指明来源对象的成员。006、007 直接解构形参，键和局部定义共用一个位置，不造自环。 |
| support | 状态定义 → 初始化、更新或维护该状态的实际源码位置，见下表。 |
| style-match | JSX 类名或元素名 → CSS 选择器。按静态可匹配条件标注，保留通配、媒体条件及 hover、focus 规则，不推断运行时是否激活，不把伪元素当作 JSX 元素。 |
| resource | 静态导入路径、实际使用的导入成员在导入处的锚点 → 包或项目文件。未使用的导入只保留路径依赖。资源在组件内为终点。 |

读取单个样本时，将样本 relations 与 styleContext 所指文件中 sampleId 等于当前编号的关系合并。后者的 from 查样本 anchors，to 查 CSS 的 anchors。contextSample 标出需要结合其他组件才能确定的结构，包括 003 的 p 经 004 的 children 放入 li，以及 006、007 的 button 在 005 的网格中渲染。样式关系为项目上下文补充，单文件统计应单列。只读 samples/ 会漏掉全部样式匹配。

## 状态支撑逐项核对

| 样本及定义行 | 目标及行号 | 条数 |
|---|---|---:|
| 001 todos 第 6 行 | useState 6、persistData 9、setTodos 16/24/45、挂载恢复 useEffect 33 | 6 |
| 001 todoValue 第 7 行 | useState 7、setTodoValue 29 | 2 |
| 005 previousOperand、operation、currentOperand 第 18 行 | 每个字段分别指向 initialState 11、useReducer 18、reducer 70 | 9 |

002 接收更新函数，003、004 消费传入数据和回调，006、007 触发传入操作，均无本地状态定义。005 的 overwrite 只在初始对象中出现，组件未解构该状态，外部 Reducers.js 内部实现不展开。状态读取、回调传递和普通局部赋值不单独计作状态支撑。

在仓库根目录运行 `python3 tools/verify.py`，检查样本摘要、源码坐标、树连接、锚点归属、关系端点、17 条状态支撑的具体词项和行号及汇总数量。校验结果不代表人工标注一致性或 CTM 实验精度。
