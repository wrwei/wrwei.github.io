## From models to text {#s1}

One alarm model can supply a parts list, an HTML report, a Graphviz diagram description and Java source. **Model-to-text transformation** derives text from selected model features. When the model changes, regenerate the affected artefacts. Each format has its own rules for names, escaping and structure.

Epsilon uses **EGL** (Epsilon Generation Language) for templates and **EGX** to coordinate template runs and target files. Both use EOL navigation from Module 4. The local runner shows the generated text. For EGX, it adds a heading for each file. Those headings do not belong in the files themselves.

## Write an EGL template {#s2}

An [EGL template](https://eclipse.dev/epsilon/doc/egl/) mixes static text with dynamic sections. `[% ... %]` runs EOL statements and `[%= expression %]` inserts an expression's value. The statements determine when the surrounding text appears. In this example, the line inside the loop is emitted once per component.

{{EXAMPLE:m06-text}}

`Architecture.all.first().name` supplies the heading, but the loop visits `Component.all`. This works because the model has a single architecture containing every component. If you had several architectures, each report should use the chosen architecture's own `components` collection. Otherwise one heading could cover unrelated components. Try adding a component to this alarm. Its line appears without editing the template.

::: keyidea
Keep the model and template as the sources for regeneration. Static text sets the layout, expressions supply values and control flow decides which lines to repeat or omit.
:::

## Generate several formats {#s3}

This HTML template inserts component names and separate counts of input and output ports into table cells.

{{EXAMPLE:m06-html}}

Check the columns against the parts list. Each gate has two inputs and one output. `Siren` has one input and no outputs. The totals are five inputs and two outputs, the same seven ports as before.

The Playground may render the HTML. The captured text lets you inspect the markup directly. `[%=c.name%]` inserts the raw value. For arbitrary names in these cells or the heading, use an HTML text encoder so that characters such as `&` and `<` remain data. The [HTML syntax rules](https://html.spec.whatwg.org/multipage/syntax.html#elements-2) distinguish text from markup.

The next template generates [Graphviz DOT](https://graphviz.org/doc/info/lang.html). The first loop declares nodes, including any isolated components. The second loop follows each connector to its endpoint ports and then to their owners. Each arrow goes from the component that owns the output to the component that owns the input.

{{EXAMPLE:m06-dot}}

Trace the first arrow from `OrGate` to `AndGate`. Renaming both `open` ports and updating their Flexmi references would leave this graph unchanged. Its nodes use component names as identifiers, so duplicate names would collapse distinct components into one node. The template also assumes simple names that are safe in quoted DOT strings.

The graph identifier `Alarm` is literal template text. Even if you rename the architecture and update the connector paths, this identifier stays the same. Make it dynamic too if it should follow the model. Here the result is DOT text. Module 7 builds a graph of typed model elements that you can navigate with EOL.

## One file per element with EGX {#s4}

One execution of a simple EGL template produces a stream of text. The **EGX** rule below runs once per `Component`, passes the current component as `c` to `template.egl` and names the output file from `c.name`.

{{EXAMPLE:m06-java}}

`template` identifies the EGL template and `target` computes the file name. For `Siren`, the rule selects `Siren.java`. Inside the class, the two `select` expressions provide the values for `INPUTS` and `OUTPUTS`. They should match the corresponding cells of the HTML report. The local runner lists the three files in path order.

Check that each name is a legal [Java type identifier](https://docs.oracle.com/javase/specs/jls/se21/html/jls-3.html#jls-3.8). For example, Java 21 forbids a class named `record`. Also check that the target paths stay inside the intended output directory and are distinct on its file system, even if it ignores case.

[EGX rules](https://eclipse.dev/epsilon/doc/egx/) can also have guards and parameters. In this example, changing the directory belongs in EGX. Adding a field to the generated class belongs in EGL.

## Protected regions {#s5}

Regeneration can overwrite manual edits. EGL's `out.preserve` writes a **protected region**. In this example the first two arguments delimit Java comments, `manual-note` identifies the region, `true` enables preservation and the final string supplies initial content.

{{EXAMPLE:m06-preserve}}

The captured output shows the markers and initial content. The runner processes this template as text with no previous destination to merge. To test a merge locally, put an EGX file beside the example's template. Write a rule starting with `rule Notes transform a : Architecture`. Inside its braces, put `template: "generate.egl"`, `merge: true` and `target: "AlarmNotes.java"` on separate lines. Run the rule on the alarm and keep the output directory between runs.

After generating once, edit the comment **between** the markers. Keep the identifier and `on` marker intact. Regenerate to the same path. The [EGL merge engine](https://eclipse.dev/epsilon/doc/egl/#merge-engine) retains the edited comment. If the existing region is switched to `off` before regenerating, the template supplies its content again. Keep a backup and review the changes whenever you rename or remove a region.

## Review generated artefacts {#s6}

Check the assumptions each template makes. The Java template counts ports without looking at wiring. The DOT template follows both endpoints, so it needs resolved references and valid port owners. If the arrows are meant to show compatible signals, run Module 5's `CompatibleTypes` first. This module uses the original metamodel, so the `Connected` guard from Module 5 would also require adding `external` and marking the external inputs.

Validate the model, generate the files, then test them in their target environments. Compile the Java, inspect the HTML and check the DOT nodes and edges. If ordering matters, sort the inputs explicitly. Compare two runs on unchanged sources and investigate unexpected differences. Module 9 shows how to run Epsilon outside the Playground.

## Exercises {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=5
**Static or dynamic?** In an HTML table template, classify `<tr><td>`, `[%=c.name%]` and `[% for (c in Component.all) { %]` as static text, value insertion or executable template code.
:::

::: solution
`<tr><td>` is static text. `[%=c.name%]` inserts the component's name. The `for` statement controls how often the text inside the loop is emitted.
:::

::: exercise #e2 level=1 kind=conceptual minutes=5
**What is lost?** The Graphviz example creates one node per component and one edge per connector. Name two facts in the source model that the generated graph does not record.
:::

::: solution
It omits individual port names and their `DIGITAL`/`ANALOG` types. It also does not say which exact ports a connector joins. The generator intentionally selects a component-level view.
:::

::: exercise #e3 level=1 kind=conceptual minutes=5
**Who owns each decision?** In the Java example, which file decides the output file name, and which file decides the class body? What should be checked before using the generated classes?
:::

::: solution
`generate.egx` computes `c.name + ".java"` and `template.egl` writes the class body. Check class names and target paths for validity and uniqueness. Compile the generated files and compare each class's constants with the model.
:::

::: exercise #e4 level=1 kind=coding minutes=10
**Compact HTML.** Make an EGL template that produces an unordered list with one item per component and its port count.
:::

::: solution
Put the `<li>` tags inside the loop and the `<ul>` tags around it. That gives one list with three items.

{{EXAMPLE:m06-e4-solution}}
:::

::: exercise #e5 level=2 kind=coding minutes=10
**One summary per component.** Write an EGX rule that invokes `template.egl` once for each component and writes `<name>.txt`. Each file should report that component's port count.
:::

::: solution
The rule chooses the targets and the template writes the contents. The local output shows three separate files.

{{EXAMPLE:m06-e5-solution}}
:::

::: exercise #e6 level=2 kind=coding minutes=10
**Label the edges.** Generate DOT for the alarm's wiring. Label each arrow with its source and target port names. What would happen to a component with no connections if you used only the connector loop?
:::

::: solution
The `label` uses `wire.source.name` and `wire.target.name`. The edge statements introduce all three components in this alarm. An isolated component would be absent. Keep the original node loop as well if isolated components must appear.

{{EXAMPLE:m06-e6-solution}}
:::

## Self-check quiz {#quiz}

```quiz
? What happens to static text when an EGL template reaches it?
- [x] It is copied to the output.
- [ ] It is always executed as EOL.
- [ ] It is discarded.
- [ ] It becomes a metamodel class.
> Control flow can skip or repeat a section. Each time it is reached, its static text is emitted.

? What does `[%=c.name%]` do?
- [ ] Declare a new class
- [x] Insert the value of an expression
- [ ] Save the model
- [ ] Start an EGX rule
> The equals form writes an expression result into the generated text.

? What is EGX responsible for in the Java example?
- [ ] Checking signal compatibility
- [x] Invoking a template per component and choosing each target file
- [ ] Defining the component metamodel
- [ ] Parsing Flexmi XML
> EGX orchestrates template executions and their destinations.

? Where is the body of each generated Java class defined?
- [ ] In the Flexmi model
- [ ] In the EGX target expression
- [x] In `template.egl`
- [ ] In the metamodel namespace
> EGL provides the text for each file.

? What does the first DOT template omit?
- [ ] All components
- [x] Port-level details and signal types
- [ ] Every connection
- [ ] The direction of the arrows
> The chosen graph view has component nodes and connector edges.

? Does the captured protected-region output prove that a previous edit survived regeneration?
- [ ] Yes, the local runner merged an existing file.
- [x] No, it only shows the generated markers and initial content.
- [ ] Yes, because every EGL template merges automatically.
- [ ] It does not generate text.
> Preservation requires regenerating to an existing destination in a merging workflow.

? Which step should precede generation when output assumes valid connections?
- [ ] Rename every component.
- [x] Run the relevant model validation rules.
- [ ] Convert all models to YAML.
- [ ] Remove every protected region.
> Generation inherits assumptions about its input model.
```

## Further reading {#reading}

- The [EGL reference](https://eclipse.dev/epsilon/doc/egl/) covers templates and protected regions.
- The [EGX reference](https://eclipse.dev/epsilon/doc/egx/) covers rule-based template orchestration.
- The [Epsilon code-generation tutorial](https://eclipse.dev/epsilon/doc/articles/code-generation-tutorial-egl/) develops a larger example.
