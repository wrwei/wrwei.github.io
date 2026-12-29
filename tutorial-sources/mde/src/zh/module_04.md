## 导航模型 {#s1}

前三个模块介绍了一门建模语言（modelling language），并用它描述了报警器。每个组件（component）各有几个端口（port）？通过 EOL（**Epsilon Object Language**），可以直接查询（query）已载入的模型（model）。EVL、EGL、EGX 和 ETL 也使用 EOL 表达式，因此验证和转换模型时可以沿用相同的导航路径。

`Component.all` 从模型中取出 `Component` 及其子类型的所有实例（instance）。对每个组件 `c`，`c.name` 读取属性（attribute），`c.ports` 沿包含引用（containment reference）找到端口。点号用于访问特性或调用操作。这里的 `c.ports.size()` 统计组件 `c` 拥有的端口数。

{{EXAMPLE:m04-nav}}

查询依赖的是元模型（metamodel）中定义的特性。把模型换成第 3 模块练习 4 的恒温器试试。传感器、滤波器和显示器分别有一个、两个和一个端口。在报警器中，`Port.all` 包含五个 `InPort` 实例和两个 `OutPort` 实例。由于 `Port` 是抽象类（abstract class），`Port.getAllOfType()` 找不到任何直接实例。详见 [EOL 类型操作](https://eclipse.dev/epsilon/doc/eol/)。

要找出连接器（connector）源端的组件，先沿 `connector.source` 找到输出端口（output port），再用 EMF 的 `eContainer()` 找到所属组件。对于第一条连线，`connector.source.eContainer().name` 得到 `OrGate`。要这样读取所属组件的名称，端口就必须有容器。

::: keyidea
查询通过模型类型和特性描述导航路径。只要另一个模型支持相同的路径且满足查询的前提，就可以复用这条查询。
:::

## 筛选与映射集合 {#s2}

`Component.all` 是一个集合。执行一阶操作（first-order operation）`select(c | condition)` 时，`c` 依次代表各个组件，只有满足条件的组件会保留下来。在 `collect(c | expression)` 中，竖线右侧的表达式为每个元素产生一个结果。下面的查询筛选出至少有一个输出端口的组件，再按字母顺序打印名称。

{{EXAMPLE:m04-filter}}

从里向外读。`c.ports` 取得组件的端口。`exists(p | p.isTypeOf(OutPort))` 判断其中是否有类型恰好是 `OutPort` 的端口。若子类型也要算在内，就用 `p.isKindOf(OutPort)`。本例没有这样的子类型。`Siren` 只有输入端口（input port），所以被 `select` 排除。`sortBy(c | c.name)` 返回排序后的副本，源模型保持不变。

筛选后，循环遍历的仍是组件。试着把循环遍历的集合换成 `producing.collect(c | c.name).sortBy(n | n)`。此时循环变量的值是字符串，所以要把循环体改为 `c.println();`。输出保持不变，但无法再从这个字符串直接访问组件的端口。

## 量化判断与排序 {#s3}

`forAll` 在每个元素都满足条件时为真，`exists` 在至少有一个元素满足条件时为真。下一个示例检查每个连接器两端的信号类型是否相同，以及是否存在没有入站连接的输入端口。第一个问题假定两端的引用都已解析。面对陌生的模型，先检查引用是否缺失，再读取 `c.source.type` 或 `c.target.type`。

{{EXAMPLE:m04-quantify}}

两个答案都为真。每个连接器的两端都是数字端口。看第二个问题，令 `p` 代表 `door`。没有连接器满足 `c.target = p`，所以内层 `exists` 为假。经 `not` 取反，`door` 就满足了外层 `exists` 的条件。查看模型还能找出另外两个这样的输入，即 `window` 和 `armed`。第 5 模块会标明这三个输入均由外部提供。

试着删掉两个连接器。由于没有反例，第一个答案仍为真。对空集合而言，`forAll` 为真，`exists` 为假。第二个答案也仍为真，因为五个输入端口依然存在，而且现在都没有入站连接。

`sortBy` 按竖线右侧的表达式排序。在 `Port.all.sortBy(p | p.name)` 中，有两个端口的排序键是 `open`，还有两个是 `sound`。要区分本例中的同名端口，可以把所属组件名也纳入排序键。要保证标签唯一，可以要求组件名在架构内唯一、端口名在组件内唯一，并使用两种名称都不含有的分隔符。

## 定义操作 {#s4}

多个查询重复同一计算时，可以把它命名为操作。EOL 中的 `operation Component inputCount() : Integer` 作用于 `Component`。操作体内的 `self` 是接收这次调用的组件。示例统计输入端口数，并按名称顺序逐个打印。

{{EXAMPLE:m04-operations}}

把主程序语句放在操作定义之前。在本课程的 Epsilon 2.8.0 运行器中，第一个操作定义之后的独立语句会被跳过。即使定义写在后面，前面的 `c.inputCount()` 也能调用它。若要在其他 EOL、EVL 或 EGL 程序中复用这个操作，可以把定义写入相应程序，也可以在支持导入的项目中导入包含该定义的 EOL 模块。

操作不一定要附着在元模型类上。EOL 还可以定义不带上下文、像函数一样调用的操作，或定义作用于 `String` 等内置类型的操作。当问题自然地属于某个元素时，就使用上下文，例如“这个组件有多少输入？”[EOL 文档](https://eclipse.dev/epsilon/doc/eol/)详细说明了操作分派和这里使用的集合操作。

## 修改模型 {#s5}

EOL 也能修改已载入的模型。这里用 `selectOne` 查找名为 `Siren` 的组件。示例假定恰好有一个匹配项，而且 `Bell` 这个名称尚未使用。处理其他模型时，应先核实这两个前提再改名。`selectOne` 可以返回任一匹配项，找不到时返回未定义的结果。

{{EXAMPLE:m04-mutate}}

赋值改变的是**内存中**的组件。连接器仍指向原来的端口，只是该端口所属组件现在叫 `Bell`。本地运行器不会把修改写回 Flexmi。用未改动的模型文本重新运行，又会载入 `Siren`。如果在 Playground 中编辑了源文本，下载修改后的示例即可保留这些修改。

如果直接在 Flexmi **源文本**中给组件改名，还要把 `Alarm.Siren.sound` 改为 `Alarm.Bell.sound`，否则下次载入模型时，这条路径就找不到对应的端口了。

## 设计实用查询 {#s6}

好的查询能让人看清它的前提。要找出没有输出的组件，检查端口就够了。要判断某个输入端口**是否应该**有入站连接，还需要了解信号的来源，以及模型如何表示外部连接。

写 EOL 表达式前，先确定起始类型、经过元模型的导航路径，以及答案的形式。需要子集时用 `select`，需要报告值时用 `collect`，需要布尔答案时用 `exists` 或 `forAll`，展示顺序重要时用 `sortBy`。重复出现且有明确领域含义的表达式可以定义成操作。这些选择会让后续模块的验证和生成规则更易读。

## 练习 {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=5
**选择操作。** 为每项任务选择 `select`、`collect`、`exists` 或 `forAll`。（a）列出所有组件名称。（b）找出有输出的组件。（c）判断是否有连接器缺少目标端口。（d）判断每个组件是否都有名称。
:::

::: solution
（a）用 `collect` 将组件映射为名称。（b）用 `select` 保留组件的子集。（c）用 `exists`，一个缺少目标的连接器就足够。（d）用 `forAll`，条件必须对每个组件成立。必要时再组合导航和排序。
:::

::: exercise #e2 level=1 kind=conceptual minutes=5
**阅读查询。** 解释 `Component.all.select(c | c.ports.exists(p | p.isTypeOf(OutPort)))` 在报警器模型中返回什么，以及 `Siren` 为何不在结果中。
:::

::: solution
查询保留满足条件的 `Component`，即至少有一个端口的类型恰好是 `OutPort`。`OrGate` 和 `AndGate` 都符合条件。`Siren` 只有 `InPort`，所以内层 `exists` 为假，`select` 将它排除。
:::

::: exercise #e3 level=1 kind=conceptual minutes=5
**观察还是规则？** 量化判断示例发现了未连接的输入。这能证明报警器无效吗？验证规则还需要知道什么？
:::

::: solution
不能。按设计，`door`、`window` 和 `armed` 的信号都来自外部。规则需要知道哪些输入必须由内部连接器驱动。第 5 模块会在模型中明确区分这两种情况。
:::

::: exercise #e4 level=1 kind=coding minutes=9
**找出没有输出的组件。** 从 `Component.all` 开始，组合 `select` 和 `exists`，再打印筛选出的组件名称。如果一个组件连一个端口都没有，它也符合条件吗？
:::

::: solution
对 `exists` 取反。报警器中只有 `Siren` 符合条件。没有端口的组件也符合条件，因为空集合上的 `exists` 为假。

{{EXAMPLE:m04-e4-solution}}
:::

::: exercise #e5 level=2 kind=coding minutes=10
**统计出站连接。** 按字母顺序列出每个组件，并统计源端口属于该组件的连接器个数。没有出站连接的组件应打印零。
:::

::: solution
按源端口所属的组件筛选 `Connector.all`，然后取集合大小。两个逻辑门各有一条出站连接，`Siren` 则没有。同一个端口引出两条连线时，应计为两条。

{{EXAMPLE:m04-e5-solution}}
:::

::: exercise #e6 level=2 kind=coding minutes=11
**为端口加标签。** 定义作用于 `Port` 的操作，返回 `ComponentName.PortName`，再按端口名顺序打印各个标签。如何区分两个同名的 `open` 端口？
:::

::: solution
操作把 `self.eContainer().name` 和 `self.name` 组合起来，得到 `OrGate.open` 和 `AndGate.open`。循环只按端口名排序，所以并未指定这两个标签谁在前面。

{{EXAMPLE:m04-e6-solution}}
:::

## 自测 {#quiz}

```quiz
? `Component.all` 返回什么？
- [ ] Emfatic 中的 `Component` 类声明
- [x] 已载入模型中类型为 `Component` 的所有元素
- [ ] 只有第一个组件
- [ ] 组件名称列表
> `Type.all` 包括模型中该类型及其子类型的实例。

? 哪个操作保留满足条件的组件？
- [x] `select`
- [ ] `collect`
- [ ] `println`
- [ ] `sortBy`
> `select` 筛选集合，同时保留原元素。

? 哪个操作为每个输入元素产生一个报告值？
- [ ] `exists`
- [x] `collect`
- [ ] `forAll`
- [ ] `selectOne`
> `collect` 把每个元素映射为表达式的结果。

? `Connector.all.forAll(c | c.source.type = c.target.type)` 返回真说明什么？
- [ ] 必定存在至少一个连接器。
- [x] 每个被检查的连接器两端的信号类型都相同。
- [ ] 所有输入都已连接。
- [ ] 元模型有效。
> 空集合中没有违反条件的元素，`forAll` 也会返回真。

? 带上下文的 EOL 操作中的 `self` 指什么？
- [ ] 第一个载入的模型
- [ ] 操作的返回类型
- [x] 接收这次操作调用的对象
- [ ] 上下文类型的所有实例
> `self` 是当前接收者，例如某个 `Component`。

? 在本系列的运行器中，修改示例把 `Siren` 改名后，Flexmi 文件会怎样？
- [ ] 文件被重写为 `Bell`。
- [x] 本次运行中载入的模型发生变化，源文件保持不变。
- [ ] 所有连接器都被删除。
- [ ] 元模型被更新。
> 运行器不持久化 Flexmi 资源。

? 报告为什么可能使用 `sortBy(c | c.name)`？
- [ ] 永久改变元模型的顺序。
- [ ] 让所有名称变得唯一。
- [x] 按名称给报告结果稳定排序。
- [ ] 验证每个组件。
> 排序改变结果集合的顺序，不改变源模型。
```

## 延伸阅读 {#reading}

- [EOL 参考文档](https://eclipse.dev/epsilon/doc/eol/)说明导航、操作、集合和模型修改。
- [Epsilon Playground 指南](https://eclipse.dev/epsilon/doc/articles/playground/)介绍如何编辑并重新运行示例。
