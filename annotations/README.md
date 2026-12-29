# 人工参考标注

`samples/` 包含 7 份经独立人工复核的标注，与 `raw-react/samples/` 中的 JSX 文件按编号一一对应。沿用 Vue 数据集的字段名，`vueFile` 存放实际 JSX 文件名。

## 顶层字段

| 字段 | 说明 |
| --- | --- |
| `id` | 三位样本编号 |
| `project` | 来源项目名称 |
| `vueFile` | JSX文件名 |
| `sourcePath` | 数据集内的源码路径 |
| `structure` | 用户界面、脚本和样式结构树 |
| `anchors` | 源码锚点集合 |
| `resources` | 外部资源对象集合 |
| `relations` | 语义关系集合 |

## 源码结构树

`structure`按`ui`、`script`和`style`三个源码域组织。每个源码域均包含`nodes`和`parentEdges`：节点记录`id`、`kind`和`range`，父子关系记录直接相连的`parent`与`child`。

- 用户界面域使用`documentSymbol`、`block`、`element`、`component`、`text`和`interpolation`；
- 脚本域使用`documentSymbol`、`block`和`statement`；
- 样式域使用`documentSymbol`、`block`、`rule`、`atRule`和`declaration`。

`style`不属于人工参考标注的样式节点类型。源码中的注释不单独建立结构节点。

## 源码范围

`range`同时记录起止位置的`line`、`column`和`offset`。行号与列号便于人工核查，字符偏移量用于程序比较和源码片段定位。

## 锚点、关系与外部资源

源码锚点记录`id`、所属对象`ownerId`及源码范围。`ownerId`通常指向最细粒度结构节点；源码区域没有建立对应结构节点时，使用当前JSX文件名表示文件级所属对象。外部资源对象记录`id`、资源`type`和定位路径`path`。语义关系通过`from`和`to`连接锚点或外部资源，并使用`type`区分`reference`、`binding`、`mapping`、`support`、`style-match`和`resource`关系。

本组 JSX 文件均无内嵌样式，`structure.style` 的 `nodes` 和 `parentEdges` 为空。组件直接导入的外部样式表只记录资源依赖，不展开外部文件中的选择器。
