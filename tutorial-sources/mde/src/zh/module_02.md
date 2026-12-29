## 从领域问题出发 {#s1}

第 1 模块用到了防盗报警系统的模型（model）。本模块将设计它的建模语言（modelling language）。我们要表达所属关系和接线方式。架构（architecture）拥有组件（component），组件可以拥有端口（port），完整的连接器（connector）则从输出端口（output port）连到输入端口（input port）。元模型（metamodel）规定可用的元素种类及其关系，使这些描述有明确的含义。

先问模型要回答什么问题。报警系统有哪些组件？每个组件有哪些端口？端口如何接线？为了回答这些问题，可以让 `OrGate` 和 `Siren` 使用不同的名字，却属于同一个类（class）`Component`。这样的设计并未说明或门怎样计算输出。需要表达或检查新的区别时，再把它加入语言。

我们使用 [Emfatic](https://eclipse.dev/emfatic/)，即 Ecore 元建模（metamodelling）语言的一种文本记法。打开各例的 `components.emf` 和 `alarm.flexmi`，对照元模型和模型。各例尝试了不同的修订方案，阅读时要留意每个版本声明了哪些特征和数量界限。这种讲法受到 Dimitris Kolovos 的 [*Metamodelling with ChatGPT*](https://www-users.york.ac.uk/dimitris.kolovos/blog/metamodelling-with-chatgpt/)（2022）启发。这里的类和程序专为本系列编写。

::: keyidea
元模型规定模型中允许有哪些*种类*的元素和连接。模型则记录具体元素与连接，例如报警器中的 `OrGate` 和 `Siren`。
:::

## 类、属性与多重性 {#s2}

先从两个类开始。这个模型的根元素是 `Architecture` 的实例（instance），其中包含 `Component` 的实例。两个类都有 `name` 属性。**属性**（attribute，写作 `attr`）保存字符串等数据。**引用**（reference）连接模型元素（model element）。非包含引用用 `ref` 声明，包含引用用 `val` 声明。`@namespace` 注解设置包的 URI，Flexmi 指令 `<?nsuri components?>` 用这个 URI 选择对应的包。

{{EXAMPLE:m02-classes}}

在 Flexmi 面板中把 `Siren` 改为 `Bell`。查询（query）会打印新名称，因为 `Component.all` 按类型选取组件。在架构内部再加上 `<component name="Battery"/>` 并运行。现在应该可以找到三个组件，无需修改查询。

方括号表示**多重性**（multiplicity），即每个对象的某个特征允许有多少个值。`String[1]` 要求有一个字符串，未规定字符串长度，也未禁止其他组件使用同名。`Component[*]` 允许零个或多个组件。下表列出 [Emfatic 多重性表](https://eclipse.dev/emfatic/)中的几种常用写法。

| Emfatic | 含义 | 示例 |
|---|---|---|
| 无方括号或 `[?]` | 零个或一个 | 可选描述 |
| `[1]` | 恰好一个 | 必填名称 |
| `[*]` | 零个或多个 | 可为空的部件列表 |
| `[+]` | 一个或多个 | 不可为空的部件列表 |
| `[2..4]` | 两个到四个 | 有上下限的一组元素 |

下一例把 `Architecture.components` 的多重性从 `[*]` 改为 `[+]`。如果架构有两个组件，哪一种声明会被违反？

{{EXAMPLE:m02-bounds}}

两个组件满足两种多重性要求。再设想保留架构，删去内部的两个组件元素。若加载器接受文件，`Component.all.size()` 的结果就是零。即使查询成功运行，这个架构也违反了 `[+]`。还要注意，多重性约束针对**每个架构**。若模型中一个架构没有组件，另一个有好几个组件，只看全模型的总数就可能漏掉问题。

::: pitfall
查询只回答写进程序的问题。应另行检查结构上的符合性（conformance），再验证（validation）额外的领域规则（rule）。第 5 模块会介绍如何用 EVL 进行这些检查。
:::

## 包含与普通引用 {#s3}

`val Component[*] components;` 声明一个**包含引用**（containment reference）。每个对象至多有一个直接容器，根对象没有容器。从架构沿包含关系向下走，就得到一棵所有权树。在这个 Flexmi 模型中，`<component>` 写在 `<architecture>` 内部。把组件移到另一个架构，其容器也随之改变。参见 EMF 的 [EObject](https://download.eclipse.org/modeling/emf/emf/javadoc/2.11/org/eclipse/emf/ecore/EObject.html) 和 [EReference](https://download.eclipse.org/modeling/emf/emf/javadoc/2.11/org/eclipse/emf/ecore/EReference.html) 接口说明。

连接器用 `source` 和 `target` 指向端口，端口仍属于各自的组件。Emfatic 用 `ref` 声明这种非包含引用。下例增加了端口和连接器，同时恢复为 `Component[*]`，因此又允许架构不含任何组件。

{{EXAMPLE:m02-references}}

`OrGate` 包含输出端口 `open`，`Siren` 包含输入端口 `sound`。两者的完全限定名（fully qualified name）分别为 `Alarm.OrGate.open` 和 `Alarm.Siren.sound`。连接器由架构包含。查询按从源到目标的顺序打印端口的局部名称。若把 `ref OutPort source;` 改为 `val OutPort source;`，连接器就要包含源端口，而同一个端口不能同时由组件和连接器包含。

声明 `ref OutPort source;` 和 `ref InPort target;` 限制了端点类型，但两者都允许端点缺失。若要求两端齐全，可以改用 `ref OutPort[1] source;` 和 `ref InPort[1] target;`，并检查这些界限。即便如此，这两个声明也无法禁止同一组件的端口之间形成自环。这样的**良构性规则**（well-formedness rule）可以用 EVL 表达，详见第 5 模块。

选择 `val` 还是 `ref` 时，可以问元素究竟“住在哪里”。架构是否*包含*组件？是，所以用 `val`。连接器是否仅仅*指明*一个已属于组件的端口？是，所以用 `ref`。

## 反向引用 {#s4}

前三个元模型都能让查询通过 `a.components` 从架构导航到组件。若要反向查找，处理 EMF 模型的 EOL 程序可以对组件调用 [`eContainer()`](https://download.eclipse.org/modeling/emf/emf/javadoc/2.11/org/eclipse/emf/ecore/EObject.html)。给**反向引用**（opposite reference）命名，就能明确表达这个方向的角色，直接查询组件所属的架构。

从右往左读声明 `val Component[*]#architecture components;`。特征名是 `components`，在 `Component` 上的反向引用名为 `architecture`。再看 `ref Architecture#components architecture;`，其中 `#` 后的名称指回原来的特征。第二条引用指向容器，不会再建立一层包含关系。参见 [Emfatic 引用语法](https://eclipse.dev/emfatic/)和 [EMF 的容器规则](https://download.eclipse.org/modeling/emf/emf/javadoc/2.11/org/eclipse/emf/ecore/EReference.html)。

{{EXAMPLE:m02-opposites}}

程序打印每个组件及其 `architecture.name`。两个组件都属于 `Alarm`。Flexmi 文件中并没有 `architecture="Alarm"` 属性。向包含列表添加组件时，EMF 会维护反向链接。

如果常用查询或规则需要双向导航，增加反向引用就很有用。若只是偶尔查找父对象，通用的容器导航通常已够用。

## 继承与枚举 {#s5}

端口声明用到了**继承**（inheritance）。`InPort` 和 `OutPort` 都扩展了 `Port`，也都继承了它的 `name`。这里的 `abstract class Port` 声明了抽象类（abstract class），无法直接实例化。这个版本中只有 `InPort` 和 `OutPort` 两种具体端口类。EOL 查询 `Port.all` 会得到两种子类的实例。

现在需要区分信号种类。使用自由填写的 `String` 会允许 `digital`、`DIGITL` 或 `on/off` 等不统一的写法。**枚举**（enumeration）定义一个有限的、具名的取值集合。示例增加枚举 `PortType`，取值为 `DIGITAL` 和 `ANALOG`。接着将 `type` 属性添加到 `Port` 上。由于 `InPort` 与 `OutPort` 继承 `Port`，它们都拥有这个属性。

{{EXAMPLE:m02-types}}

本例三个端口都显式标为 `DIGITAL`。练习 5 在同一个元模型中使用了两种信号类型。注意 `attr PortType type;` 的下界为零。如果没有赋值，也没有声明显式默认值，这个 EMF 枚举属性就用第一个枚举值 `DIGITAL` 作为默认值。因此，仅凭查询得到的值，无法判断文件中是否显式填写了它。参见[特征默认值](https://download.eclipse.org/modeling/emf/emf/javadoc/2.11/org/eclipse/emf/ecore/EStructuralFeature.html)和[类型默认值](https://download.eclipse.org/modeling/emf/emf/javadoc/2.11/org/eclipse/emf/ecore/EClassifier.html)。

枚举限制可选的值，却不能决定哪些组合相互兼容。若领域要求信号类型相同，应先检查两端是否存在，再比较 `source.type` 和 `target.type`。若需要区分“未知”，就应显式表示这种情况，不能把省略类型当成数字信号的可靠证据。

这里存在一个设计选择。分别设置 `InPort` 和 `OutPort` 类，让连接器的两端受到类型限制。另一种做法是只有一个 `Port` 类，再用 `direction` 枚举表示方向。后者的类较少，但必须借助验证规则检查源端与目标端的方向。两种设计没有放之四海而皆准的答案；应选择工具实际需要约束或导航的区分。

## 演进建模语言 {#s6}

元模型会随问题的变化而演进。改用 `[+]` 要求至少有一个组件后，原先有效的空架构就不再符合要求。若把可选特征 `type` 添加到 `Port` 上，情况更微妙。旧模型仍可能加载成功，但直接接受默认信号类型未必符合迁移意图。给旧端口指定类型之前，要先确认其原意。

每次修改都可以用三个问题来审查：

1. **哪些陈述可以表达，哪些不能？** `ref InPort target;` 排除了把输出端口当作合法目标的做法。枚举把取值限制为已声明的枚举值。
2. **已有模型要怎样改？** 新增特性可能要求旧模型提供取值。特性改名可能使旧 Flexmi 属性无法解析，也可能被模糊匹配机制悄悄映射到别处。
3. **还有哪些规则需要验证？** Ecore 描述结构和类型；禁止自环、匹配信号类型等领域规则还需额外处理。

打开信号类型示例的元模型图。从 `Architecture` 沿包含关系追到端口，再从 `Connector` 沿引用追到两种端口类。第 3 模块将基于这个版本编写和检查模型。不同版本即使使用相同的包 URI，也要让每个示例配套使用自己的元模型文件。

## 练习 {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=5
**属性、包含还是引用？** 为每条事实选择 `attr`、`val` 或 `ref`：（a）组件有显示名称；（b）架构拥有组件；（c）连接器指向一个已经由组件拥有的输出端口。
:::

::: solution
（a）`attr String name;` 保存普通值。（b）`val Component[*] components;` 表示架构拥有组件。（c）`ref OutPort source;` 指向已有端口，不把它的所有权转移给连接器。
:::

::: exercise #e2 level=1 kind=conceptual minutes=5
**读懂数量约束。** `String[1]`、`Component[+]` 和 `Connector[*]` 各允许多少个值？如果加载后的架构没有组件，但查询仍能运行，是否满足 `components` 的下界？
:::

::: solution
它们分别表示恰好一个字符串、一个或多个组件、零个或多个连接器。架构中没有组件就违反了 `Component[+]` 的要求。仅凭查询运行成功，无法说明满足了该界限。
:::

::: exercise #e3 level=1 kind=conceptual minutes=6
**画出所有权树。** 在“拥有部件并连接端口”的示例中，谁包含 `OrGate`，谁包含它的 `open` 端口，谁包含连接器？为什么连接器的 `source` 应该用 `ref`？
:::

::: solution
`Alarm` 包含 `OrGate`，`OrGate` 包含 `open`，而 `Alarm` 也包含连接器。连接器引用已经拥有容器的 `open`。如果把 `source` 设成包含引用，就会错误地描述这个端口的所有权。
:::

::: exercise #e4 level=1 kind=coding minutes=8
**增加描述。** 以“第一个架构语言”为起点，为 `Component` 增加可选的 `String` 类型描述。在 Flexmi 模型中描述两个组件，并打印各组件的名称和描述。`String` 前应该用哪个关键字？
:::

::: solution
用 `attr String description;` 声明描述，因为描述是文本值。省略方括号时多重性为 0..1。本解答中两个组件都提供了描述。

{{EXAMPLE:m02-e4-solution}}
:::

::: exercise #e5 level=2 kind=project minutes=11
**为恒温器指定类型。** 从“抽象端口与信号类型”示例出发，创建一个 `Thermostat` 架构。`Sensor` 有输出端口 `reading`，类型为 `ANALOG`。`Controller` 有输入端口 `raw`，类型为 `ANALOG`，还有输出端口 `command`，类型为 `DIGITAL`。将 `reading` 接到 `raw`，查询并打印每个端口及其类型。
:::

::: solution
连接器的两端都是模拟信号端口。输出端口 `command` 是数字信号端口，这里没有从它出发的连接器。查询从所有端口出发，所以仍会列出它。两端引用的路径都以 `Thermostat` 开头。

{{EXAMPLE:m02-e5-solution}}
:::

::: exercise #e6 level=2 kind=coding minutes=10
**从端口导航到所属组件。** 从“沿反向引用导航”示例出发，给 `Component.ports` 增加名为 `Port.component` 的反向引用。打印每个端口的 `component.name` 和 `name`。Flexmi 模型需要额外写 `component` 属性吗？
:::

::: solution
将 `val Port[*]#component ports;` 与 `ref Component#ports component;` 配对。Flexmi 的嵌套结构已经表达了所有权，无需新增模型属性：

{{EXAMPLE:m02-e6-solution}}
:::

## 自测 {#quiz}

```quiz
? `attr String name;` 不写多重性时声明了什么？
- [ ] 必须恰好有一个名称
- [x] 可以有零个或一个名称
- [ ] 可以有任意多个名称
- [ ] 指向另一个模型元素的引用
> 省略方括号时，下界为零，上界为一。

? 哪个声明表示架构拥有它的组件？
- [ ] `attr Component[*] components;`
- [ ] `ref Component[*] components;`
- [x] `val Component[*] components;`
- [ ] `enum Component components;`
> `val` 声明包含引用。

? 为什么 `Connector.source` 是普通的 `ref`？
- [ ] 它保存字符串而不是模型元素。
- [x] 源端口已由组件包含。
- [ ] 普通引用总是必填的。
- [ ] 连接器不能有属性。
> 连接器指向端口，但不会变成端口的容器。

? `val Component[*]#architecture components;` 中的 `#architecture` 指明什么？
- [ ] 包的 URI
- [ ] 一个组件子类
- [x] `Component` 上的反向引用
- [ ] Flexmi 的根元素
> 它把 `components` 与 `Component.architecture` 配成一对。

? 模型能直接创建 `abstract class Port` 的实例吗？
- [ ] 能，因为所有类都可以实例化。
- [x] 不能；要创建 `InPort` 等具体子类的实例。
- [ ] 只有端口有名称时才能。
- [ ] 只有在图中才能。
> 抽象类提供共享特性，但不能被直接实例化。

? 枚举适合表达什么？
- [ ] 不受限制的信号名称
- [x] 固定的一组具名信号类型
- [ ] 组件的所有权
- [ ] 双向引用
> `PortType` 提供声明过的 `DIGITAL` 与 `ANALOG` 两个值。

? 元模型写着 `Component[+]`，但查询仍能在没有组件的架构上运行。能得出什么结论？
- [ ] 这个多重性其实是零个或多个。
- [ ] Ecore 自动修改了下界。
- [x] 查询运行了，但这个架构违反了声明的下界。
- [ ] 模型中一定有一个隐藏组件。
> 运行查询并不等于检查所有已经声明的约束。
```

## 延伸阅读 {#reading}

- [Emfatic 文档](https://eclipse.dev/emfatic/)：类、多重性、继承、枚举和反向引用的语法。
- [Flexmi 文档](https://eclipse.dev/epsilon/doc/flexmi/)：模型如何表达包含关系，以及如何按名称解析引用。
- Dimitris Kolovos，[*Metamodelling with ChatGPT*](https://www-users.york.ac.uk/dimitris.kolovos/blog/metamodelling-with-chatgpt/)（2022）：启发本系列的逐步构建组件语言的示例。
- [Epsilon Playground 指南](https://eclipse.dev/epsilon/doc/articles/playground/)：如何使用浏览器编辑器与图示。
