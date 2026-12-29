## Flexmi and the metamodel {#s1}

Module 2 introduced a component-and-connector language. Its **metamodel** defines the concrete classes `Architecture`, `Component`, `InPort`, `OutPort` and `Connector`. An abstract `Port` class provides shared features. This module is about writing **models** in that language. Our alarm model contains an architecture named `Alarm`, a component named `OrGate` and an output port named `open`.

We write EMF models in [Flexmi](https://eclipse.dev/epsilon/doc/flexmi/), which supports XML and YAML. Flexmi interprets the text using the metamodel and creates objects linked by references. Epsilon can query, validate or transform the resulting model. We use short EOL queries to see what loaded. Module 4 covers EOL in depth.

Read the metamodel, write the model, run the query and inspect the diagram. The captured output under each example comes from a local run with Epsilon 2.8.0. The browser Playground can omit model-loading warnings, as Section 5 illustrates. Use only public examples there because execution and diagram rendering use a [remote service](https://eclipse.dev/epsilon/doc/articles/playground/).

::: keyidea
Flexmi provides a *concrete syntax* for writing models. The metamodel defines the element types, features and relationships. We can change the notation and still describe the same objects and links.
:::

## XML nesting and elements {#s2}

Compare the two files shown in the first example. `components.emf` declares `Architecture` and its containment references `components` and `connectors`. In `alarm.flexmi`, the instruction `<?nsuri components?>` selects the package whose namespace URI is `components`. The tag `<architecture name="Alarm">` then creates an `Architecture` instance.

{{EXAMPLE:m03-xml}}

Read from the outside in. Each `<component>` sits inside `<architecture>`. The port elements `<inPort>` and `<outPort>` sit inside a component because `Component.ports` is a containment reference. The two `<connector>` elements belong to the architecture. Their XML attributes `source` and `target` encode **non-containment references** to ports already owned by components.

The first output line gives the architecture’s **name**. The next three give counts. The two gates have three ports each and the siren has one, so the totals are 3 components, 7 ports and 2 connectors. Predict the effect of removing `Siren` and the connector that targets it. The name stays the same, but the totals fall to 2 components, 6 ports and 1 connector.

Flexmi matches XML tags to metamodel class and containment-feature names. A `<component>` inside an architecture becomes a `Component`; an `<inPort>` inside a component becomes an `InPort`. This matching is deliberately flexible, so do not treat the tag spelling as a strict parser check. When a model behaves unexpectedly, inspect its diagram and query the types and values rather than assuming that every typo will raise an error. The [Flexmi documentation](https://eclipse.dev/epsilon/doc/flexmi/) explains its matching rules.

## References by name {#s3}

Containment puts ports in the model tree. A connector can link ports in different branches of that tree. For an ordinary reference, Flexmi uses an attribute marked as an ID if the class has one. Here there is no such attribute, so Flexmi uses `name`. A **fully qualified name** follows the named containment path from the root to the referenced element. See [Flexmi’s reference resolution rules](https://eclipse.dev/epsilon/doc/flexmi/).

The two ports named `open` belong to different components. One is the output of `OrGate`, the other an input of `AndGate`. The first connector specifies `source="Alarm.OrGate.open"` and `target="Alarm.AndGate.open"`. These paths record the intended owner even when the short name alone would be unclear.

{{EXAMPLE:m03-references}}

The second connector runs from `Alarm.AndGate.sound` to `Alarm.Siren.sound`. The query follows both references and uses `eContainer()` to print the owning components alongside the port names. Use full paths beginning at the root in these Epsilon 2.8.0 examples. The [Flexmi documentation](https://eclipse.dev/epsilon/doc/flexmi/) describes support for partially qualified paths from 2.9 onwards.

::: pitfall
When renaming a component or port, update every `source` and `target` that uses its old name. If two same-named ports have the same named containment path, writing the entire path still cannot distinguish them. Keep paths unique or design a separate identifier.
:::

## YAML in Epsilon 2.8 {#s4}

The YAML example uses the same metamodel and EOL query as the XML example. Compare the architecture name and three counts, then check the port types and connector paths as well. Two different wirings can produce the same counts.

{{EXAMPLE:m03-yaml}}

In this 2.8 syntax, `?nsuri: components` selects the metamodel. Under `architecture:` a sequence records the root’s features. Each `- component:` starts another component. The nested entries set `name` and add ports. Each `- connector:` entry groups its two reference paths in braces. Use consistent spaces for indentation.

For the course’s Epsilon 2.8.0 runner, follow the [legacy YAML reference](https://eclipse.dev/epsilon/doc/flexmi/legacy-flexmi-yaml-flavour/). The [Flexmi documentation](https://eclipse.dev/epsilon/doc/flexmi/) also describes the revised mapping from 2.9 onwards, with `$nsuri` and a different arrangement of nested features. Changing only the namespace key is not a general conversion procedure.

To compare the two files, pick a component and trace one of its ports to the other end of a connector in both notations. XML uses nested tags and YAML uses indented entries. The ownership and wiring should agree.

## Warnings and conformance {#s5}

The next model has a one-letter mistake in the second connector's target: `Alarm.Siren.sond` instead of `Alarm.Siren.sound`. Its `Siren.sound` port exists, but the text names no such element as `sond`.

{{EXAMPLE:m03-broken}}

The first line is a model warning about line 17 of the Flexmi file. The `target` reference could not be resolved. The EOL query still finds two connector objects because it counts objects without following their references. The declaration `ref InPort target;` allows an unset target, so the missing link alone does not violate its 0..1 multiplicity. The text nevertheless fails to describe the intended wiring.

In the Playground, you may see only the architecture name and three counts in the console. Switch the model panel to the default diagram. Compare the two connectors. The second lacks a link to `Siren.sound`. Section 6 shows how to customise the diagram.

Separate three checks. **Loading** can reveal unresolved paths, although fuzzy matching may hide a spelling mistake. The course runner adds a check for ordinary XML attribute names absent from every class in the package. It can miss a feature used on the wrong class. **Structural conformance** includes bounds such as `Component[+]` in Module 2. **Domain validation** can ask whether each internal input is connected and whether signal types match. Module 5 uses EVL to check such rules.

::: tip
Check the package URI, nesting, attribute values and reference paths, in that order. Read any warnings and compare the diagram with the text. For a connector query, confirm the endpoints exist before asking for their names.
:::

## Diagrams and syntax {#s6}

The Playground can draw the loaded model as an object diagram. You can also add presentation annotations to the Emfatic file to select which instances appear as nodes and which appear as edges. The query below still examines the model elements themselves.

Here `@node(label="name")` marks `Component`, `InPort` and `OutPort` for display as nodes labelled by name. On `Connector`, the annotation `@edge(source="source", target="target")` uses the two single-valued references to choose the endpoints of an edge. The Flexmi model is unchanged. See the [Playground graphical syntax guide](https://eclipse.dev/epsilon/doc/articles/playground/graphical-syntax-annotations/).

{{EXAMPLE:m03-diagram}}

Open the **model** diagram and find the two edges. The [annotation guide](https://eclipse.dev/epsilon/doc/articles/playground/graphical-syntax-annotations/) gives `none` as the default decoration at both ends, so do not infer direction from the layout. To request arrowheads, edit the **metamodel** and change the annotation to `@edge(source="source", target="target", targetDecoration="arrow")`. Refresh the model diagram and rerun the count query. Both connector objects remain. Local output checks cover the counts, not the rendering.

Compare the **metamodel** diagram with the **model** diagram. The former shows the class `Connector` and its references. The latter depicts the two connectors in this alarm. A graphical view can hide details, so use the text or a query to check anything the diagram leaves out.

## Exercises {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=4
**Types or instances?** For `Component`, `OrGate`, `OutPort` and `Alarm.OrGate.open`, say which are class names in the metamodel and which name elements of this alarm. Which element is an instance of `OutPort`?
:::

::: solution
`Component` and `OutPort` are classes in the metamodel. `OrGate` names an instance of `Component`. The path `Alarm.OrGate.open` identifies an instance of `OutPort` contained by that component.
:::

::: exercise #e2 level=1 kind=conceptual minutes=4
**Read the tree.** In the XML alarm, who contains `AndGate`, its `armed` input, and the second connector? Does the connector contain either port it connects?
:::

::: solution
`Alarm` contains `AndGate` and the second connector. `AndGate` contains `armed`. The connector merely refers to its source and target ports; it contains neither of them.
:::

::: exercise #e3 level=1 kind=conceptual minutes=4
**Two ports named `open`.** Write the full paths for the first connector's source and target. Why is `open` alone a poor choice here?
:::

::: solution
The source is `Alarm.OrGate.open`; the target is `Alarm.AndGate.open`. Both ports have the short name `open`, so it does not say which one is intended. Full paths distinguish them and work in Epsilon 2.8.0.
:::

::: exercise #e4 level=2 kind=coding minutes=6
**Model a thermostat in XML.** Use the same metamodel to create `Thermostat`. Connect `Thermostat.Sensor.reading` to `Thermostat.Filter.raw` and `Thermostat.Filter.smoothed` to `Thermostat.Display.value`. Give all four ports type `ANALOG`. Predict the architecture name and three counts, then run the query.
:::

::: solution
The architecture is `Thermostat`. The sensor and display have one port each and the filter has two. That gives 3 components, 4 ports and 2 connectors. Check the endpoint paths separately because a count cannot establish which ports are joined.

{{EXAMPLE:m03-e4-solution}}
:::

::: exercise #e5 level=2 kind=coding minutes=7
**Translate the thermostat to YAML.** Express the previous solution in the Epsilon 2.8 YAML flavour. Keep the same nesting and full connector paths. Does the count query change?
:::

::: solution
Only the concrete syntax changes; the query and counts stay the same. The `?nsuri` line and sequence entries use the legacy 2.8 mapping:

{{EXAMPLE:m03-e5-solution}}
:::

::: exercise #e6 level=1 kind=coding minutes=5
**Repair and inspect.** Open “An unresolved port reference”. Correct the target in the Flexmi file, leaving the count query unchanged. Compare the result with the original and inspect the diagram. Then run the endpoint query from Section 3 on the repaired model. What does that second query establish?
:::

::: solution
Change `Alarm.Siren.sond` to `Alarm.Siren.sound`. The local warning disappears, but the three counts stay the same. The diagram should now show the link to the siren. The solution below **changes the query too**. Its second line identifies `AndGate.sound` and `Siren.sound` as the actual endpoints, which the original counts could not show.

{{EXAMPLE:m03-e6-solution}}
:::

## Self-check quiz {#quiz}

```quiz
? What selects the Emfatic package for an XML Flexmi model?
- [ ] The root element's `name` value
- [x] The `<?nsuri components?>` instruction
- [ ] The first connector
- [ ] The EOL program name
> The `nsuri` instruction identifies the metamodel namespace.

? Why is `<outPort>` nested inside `<component>`?
- [ ] Because the connector owns it.
- [x] Because `Component.ports` is a containment reference.
- [ ] Because all XML elements must be nested at least twice.
- [ ] Because `OutPort` is an enum.
> XML nesting expresses containment in the model.

? What does a connector's `target="Alarm.Siren.sound"` do?
- [ ] Create a new port under the connector.
- [x] Refer to an existing port using its full path.
- [ ] Rename the siren.
- [ ] Change the metamodel.
> A non-containment reference points to an existing element.

? Which YAML namespace line belongs to the Epsilon 2.8 examples here?
- [x] `?nsuri: components`
- [ ] `$nsuri: components`
- [ ] `<?nsuri components?>`
- [ ] `namespace = components`
> This module uses the legacy YAML mapping supported by Epsilon 2.8.

? What does a count of two connectors establish on its own in the broken-reference example?
- [ ] Both connectors have valid targets.
- [ ] The model conforms completely.
- [x] Two connector objects loaded. The count alone says nothing about their targets.
- [ ] The typo was corrected automatically.
> The count establishes that the objects exist. The separate warning tells us that a target did not resolve.

? What does `@edge(source="source", target="target")` change in the diagram example?
- [ ] The EOL query's count
- [ ] The number of connectors in the model
- [x] How connector instances are drawn in the Playground
- [ ] The Flexmi namespace
> Presentation annotations change the graphical view, not the model's elements.

? What does a metamodel diagram show?
- [ ] The alarm's particular `OrGate` and `Siren` instances
- [x] Classes and relationships of the modelling language
- [ ] Only EOL output
- [ ] The Git history of the model
> The model diagram shows particular instances. The metamodel diagram shows the types and relationships used to describe them.
```

## Further reading {#reading}

- The [Flexmi documentation](https://eclipse.dev/epsilon/doc/flexmi/) explains XML nesting, fuzzy tag matching and reference resolution.
- The [legacy Flexmi YAML reference](https://eclipse.dev/epsilon/doc/flexmi/legacy-flexmi-yaml-flavour/) documents the Epsilon 2.8 syntax used here.
- The [Playground graphical-syntax annotation guide](https://eclipse.dev/epsilon/doc/articles/playground/graphical-syntax-annotations/) describes `@node`, `@edge` and diagram options.
- The [Epsilon Playground guide](https://eclipse.dev/epsilon/doc/articles/playground/) explains model and metamodel diagrams and the browser controls.
