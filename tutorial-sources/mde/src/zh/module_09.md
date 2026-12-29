## 走出浏览器 {#s1}

第一次在本地运行时，先回答一个具体问题。能否仅用磁盘上的文件复现警报系统的组件（component）名称与端口（port）数量？从已知示例入手，保持输入不变，对照本页的实际输出（captured output）。若两边结果不同，先查明原因，再修改模型（model）或程序（program）。

[模块 9 下载包](downloads/module_09.zip)为每个示例提供一个文件夹，不含构建项目。先打开 `m09-inspect`，其中的元模型（metamodel）、模型和查询（query）要配套使用。使用 EGX 时还要保留 EGL 模板（template），使用 ETL 时则要保留两个元模型。

[Playground 的 Download 菜单](https://eclipse.dev/epsilon/doc/articles/playground/)会把**当前示例**连同构建文件或 Java 项目以及说明一起打包。Playground 通过远程服务执行程序。可在那里运行公开示例，项目的私有数据应留在合适的本地环境中。

## 设置 Eclipse Epsilon {#s2}

[Epsilon 下载页](https://eclipse.dev/epsilon/download/)介绍了两种安装途径。可以在 Eclipse Installer 中选择 **Epsilon**，也可以在已有的 Eclipse 中使用 **Help → Install New Software**。选择更新站点前，先核对[版本列表](https://eclipse.dev/epsilon/download/all-versions/)。本教程的实际输出来自 **Epsilon 2.8.0**，新安装的环境或刚导出的项目可能使用其他版本。第 4 节介绍如何在本地使用与教程完全相同的依赖版本。

把 `m09-inspect` 导入项目。在 EOL 运行配置中选择 `inspect.eol` 作为程序。添加名为 `M` 的 EMF 模型，指定模型文件 `alarm.flexmi` 和基于文件的元模型 `components.emf`，启用加载时读取。本例查询没有限定类型所属的模型。以后写出 `M!Component` 这样的限定类型时，前缀必须与模型名或别名一致。

运行查询，逐个核对组件的端口数量。`OrGate` 和 `AndGate` 各有三个端口，`Siren` 只有一个，共计七个端口。到第 4 节时，可以把这些数量与批量生成模板输出的各份文件逐一比较。

{{EXAMPLE:m09-inspect}}

若加载失败，先检查文件路径、环境对文件格式的支持，以及命名空间 URI `components`。数量一致只能初步说明包含关系（containment）符合预期。查询没有沿着连接器（connector）访问端点，无法确认 `Alarm.Siren.sound` 这样的引用（reference）是否已解析。还要单独检查模型警告（warning）和端点对象。[入门指南](https://eclipse.dev/epsilon/getting-started/)介绍了可用的开发工具。

## 用 Ant 与 Maven 运行 {#s3}

若要在 Eclipse 里用 Ant，导出示例时选择 **Ant (Eclipse)**。按照 [Epsilon 工作流指南](https://eclipse.dev/epsilon/doc/workflow/)，在 Ant 启动配置中选中 **Run in the same JRE as the workspace**。查看导出的 `build.xml`，找出加载模型和给模型命名的位置。

以下 Ant 目标用于说明工作流。它假设已注册 Epsilon 任务，已把元模型和模型分别导出为 `components.ecore` 和 `alarm.xmi`，并把 `inspect.eol` 与 `rules.evl` 放在项目基目录中。查询与验证（validation）任务共用已加载的模型。

```xml
<target name="inspect">
  <epsilon.emf.loadModel name="M" modelFile="alarm.xmi" metamodelFile="components.ecore"/>
  <epsilon.eol src="inspect.eol"><model ref="M"/></epsilon.eol>
  <epsilon.evl src="rules.evl" failOnErrors="true">
    <model ref="M"/>
  </epsilon.evl>
  <epsilon.disposeModel model="M"/>
</target>
```

模块下载包提供 `.emf` 和 `.flexmi` 文件，改扩展名不能完成格式转换。若要保留原格式，可调整导出的项目，或使用下文的 Java 运行器。要组合这两个程序，从 `m09-inspect` 取查询，从 `m09-validate` 取验证规则（rule）。两例的输入数据相同。

若要用 Maven 构建并调用 Ant 任务，选择 **Maven**，阅读导出项目的说明，再查看 `pom.xml` 中哪个阶段运行 Epsilon。[命令行示例](https://eclipse.dev/epsilon/doc/articles/running-epsilon-ant-tasks-from-command-line/)使用 `mvn clean package`。复现结果后，固定依赖版本。

下面的 EVL 程序检查各连接器已解析的两个端点是否传递相同类型的信号。警报模型中的两条连接传递的都是 `DIGITAL` 信号。

{{EXAMPLE:m09-validate}}

在副本中只把 `Siren.sound` 的类型改为 `ANALOG`。端口数量不变，但第二个连接器无法通过 `Compatible`。发现问题后是否停止构建，取决于工作流的配置。在上面的 Ant 示例中，`failOnErrors="true"` 让构建在约束（constraint）不满足时停止。[EVL 任务](https://eclipse.dev/epsilon/doc/workflow/)另有 `failOnWarnings` 设置，用于处理建议性检查（critique）未通过的情况。在 Playground 中，EVL 发现的问题标注在模型图上，控制台保持空白。

## 从 Java 运行 {#s4}

若要通过 Java 类调用 Epsilon API，选择 **Java (Maven)**。按照 [Java 指南](https://eclipse.dev/epsilon/doc/articles/run-epsilon-from-java/)，创建 `EolModule`，解析程序并检查解析问题。通过 Epsilon 模型连接层（Epsilon Model Connectivity，EMC）的驱动加载模型，将其加入模块的模型仓库，再执行程序。即便执行失败，也要释放资源。释放模型前，应明确是否保存修改。

如需与教程版本完全一致，可在本地使用[教程仓库](https://github.com/wrwei/wrwei.github.io)的副本。进入 `tutorial-sources/mde`，使用 JDK 17 或更高版本，以及 Maven 3.9 或更高版本。执行 `mvn -f runner/pom.xml package` 构建教程运行器。在同一目录创建 `inspect.properties`，内容如下。

```properties
language=eol
program=examples/module_09/m09-inspect/inspect.eol
emfatic=examples/module_09/m09-inspect/components.emf
flexmi=examples/module_09/m09-inspect/alarm.flexmi
out=local-check/inspect
```

在该目录执行 `java -jar runner/target/mde-runner.jar inspect.properties`。把 `local-check/inspect/output.txt` 与第 2 节的结果比较，并查看同目录下的 `status.txt`。在这个运行器中，`ok` 表示执行时没有抛出异常。即使执行成功，输出中仍可能包含 EVL 发现的问题。查看 `runner/src/main/java/mde/Run.java` 可以了解运行器如何报告这些问题。

对于单个 EGL 模板，运行器使用 `EglTemplateFactoryModuleAdapter` 并打印返回的文本。这份报告应描述一个架构（architecture），其中有三个组件和两个连接器。统计对象是模型元素（model element），仅凭数量无法判断信号类型是否一致。

{{EXAMPLE:m09-generate}}

生成多个文件时，EGX 规则为每个组件调用一次 EGL 模板。选择干净、可写的输出目录。运行器把文件写入任务输出目录下的 `gen`，并把文件内容列入报告。检查 `Siren.txt` 是否使用了英文单数形式。展示顺序可能不同，应按文件名比较。

{{EXAMPLE:m09-batch}}

## 其他模型格式与工具 {#s5}

EMC 为 Epsilon 的各门语言提供了统一的模型访问方式。[驱动列表](https://eclipse.dev/epsilon/doc/emc/)涵盖 EMF、CSV、XML、JSON 和 YAML 等格式。例如，使用 [CSV 驱动](https://eclipse.dev/epsilon/doc/articles/csv-emc/)时，可以通过 `epsilon.csv.loadModel` 加载文件，再用 `Row.all` 查询。若文件有表头和两条数据，且配置为从表头读取列名，查询应得到两行数据。改写组件规则前，先确认驱动使用的名称、值类型和持久化设置。本页的可运行示例使用 EMF。

处理相关任务时，可用 [ECL](https://eclipse.dev/epsilon/doc/ecl/) 在模型之间匹配元素，用 [EML](https://eclipse.dev/epsilon/doc/eml/) 根据匹配关系合并模型，在元模型演化后用 [Flock](https://eclipse.dev/epsilon/doc/flock/) 迁移模型。[EUnit](https://eclipse.dev/epsilon/doc/eunit/) 支持测试 Epsilon 程序。[Picto](https://eclipse.dev/epsilon/doc/picto/) 可在 Eclipse 中展示只读模型视图。综合项目不要求使用这些工具。

## 规划真实项目 {#s6}

确定哪些文件是权威来源，哪些文件由工具重新生成。在持续集成中保留一个小型端到端测试。例如，先验证源模型（source model），执行 ETL 转换，检查目标模型（target model），再生成图报告。下面的示例只演示转换步骤，两个模型分别名为 `Source` 和 `Target`。

{{EXAMPLE:m09-transform}}

核对目标图是否包含三个节点和两条有向边。沿着 `OrGate` 到 `AndGate` 再到 `Siren` 追踪连接。映射通过 `eContainer()` 找到两端端口所属的组件。转换后端口名和信号类型都已丢失，因此这些性质要在转换前检查。

教程运行器打印目标树，不会把目标模型保存为 XMI 文件。若要把它传给后续任务，可以让模型留在内存中，也可以显式配置保存和重新加载。将工具版本和输入文件与生成产物一起归档。若要通过受保护区域保留手工修改，先在临时副本上测试重新生成。

## 练习 {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=5
**选择下载方式。** Eclipse Ant 工作流应选择哪个 Playground 下载选项？由 Maven 构建、通过 API 调用的 Java 程序又该选哪个？
:::

::: solution
Eclipse 工作流选择 **Ant (Eclipse)**。要从 Java 类调用 API，选择 **Java (Maven)**。单独标为 **Maven** 的选项通过构建任务运行 Epsilon。核对导出项目的说明和路径。
:::

::: exercise #e2 level=1 kind=conceptual minutes=5
**安排工作流。** 按合理顺序排列模型加载、验证、转换和生成。目标模型应在何处检查？
:::

::: solution
加载源模型，验证源模型，执行转换，检查或验证目标模型，最后生成文本。工作流结束后释放模型。如果源模型验证失败，可在转换前停止。
:::

::: exercise #e3 level=1 kind=conceptual minutes=5
**选择驱动。** 团队收到 CSV 库存和 XML 配置。Epsilon 哪一层让 EOL 访问它们？重用组件规则前应检查什么？
:::

::: solution
EMC 提供 CSV 和 XML 模型驱动。检查驱动中的元素及特征名称，以及数据的加载和保存方式；针对 `Component` 写的规则不会自动适用于 CSV 的 `Row` 或 XML 节点。
:::

::: exercise #e4 level=2 kind=coding minutes=10
**检查导出文件。** 用 EOL 按 `Component.Port` 格式列出每个输出端口。把本地运行结果与本页的实际输出比较。
:::

::: solution
从每个组件拥有的端口中选出输出端口。应能辨认出 `OrGate.open` 和 `AndGate.sound`。

{{EXAMPLE:m09-e4-solution}}
:::

::: exercise #e5 level=2 kind=coding minutes=10
**在生成前检查名称。** 要求加载的警报模型中各组件的名称唯一。若两个组件同名，会发生什么？
:::

::: solution
每个组件恰好只匹配自身，因此警报模型通过检查。若两个组件都叫 `Siren`，它们各自都会匹配两次，两者都无法通过，而且都会对应同一个输出路径 `Siren.txt`。

{{EXAMPLE:m09-e5-solution}}
:::

::: exercise #e6 level=2 kind=coding minutes=10
**生成交接清单。** 生成简短的文本清单，包含模型名称、组件名称和运行验证的提醒。
:::

::: solution
EGL 模板读取架构和组件的名称。最后一行只是提醒，并不会运行 `rules.evl`，也不能说明验证是否通过。

{{EXAMPLE:m09-e6-solution}}
:::

## 自测 {#quiz}

```quiz
? 将示例移出 Playground 后应该比较什么？
- [x] 本地结果与本页记录的结果
- [ ] 仅比较文件扩展名
- [ ] 仅比较 Java 版本
- [ ] Eclipse 中的颜色
> 已知输出有助于定位环境配置错误。

? 下列下载选项中，哪一个包含调用 Epsilon API 的 Java 类？
- [ ] Ant (Eclipse)
- [x] Java (Maven)
- [ ] PNG 图
- [ ] 只有模型 XML
> Java 下载项目包含 API 代码和 Maven 项目。

? Ant 中的 `model ref="M"` 指向什么？
- [ ] 模型文件扩展名
- [x] 已用名称 `M` 加载的模型
- [ ] 输出目录
- [ ] 元模型中的第一个类
> Ant 任务通过名称共享已加载的模型。

? 为什么要固定 Epsilon 依赖版本？
- [ ] 为了改变模型命名空间
- [x] 为了更容易复现本地运行和构建结果
- [ ] 为了禁用验证
- [ ] 为了免去元模型
> 固定版本可以减少更换工具版本带来的差异。

? 哪一层把 Epsilon 语言连接到 CSV 和 XML 模型？
- [ ] EGX
- [ ] ETL 轨迹
- [x] EMC
- [ ] 只有 Picto
> EMC 提供模型驱动。

? Flock 主要解决什么问题？
- [ ] CSV 分隔符
- [ ] Java 编译
- [x] 元模型演化后的模型迁移
- [ ] 每个组件生成一个文件
> Flock 是 Epsilon 的模型迁移语言。

? 生成交付文件前应做什么？
- [x] 验证输入，并决定失败对构建意味着什么。
- [ ] 删除元模型。
- [ ] 只要解析成功就相信数据有效。
- [ ] 未测试就手工合并生成产物。
> 应把构建配置为在必要约束未通过时停止。
```

## 延伸阅读 {#reading}

- 参见 [Epsilon 安装说明](https://eclipse.dev/epsilon/download/)和 [Playground 导出项目指南](https://eclipse.dev/epsilon/doc/articles/playground/)。
- [Ant 与 Maven 执行](https://eclipse.dev/epsilon/doc/articles/running-epsilon-ant-tasks-from-command-line/)以及 [EMC 指南](https://eclipse.dev/epsilon/doc/emc/)。
- Dimitris Kolovos 的 [*Introduction to MDE, EMF and Epsilon* 公共讲座](https://www.youtube.com/playlist?list=PLRwHao6Ue0YUecg7vEUQTrtySIWwrd_mI)提供延伸视频。
