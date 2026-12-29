## Beyond the browser {#s1}

A useful first local run answers a narrow question. Can you reproduce the alarm’s component names and port counts from the files on disk? Start with a known example, keep the inputs fixed and compare against the captured output. If the environments disagree, investigate the difference before editing the model or program.

The [Module 9 archive](downloads/module_09.zip) contains one folder per example, with no build project. Start in `m09-inspect`. Its metamodel, model and query belong together. For EGX also keep the EGL template, and for ETL keep both metamodels.

The [Playground’s Download menu](https://eclipse.dev/epsilon/doc/articles/playground/) instead packages the **current example** with a build file or a Java project and instructions. Playground execution uses a remote service. Use the public examples there and keep private project data in a suitable local environment.

## Set up Eclipse Epsilon {#s2}

The [Epsilon download page](https://eclipse.dev/epsilon/download/) describes how to select **Epsilon** in the Eclipse Installer or use **Help → Install New Software** in an existing Eclipse. Check the [release list](https://eclipse.dev/epsilon/download/all-versions/) before selecting an update site. This tutorial uses **Epsilon 2.8.0** for the captured runs. A fresh install or a newly exported project may use a different release. Section 4 gives a local route with the tutorial’s exact dependencies.

Import `m09-inspect` into a project. In an EOL run configuration, choose `inspect.eol` as the program. Add an EMF model named `M` with `alarm.flexmi` as its model file and `components.emf` as its file-based metamodel. Enable reading on load. This query uses unqualified types. When you later write a qualified type such as `M!Component`, the prefix must match a model name or alias.

Run the query and match each component to its count. `OrGate` and `AndGate` have three ports each, and `Siren` has one. Together that makes seven ports. In Section 4 you can compare these counts with the files produced by the batch template.

{{EXAMPLE:m09-inspect}}

If loading fails, check paths, file support and the namespace URI `components`. If the counts match, the containment tree looks plausible. The query never follows a connector, so it cannot confirm that a reference such as `Alarm.Siren.sound` resolved. Check model warnings and the endpoint objects separately. The [getting started guide](https://eclipse.dev/epsilon/getting-started/) describes the available development tools.

## Run with Ant and Maven {#s3}

For an Eclipse Ant project, choose **Ant (Eclipse)** when exporting an example. In the Ant launch configuration select **Run in the same JRE as the workspace** as described in the [Epsilon workflow guide](https://eclipse.dev/epsilon/doc/workflow/). Inspect the generated `build.xml` to see where models are loaded and named.

The following illustrative Ant target assumes Epsilon tasks are registered, and that you have exported the metamodel and model as `components.ecore` and `alarm.xmi`. It also assumes `inspect.eol` and `rules.evl` are in the project’s base directory. The two tasks share the same loaded model.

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

The module archive supplies `.emf` and `.flexmi` files. Renaming them does not convert them. To keep the original formats, adapt an exported project or use the Java runner below. To combine these two programs, take the query from `m09-inspect` and the validation rules from `m09-validate`. Both examples use the same input data.

For a Maven build that invokes Ant tasks, choose **Maven**, read the exported instructions and check which phase runs Epsilon in `pom.xml`. The [command-line example](https://eclipse.dev/epsilon/doc/articles/running-epsilon-ant-tasks-from-command-line/) uses `mvn clean package`. Pin the dependency versions once you have reproduced the result.

The EVL program below checks that the two resolved endpoints of each connector carry the same signal type. Both connections in the alarm carry `DIGITAL` signals.

{{EXAMPLE:m09-validate}}

In a copy, change only the type of `Siren.sound` to `ANALOG`. The port counts stay the same, but the second connector fails `Compatible`. A finding stops a build only if the workflow acts on it. In the Ant example `failOnErrors="true"` makes a failed constraint stop the build. The [EVL task](https://eclipse.dev/epsilon/doc/workflow/) has a separate `failOnWarnings` setting for critiques. In the Playground, EVL findings appear on the model diagram while the console stays empty.

## Run from Java {#s4}

Choose **Java (Maven)** for a Java class that calls the Epsilon API. Follow the [Java guide](https://eclipse.dev/epsilon/doc/articles/run-epsilon-from-java/) to create an `EolModule`, parse the program and inspect parse problems. Load the model through an Epsilon Model Connectivity (EMC) driver, add it to the module’s model repository and execute. Arrange cleanup even if execution fails. Decide whether changes should be saved before disposing of the model.

For an exact version match, use a local checkout of the [tutorial repository](https://github.com/wrwei/wrwei.github.io). In `tutorial-sources/mde`, use JDK 17 or later and Maven 3.9 or later. Run `mvn -f runner/pom.xml package` to build the tutorial’s runner. In the same directory create `inspect.properties` with the following contents.

```properties
language=eol
program=examples/module_09/m09-inspect/inspect.eol
emfatic=examples/module_09/m09-inspect/components.emf
flexmi=examples/module_09/m09-inspect/alarm.flexmi
out=local-check/inspect
```

Run `java -jar runner/target/mde-runner.jar inspect.properties` from that directory. Compare `local-check/inspect/output.txt` with Section 2 and inspect `status.txt` beside it. In this runner, `ok` records execution without an exception. EVL findings can still appear in the output of a successful run. Review `runner/src/main/java/mde/Run.java` to see how the runner reports them.

For a single EGL template the runner uses `EglTemplateFactoryModuleAdapter` and prints the returned text. This report should describe one architecture with three components and two connectors. The figures count model elements. They tell you nothing about whether the signal types match.

{{EXAMPLE:m09-generate}}

For multiple files the EGX rule invokes an EGL template for each component. Choose a clean, writable output directory. The runner writes files under `gen` in the job’s output directory and includes their contents in its report. Confirm that `Siren.txt` uses the singular noun. Compare the files by name because display order can differ.

{{EXAMPLE:m09-batch}}

## Other model formats and tools {#s5}

EMC gives Epsilon languages a common way to access models. The [driver list](https://eclipse.dev/epsilon/doc/emc/) includes adapters for EMF, CSV, XML, JSON and YAML. With the [CSV driver](https://eclipse.dev/epsilon/doc/articles/csv-emc/), for instance, you can load a file through `epsilon.csv.loadModel` and query `Row.all`. A file with a header and two data rows should yield two rows when configured to use the header for column names. Check the driver’s names, value types and persistence settings before adapting a component rule. The examples on this page use EMF.

For related tasks, [ECL](https://eclipse.dev/epsilon/doc/ecl/) matches elements across models, [EML](https://eclipse.dev/epsilon/doc/eml/) uses matches when merging models, and [Flock](https://eclipse.dev/epsilon/doc/flock/) migrates models when their metamodel evolves. [EUnit](https://eclipse.dev/epsilon/doc/eunit/) supports tests of Epsilon programs. [Picto](https://eclipse.dev/epsilon/doc/picto/) displays read-only model views in Eclipse. These tools are optional for the capstone.

## Plan a real project {#s6}

Decide which files are authoritative and which are regenerated. Keep a small end-to-end test in continuous integration. For example, validate the source model, run the ETL transformation, check the target model and only then generate a graph report. The following example covers the transformation step. Its two models are named `Source` and `Target`.

{{EXAMPLE:m09-transform}}

Check that the target contains three nodes and two directed edges. Follow `OrGate` to `AndGate` and then `Siren`. The mapping uses `eContainer()` to get the components at each end. Port names and signal types disappear, which is why checks on those properties belong before this transformation.

The tutorial runner prints the target tree without saving an XMI target. To pass that model to a later task, keep it available in memory or configure explicit storage and reloading. Record versions and input files alongside generated outputs, and test regeneration on a disposable copy before relying on protected regions.

## Exercises {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=5
**Choose a download.** Which Playground download should you choose for an Eclipse Ant workflow? Which for an API-driven Java program built with Maven?
:::

::: solution
Choose **Ant (Eclipse)** for the Eclipse workflow. Choose **Java (Maven)** to call the API from a Java class. The plain **Maven** option runs Epsilon through build tasks. Check the exported instructions and paths.
:::

::: exercise #e2 level=1 kind=conceptual minutes=5
**Order the workflow.** Put model loading, validation, transformation and generation in a sensible order. Where would you inspect a transformed target?
:::

::: solution
Load the source, validate it, transform it, inspect or validate the target, then generate final text. Dispose of models after the workflow. A project can stop before transformation when source validation fails.
:::

::: exercise #e3 level=1 kind=conceptual minutes=5
**Choose a driver.** A team receives a CSV inventory and an XML configuration. Which Epsilon layer lets EOL access them, and what must be checked before reusing a component rule?
:::

::: solution
EMC provides CSV and XML model drivers. Check the driver's element and feature names and how it loads and stores data; a rule written for `Component` will not automatically apply to CSV `Row` elements or XML nodes.
:::

::: exercise #e4 level=2 kind=coding minutes=10
**Inspect exported files.** List each output port in `Component.Port` form using EOL. Compare a local run with the captured result.
:::

::: solution
Select output ports from each component’s own ports. The names should identify `OrGate.open` and `AndGate.sound`.

{{EXAMPLE:m09-e4-solution}}
:::

::: exercise #e5 level=2 kind=coding minutes=10
**Check names before generation.** Require unique component names across the loaded alarm model. What would happen if two components shared a name?
:::

::: solution
Each component matches itself exactly once, so the alarm passes. Two components named `Siren` would each match twice and both would fail. They would also compete for the same `Siren.txt` output path.

{{EXAMPLE:m09-e5-solution}}
:::

::: exercise #e6 level=2 kind=coding minutes=10
**Create a handoff manifest.** Generate a short text manifest with the model name, component names and a reminder to run validation.
:::

::: solution
The EGL template reads the architecture and component names. Its last line is a reminder. It does not run `rules.evl` or establish whether validation succeeded.

{{EXAMPLE:m09-e6-solution}}
:::

## Self-check quiz {#quiz}

```quiz
? What should be compared after moving an example out of the Playground?
- [x] The local result and this page's captured result
- [ ] Only the file extensions
- [ ] Only the Java version
- [ ] The colours in Eclipse
> A known output helps isolate setup errors.

? Which of these downloads includes a Java class that calls the Epsilon API?
- [ ] Ant (Eclipse)
- [x] Java (Maven)
- [ ] A PNG diagram
- [ ] Only the model XML
> The Java download includes API code and a Maven project.

? What does an Ant `model ref="M"` refer to?
- [ ] The model's file extension
- [x] A model already loaded under the name `M`
- [ ] The output directory
- [ ] The metamodel's first class
> Ant tasks share loaded models by their names.

? Why pin the Epsilon dependency version?
- [ ] To change the model's namespace
- [x] To make local and build runs easier to reproduce
- [ ] To disable validation
- [ ] To avoid a metamodel
> Pinning reduces differences caused by a change of tool version.

? Which layer connects Epsilon languages to CSV and XML models?
- [ ] EGX
- [ ] ETL traces
- [x] EMC
- [ ] Picto alone
> EMC provides model drivers.

? What does Flock address?
- [ ] CSV delimiters
- [ ] Java compilation
- [x] Model migration after metamodel evolution
- [ ] One file per component
> Flock is Epsilon's migration language.

? What should happen before generating deliverables?
- [x] Validate the input and decide what failures mean for the build.
- [ ] Delete the metamodel.
- [ ] Trust that successful parsing means valid data.
- [ ] Merge generated output manually without a test.
> Configure the build to stop when a required constraint fails.
```

## Further reading {#reading}

- See [Epsilon installation](https://eclipse.dev/epsilon/download/) and [Playground exports](https://eclipse.dev/epsilon/doc/articles/playground/).
- [Ant and Maven execution](https://eclipse.dev/epsilon/doc/articles/running-epsilon-ant-tasks-from-command-line/) and the [EMC guide](https://eclipse.dev/epsilon/doc/emc/).
- Dimitris Kolovos's [*Introduction to MDE, EMF and Epsilon* public lectures](https://www.youtube.com/playlist?list=PLRwHao6Ue0YUecg7vEUQTrtySIWwrd_mI) offer further viewing.
