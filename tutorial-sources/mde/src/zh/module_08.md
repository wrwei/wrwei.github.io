## 把大语言模型用作起草助手 {#s1}

大语言模型可以起草元模型（metamodel）、示例模型（model）或 Epsilon 程序（program）。先把回答当作**草稿**。一个程序即使顺利运行，也可能答非所问。以本模块的警报系统为例，先提出一项可以独立核实的需求。每个连接器（connector）都必须从输出端口（output port）指向输入端口（input port）。拟议的元模型会允许违反这项要求的反例吗？

这一做法改编自 Dimitris Kolovos 的 [*Metamodelling with ChatGPT*, Episode 2](https://www-users.york.ac.uk/~dk135/blog/metamodelling-with-chatgpt/episode-2/)。在那次实验中，提供 Emfatic 示例有助于助手写对语法，但它仍混淆了两类引用（reference）。后来，助手根据反馈删去了生成的 EGL 模板中多余的一行表格。下面使用的是**为本教程编写的示例草稿**。这些示例都不会调用大语言模型服务。

## 审查元模型草稿 {#s2}

草稿把 `Connector.source` 和 `Connector.target` 的类型都放宽为抽象类（abstract class）`Port`。在**其他文件**中打开 `components.emf` 和 `alarm.flexmi`。第一个连接器的源 `AndGate.open` 是 `InPort`，目标 `OrGate.open` 是 `OutPort`。这两个类都继承了 `Port`，所以草稿允许这样反接。EOL 查询打印组件（component）和端口（port）的名称。结合模型中的声明，才能看出第一行的方向为什么错了。

{{EXAMPLE:m08-draft}}

让起草助手给出一个有效模型和一个反例。逐类核查所有权、多重性（multiplicity）和引用类型。在 [Emfatic](https://eclipse.dev/emfatic/) 中，`val` 声明包含关系（containment）。组件拥有端口，连接器通过 `ref` 指向这些已有对象。如果把端点改成包含引用，就等于让连接器拥有相应端口，并不会自动复制端口。

## 检查模型草稿 {#s3}

EVL 约束（constraint）`OutputToInput` 检查加载到模型中的每个连接器。把第一个连接器与两个条件逐一对照。源不满足 `isTypeOf(OutPort)`，目标也不满足 `isTypeOf(InPort)`。一个连接器违反一项约束，因此报告中只有一条错误。本页显示本地运行的实际输出（captured output）。在 Playground 中，EVL 控制台为空，验证（validation）发现的问题以注释形式显示在模型图上。

{{EXAMPLE:m08-check}}

为了单独检查接线问题，先复制 `alarm.flexmi`，只交换第一个连接器的源端和目标端引用。保留宽松的元模型，重新运行同一项检查，这次就会通过。下例还收紧了元模型，把源限定为 `OutPort`，目标限定为 `InPort`。第一个连接器从 `OrGate.open` 指向 `AndGate.open`。

{{EXAMPLE:m08-correct}}

这里有两点限制。端点引用没有显式指定多重性，默认范围是 `0..1`。仅限制类型，仍然允许端点缺失。此外，[EOL 的 `isTypeOf`](https://eclipse.dev/epsilon/doc/eol/) 要求类型完全一致。如果后续设计允许端口子类，可考虑改用 `isKindOf`，并用子类的实例（instance）测试。

做一次边界测试。在副本中删除两个连接器，方向约束仍会通过，因为没有检查对象。若要检查连接是否完整，可沿用模块 5 区分外部输入和内部输入的做法。本例的简化元模型没有 `external` 属性（attribute），因此要先把这一区别表示出来。

## 验证生成的断言 {#s4}

假设助手声称有三个连接器。先不看 EVL 的输出，沿着修正后模型中的引用逐一核对。两个逻辑门之间有一个连接器，从第二个逻辑门到警笛还有一个。下面的约束检验助手对这个特定警报模型的断言。

{{EXAMPLE:m08-claims}}

检查失败可以定位模型与断言不一致的地方。要决定改哪一方，还得回到需求。针对本例，检查连接器数量是否为两个很适合做回归测试。若把它当成所有架构（architecture）都必须遵守的规则，就会排除合理的扩展设计。

## 从模型生成提示词 {#s5}

EGX 为每个组件调用一次 EGL 模板（template）。三个不同的名称对应三份审查文件。查看 `Siren-review.txt`，提示词列出了一个输入端口，输出列表为空，与模型一致。这就是模型到文本转换（model-to-text transformation）。可以先审查生成的提示词，再决定是否使用。

{{EXAMPLE:m08-prompt}}

提示词要求检查输入是否缺失、类型是否匹配，但只按方向列出名称，没有给出信号类型、连接器端点，也没有区分内部和外部输入。审查者需要查看模型或补充证据才能回答。练习 6 会补上类型信息，接线情况仍需另行核对。

[Playground 指南](https://eclipse.dev/epsilon/doc/articles/playground/)说明，程序在远程服务上运行。在那里可使用公开示例。处理私有输入时，应采用模块 9 的本地环境。生成提示词和把它提交给大语言模型是两个独立步骤。

## 建立证据循环 {#s6}

在请求草稿前，先写下需求与预期结果。先审查生成的程序，再用正常、边界和无效模型的临时副本进行测试。记录输入、工具版本和实际发现的问题。修正后，除了重跑失败的用例，还要重跑原先通过的用例。

根据问题选择工具。用 Emfatic 检查元模型语法。用 Flexmi 加载模型后，查看警告（warning）并确认引用已解析。EVL 检查给定规则（rule）。ETL 构造目标模型（target model），其内容还需另行检查。使用 EGL 和 EGX 时，核对生成的文本和文件名。若之后收到大语言模型的回答，先另存为草稿，再依据同样的证据核查。

## 练习 {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=5
**找出缺口。** 第一个连接器的方向反了，为什么查询仍能运行？
:::

::: solution
两个引用都接受 `Port` 及其子类。两个端点都能解析，查询就能读出名称。它没有检查哪一端是输出。
:::

::: exercise #e2 level=1 kind=conceptual minutes=5
**区分证据。** Emfatic 解析成功证明什么？EVL 方向约束又证明什么？
:::

::: solution
解析成功表明元模型的语法可被处理。EVL 对已加载模型中的每个连接器检查方向。一个没有连接器的模型也能通过这两项检查，可见它们无法保证连接完整。
:::

::: exercise #e3 level=1 kind=conceptual minutes=5
**审查断言。** 一段生成的文字声称有三个组件和三个连接器。对修正后的警报模型而言，哪一部分属实？
:::

::: solution
模型中有 `OrGate`、`AndGate` 和 `Siren` 三个组件。只有两个连接器，分别来自两个逻辑门。
:::

::: exercise #e4 level=2 kind=coding minutes=10
**检查草稿中的方向。** 为宽松的草稿添加一项 EVL 约束，要求连接器的源是 `OutPort`、目标是 `InPort`。
:::

::: solution
用 `and` 连接两个端点测试。连接器必须同时满足这两个条件，反接的连接器无法通过。

{{EXAMPLE:m08-e4-solution}}
:::

::: exercise #e5 level=2 kind=coding minutes=10
**核实数量。** 把声称有三个连接器的错误断言改成一项检查，确认修正后的警报模型恰有两个连接器。
:::

::: solution
在每个架构中统计 `self.connectors` 的数量。修正后的警报模型通过检查。换成另外两个连接器也可能通过这项计数检查，因此要保留方向检查。

{{EXAMPLE:m08-e5-solution}}
:::

::: exercise #e6 level=2 kind=coding minutes=10
**改进提示词。** 在生成的审查提示词中加入每个端口的信号类型和具体端口类。
:::

::: solution
模板从 `p.type` 读取信号类型，从 `p.eClass().name` 读取端口类名。在两份逻辑门文件中，名为 `open` 的两个端口信号类型相同，方向相反。

{{EXAMPLE:m08-e6-solution}}
:::

## 自测 {#quiz}

```quiz
? 应怎样对待大语言模型建议的元模型？
- [x] 将其视为需要对照需求和示例检查的草稿
- [ ] 将其视为已验证的领域定义
- [ ] 将其视为可执行的 Java
- [ ] 用它取代模型
> 流畅的草稿也可能包含错误的结构或规则。

? 宽泛的 `Port` 端点类型允许什么？
- [ ] 只允许从输出端口到输入端口的连接
- [x] 任一端都可以是输入或输出端口
- [ ] 不允许连接器
- [ ] 仅允许外部端口
> 两种具体端口类型都继承 `Port`。

? 哪项检查会把反接的连接器判为违规？
- [ ] 仅有 EOL 打印结果
- [x] EVL 端点约束
- [ ] EGX 提示词生成器
- [ ] Git 提交
> EVL 检查明确表达了预期方向。

? 修正后的警报模型有几个连接器？
- [ ] 一个
- [x] 两个
- [ ] 三个
- [ ] 四个
> 两个逻辑门之间有一个连接器，从第二个逻辑门到警笛还有一个。

? EGX 示例执行什么任务？
- [x] 为每个组件生成一份文本提示词
- [ ] 调用在线大语言模型
- [ ] 验证所有可能的输出
- [ ] 修改元模型
> 规则指定各个文件名，模板生成文本，过程中没有调用大语言模型。

? 后续收到大语言模型回答后应该做什么？
- [ ] 文字流畅就相信它。
- [x] 将其保存为草稿，检查其断言或产物。
- [ ] 删除原始模型。
- [ ] 略过无效情况。
> 用同一组示例和需求核查新草稿。

? 一次约束求值通过能说明什么？
- [ ] 整个系统正确。
- [x] 本次运行中实际接受检查的元素满足该性质。
- [ ] 大语言模型曾用该模型训练。
- [ ] 所有生成代码均可编译。
> 若某个元素不在规则的检查范围内，就不能据此判断它是否满足该性质。
```

## 延伸阅读 {#reading}

- Dimitris Kolovos 的 [*Metamodelling with ChatGPT*, Episode 2](https://www-users.york.ac.uk/~dk135/blog/metamodelling-with-chatgpt/episode-2/) 是本节改编的实验来源。
- 有关约束及模板调度的细节，可查阅 [EVL 参考文档](https://eclipse.dev/epsilon/doc/evl/)和 [EGX 参考文档](https://eclipse.dev/epsilon/doc/egx/)。
