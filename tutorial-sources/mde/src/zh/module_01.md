## 为什么需要模型驱动工程？ {#s1}

假设你在 Web 应用的设计中给一个字段改了名。数据库模式、服务器端代码、用户界面和文档可能都要跟着改。如果逐处手工修改，怎样发现漏改的地方？

模型驱动工程（model-driven engineering，MDE）把两个思路结合起来。通过**抽象**，我们只描述系统中与当前问题有关的方面。通过**自动化**，工具可以利用精确的描述来检查一致性、分析备选方案，或生成代码、文档和测试数据。这样的描述称为**模型**（model）。在模型驱动工程中，模型可以是其他工作赖以开展的主要工程制品。

以 [JHipster 的 JDL](https://www.jhipster.tech/jdl/intro/) 为例，这是一种描述应用的领域特定语言（domain-specific language，DSL）。Dimitris Kolovos 在 [*Minimal JHipster JDL Monolith Example*](https://www-users.york.ac.uk/dimitris.kolovos/blog/jhipster-jdl-monolith-example/)（2021，改编自 Matt Raible 的示例）中用一份简短的模型声明博客、文章、标签及其关系，并为生产环境选用 MySQL。JHipster 可以根据这些声明一并生成数据库变更脚本、服务器端代码和 Web 界面。这样可以减少重复劳动，但重新生成文件时可能覆盖本地修改，因此要核对[生成选项](https://www.jhipster.tech/jdl/getting-started/)和实际变更。

同样的思路可以服务于不同的目的。[Simulink Coder](https://www.mathworks.com/products/simulink-coder.html) 可以从它支持的模型生成 C 和 C++ 代码。系统工程师则可以用 SysML 描述需求、结构和行为，本站的 [SysML v2](../sysml/SysMLv2_Module1_Foundations_ZH.html) 和 [MBSE](../mbse/index_ZH.html) 系列给出了实例。

::: keyidea
无论模型中改对了一处还是改错了一处，工具都可能把这一改动传播到多个制品中。要及时更新模型，对照需求检查模型，并审查生成的制品。
:::

本模块介绍基本术语，并让你初步体验相关工具。第 2 至 4 节解释什么是模型、元模型和建模语言。第 5 节借助 Eclipse Epsilon 介绍工具对模型执行的四类核心任务。第 6 节说明如何在浏览器中的 Epsilon Playground 里使用这些示例。

## 模型 {#s2}

按 [Dimitris Kolovos 的术语约定](https://www-users.york.ac.uk/dimitris.kolovos/blog/mde-terminology/)，模型是对所关注系统的描述。这个系统可以是一栋建筑、一套薪资系统，或本模块要研究的防盗报警系统。描述的形式可以是一幅图、一份结构化文本文件，或工具中的一组对象。

区分两种常见的建模目的，可以先问自己，是在记录现状，还是在规定目标？

- **描述性模型**（descriptive model）描述一个已经存在的系统。现有建筑的平面图是描述性的；团队为了熟悉遗留代码库而从中逆向得到的类图也是描述性的。
- **规约性模型**（prescriptive model）规定要建成什么或如何改造。建筑师为新房绘制的设计图是规约性的，为已有应用设计下一版本的模型也是如此。

规约性模型在完整性和精确性上差别很大。Kolovos 把它们放在一个连续的尺度上：

- **作为草图的模型**（sketch）只记录一次非正式讨论所需的信息，例如在白板上随手画的图。
- **作为蓝图的模型**（blueprint）提供足以指导实现的细节，并保留部分决策空间。例如，UML 类图可以作为类结构的蓝图，具体算法由开发者决定。
- **作为程序的模型**（program）提供足够的细节，让工具自动完成生成实现或验证某项性质等任务。用来生成控制代码的 Simulink 模型就承担这样的角色。

精确到什么程度才够用，取决于任务。一张类图或许已经足以生成字段声明，却还缺少生成应用行为所需的信息。

建模时要根据用途取舍细节。一个模型能回答什么问题？它省略了哪些信息？

::: analogy
同一座城市的地铁线路图和街道图描述的是同一个地方。为了让换乘关系一目了然，地铁线路图可以不按实际距离绘制。若要从车站步行到酒店，街道和距离又变得重要了。
:::

（改编自 Dimitris Kolovos，[*Model-Driven Engineering Terminology*](https://www-users.york.ac.uk/dimitris.kolovos/blog/mde-terminology/)，2022。）

## 元模型与符合性 {#s3}

模型可以包含哪几类元素？每类元素能保存哪些数据，彼此如何连接？这些概念和关系构成语言的**抽象语法**（abstract syntax），与模型如何绘制或书写无关。**元模型**（metamodel）规定了这种结构。我们采用 Kolovos 在 [*Model-Driven Engineering Terminology*](https://www-users.york.ac.uk/dimitris.kolovos/blog/mde-terminology/)（2022）中讨论的面向对象方法。元建模（metamodelling）就是定义元模型的过程。常用的元建模语言包括 [Eclipse 建模框架（EMF）](https://eclipse.dev/emf/)中的 Ecore，以及对象管理组织制定的 [MOF](https://www.omg.org/mof/)。

贯穿全系列的示例使用一种小型语言描述组件与连接器架构。架构（architecture）可以拥有组件（component）和连接器（connector）。组件可以有输入端口（input port）、输出端口（output port），也可以两者都有或都没有。完整的连接器从输出端口指向输入端口。这个例子的灵感来自 Dimitris Kolovos 的 [*Metamodelling with ChatGPT*](https://www-users.york.ac.uk/dimitris.kolovos/blog/metamodelling-with-chatgpt/)（2022）。他的元模型用一个属性记录端口（port）的类型。我们的元模型用不同的类区分端口方向，并显式描述所属关系。第 2 模块将逐步构建这个元模型。

下面第一个示例给出了用 Emfatic 编写的元模型。Emfatic 是 Ecore 的一种文本记法，你将在第 2 模块学习如何编写它。现在，只需把它当作一组类声明来阅读：

- `class Component { … }` 声明一个类（class），规定一种模型元素（model element）。`abstract class Port` 声明抽象类（abstract class），不能直接创建它的实例（instance）。`class InPort extends Port {}` 声明一个子类，它继承了 `Port` 的特征。
- `attr String name;` 声明一个保存文本值的属性（attribute）。
- `val Component[*] components;` 声明一个**包含引用**（containment reference）。架构可以拥有零个或多个组件。
- `ref OutPort source;` 声明一个普通引用（reference），不表示包含关系。连接器可以指向一个端口而不拥有它。按 [Emfatic 参考文档](https://eclipse.dev/emfatic/)的规定，省略多重性（multiplicity）时默认取 0..1。

模型采用 [Flexmi](https://eclipse.dev/epsilon/doc/flexmi/) 的 XML 写法，这是一种简洁的 EMF 模型记法。本例中，`<architecture>`、`<component>` 和 `<inPort>` 分别创建 `Architecture`、`Component` 和 `InPort` 的实例。XML 属性 `name="OrGate"` 为组件命名。模型要在结构上**符合**（conform to）元模型，各元素就须属于允许实例化的类型，并遵守自身及继承特征的类型、多重性和关联规则。仅凭加载成功，无法判定模型的符合性（conformance）。

程序是一段用 Epsilon 的基础语言 [EOL](https://eclipse.dev/epsilon/doc/eol/) 写的查询（query）。请阅读这三个文件，点击**在 Playground 中打开**并运行示例，再把结果与下面的实际输出（captured output）比较。Playground 会把内容发往远程服务，请只使用可公开的示例。

{{EXAMPLE:m01-tour}}

输出中每行先列出一个组件的名称，再按包含列表中的顺序列出它的端口。`Component.all` 能找出各组件，无需指定报警系统的名字。`OrGate` 的三个端口依次是 `door`、`window` 和 `open`。练习 6 将在采用相同元模型的另一套架构上复用这个查询。

沿着第一个连接器，从 `Alarm.OrGate.open` 找到 `Alarm.AndGate.open`。每个完全限定名（fully qualified name）都沿着包含关系，依次写出架构、组件和端口的名称。两个端口的局部名称相同，完整路径却不同。在这个元模型中，Flexmi 用 `name` 标识元素。

::: pitfall
模型*符合*元模型。具体的模型元素是元模型中某个类的*实例*。**继承**（inheritance）描述两个类之间的关系，例如 `InPort` 继承 `Port`。[Kolovos](https://www-users.york.ac.uk/dimitris.kolovos/blog/mde-terminology/) 解释了区分这些关系的重要性。
:::

若文本指定的连接无法建立，会发生什么？下例沿用原来的程序和元模型，只把最后一个连接器的目标误写成 `Alarm.Siren.sond`，正确的名称是 `Alarm.Siren.sound`。

{{EXAMPLE:m01-conformance}}

实际输出的第一行是针对模型第 18 行的警告（warning）。Flexmi 无法解析 `Alarm.Siren.sond`，因此没有设置目标引用。查询只遍历组件和端口，不检查连接器，所以仍然打印出相同的三行组件信息。

要区分源文本和加载后的对象。文本中的引用有误，而加载后的对象遵循 `ref InPort target;` 的声明，允许目标为空，所以缺少目标这件事本身**没有违反多重性约束**。若要求必须有且只有一个目标，就要声明 `ref InPort[1] target;`，并按这个界限验证加载后的模型。即使查询结果看起来正常，也要查明加载警告的原因。

在 Playground 中，这个查询的控制台可能只显示三行组件信息，不显示加载警告。请打开模型面板上的图。在默认视图中，连接器用箭头指向每个已解析的端点。第二个连接器只有一个箭头，指向与门的 `sound` 端口，缺少指向警报器的箭头。

## 抽象语法与具体语法 {#s4}

元模型定义了组件、端口和连接器，规定了组件和端口可以有名称，却没有规定如何绘图。**具体语法**（concrete syntax）提供书写或展示模型的记法。同一套抽象语法可以有文本、图形、表格或树形等多种记法。参见 [Kolovos 对语法的讨论](https://www-users.york.ac.uk/dimitris.kolovos/blog/mde-terminology/)。

比较报警系统示例的三种表示方式。

- Flexmi 文本记录模型，包括连接器的端点。
- 第一个 Playground 示例的模型图展示组件、端口和连接关系。
- 第 5 节中的 HTML 部件清单汇总每个组件的输入和输出端口数量。

这张清单只展示模型的一部分，无法说明哪些端口相连。即使换成上面连线有误的模型，统计结果也一样。若想从表格还原接线，还要逐行记录每个连接器的两个端点。

正因为如此，Kolovos 认为严格来说，语言本身并无文本或图形之分，只有其具体语法才有。称一种语言为文本语言或图形语言，只是一种方便的简称，意思是它默认或主要的具体语法是文本的或图形的。SysML v2 很好地说明了这一点：同一个抽象语法同时拥有文本记法和图形记法（参见本站的 [SysML v2 系列](../sysml/SysMLv2_Module1_Foundations_ZH.html)）。

如何区分**建模语言**（modelling language）和**编程语言**（programming language）？Kolovos 建议从工程师的意图入手。为了理解领域而勾勒出几个类，是在建模。编写这些类来构建可运行的应用，是在编程。两件事都可以用 Java 来做。在这种划分下，语言的分类反映其典型用途。仅凭文本或图形记法，无法判断使用者的意图。

（改编自 Dimitris Kolovos，[*Model-Driven Engineering Terminology*](https://www-users.york.ac.uk/dimitris.kolovos/blog/mde-terminology/)，2022。）

## 用 Epsilon 进行模型管理 {#s5}

工具能读取模型后，就可以自动处理模型。这类工作称为**模型管理**（model management）。本系列重点介绍四类任务。

- **查询**从模型中提取信息，例如哪些组件没有输出端口。
- **验证**（validation）检查模型是否满足指定规则，包括基本结构之外的领域规则。
- **模型到文本转换**（model-to-text transformation）生成代码、文档或报告等文本。
- **模型到模型转换**（model-to-model transformation）从源模型（source model）生成目标模型（target model）。两者可以使用同一个元模型，也可以使用不同的元模型。

其他任务建立在这四类任务之上：比较两个模型、合并模型，以及在元模型变化时迁移模型。第 9 模块会介绍 Epsilon 中用于这些任务的语言。

[Eclipse Epsilon](https://eclipse.dev/epsilon/doc/) 提供用于模型管理的语言和工具。表中的验证语言和转换语言沿用 EOL（Epsilon Object Language）的表达式和操作，并为各自的任务增加专用构造。

| 任务 | Epsilon 语言 | 讲授模块 |
|---|---|---|
| 查询 | EOL | 第 4 模块 |
| 验证 | EVL | 第 5 模块 |
| 模型到文本转换 | EGL、EGX | 第 6 模块 |
| 模型到模型转换 | ETL | 第 7 模块 |

你已经见过查询。接下来三个示例展示验证和两类转换。现阶段先追踪每个程序读取哪些模型元素、产生什么结果。

第一个示例是用 EVL 编写的验证程序。它的模型是报警器的一个变体，其中有一处接线错误：第二个连接器把与门的输出接回了它自己的 `armed` 输入。

{{EXAMPLE:m01-validate}}

这个 [EVL](https://eclipse.dev/epsilon/doc/evl/) 程序在 `context Connector` 和 `context InPort` 下分别组织规则（rule）。`check` 对每个适用的元素检查条件，可选的 `message` 说明未通过的原因。**约束**（constraint）不满足时报告错误（error），**建议性检查**（critique）不满足时报告警告。第一条规则比较两个端点所属的组件，前提是两个引用都已解析。

实际输出显示了一条错误和三条警告。错误是自环。`Siren.sound` 不再有连接，因为出错的连接器接到了与门上。`OrGate.door` 和 `OrGate.window` 也被标记出来，尽管它们本应由架构外部的传感器驱动：这种语言无法表达这一点，练习 5 会请你解决这个问题。在 Playground 中，这个示例的控制台是空的。请到模型图上查看标出的错误和警告。

下一个示例从原来那个连线正确的报警器生成文本。

{{EXAMPLE:m01-generate}}

[EGL](https://eclipse.dev/epsilon/doc/egl/) 模板（template）把固定文本和动态片段交织在一起。这里 `[% %]` 包住循环代码，`[%= %]` 插入表达式的值。生成的表格有三行数据。`OrGate` 和 `AndGate` 各有两个输入端口和一个输出端口，`Siren` 有一个输入端口，没有输出端口。Playground 渲染 HTML，实际输出则展示标记文本。本例中的名称简单且可信。若要把任意文本写入 HTML，请参阅 [OWASP 关于输出编码的说明](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)，按插入位置选择编码方式。

这就是 JHipster 背后的思想，只是规模小得多：输出由模型派生而来，所以模型变化时，你只需重新生成输出，而不必手工修改它。

最后一个示例把报警器转换为另一种语言的模型：一个普通的有向图，其元模型显示在程序下方。

{{EXAMPLE:m01-transform}}

[ETL](https://eclipse.dev/epsilon/doc/etl/) 规则描述源元素与目标元素的对应关系。`Source!Component` 和 `Target!Node` 分别指明两个模型中的类型。本例中，`Component2Node` 将每个组件映射为一个同名节点。`Connector2Edge` 将每个连接器映射为一条边，两端节点对应于端口所属的组件。运算符 `::=` 查找转换得到的对应元素。在这里的一对一映射中，`g.nodes ::= a.components` 让图为源模型中的每个组件保留一个对应节点。

实际输出的树中有一个图、三个节点和两条边，分别从 `OrGate` 指向 `AndGate`、从 `AndGate` 指向 `Siren`。转换保留了组件之间的连通关系，却丢掉了端口名称。这个图可以回答可达性问题，无法还原原来的具体接线。

## 使用 Playground {#s6}

[Epsilon Playground](https://eclipse.dev/epsilon/doc/articles/playground/) 让你在浏览器中编辑和运行示例。执行程序和绘图都要使用远程服务。请只使用可以公开的示例，切勿输入私密的模型、程序或数据。点击课程页面上的**在 Playground 中打开**，示例文件就会载入相应的面板。

- **程序**面板存放 Epsilon 程序（EOL、EVL、EGL、EGX 或 ETL）；
- **模型**面板存放 Flexmi 模型，**元模型**面板存放 Emfatic 元模型，两者都可以切换为图示；
- **控制台**可以显示程序打印的文本和运行错误。端点缺失的问题可能只在图中看得出来。本模块的 EVL 示例也要到图中查看验证结果。
- 视语言而定，其他面板会显示生成的文本、渲染后的 HTML、经过验证的模型，或转换得到的目标模型。

点击程序面板上的 **Run**（运行），或按 Ctrl+S（Mac 上为 Cmd+S）。这个快捷键会运行程序。修改一项输入，预测结果，然后再运行一次。从本课程载入的示例菜单按模块分组，采用英文标题。

请记住两点：

- 切换示例或关闭标签页之前，用 **Download**（下载）在本地保留修改后的文件。运行程序不会更新课程文件。
- 本页每个示例都展示了使用 Epsilon 2.8.0 在本地运行的实际输出。Playground 使用的版本和结果展示方式可能不同。比较时要把程序输出、加载警告和验证报告分开看。

::: tip
在一个浏览器标签页中打开课程，在另一个标签页中打开 Playground，阅读时在两者之间切换。
:::

## 练习 {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=6
**描述性还是规约性？** 判断下列模型是描述性的还是规约性的；对于规约性模型，再说明它属于草图、蓝图还是程序。

1. 一份新房的详细平面图，供施工人员按图布置各个房间。
2. 从现有代码库逆向得到、帮助新开发者熟悉系统的类图。
3. 用来生成汽车定速巡航代码的 Simulink 模型。
4. 团队讨论一项新功能该如何工作时在白板上画的图，拍照后就擦掉了。
:::

::: solution
1. **规约性，蓝图。**它描述一栋尚不存在的房子，细节足以让施工人员据此施工，但仍有许多细节需要他们自行决定。
2. **描述性。**它记录一个已经存在的系统。草图—蓝图—程序这一尺度适用于规约性模型，因此不用它来定位这个模型。
3. **规约性，程序。**它足够完整和精确，工具可以据此生成代码。
4. **规约性，草图。**团队在探讨拟议的新功能，只需记录足以支持这次讨论的细节。

分类取决于建模目的。同一栋房子的平面图可以记录现有布局，也可以规定这些房间应如何改造。
:::

::: exercise #e2 level=1 kind=conceptual minutes=5
**找出用错的术语。** 下列说法中哪些正确使用了模型驱动工程的术语？请改写用错的说法。

1. “我们的模型实现了 UML 元模型。”
2. “`alarm.flexmi` 符合 `components.emf`。”
3. “`Port` 是报警器模型中的一个模型元素。”
4. “元模型定义了组件语言的抽象语法。”
:::

::: solution
1. **用错了。**模型“符合”元模型；“实现”描述的是编程语言中类与接口之间的关系。应改为：“我们的模型符合 UML 元模型。”
2. **正确。**这里用文件名指代第一个示例中相应的模型和元模型。
3. **用错了。**`Port` 是元模型中的一个类型（抽象类）。报警器模型的元素是实例，例如组件 `OrGate` 或其输入端口 `door`。应改为：“`door` 是报警器模型中的一个模型元素，其类型是 `InPort`。”
4. **正确。**
:::

::: exercise #e3 level=1 kind=coding minutes=8
**查询：没有输出端口的组件。** 在 Playground 中打开本模块的第一个示例，修改程序，使其打印所有没有输出端口的组件名称。提示：组合使用 `select`、`exists` 和 `isTypeOf(OutPort)`。
:::

::: solution
先选出没有任何输出端口的组件，再收集它们的名称：

{{EXAMPLE:m01-e3-solution}}

本例只有 `Siren` 符合条件。若某个组件没有任何端口，它也会通过这项检查。若要找出只接收信号的组件，还需检查是否至少有一个输入端口。第 4 模块会深入讲解 `select`、`exists` 和 `collect`。
:::

::: exercise #e4 level=1 kind=coding minutes=4
**修复模型。** 在 Playground 中打开“无法解析的连接器目标”，查看模型图。找出只有一个端点箭头的连接器，补上缺失的连接，再次运行查询。比较修改前后的图和查询结果。
:::

::: solution
最后一个连接器引用了一个不存在的端口：`Alarm.Siren.sond` 应为 `Alarm.Siren.sound`。改正名称后，Flexmi 能够解析该引用。在 Playground 的图中，第二个连接器现在有一个指向警报器 `sound` 端口的箭头；在构建中，实际输出里的警告也随之消失：

{{EXAMPLE:m01-e4-solution}}

图发生了变化，查询输出却没有变化，因为查询没有检查任何端点。要直接检验修复效果，除了查看组件的数量或名称，还要检查引用。
:::

::: exercise #e5 level=2 kind=project minutes=12
**区分外部输入。** 在“验证：检查连线”中，`Connected` 建议性检查标记了 `door` 和 `window`。这两个端口从架构外部接收信号。请以第一个示例中连线正确的报警系统为基础，扩展元模型，使输入端口可以标记为外部输入。把 `door`、`window` 和 `armed` 标为外部输入，再用守卫条件（guard）让建议性检查跳过它们。
:::

::: solution
为 `InPort` 添加一个布尔属性，在模型中设置它，并用它作为该检查的守卫条件：

{{EXAMPLE:m01-e5-solution}}

加上 `guard: not self.external` 后，建议性检查只检查余下的两个输入端口 `AndGate.open` 和 `Siren.sound`。它们都有入连线。独立的自环约束仍对两个连接器生效。跳过外部输入并不会禁止内部连线接入这些端口。如果需要禁止，就要另加规则。
:::

::: exercise #e6 level=2 kind=project minutes=10
**第二套架构。** 回到第一个示例的元模型，用 Flexmi 编写恒温器模型。`Sensor` 有输出端口 `reading`，`Filter` 有输入端口 `raw` 和输出端口 `smoothed`，`Display` 有输入端口 `value`。按此顺序连接三个组件，再运行第一个查询。
:::

::: solution
{{EXAMPLE:m01-e6-solution}}

引用使用以架构名称开头的完全限定名，例如 `Thermostat.Sensor.reading`。同一个查询无需修改就能用于新模型，因为它是针对元模型编写的，而不是针对某一个具体模型。
:::

## 自测 {#quiz}

```quiz
? 元模型……
- [ ] 是已经通过验证工具检查的模型
- [x] 定义某种语言的模型可以使用的概念、属性和关系，即该语言的抽象语法
- [ ] 是建模工具绘制的图形记法
- [ ] 是描述模型文件格式的模型
> 元模型规定一种语言的抽象语法；图形和文本都是它的具体语法。

? 在第一个示例中，哪个术语能描述 `alarm.flexmi` 中的模型与 `components.emf` 中的元模型之间的结构关系？
- [ ] 模型实现了元模型。
- [ ] 模型继承了元模型。
- [x] 模型符合元模型。
- [ ] 模型依赖于元模型。
> 模型符合元模型；模型中的元素是元模型中类型的实例。

? 一个团队为一套遗留的工资系统建立模型，以便在替换它之前理解它。这是哪种模型？
- [x] 描述性模型
- [ ] 规约性模型
- [ ] 程序
- [ ] 元模型
> 它描述的是一个已经存在的系统。

? 按照本模块采用的术语，建模语言与编程语言的区别在于什么？
- [ ] 建模语言是图形化的，编程语言是文本的。
- [ ] 编程语言有元模型，建模语言没有。
- [x] 工程师打算如何使用它，而不是语言本身的技术特性。
- [ ] 建模语言无法执行。
> Kolovos 认为区别在于意图：用于理解和交流，还是用于产出可执行的制品。

? 在 EVL 中，约束（constraint）与建议性检查（critique）有何区别？
- [ ] 约束只针对属性，建议性检查只针对引用。
- [x] 未满足的约束是错误，未满足的建议性检查是警告。
- [ ] 建议性检查在约束之前运行。
- [ ] 约束可以有守卫条件，建议性检查不能。
> 两者都会判断条件是否成立，也都可以提供消息。区别在于检查未通过时报告的严重程度。

? 你想从模型生成一份 HTML 报告。应使用哪种 Epsilon 语言？
- [ ] EVL
- [ ] ETL
- [x] EGL
- [ ] Flexmi
> EGL 是 Epsilon 的模型到文本（模板）语言；ETL 生成的是模型而不是文本。

? 在“无法解析的连接器目标”示例中，模型引用了 `Alarm.Siren.sond`。本地使用 Epsilon 2.8.0 运行时会发生什么？
- [ ] 程序在打印任何内容之前就因错误而停止。
- [x] Flexmi 报告一条警告，该引用保持未设置，程序照常运行。
- [ ] Flexmi 新建一个名为 `sond` 的端口。
- [ ] Epsilon 自动把名称改正为 `sound`。
> 警告出现在查询的正常输出之前。查询未沿错误的引用查找端点，元模型也允许目标为空。Playground 的控制台可能不会显示这条警告。
```

## 延伸阅读 {#reading}

- Dimitris Kolovos，[*Model-Driven Engineering Terminology*](https://www-users.york.ac.uk/dimitris.kolovos/blog/mde-terminology/)（2022）：本模块术语的来源，并讨论了这些术语常见的误用。
- Dimitris Kolovos，[*Metamodelling with ChatGPT*](https://www-users.york.ac.uk/dimitris.kolovos/blog/metamodelling-with-chatgpt/)（2022）：启发本系列贯穿示例的元模型，第 2 模块以它为基础。
- Dimitris Kolovos，[*Minimal JHipster JDL Monolith Example*](https://www-users.york.ac.uk/dimitris.kolovos/blog/jhipster-jdl-monolith-example/)（2021）：从一个简短的文本模型生成完整的 Web 应用。
- Dimitris Kolovos，[公开讲座](https://www.youtube.com/playlist?list=PLRwHao6Ue0YUecg7vEUQTrtySIWwrd_mI)（视频列表）。
- [Epsilon Playground 文档](https://eclipse.dev/epsilon/doc/articles/playground/)与 [Epsilon 文档](https://eclipse.dev/epsilon/doc/)。
- Marco Brambilla、Jordi Cabot、Manuel Wimmer，[*Model-Driven Software Engineering in Practice*](https://link.springer.com/book/10.1007/978-3-031-02549-5)，第 2 版（2017）。
