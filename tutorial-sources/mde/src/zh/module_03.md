## Flexmi 与元模型 {#s1}

第 2 模块介绍了描述组件与连接器的语言。它的**元模型**（metamodel）定义了五个具体类（class），分别是 `Architecture`、`Component`、`InPort`、`OutPort` 和 `Connector`。抽象类（abstract class）`Port` 提供共用的特征。本模块要用这门语言编写**模型**（model）。报警系统模型中有名为 `Alarm` 的架构（architecture）、名为 `OrGate` 的组件（component），还有名为 `open` 的输出端口（output port）。

我们用 [Flexmi](https://eclipse.dev/epsilon/doc/flexmi/) 编写 EMF 模型，可以选择 XML 或 YAML 写法。Flexmi 根据元模型解释文本，创建通过引用（reference）相连的对象。Epsilon 可以对得到的模型进行查询（query）、验证（validation）或转换。这里用简短的 EOL 查询查看实际加载的内容。第 4 模块将深入讲解 EOL。

先读元模型、写模型，再运行查询、查看模型图。每个示例下方的实际输出（captured output）来自本地使用 Epsilon 2.8.0 的运行结果。浏览器中的 Playground 可能不显示模型加载警告（warning），第 5 节会举例说明。运行程序和绘图都需要[远程服务](https://eclipse.dev/epsilon/doc/articles/playground/)，请只在其中使用可以公开的示例。

::: keyidea
Flexmi 为模型提供了书写用的*具体语法*（concrete syntax）。元模型定义模型元素（model element）的类型、特征和关系。换一种记法，仍可以描述相同的对象和连接。
:::

## XML 嵌套与元素 {#s2}

对照第一个示例中展开的两个文件。`components.emf` 声明了 `Architecture` 及其包含引用（containment reference）`components` 和 `connectors`。在 `alarm.flexmi` 中，指令 `<?nsuri components?>` 选用命名空间 URI 为 `components` 的包。随后，标签 `<architecture name="Alarm">` 创建一个 `Architecture` 实例（instance）。

{{EXAMPLE:m03-xml}}

从外向内读。每个 `<component>` 都嵌套在 `<architecture>` 中。端口（port）元素 `<inPort>` 和 `<outPort>` 位于组件内部，因为 `Component.ports` 是包含引用。两个 `<connector>` 元素所代表的连接器（connector）属于架构。它们的 XML 属性（attribute）`source` 和 `target` 表示**非包含引用**，指向已经由组件拥有的端口。

输出首行给出架构的**名称**，接下来三行才是数量。两个逻辑门各有三个端口，警报器有一个端口，所以合计有 3 个组件、7 个端口和 2 个连接器。试着预测删除 `Siren` 及指向它的连接器会有什么影响。名称不变，数量变为 2 个组件、6 个端口和 1 个连接器。

Flexmi 根据元模型中的类和包含特性匹配 XML 标签。架构内的 `<component>` 会成为一个 `Component`，组件内的 `<inPort>` 会成为一个 `InPort`。这种匹配有意设计得比较宽松，因此不要把标签的拼写当作严格的解析检查。如果模型行为出乎意料，请查看图示，并查询实际类型与取值，不要假定所有拼写错误都会报错。[Flexmi 文档](https://eclipse.dev/epsilon/doc/flexmi/)解释了匹配规则。

## 按名称建立引用 {#s3}

包含关系决定端口在模型树中的位置，连接器可以连接不同分支上的端口。解析普通引用时，若类中有标记为 ID 的属性，Flexmi 就用它标识元素。这里没有这样的属性，因此使用 `name`。**完全限定名**（fully qualified name）沿包含关系从根元素写到所引用的元素，依次列出各层的名称。参见 [Flexmi 引用解析规则](https://eclipse.dev/epsilon/doc/flexmi/)。

两个名为 `open` 的端口分属不同组件。一个是 `OrGate` 的输出端口，另一个是 `AndGate` 的输入端口（input port）。第一个连接器写明 `source="Alarm.OrGate.open"` 和 `target="Alarm.AndGate.open"`。即使仅凭短名称看不出端口属于谁，路径也明确给出了所属组件。

{{EXAMPLE:m03-references}}

第二个连接器从 `Alarm.AndGate.sound` 指向 `Alarm.Siren.sound`。查询沿两端引用找到端口，再用 `eContainer()` 取得所属组件，把组件名和端口名一起打印出来。本系列的 Epsilon 2.8.0 示例使用从根元素开始的完整路径。[Flexmi 文档](https://eclipse.dev/epsilon/doc/flexmi/)说明，从 2.9 起也支持部分限定路径。

::: pitfall
重命名组件或端口后，所有用到旧名称的 `source` 和 `target` 都要更新。若同名端口所在的各层容器也同名，即使写出完整路径也无法区分。应保持路径唯一，或另行设计标识符。
:::

## Epsilon 2.8 中的 YAML {#s4}

YAML 示例与 XML 示例采用同一份元模型和 EOL 查询。先核对架构名称及三项数量，再对照端口类型和连接器路径。两种不同的接线方式也可能得到相同的数量。

{{EXAMPLE:m03-yaml}}

在这种 2.8 写法中，`?nsuri: components` 选择元模型。`architecture:` 下方的序列记录根元素的各项特征。每个 `- component:` 引入一个组件，嵌套条目设置 `name` 并添加端口。每个 `- connector:` 条目用花括号把两个引用路径写在一起。请统一用空格缩进。

本课程的运行器使用 Epsilon 2.8.0，请按[旧版 YAML 参考文档](https://eclipse.dev/epsilon/doc/flexmi/legacy-flexmi-yaml-flavour/)编写示例。[Flexmi 文档](https://eclipse.dev/epsilon/doc/flexmi/)还介绍了从 2.9 起修订后的映射，采用 `$nsuri`，嵌套特征的组织方式也有所变化。转换文件时，不能一概只改命名空间键名。

要核对两份文件，可以选一个组件，从它的某个端口出发，在两种写法中分别沿连接器追到另一端。XML 采用嵌套标签，YAML 采用缩进条目。两者表达的所属关系和接线应当一致。

## 警告与符合性 {#s5}

下一个模型在第二个连接器的目标名称中犯了一处错误：写成 `Alarm.Siren.sond`，而正确写法是 `Alarm.Siren.sound`。模型中存在 `Siren.sound` 端口，却没有一个名为 `sond` 的元素。

{{EXAMPLE:m03-broken}}

实际输出第一行是针对 Flexmi 文件第 17 行的模型警告，说明 `target` 引用无法解析。EOL 查询只统计对象，不沿引用查找端点，因此仍能找到两个连接器对象。声明 `ref InPort target;` 允许目标为空，单就缺少这个链接而言，并未违反 0..1 的多重性（multiplicity）约束。不过，文本未能正确表达预期的接线。

在 Playground 中，控制台可能只显示架构名称和三项数量。将模型面板切换到默认模型图，对比两个连接器。第二个连接器缺少指向 `Siren.sound` 的连线。第 6 节会介绍怎样自定义图示。

要区分三类检查。**加载**可以暴露无法解析的路径，模糊匹配却也可能掩盖拼写错误。本课程的运行器额外检查普通 XML 属性名是否在包中任何一个类上声明过，但可能漏掉把特征用错类的情况。**结构符合性**（conformance）检查包括第 2 模块中 `Component[+]` 这样的数量约束。**领域验证**则可以检查每个内部输入端口是否已连接、信号类型是否匹配。第 5 模块会用 EVL 检查这些规则（rule）。

::: tip
依次核对包的 URI、嵌套关系、属性值和引用路径。读完警告，把图与文本对照。查询连接器时，要先确认端点存在，再读取端点的名称。
:::

## 图示与语法 {#s6}

Playground 可以把加载后的模型绘制成对象图。还可以在 Emfatic 文件中加入显示标注（annotation），指定哪些实例画成节点、哪些实例画成边。下例的查询仍然检查模型元素本身。

本例用 `@node(label="name")` 标注 `Component`、`InPort` 和 `OutPort`，让它们的实例显示为带有名称的节点。`Connector` 上的 `@edge(source="source", target="target")` 标注指定由两个单值引用决定边的端点。Flexmi 模型保持不变。参见 [Playground 图形语法指南](https://eclipse.dev/epsilon/doc/articles/playground/graphical-syntax-annotations/)。

{{EXAMPLE:m03-diagram}}

打开**模型**图，找到两条边。按[标注指南](https://eclipse.dev/epsilon/doc/articles/playground/graphical-syntax-annotations/)的说明，两端的默认装饰都是 `none`，因此不能凭布局推断方向。若要显示箭头，请在**元模型**中把标注改为 `@edge(source="source", target="target", targetDecoration="arrow")`。刷新模型图并重新运行统计查询。两个连接器对象都还在。本地输出检查核对的是数量，图形效果还需另行查看。

对照**元模型**图与**模型**图。前者展示 `Connector` 类及其引用，后者展示这套报警系统中的两个具体连接器。图形视图可能隐藏细节，对于图上省略的信息，要回到文本或用查询核实。

## 练习 {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=4
**类型还是实例？** 在 `Component`、`OrGate`、`OutPort` 和 `Alarm.OrGate.open` 中，哪些是元模型的类名，哪些标识这套报警系统的具体元素？哪个元素是 `OutPort` 的实例？
:::

::: solution
`Component` 和 `OutPort` 是元模型中的类。`OrGate` 是一个 `Component` 实例的名称。路径 `Alarm.OrGate.open` 标识该组件包含的一个 `OutPort` 实例。
:::

::: exercise #e2 level=1 kind=conceptual minutes=4
**阅读模型树。** 在 XML 报警器中，谁包含 `AndGate`、它的 `armed` 输入，以及第二个连接器？连接器包含它所连接的任一端口吗？
:::

::: solution
`Alarm` 包含 `AndGate` 和第二个连接器；`AndGate` 包含 `armed`。连接器只引用其源端口和目标端口，并不包含它们。
:::

::: exercise #e3 level=1 kind=conceptual minutes=4
**两个名为 `open` 的端口。** 写出第一个连接器的源端口和目标端口的完整路径。为什么这里单写 `open` 不合适？
:::

::: solution
源端口是 `Alarm.OrGate.open`，目标端口是 `Alarm.AndGate.open`。两个端口的短名称都是 `open`，无法据此区分。在 Epsilon 2.8.0 中，完整路径既能区分它们，也能可靠地解析。
:::

::: exercise #e4 level=2 kind=coding minutes=6
**用 XML 建立恒温器模型。** 使用同一个元模型创建 `Thermostat`。把 `Thermostat.Sensor.reading` 接到 `Thermostat.Filter.raw`，再把 `Thermostat.Filter.smoothed` 接到 `Thermostat.Display.value`。将四个端口的类型都设为 `ANALOG`。先预测架构名称和三项数量，再运行查询。
:::

::: solution
架构名为 `Thermostat`。传感器和显示器各有一个端口，滤波器有两个。因此共有 3 个组件、4 个端口和 2 个连接器。还要单独检查端点路径，因为数量无法说明具体连接了哪些端口。

{{EXAMPLE:m03-e4-solution}}
:::

::: exercise #e5 level=2 kind=coding minutes=7
**把恒温器转换为 YAML。** 用 Epsilon 2.8 的 YAML 写法表达上一题的解答。保留相同的嵌套结构与完整的连接器路径。数量查询会变化吗？
:::

::: solution
变化的只有具体语法；查询和各项数量都不变。`?nsuri` 行及序列条目采用旧版 2.8 映射：

{{EXAMPLE:m03-e5-solution}}
:::

::: exercise #e6 level=1 kind=coding minutes=5
**修复并查看。** 打开“无法解析的端口引用”示例。修正 Flexmi 文件中的目标，保持统计查询不变。对比修改前后的结果并查看模型图。再对修复后的模型运行第 3 节中的端点查询。第二个查询能说明什么？
:::

::: solution
把 `Alarm.Siren.sond` 改成 `Alarm.Siren.sound`。本地警告消失，三项数量不变。模型图现在应能显示通往警报器的连线。下面的解答**还更换了查询**。输出的第二行指明实际端点是 `AndGate.sound` 和 `Siren.sound`，这是原来的统计结果无法说明的。

{{EXAMPLE:m03-e6-solution}}
:::

## 自测 {#quiz}

```quiz
? XML Flexmi 模型用什么选择 Emfatic 包？
- [ ] 根元素的 `name` 值
- [x] `<?nsuri components?>` 指令
- [ ] 第一个连接器
- [ ] EOL 程序的名称
> `nsuri` 指令标识元模型的命名空间。

? 为什么 `<outPort>` 嵌套在 `<component>` 内？
- [ ] 因为连接器拥有它。
- [x] 因为 `Component.ports` 是包含引用。
- [ ] 因为所有 XML 元素都必须至少嵌套两层。
- [ ] 因为 `OutPort` 是枚举。
> XML 嵌套表达模型中的包含关系。

? 连接器的 `target="Alarm.Siren.sound"` 起什么作用？
- [ ] 在连接器下新建一个端口。
- [x] 用完整路径引用一个已有端口。
- [ ] 重命名警报器。
- [ ] 修改元模型。
> 非包含引用指向已有元素。

? 哪一行属于这里的 Epsilon 2.8 YAML 示例？
- [x] `?nsuri: components`
- [ ] `$nsuri: components`
- [ ] `<?nsuri components?>`
- [ ] `namespace = components`
> 本模块使用 Epsilon 2.8 支持的旧版 YAML 映射。

? 在“无法解析的端口引用”示例中，仅凭连接器数量为二这一点，能确定什么？
- [ ] 两个连接器都有有效的目标端口。
- [ ] 模型完全符合元模型。
- [x] 已加载两个连接器对象。仅凭数量无法判断目标引用是否有效。
- [ ] 拼写错误已经自动修正。
> 数量只能说明连接器对象存在。目标引用未能解析是从另一条警告中得知的。

? 图示示例中的 `@edge(source="source", target="target")` 改变了什么？
- [ ] EOL 查询的数量结果
- [ ] 模型中连接器的个数
- [x] Playground 绘制连接器实例的方式
- [ ] Flexmi 命名空间
> 控制显示的标注改变图形视图，不改变模型元素。

? 元模型图展示什么？
- [ ] 报警器中具体的 `OrGate` 和 `Siren` 实例
- [x] 建模语言中的类与关系
- [ ] 只有 EOL 输出
- [ ] 模型的 Git 历史
> 模型图展示具体的实例，元模型图展示描述这些实例所用的类型和关系。
```

## 延伸阅读 {#reading}

- [Flexmi 文档](https://eclipse.dev/epsilon/doc/flexmi/)介绍 XML 嵌套、模糊标签匹配与引用解析。
- [旧版 Flexmi YAML 参考文档](https://eclipse.dev/epsilon/doc/flexmi/legacy-flexmi-yaml-flavour/)说明本模块采用的 Epsilon 2.8 写法。
- [Playground 图形语法标注指南](https://eclipse.dev/epsilon/doc/articles/playground/graphical-syntax-annotations/)介绍 `@node`、`@edge` 与图示选项。
- [Epsilon Playground 指南](https://eclipse.dev/epsilon/doc/articles/playground/)介绍模型图、元模型图和浏览器中的操作。
