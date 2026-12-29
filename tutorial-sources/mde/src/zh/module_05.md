## 为什么验证需要规则 {#s1}

报警器的元模型（metamodel）把 `source` 声明为指向 `OutPort` 的引用（reference），把 `target` 声明为指向 `InPort` 的引用。这里两者的多重性（multiplicity）都是 `0..1`。仅凭这些声明，连接器（connector）可以缺少端点，也无法保证两个端口（port）分属不同组件（component）或信号类型相容。第 4 模块介绍了如何查询模型（model），本模块将借助 EVL（Epsilon Validation Language）把设计要求写成**良构性规则**（well-formedness rule）。

在 `context Connector` 中，`self` 表示正在检查的连接器。EVL 用 EOL 表达式编写可选的守卫条件（`guard`）、检查条件 `check` 以及失败时的消息 `message`。适用的检查返回假时，**约束**（constraint）报告错误（error），**建议性检查**（critique）报告警告（warning）。可以把示例下方本地运行器的文本报告与 Playground 验证（validation）后的模型图上的注释对照。这些 EVL 程序不会向 Playground 控制台打印内容。

## 约束与建议性检查 {#s2}

这个报警器中有一条线从 `AndGate.sound` 接回了 `AndGate.armed`。`NoSelfLoop` 约束比较两端的端口是否属于同一个组件。`Connected` 建议性检查逐个查看输入端口，判断是否有连接器指向该端口。

{{EXAMPLE:m05-basic}}

自环产生了一条错误。为什么还有三条警告？`OrGate.door` 和 `OrGate.window` 是外部输入，无须内部连线。`Siren.sound` 本应接到第二条连线，确实漏接了。`AndGate.armed` 也是外部输入，但那条接错的线恰好指向它，因此它通过了未加守卫条件的 `Connected` 检查。这条检查只问有没有线接入。

消息应帮助读者定位问题。例如，`self.source.eContainer().name` 指出源端口所属的组件。对于较大的模型，还可在消息中列出两端的端口名，便于区分同一组件上的多条连线。

## 守卫条件与消息 {#s3}

本模块给 `InPort` 增加了布尔属性（attribute）`external`。报警器明确把 `door`、`window` 和 `armed` 标为外部输入。其余两个输入 `AndGate.open` 和 `Siren.sound` 的该属性默认为假。**守卫条件** `guard: not self.external` 使建议性检查只作用于这两个内部输入。

{{EXAMPLE:m05-guards}}

这里有两处变化。第二条连线已改接到 `Siren.sound`，建议性检查也加上了守卫条件。要分清两者的效果，先保留原来的接线，只加守卫条件。两条关于外部输入的警告会消失，但自环错误和关于 `Siren.sound` 的警告仍在。如果只改接线，三个外部输入都会触发警告。

守卫条件决定**何时检查**，`check` 决定**必须满足什么条件**。守卫条件为假时，当前元素会跳过这项检查。如果排除的元素过多，就可能漏掉错误。[EVL 参考文档](https://eclipse.dev/epsilon/doc/evl/)介绍了如何为单条规则（rule）或整个上下文设置守卫条件。

下一个模型把 `Siren.sound` 设为模拟信号，驱动它的输出却是数字信号。连接器仍按元模型的规定从输出端口指向输入端口。信号类型不一致的问题交给单独的规则来检查。

{{EXAMPLE:m05-types}}

`CompatibleTypes` 比较的是模型提供的值。在这个元模型中，`DIGITAL` 是枚举（enumeration）的第一个字面量，也是默认值。删掉模拟输入上的 `type` 属性，本地运行器中的比较就能通过，但原本要传递什么信号也就无从判断。应先核实设计意图，再明确写出正确的值。

## 依赖与修复 {#s4}

有些规则只有在另一条规则通过后才有意义。这个草稿中，一个组件名为 `AB`，另一个组件写的是 `name=""`。`LongEnough` 的守卫条件调用 `self.satisfies("HasName")`。EVL 按需执行标记为 `@lazy` 的前提检查，并能在本次验证中复用同一元素的检查结果。

{{EXAMPLE:m05-dependencies}}

`AB` 通过了 `HasName`，但长度不足三个字符。空字符串未通过 `HasName`，所以该组件跳过了 `LongEnough`。空字符串的长度是零，但再报一条长度错误反而会掩盖缺少名称这个根本问题。只填三个空格却能通过这两条规则。若要禁止名称全为空白字符，还需要额外检查。[EVL 依赖关系文档](https://eclipse.dev/epsilon/doc/evl/)还介绍了 `satisfiesAll` 和 `satisfiesOne`。

EVL 的**修复**（fix）包含标题和 EOL `do` 代码块。下一条建议性检查发现小写的 `siren` 后，提出了重命名方案。本地运行器只报告问题，不执行修复。在 Eclipse 中，用户可以选择执行修复。Playground 则在验证后的模型图上显示问题，没有 Eclipse 中的交互式修复步骤。

{{EXAMPLE:m05-fix}}

对于这里的单行名称，模式 `[A-Z].*` 检查首字符是否为 ASCII 大写字母。对哪个组件选择这项修复，它就把哪个组件改名为固定的 `Siren`。这适用于只有一个组件的草稿。在较大的模型中，它可能覆盖其他名称或造成重名。应限制修复的适用范围，执行后再验证一次。

## 运行并查看 EVL {#s5}

阅读每个示例时，先查看 Flexmi 模型，预测哪些元素会违反规则。将本地运行器的 `Error [RuleName]` 和 `Warning [RuleName]` 条目与 Playground 模型图上的注释对照。要区分 EVL 发现的问题与载入或执行程序时的失败。在本地运行器中，程序可以正常执行完毕并报告违反规则的情况。

先排查模型载入时的警告。接线示例假定端点存在且端口有所属组件。要让规则集适用于更多模型，可以先要求每个连接器满足 `self.source.isDefined() and self.target.isDefined()`，再让沿端点导航的检查依赖这条规则。这样，端口缺失时就能直接报告原因。

## 设计验证规则集 {#s6}

先决定哪些问题应当阻止生成。对于这个报警器，项目可以要求连接器两端分属不同组件、信号类型一致，并要求每个内部输入都有入站连接。如果最后一项是硬性要求，就把带守卫条件的建议性检查改为约束。若要求**恰好一条**入站连接，就把 `exists` 换为 `one`，并修改提示消息，让它同时适用于漏接和重复接线两种情况。若要禁止内部连线接到外部输入，还需要另写一条规则。

既要用应当通过的模型测试，也要用应当失败的模型测试。用例应覆盖外部输入、空名称和重复接入的连线。使用第 6 模块的生成器前，先确认验证规则与所用的元模型匹配。尤其要注意，最初的报警器元模型中没有 `external` 标志。

## 练习 {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=3
**选择严重程度。** 一个连接器接回了自身源端口所属的组件。另一个输入端口没有入站连接，但已明确标为外部输入。对这两种情况，应当报告错误、发出警告，还是跳过检查？说明理由。
:::

::: solution
按照这个报警器的接线要求，自环应当作为约束错误报告。对于明确标为外部的输入，应跳过入站连接检查。若尚不清楚输入是否来自外部，可以用建议性检查提醒审查人员核实。
:::

::: exercise #e2 level=1 kind=conceptual minutes=2
**守卫条件还是检查？** 在 `guard: not self.external` 和 `check: Connector.all.exists(c | c.target = self)` 中，哪个表达式决定是否适用，哪个决定是否通过？
:::

::: solution
守卫条件决定是否对此输入运行该规则。只有守卫条件通过，才由检查表达式决定该输入是否符合规则。
:::

::: exercise #e3 level=1 kind=conceptual minutes=3
**依赖。** 长度规则为什么要依赖 `HasName`？依赖示例报告哪两个问题？
:::

::: solution
`AB` 通过了前提检查，但未达到三个字符的最短长度要求。另一个组件的名称为空，未通过 `HasName`。设置这项依赖后，就不会再为它报告一条帮助不大的长度错误。
:::

::: exercise #e4 level=1 kind=coding minutes=4
**跳过外部输入。** 在错误接线示例中为 `Connected` 加上守卫条件，再把第二个连接器的目标改为 `Alarm.Siren.sound`。每次修改后，EVL 分别报告什么？
:::

::: solution
只加守卫条件时，`NoSelfLoop` 仍然失败，`Connected` 也仍然对 `Siren.sound` 发出警告。改接连线后，两个内部输入都已连接，两个连接器也都没有自环，因此没有报告问题。

{{EXAMPLE:m05-e4-solution}}
:::

::: exercise #e5 level=2 kind=coding minutes=4
**修复信号类型。** 在类型不匹配示例中，把 `Siren.sound` 改为 `DIGITAL`，重新运行 `CompatibleTypes`。
:::

::: solution
每个连接器两端的信号类型现在都相同，因此约束通过。

{{EXAMPLE:m05-e5-solution}}
:::

::: exercise #e6 level=2 kind=coding minutes=4
**检查修复。** 在命名示例中，预测用户在 Eclipse 工作流程中选择修复后的名称。然后直接编辑 Flexmi 模型并重新运行规则。仅仅声明修复，会改变原模型吗？
:::

::: solution
修复的 `do` 代码块将名称设为 `Siren`。仅仅声明修复不会改变原名。下面的示例使用了改名后的 Flexmi 文本，因此检查通过。

{{EXAMPLE:m05-e6-solution}}
:::

## 自测 {#quiz}

```quiz
? `context Connector` 选取什么？
- [x] 应用其中规则的连接器实例
- [ ] Flexmi 文件名
- [ ] 只有出错的连接器
- [ ] 目标元模型
> 上下文指定被规则检查的模型元素类型。

? EVL 约束失败时报告什么？
- [x] 错误
- [ ] 只有警告
- [ ] 新模型元素
- [ ] 生成文件
> 在本地运行器中，约束未通过时报告错误，建议性检查未通过时报告警告。

? 建议性检查（critique）用来做什么？
- [ ] 取代所有约束
- [x] 把不严重的问题作为警告报告
- [ ] 把 XML 转成 YAML
- [ ] 自动执行修复
> 建议性检查是提示性质的验证规则。

? 守卫条件做什么？
- [ ] 修改元模型
- [x] 限定规则适用的元素
- [ ] 打印所有 EOL 变量
- [ ] 保存 Flexmi 资源
> 守卫条件在检查运行前决定适用范围。

? 为什么名称长度检查之前要用 `self.satisfies("HasName")`？
- [ ] 为组件改名
- [x] 检查前提，避免对缺失名称做无意义的长度检查
- [ ] 生成文件
- [ ] 把建议性检查转为约束
> 依赖让后续检查取决于先前结果。

? 在本地构建中声明 EVL `fix` 会自动修改模型吗？
- [ ] 每次都会。
- [x] 不会。运行器只报告问题，不执行修复。
- [ ] 会，但只对建议性检查。
- [ ] 会删除模型。
> 修复是交互式流程中提供的动作，不属于普通检查的自动步骤。

? 这些示例中的 EVL 结果在 Playground 哪里显示？
- [ ] 只在程序源代码中
- [x] 经过验证的模型图上的注释
- [ ] Git 提交消息里
- [ ] 只在生成的压缩包中
> 本地运行器打印文本报告，Playground 在图上标注问题。
```

## 延伸阅读 {#reading}

- [EVL 参考文档](https://eclipse.dev/epsilon/doc/evl/)介绍上下文、守卫条件、依赖、建议性检查与修复。
- [EOL 参考文档](https://eclipse.dev/epsilon/doc/eol/)解释 EVL 规则内部使用的表达式。
