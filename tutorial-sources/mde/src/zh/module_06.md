## 从模型到文本 {#s1}

一个报警器模型（model）可以用来生成零件清单、HTML 报告、Graphviz 图描述和 Java 源代码。**模型到文本转换**（model-to-text transformation）从选定的模型特性派生文本。模型改变后，可以重新生成受影响的产物。每种格式都有各自的命名、转义和结构规则。

Epsilon 使用 **EGL**（Epsilon Generation Language）编写模板（template），用 **EGX** 协调模板的执行和目标文件的生成。两者都沿用第 4 模块的 EOL 导航方式。本地运行器显示生成的文本。对于 EGX，运行器还会给每个文件加上标题。标题不属于文件内容。

## 编写 EGL 模板 {#s2}

[EGL 模板](https://eclipse.dev/epsilon/doc/egl/)由静态文本和动态片段组成。`[% ... %]` 执行 EOL 语句，`[%= expression %]` 插入表达式的值。语句控制周围文本的输出时机。下面的示例会为每个组件（component）输出一次循环中的那一行。

{{EXAMPLE:m06-text}}

`Architecture.all.first().name` 提供标题中的架构（architecture）名，循环遍历的却是 `Component.all`。这样写可行，是因为模型里只有一个架构，所有组件都属于它。如果有多个架构，每份报告都应遍历所选架构自己的 `components` 集合，否则同一标题下可能混入其他架构的组件。试着给报警器加一个组件，无须改动模板就会多出一行。

::: keyidea
保留模型和模板，作为重新生成的依据。静态文本决定布局，表达式提供取值，控制流程决定哪些行要重复或省略。
:::

## 生成多种格式 {#s3}

这个 HTML 模板把组件名称、输入端口（input port）数和输出端口（output port）数分别填入表格的单元格。

{{EXAMPLE:m06-html}}

对照零件清单检查各列。两个逻辑门各有两个输入和一个输出。`Siren` 有一个输入，没有输出。合计五个输入和两个输出，仍是之前的七个端口。

Playground 可能会渲染 HTML。查看实际输出（captured output）则可以直接检查标记文本。`[%=c.name%]` 直接插入原值。在单元格或标题中插入任意名称前，应按 HTML 文本规则转义，让 `&`、`<` 等字符仍表示数据。[HTML 语法规范](https://html.spec.whatwg.org/multipage/syntax.html#elements-2)区分了文本和标记。

下一个模板生成 [Graphviz DOT](https://graphviz.org/doc/info/lang.html)。第一个循环声明节点，即使组件没有连线也会保留。第二个循环沿每个连接器（connector）找到两端的端口，再找到各自所属的组件。箭头从拥有输出端口的组件指向拥有输入端口的组件。

{{EXAMPLE:m06-dot}}

沿第一条箭头从 `OrGate` 走到 `AndGate`。即使给两个 `open` 端口改名并同步更新 Flexmi 引用（reference），图也不会改变。节点以组件名作为标识符，所以不同组件如果重名，就会合并成一个节点。模板还假定名称很简单，可以直接放进带引号的 DOT 字符串中。

图的标识符 `Alarm` 是模板中的固定文本。即使给架构改名并同步更新连接器路径，这个标识符也不变。若希望它随模型变化，就把它也改成动态内容。这里生成的是 DOT 文本。第 7 模块会创建由带类型的模型元素（model element）组成的图，可以用 EOL 导航。

## 用 EGX 为每个元素生成文件 {#s4}

简单的 EGL 模板每执行一次就产生一段文本。下面的 **EGX** 规则（rule）对每个 `Component` 执行一次，把当前组件作为 `c` 传给 `template.egl`，并用 `c.name` 命名输出文件。

{{EXAMPLE:m06-java}}

`template` 指定 EGL 模板，`target` 计算文件名。对于 `Siren`，规则选定 `Siren.java`。类中的两个 `select` 表达式分别给出 `INPUTS` 和 `OUTPUTS` 的值，应与 HTML 报告中对应的单元格一致。本地运行器按路径顺序列出三个文件。

先检查每个名称是否为合法的 [Java 类型标识符](https://docs.oracle.com/javase/specs/jls/se21/html/jls-3.html#jls-3.8)。例如，Java 21 不允许用 `record` 作类名。还要确保目标路径都在指定的输出目录内，而且在实际使用的文件系统中互不冲突，即使该文件系统不区分大小写也一样。

[EGX 规则](https://eclipse.dev/epsilon/doc/egx/)还支持守卫条件（guard）和参数。在这个示例中，改输出目录应当修改 EGX，给生成的类增加字段则应当修改 EGL。

## 受保护区域 {#s5}

重新生成可能覆盖手工修改。EGL 的 `out.preserve` 会写出**受保护区域**（protected region）。本例前两个参数是 Java 注释的起止符，`manual-note` 标识区域，`true` 启用保护，最后一个字符串提供初始内容。

{{EXAMPLE:m06-preserve}}

实际输出展示了标记和初始内容。运行器只把这个模板处理成文本，没有旧文件可供合并。要在本地测试合并，在示例模板所在目录新建一个 EGX 文件，以 `rule Notes transform a : Architecture` 开始编写规则。在规则的花括号内分行写入 `template: "generate.egl"`、`merge: true` 和 `target: "AlarmNotes.java"`。在报警器模型上运行这条规则，两次运行之间要保留输出目录。

首次生成后，修改两个标记**之间**的注释，保留区域标识符和 `on` 标记。向同一路径重新生成时，[EGL 合并引擎](https://eclipse.dev/epsilon/doc/egl/#merge-engine)会保留修改过的注释。如果在重新生成前把已有区域改为 `off`，该区域的内容就会重新取自模板。重命名或移除区域时，应先备份文件，事后审查改动。

## 审查生成结果 {#s6}

逐个检查模板的前提。Java 模板只统计端口，不查看接线。DOT 模板会沿引用访问两个端点，因而要求引用已解析、端口有所属组件。如果箭头还应表示信号相容，应先运行第 5 模块的 `CompatibleTypes`。本模块用的是原始元模型（metamodel），若要复用第 5 模块中 `Connected` 的守卫条件，还需添加 `external` 并标明外部输入。

验证模型、生成文件，再在目标环境中测试。编译 Java，检查 HTML，核对 DOT 的节点和边。顺序有要求时，先显式排序。用相同的源文件运行两次，对比结果并排查意外差异。第 9 模块会介绍怎样在 Playground 之外运行 Epsilon。

## 练习 {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=5
**静态还是动态？** 在 HTML 表格模板中，将 `<tr><td>`、`[%=c.name%]` 和 `[% for (c in Component.all) { %]` 分别归为静态文字、值插入或可执行模板代码。
:::

::: solution
`<tr><td>` 是静态文本。`[%=c.name%]` 插入组件名称。`for` 语句控制循环内的文本输出多少次。
:::

::: exercise #e2 level=1 kind=conceptual minutes=5
**丢失了什么？** Graphviz 示例为每个组件创建节点、为每个连接器创建边。举出源模型中未被生成图记录的两个事实。
:::

::: solution
图省略了具体端口名称及其 `DIGITAL`／`ANALOG` 类型，也没有指出每个连接器究竟连接哪些端口。生成器有意选择组件级视图。
:::

::: exercise #e3 level=1 kind=conceptual minutes=5
**谁负责什么决定？** Java 示例中，哪个文件决定输出文件名，哪个文件决定类的内容？使用这些类之前应检查什么？
:::

::: solution
`generate.egx` 计算 `c.name + ".java"`，`template.egl` 写出类的内容。检查类名和目标路径是否合法且唯一。编译生成的文件，并把每个类的常量与模型对照。
:::

::: exercise #e4 level=1 kind=coding minutes=10
**简洁 HTML。** 编写 EGL 模板，生成一个无序列表，每个组件占一项，并显示端口数量。
:::

::: solution
把 `<li>` 标签放在循环内，把 `<ul>` 标签放在循环外，生成的列表就会有三项。

{{EXAMPLE:m06-e4-solution}}
:::

::: exercise #e5 level=2 kind=coding minutes=10
**每个组件一个摘要。** 编写 EGX 规则，为每个组件调用一次 `template.egl`，写入 `<name>.txt`。每个文件应报告该组件的端口数量。
:::

::: solution
规则指定目标文件，模板生成文件内容。本地输出展示了三个独立的文件。

{{EXAMPLE:m06-e5-solution}}
:::

::: exercise #e6 level=2 kind=coding minutes=10
**给边加标签。** 用 DOT 展示报警器中参与连线的组件。为每条箭头标出源端口名和目标端口名。如果只遍历连接器，没有连线的组件会怎样？
:::

::: solution
`label` 使用 `wire.source.name` 和 `wire.target.name`。本例中的边语句已经涉及报警器的全部三个组件，但孤立组件不会出现。如果也要显示孤立组件，就保留原先声明节点的循环。

{{EXAMPLE:m06-e6-solution}}
:::

## 自测 {#quiz}

```quiz
? EGL 模板执行到一段静态文本时，这段文本会怎样？
- [x] 原样复制到输出。
- [ ] 总是作为 EOL 执行。
- [ ] 被丢弃。
- [ ] 变成元模型类。
> 控制流程可以跳过或重复某一段。每执行到该段一次，就输出其中的静态文本。

? `[%=c.name%]` 做什么？
- [ ] 声明新类
- [x] 插入表达式的值
- [ ] 保存模型
- [ ] 开始 EGX 规则
> 带等号的形式把表达式结果写入生成文本。

? Java 示例中的 EGX 负责什么？
- [ ] 检查信号兼容性
- [x] 对每个组件调用模板并选择目标文件
- [ ] 定义组件元模型
- [ ] 解析 Flexmi XML
> EGX 协调模板执行及其目标位置。

? 每个生成的 Java 类的内容在哪里定义？
- [ ] Flexmi 模型中
- [ ] EGX 的 target 表达式中
- [x] `template.egl` 中
- [ ] 元模型命名空间中
> EGL 提供每个文件的文本。

? 第一个 DOT 模板省略了什么？
- [ ] 所有组件
- [x] 端口级细节与信号类型
- [ ] 每条连接
- [ ] 箭头的方向
> 这里选择的图视图只有组件节点和连接器边。

? 受保护区域示例的实际输出能否证明上一次手工修改在重新生成后得以保留？
- [ ] 证明了，本地运行器合并了旧文件。
- [x] 没有，只展示了生成的标记和初始内容。
- [ ] 证明了，因为所有 EGL 模板都自动合并。
- [ ] 它没有生成文本。
> 保留行为需要在支持合并的流程中向已有目标重新生成。

? 当输出依赖有效连接时，生成之前应做什么？
- [ ] 给每个组件改名。
- [x] 运行有关的模型验证规则。
- [ ] 将所有模型转成 YAML。
- [ ] 删除所有受保护区域。
> 生成器继承了关于输入模型的假设。
```

## 延伸阅读 {#reading}

- [EGL 参考文档](https://eclipse.dev/epsilon/doc/egl/)介绍模板与受保护区域。
- [EGX 参考文档](https://eclipse.dev/epsilon/doc/egx/)介绍基于规则的模板调度。
- [Epsilon 代码生成教程](https://eclipse.dev/epsilon/doc/articles/code-generation-tutorial-egl/)给出规模更大的示例。
