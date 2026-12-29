## 两个元模型与一种映射 {#s1}

第 6 模块为报警器生成了 DOT 文本。假设下一个工具需要沿着边找到对应的节点对象，就可以通过**模型到模型转换**（model-to-model transformation）直接创建这些对象。源模型（source model）使用 `components.emf`，目标模型（target model）使用 `graph.emf`。这两个元模型（metamodel）定义了两种语言。转换读取一种语言中的实例（instance），再创建另一种语言中的实例。

基本映射把每个 `Architecture` 转成 `Graph`，每个 `Component` 转成 `Node`，每个 `Connector` 转成 `Edge`。要在组件（component）层面查询可达性，需要知道每条连线的方向，但可以省略端口（port）名。**ETL**（Epsilon Transformation Language）用规则（rule）表达这种映射，规则体使用 EOL。

## 编写 ETL 规则 {#s2}

每条规则在 `transform` 后声明源元素，在 `to` 后声明目标元素。规则适用时，ETL 先创建目标元素，再执行规则体填充内容。`Architecture2Graph` 填充图，`Component2Node` 复制组件名，`Connector2Edge` 则把边接到两个相应的节点上。节点可能已存在，也可能在解析对应关系时才创建。

{{EXAMPLE:m07-basic}}

运行器把两个模型注册为 `Source` 和 `Target`。这两个模型名分别限定了 `Source!Component` 和 `Target!Node` 中的类型。查看程序下方的 `graph.emf`。`Graph` 上的 `val` 声明了对节点和边的包含关系（containment）。`Edge` 上的 `ref` 是指向节点的引用（reference），边并不拥有节点。

在 `g.nodes ::= a.components` 中，ETL 找到源组件对应的目标节点，再把这些节点赋给图。观察第一条连线。它的源端口属于 `OrGate`，目标端口属于 `AndGate`。在 `e.source ::= c.source.eContainer()` 中，右侧表达式找到源组件，特殊赋值再找到对应的节点。第二条边的起点和第一条边的终点是同一个 `AndGate` 节点。

实际输出（captured output）的树中有一个名为 `Alarm` 的图、三个节点和两条边。缩进表示包含关系，边所在行的箭头表示引用，箭头后用节点名作标签。本地运行器打印的是内存模型的这一视图，不会把模型保存为 XMI 文件。

## 解析转换后的对应元素 {#s3}

ETL 维护一份**转换轨迹**（transformation trace），记录哪些规则为某个源元素生成了哪些目标元素。查找对应元素时，可以复用已有结果，也可以触发适用的规则。查找依据是源对象和规则。即使两个组件重名，打印出来的标签无法区分，它们仍可以对应不同的目标节点。

{{EXAMPLE:m07-equivalent}}

两个程序生成了相同的图，因为这里每个组件或连接器（connector）都恰好有一个对应元素。比较 `g.nodes ::= a.components` 和循环中对每个组件调用 `c.equivalent()` 的写法。[ETL 对应元素解析规则](https://eclipse.dev/epsilon/doc/etl/#source-elements-resolution)说明了两种写法在其他映射中为何可能产生不同结果。

对**单个**源对象，`equivalents()` 返回适用规则生成的各个结果，`equivalent()` 取其中第一个。若一个也没有，后者的结果未定义。对**集合**，`equivalent()` 把各个成员的结果展平成一个集合。特殊赋值 `::=` 对整个右侧调用 `equivalent()`。因此，对集合做这种赋值时，一个源对象可以贡献多个对应元素。

## 守卫条件与惰性规则 {#s4}

**守卫条件**（guard）限定规则转换哪些源元素。下一个模型中，只有 `Siren.sound` 改成了模拟信号。`Connector2Edge` 的守卫条件要求两端信号类型相同。三个组件依然都生成节点，边却只剩从 `OrGate` 指向 `AndGate` 的一条。

{{EXAMPLE:m07-guard}}

`g.edges ::= a.connectors` 只收集已生成的边。若改用前面的显式循环，应先确认 `wire.equivalent()` 的结果已定义，再调用 `g.edges.add(...)`，否则程序会尝试为被排除的连线添加一个空元素。

省略连线会改变可达性。图中已经没有从 `OrGate` 到 `Siren` 的路径。如果后续任务要求接线完整，应先用 EVL 拒绝存在不兼容连线的模型。如果只想展示信号类型相同的连线，应同时报告省略了哪些连线。守卫条件本身不会给出诊断信息。

**惰性规则**（lazy rule）按需执行。本例为每个端口创建一个节点，没有定义生成边的规则。调用 `p.equivalent("Port2Node")` 指明了要使用的规则。两条注解各有作用。`@lazy` 将执行推迟到收到请求时，`@greedy` 让 `Port2Node` 也能匹配声明的源类型 `Port` 的子类型。

{{EXAMPLE:m07-lazy}}

循环请求了全部五个输入端口和两个输出端口对应的节点。试着删掉循环。没有请求，图中就没有节点。如果保留循环而删掉 `@greedy`，规则既不能匹配 `InPort`，也不能匹配 `OutPort`。声明的 `Port` 是抽象类（abstract class）。在 Epsilon 2.8.0 中，后续的 `add` 因没有得到节点而执行失败。详见 [ETL 规则调度](https://eclipse.dev/epsilon/doc/etl/#rule-execution-scheduling)。

循环使用 `Port.all`，前提是源模型中只有一个架构（architecture）。如果有多个架构，应只遍历当前架构拥有的组件和端口，否则多个图会试图包含同一批节点。

## 主规则与转换轨迹 {#s5}

现在每个组件有两个对应元素。`Component2Node` 创建普通节点，`Component2Audit` 创建审计节点。给前者标上 `@primary`，它的结果就会排在前面。即使把审计规则移到前面，`c.equivalent()` 也会选中普通节点。

{{EXAMPLE:m07-primary}}

三个普通节点包含在图中。三个审计节点则是根元素，其缩进与图相同。这一版本没有边。**主规则决定结果的优先顺序。** 两条规则依然都会运行。像 `c.equivalent("Component2Audit")` 这样指明规则名，查找范围就会限制在该规则内。

试着把整个循环换成 `g.nodes ::= a.components;`。在 Epsilon 2.8.0 中，六个节点现在全部属于图。对集合解析时，每个组件的两个结果都会被收集起来。原来的循环对每个组件只取第一个结果。如果根本不需要审计节点，可以删除审计规则。

## 检查目标模型 {#s6}

转换成功也可能丢失信息。对报警器的基本映射而言，三个节点和两条边是必要条件，但即使颠倒一条边的方向，数量也不会改变。逐条核对边的起点和终点是否分别对应原连接器的输出端口和输入端口所属的组件。还要确认两个端点与这条边同属一个图。

映射假定连接器的引用已解析，端口也都属于相应的组件。先在源模型中验证（validation）这些条件，再检查目标模型是否有意外的根元素、缺失的引用，以及后续任务需要的信息。如果标签可能重复，就要借助模型和转换轨迹核对实际引用。仅凭打印出的名称无法判断是否是同一个对象。第 10 模块将把这种方法应用于关系模型。

## 练习 {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=5
**映射类型。** 列出分别变成 `Graph`、`Node` 和 `Edge` 的源类型。基本目标模型省略了哪些源信息？
:::

::: solution
`Architecture` 转成 `Graph`，`Component` 转成 `Node`，`Connector` 转成 `Edge`。图保留架构名、组件名和组件间的有向连接，省略端口及其名称和信号类型。
:::

::: exercise #e2 level=1 kind=conceptual minutes=5
**理解 `::=`。** 为什么 `g.nodes ::= a.components` 有意义，而把 `a.components` 直接赋给目标的 `Node` 包含引用是错误的？
:::

::: solution
右侧是源模型中的 `Component` 元素。ETL 的 `::=` 解析出它们转换后的 `Node` 对应元素，再填入 `g.nodes`。直接赋值会混用不兼容元模型中的元素。
:::

::: exercise #e3 level=1 kind=conceptual minutes=5
**理解主规则。** 在主规则示例中，图的 `nodes` 只有普通节点，为什么实际输出仍打印了审计节点？
:::

::: solution
`Component2Audit` 不是惰性规则，仍会为每个组件运行。加上 `@primary` 后，`equivalent()` 为每个组件返回普通节点。只有这些普通节点会加入图中，审计节点则作为独立的根元素存在。
:::

::: exercise #e4 level=2 kind=coding minutes=10
**给边加标签。** 目标类型 `Edge` 已声明 `label`。在 `Connector2Edge` 中，使用端口名按 `<source port> to <target port>` 的格式给这个属性（attribute）赋值。检查两个标签和两条边的端点映射。
:::

::: solution
用 `c.source.name` 和 `c.target.name` 生成标签，再用所属组件确定端点节点。两个标签分别为 `open to open` 和 `sound to sound`。每个标签中的同名端口是分属不同组件的两个端口。

{{EXAMPLE:m07-e4-solution}}
:::

::: exercise #e5 level=2 kind=coding minutes=10
**测试带守卫条件的模型。** 在类型正确的报警器上运行带守卫条件的转换。结果应该有几条边？为什么？
:::

::: solution
两个连接器都通过信号类型检查，所以两条边恢复了从 `OrGate` 经 `AndGate` 到 `Siren` 的有向路径。

{{EXAMPLE:m07-e5-solution}}
:::

::: exercise #e6 level=2 kind=coding minutes=10
**只请求输出端口。** 修改惰性规则示例，让图只接收 `OutPort` 实例对应的节点，标签使用完整的 `Component.Port` 名称。还需要 `@greedy` 吗？
:::

::: solution
解答遍历 `OutPort.all`，并把规则的源类型声明为 `Source!OutPort`。两个输出端口的类型都恰好与之相同，因此这个版本无须使用 `@greedy`。如果只改循环，仍保留 `Source!Port`，那就还需要 `@greedy`。

{{EXAMPLE:m07-e6-solution}}
:::

## 自测 {#quiz}

```quiz
? 基本 ETL 示例创建了什么？
- [ ] 只有格式化文本
- [x] 包含图、节点和边的目标模型
- [ ] 新 Git 分支
- [ ] 只有警告
> 树形文本是运行器打印出来的目标模型视图。

? `Source!Component` 指什么？
- [x] 源模型中的 `Component` 类型
- [ ] EGL 生成的 Java 类
- [ ] 目标图节点
- [ ] Flexmi 文件名
> 带模型限定的类型区分源语言与目标语言。

? 这里的 ETL `::=` 做什么？
- [ ] 把源元素直接赋给目标。
- [x] 赋入转换后的对应元素。
- [ ] 删除源模型。
- [ ] 排序目标节点。
> 特殊赋值经转换轨迹解析对应元素。

? `Connector2Edge` 的守卫条件控制什么？
- [ ] 源元模型能否解析
- [x] 哪些连接器会由这条规则转换
- [ ] 所有节点的名称
- [ ] 是否每条规则都惰性运行
> 守卫条件为假时，这条规则跳过相应源元素。

? 惰性的 `Port2Node` 规则为什么使用 `@greedy`？
- [ ] 为每个节点创建额外副本
- [ ] 更快地写文件
- [x] 通过抽象父类 `Port` 匹配 `InPort` 和 `OutPort` 实例
- [ ] 禁止架构规则
> 如果只匹配完全相同的类型，就会漏掉具体子类。

? 示例中的 `@primary` 保证什么？
- [ ] 没有其他规则转换组件。
- [x] 选取单个对应元素时，普通节点排在第一位。
- [ ] 审计节点被删除。
- [ ] 每条边都兼容。
> `@primary` 让这条规则的结果排在前面，其他适用的规则仍可创建目标元素。

? 转换后应该检查什么？
- [ ] 只检查程序没有解析错误。
- [x] 目标是否具有预期节点、边和需要保留的信息。
- [ ] 只看源文件名。
- [ ] HTML 渲染器是否运行。
> 运行成功仍可能丢失或错误映射数据。
```

## 延伸阅读 {#reading}

- [ETL 参考文档](https://eclipse.dev/epsilon/doc/etl/)说明规则、守卫条件、轨迹、惰性规则与主规则。
- [EOL 参考文档](https://eclipse.dev/epsilon/doc/eol/)解释规则体中使用的表达式。
