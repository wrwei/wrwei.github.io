## MiniJDL 项目说明 {#s1}

设计一门小型领域特定语言（domain-specific language，DSL），用实体、字段和有向关系描述应用。你将检查商店模型（model），生成 SQL 数据定义语言（DDL）语句、Java 类和 HTML 文档，并把同一个模型转换成关系模型。**MiniJDL** 是为教学设计的语言，有自己的元模型（metamodel），文件采用 Flexmi 语法。生成的类只描述数据，应用行为和持久化需要另行设计。

根据实体描述生成多种产物的思路改编自 Dimitris Kolovos 的 [*Minimal JHipster JDL Monolith Example*](https://www-users.york.ac.uk/dimitris.kolovos/blog/jhipster-jdl-monolith-example/)（2021）。原例使用 JHipster 的 JDL。本教程另行设计了规模更小的语言，编写了商店模型和 Epsilon 程序。可以在本地使用[模块 10 下载包](downloads/module_10.zip)，或在 Playground 中打开各个公开示例。

各示例独立运行，各自带有一份输入文件。先查看正确的模型，再诊断一份故意引入错误的副本，根据验证（validation）结果决定是否继续。生成与转换使用修正后的模型。比较产物时，沿着 `Purchase.customer` 这条关系追踪它在四种表示中的去向。

## 定义语言 {#s2}

打开首例中的 `minijdl.emf`。`Application` 类（class）包含实体。每个 `Entity` 包含 `Field` 和 `Relation` 对象。`FieldType` 枚举（enumeration）提供 `STRING`、`INTEGER` 和 `BOOLEAN` 三种选项。在 [Emfatic](https://eclipse.dev/emfatic/) 中，`val` 声明包含关系（containment），`ref` 声明非包含引用（reference）。每条关系归声明它的实体所有，通过 `target` 指向已有实体。

`shop.flexmi` 描述名为 `Shop` 的应用。`Customer` 声明 `email` 和 `active`，`Product` 声明 `title` 和 `price`，`Purchase` 声明 `quantity`。购买记录中的两条关系分别指向 `Shop.Customer` 和 `Shop.Product`。查询统计的是声明数量。即使交换两个目标引用，数量也不会改变，所以还要单独核对目标名称。

{{EXAMPLE:m10-language}}

示例假设只有一个应用。`Application.all.first()` 选取一个根对象，而遍历 `Entity.all` 的生成器会处理已加载模型中的所有实体。若要支持多个应用，先核对根对象的数量。

读类型时也要看多重性（multiplicity）。`String[1]` 要求提供一个值，无法保证它是有意义且唯一的标识符。`ref Entity target` 省略了多重性，默认是 `0..1`。接下来用 EVL 补充一条要求，让每条已声明的关系都必须有目标。

## 构建并验证模型 {#s3}

在下一份副本中，`Customer` 的两个字段类型不同，却都叫 `email`。`UniqueEntityName` 将每个实体与已加载的所有实体比较。`UniqueFieldName` 只在当前字段所属的实体内部查找。同名的两个字段各自都找到了两个匹配项，而预期只有一个，因此 EVL 会报告两次违规，每个字段各一次。

`HasTarget` 检查各条关系的目标引用是否有值。引用即使已解析，所指对象也可能有误。这里文件能正常加载，重复名称由验证阶段发现。在 Playground 中查看验证后的模型图上的注释，EVL 控制台保持空白。

{{EXAMPLE:m10-invalid}}

练习 4 会检查修正后的副本。再做一个实验，在修正后的输入副本中只删去 `quantity` 的 `type` 属性（attribute）。在教程使用的 Epsilon 2.8.0 环境中，三项检查仍然全部通过，HTML 生成器显示的却是枚举的第一个值 `STRING`。这些规则（rule）没有检查作者是否明确给出了预期的类型。因此除了检查生成器读到的值，还要核对原始声明。

## 生成 SQL、Java 与 HTML {#s4}

EGL 模板（template）为每个实体生成一张表，并为各表添加 `id INTEGER PRIMARY KEY`。五个已声明字段加上三个标识列，共八列。每条关系还增加一个以 `_id` 结尾的列和一项外键声明，总计十列。逐一核对外键的目标。`Purchase.customer_id` 应引用 `Customer(id)`，`Purchase.product_id` 应引用 `Product(id)`。

{{EXAMPLE:m10-sql}}

要实际检查 DDL，可以在空的 SQLite 数据库中试运行。在事务开始前执行 `PRAGMA foreign_keys = ON`，启用[外键检查](https://www.sqlite.org/foreignkeys.html)。若客户外键非空，却找不到对应客户，插入应失败。由于模板没有写 `NOT NULL`，未填写的客户外键仍然可以为 `NULL`。要求模型中的关系指定目标实体，与要求数据库中每一笔购买记录都指明客户，属于不同层次的需求。

EGX 为每个实体调用一次 EGL 模板，生成 `Customer.java`、`Product.java` 和 `Purchase.java`。将 Java 里的关系与 SQL 外键比较，`Customer customer` 保存的是对象引用。持久化代码需要在对象引用和键之间进行转换。

{{EXAMPLE:m10-java}}

要检查能否编译，在空目录中按文件名分别保存各个类，去掉报告中的文件分隔行。安装 JDK 后，在该目录运行 `javac Customer.java Product.java Purchase.java`。模板把 `STRING` 映射为 `String`，`INTEGER` 映射为 `int`，`BOOLEAN` 映射为 `boolean`。后两种是 [Java 基本类型](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html)，需要明确规定数据库空值如何映射。

HTML 模板输出一段网页内容，列出各实体的名称、字段声明和关系数量。它保留源模型（source model）中的字段类型，省略自动生成的标识列。试着判断，仅凭这段 HTML 能还原购买记录中两条关系的哪些细节。

{{EXAMPLE:m10-html}}

## 转换为关系模型 {#s5}

ETL 示例直接读取同一份商店模型，把 `Application` 映射到 `Schema`，`Entity` 映射到 `Table`，`Field` 映射到 `Column`。目标模型（target model）有自己的元模型 `relational.emf`。可以检查打印出的目标树，也可以安排后续验证器或生成器接收该模型。前面的 SQL 直接由 MiniJDL 生成，因此两条路径的结果可以独立比较。

{{EXAMPLE:m10-relational}}

初始目标模型有三张表、八列，没有外键。观察 `t.columns ::= e.fields` 中的 [ETL 特殊赋值](https://eclipse.dev/epsilon/doc/etl/)。它把列集合设为源字段对应的目标元素集合。在这份映射中，每个字段对应一列。规则单独创建标识列，在**赋值之后**才执行 `t.columns.add(id)`，以免该列被赋值操作覆盖。

初始目标中的 `Purchase` 只有 `quantity` 和 `id`。练习 6 会补齐两个关系对应的列，添加两个外键。仍有一点差异。`Column` 有名称和 SQL 类型，却没有主键标志。后续生成器若要还原主键信息，需要另订约定或扩展元模型。

## 评估并扩展解答 {#s6}

在副本中做一处现有 EVL 规则无法发现的改动。把 `Purchase.quantity` 改名为 `customer_id`。该名称在声明的字段中仍然唯一，但 SQL 生成器现在会生成两个同名列，第二个来自关系。要在生成前发现冲突，应在每张表内把声明的字段名、生成的标识列名和关系键列名**合在一起**检查。

- **语言。** 能否说明每个特征的所属对象、类型和多重性？
- **模型。** 引用是否指向预期实体？同一元模型还能描述另一个应用吗？
- **验证。** 哪些规则能找出故意引入的错误？按预期修复后，这些检查是否通过？
- **SQL。** 标识符在所选数据库中是否合法、互不冲突？数据库允许哪些空值和外键值？
- **Java。** 文件名和类名是否一致？加上预期的包声明与导入后，文件能否一起编译？
- **HTML。** 字段名和关系数量是否与模型一致？模板直接插入名称。若要允许任意名称，须根据文本在 HTML 中出现的位置进行转义。
- **ETL。** 列数是否符合选定的映射？每个外键是否指向正确的目标表，且对应本表中已有的列？
- **可重复性。** 修改模型后，能否重新运行流程并比较输出，无须手工修补产物？

若要增加字段类型，应同时审查 SQL、Java 和 ETL 的映射。当前的默认分支都按整数处理，新类型可能在没有任何提示的情况下被当作整数。要在每种产物中测试新类型，包括 HTML 摘要。

## 练习 {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=5
**追踪所有权。** 为什么 `Entity` 通过包含引用拥有自己的 `Field` 对象，而 `Relation.target` 使用非包含引用？
:::

::: solution
字段归声明它的实体所有。目标实体已经由应用包含。若让关系通过包含引用拥有同一个对象，它就会离开原来的容器。使用非包含引用时，多条关系可以指向同一个目标，无须改变其所有者。
:::

::: exercise #e2 level=1 kind=conceptual minutes=5
**追踪一条关系。** 在 SQL、Java 和 HTML 示例中追踪 `Purchase.customer`。哪些产物给出了目标名称？HTML 省略了什么？
:::

::: solution
SQL 声明 `customer_id` 和指向 `Customer` 的外键；Java 声明 `Customer customer` 字段。HTML 示例只报告 `Purchase` 有两个关系，未列出关系名称和目标，因此它只是摘要，不是完整的模式说明。
:::

::: exercise #e3 level=1 kind=conceptual minutes=5
**找出丢失的信息。** 首次 ETL 转换的目标模型缺少哪些细节？为什么缺少这些信息，转换仍能成功执行？
:::

::: solution
`Purchase` 的两条关系既没有对应的列，也没有对应的外键。生成的标识列也没有显式主键标志。即使某个概念没有对应规则，ETL 仍然可以执行完所有适用的规则。
:::

::: exercise #e4 level=2 kind=coding minutes=10
**修复模型。** 在有误的 `shop.flexmi` 副本中，把第二个 `Customer.email` 字段改名为 `active`，保留其 `BOOLEAN` 类型。再次运行同一组 EVL 规则。
:::

::: solution
现在每个字段在所属实体的字段列表中只匹配自身。三个实体名称各不相同，两个关系目标都能解析，因此三项约束（constraint）全部通过。

{{EXAMPLE:m10-e4-solution}}
:::

::: exercise #e5 level=2 kind=coding minutes=10
**扩展 Java 生成。** 在每个生成的 Java 类中加入返回实体名称的 `entityName()` 方法。
:::

::: solution
保留 EGX 文件命名规则。EGL 模板在每个类的右花括号前插入一个方法。编译生成的类后，检查 `new Purchase().entityName()` 是否返回 `"Purchase"`。

{{EXAMPLE:m10-e5-solution}}
:::

::: exercise #e6 level=3 kind=coding minutes=15
**扩展关系映射。** 为每条关系在本表中添加一个键列。编写 ETL 规则，创建对应的外键。通过转换轨迹找到目标表。
:::

::: solution
`Entity2Table` 添加以 `_id` 结尾的列，再用 `t.foreignKeys ::= e.relations` 把转换得到的外键挂到表中。在 `Relation2ForeignKey` 中，`fk.target ::= r.target` 将目标实体解析为对应的表。核对最终的十列和两个外键。`Purchase` 下的外键用 `column` 属性保存列名字符串，因此还要检查每个名称是否与本表中已有的列相符。

{{EXAMPLE:m10-e6-solution}}
:::

## 自测 {#quiz}

```quiz
? 本模块的 MiniJDL 是什么？
- [x] 用于实体、字段和关系的小型教学语言
- [ ] 官方 JHipster JDL 实现
- [ ] SQL 数据库引擎
- [ ] Eclipse 插件
> 该语言为结课项目专门设计。

? 哪个特征拥有 `Field`？
- [ ] `Relation.target`
- [x] `Entity.fields`
- [ ] `Schema.tables`
- [ ] `Column.sqlType`
> 实体包含自己声明的字段。

? 为什么有误的模型会产生两条 EVL 错误报告？
- [ ] `Application` 没有名称。
- [x] `Customer` 有两个名为 `email` 的字段。
- [ ] 模型没有关系。
- [ ] SQL 生成失败。
> 同一实体中的两个重名字段都会接受检查。

? SQL 生成器为每条关系增加什么？
- [ ] Java 方法
- [x] `_id` 列和外键声明
- [ ] 新应用
- [ ] HTML 标题
> 本表中的列保存键值，外键约束指明目标。

? EGX 在 Java 生成中负责什么？
- [x] 对每个实体重复执行模板并命名输出文件
- [ ] 编译 Java 源码
- [ ] 自动加载 CSV
- [ ] 迁移旧模型
> EGX 协调每个匹配实体的文件生成。

? 第一次转换得到的关系模型缺少什么？
- [ ] 模式名称
- [ ] 表
- [ ] 字段列
- [x] 表示关系的外键
> 初始映射故意省略关系。

? `Relation2ForeignKey` 如何找到目标表？
- [ ] 搜索生成的 SQL。
- [x] 解析相关实体的 ETL 对应元素。
- [ ] 将源实体复制到目标。
- [ ] 读取 HTML 输出。
> ETL 轨迹连接源实体与目标表。

? 在声称 Java 产物可用于生产前还需要哪项检查？
- [ ] 只统计源实体数量。
- [x] 编译生成文件，并处理包名和持久化需求。
- [ ] 只打开一次模型图。
- [ ] 删除全部验证规则。
> 编译可检查源代码，持久化行为还需要单独测试。
```

## 延伸阅读 {#reading}

- 参见 Dimitris Kolovos 的 [*Minimal JHipster JDL Monolith Example*](https://www-users.york.ac.uk/dimitris.kolovos/blog/jhipster-jdl-monolith-example/)（2021），了解启发本项目的完整应用生成示例。
- [EVL](https://eclipse.dev/epsilon/doc/evl/)、[EGL](https://eclipse.dev/epsilon/doc/egl/)、[EGX](https://eclipse.dev/epsilon/doc/egx/)和 [ETL](https://eclipse.dev/epsilon/doc/etl/)参考文档有助于扩展流程。
