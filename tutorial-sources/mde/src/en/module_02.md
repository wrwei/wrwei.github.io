## Start with domain questions {#s1}

In Module 1 you used a model of a burglar alarm. Here you will design its modelling language. We need to express ownership and wiring. An architecture owns components, each component can own ports, and a complete connector links an output port to an input port. The metamodel defines the kinds of elements and relationships that make these statements possible.

Start with the questions the model must answer. Which components are in the alarm? Which ports belong to each? How are they wired? To answer those questions, we can give `OrGate` and `Siren` different names yet use the same class, `Component`. That choice does not describe how an OR gate computes its output. Add distinctions when you need to represent or check them.

Use [Emfatic](https://eclipse.dev/emfatic/), a textual notation for the Ecore metamodelling language. Open `components.emf` and `alarm.flexmi` in each example to compare the metamodel with its model. The examples explore alternative revisions, so check which features and bounds each version declares. This approach draws on Dimitris Kolovos’s [*Metamodelling with ChatGPT*](https://www-users.york.ac.uk/dimitris.kolovos/blog/metamodelling-with-chatgpt/) (2022). The classes and programs here were written for this series.

::: keyidea
A metamodel describes the *kinds* of elements and links allowed in models. A model records particular elements and links, such as the alarm's `OrGate` and `Siren`.
:::

## Classes, attributes and multiplicity {#s2}

Start with two classes. In this model, an instance of `Architecture` is the root and contains instances of `Component`. Both classes have a `name` attribute. An **attribute** (`attr`) holds data such as a string. A **reference** links model elements. Use `ref` for a non-containment reference or `val` for containment. The `@namespace` annotation sets the package URI. The Flexmi instruction `<?nsuri components?>` selects the package by that URI.

{{EXAMPLE:m02-classes}}

In the Flexmi panel change `Siren` to `Bell`. The query prints the new name because `Component.all` selects components by type. Add `<component name="Battery"/>` inside the architecture and run again. You should now find three components. The query does not need to change.

The brackets state **multiplicity**, the permitted number of values of a feature on each owner. `String[1]` requires one string. It says nothing about the number of characters or whether another component may share the name. `Component[*]` allows zero or more components. The [Emfatic multiplicity table](https://eclipse.dev/emfatic/) gives these forms.

| Emfatic | Meaning | Example |
|---|---|---|
| no brackets or `[?]` | zero or one | an optional description |
| `[1]` | exactly one | a required name |
| `[*]` | zero or more | an optional list of parts |
| `[+]` | one or more | a nonempty list of parts |
| `[2..4]` | two to four | a bounded group |

The next example changes the multiplicity of `Architecture.components` from `[*]` to `[+]`. For an architecture with two components, do you expect either bound to fail?

{{EXAMPLE:m02-bounds}}

Two components satisfy both bounds. Now imagine keeping the architecture and removing both component elements. If the loader accepts the file, `Component.all.size()` returns zero. That architecture violates `[+]` even if the query runs. More generally, the bound applies to **each architecture**. A count across a whole model could hide an empty architecture alongside one that owns several components.

::: pitfall
A query answers the question you wrote. Check structural conformance separately, then validate additional domain rules. Module 5 introduces EVL for such checks.
:::

## Containment and ordinary references {#s3}

`val Component[*] components;` declares a **containment reference**. An object has at most one direct container, and a root has none. Following containment down from the architecture gives an ownership tree. In our Flexmi model, `<component>` appears inside `<architecture>`. Moving a component to another architecture changes its container. See the EMF [EObject](https://download.eclipse.org/modeling/emf/emf/javadoc/2.11/org/eclipse/emf/ecore/EObject.html) and [EReference](https://download.eclipse.org/modeling/emf/emf/javadoc/2.11/org/eclipse/emf/ecore/EReference.html) contracts.

A connector uses its `source` and `target` to point to ports that remain inside their components. Emfatic uses `ref` for this non-containment reference. The next example adds ports and connectors. It also returns to `Component[*]`, so the language again permits an architecture with no components.

{{EXAMPLE:m02-references}}

`OrGate` contains the output `open`, and `Siren` contains the input `sound`. Their fully qualified names are `Alarm.OrGate.open` and `Alarm.Siren.sound`. The connector is a child of the architecture. Its query prints the local names in source-to-target order. Replacing `ref OutPort source;` with `val OutPort source;` would give the connector a containment role. The port could no longer belong to the component and connector simultaneously.

The declarations `ref OutPort source;` and `ref InPort target;` restrict endpoint types but both permit an absent endpoint. To require both, use `ref OutPort[1] source;` and `ref InPort[1] target;` and check those bounds. Even then, neither declaration prevents a self-loop between ports of the same component. Such a **well-formedness rule** can be stated in EVL, as in Module 5.

A good way to choose between `val` and `ref` is to ask where the element lives. Does the architecture *contain* a component? Yes: `val`. Does a connector merely *identify* a port already inside a component? Yes: `ref`.

## Opposite references {#s4}

The first three metamodels let a query navigate from an architecture to its components via `a.components`. To go back, an EOL program working with EMF can call [`eContainer()`](https://download.eclipse.org/modeling/emf/emf/javadoc/2.11/org/eclipse/emf/ecore/EObject.html) on a component. A named **opposite reference** makes the inverse role explicit, so we can ask for the component’s architecture directly.

Read the declaration `val Component[*]#architecture components;` from right to left. The feature is `components`. Its opposite on `Component` is named `architecture`. In `ref Architecture#components architecture;`, the name after `#` points back to the original feature. This second reference identifies the container. It creates no second containment. See [Emfatic’s reference syntax](https://eclipse.dev/emfatic/) and [EMF’s container rule](https://download.eclipse.org/modeling/emf/emf/javadoc/2.11/org/eclipse/emf/ecore/EReference.html).

{{EXAMPLE:m02-opposites}}

The program prints each component with its `architecture.name`. Both belong to `Alarm`. There is no `architecture="Alarm"` attribute in the Flexmi file. EMF maintains the inverse when the component is added to the containment list.

Add an opposite when a common query or rule benefits from navigation in both directions. If you need only occasional access to the parent, generic containment navigation may be enough.

## Inheritance and enumerations {#s5}

The port declarations use **inheritance**. `InPort` and `OutPort` both extend `Port` and inherit its `name`. Here `abstract class Port` rules out direct instances. The only concrete port classes in this version are `InPort` and `OutPort`. An EOL query of `Port.all` includes instances of both subclasses.

Now we need to distinguish signal kinds. A free-form `String` would allow spellings such as `digital`, `DIGITL` or `on/off` with no shared vocabulary. An **enumeration** defines a finite set of named values. The example adds `PortType` with `DIGITAL` and `ANALOG`, and adds a `type` attribute to `Port`. Because `InPort` and `OutPort` inherit from `Port`, both receive that attribute.

{{EXAMPLE:m02-types}}

All three ports in this model are explicitly marked `DIGITAL`. Exercise 5 uses the same metamodel with both signal kinds. Notice that `attr PortType type;` has a lower bound of zero. If no value is set and no explicit default is declared, this EMF enum attribute takes the first literal, `DIGITAL`, as its default. Seeing that value in a query does not tell you whether the file supplied it. See [feature defaults](https://download.eclipse.org/modeling/emf/emf/javadoc/2.11/org/eclipse/emf/ecore/EStructuralFeature.html) and [type defaults](https://download.eclipse.org/modeling/emf/emf/javadoc/2.11/org/eclipse/emf/ecore/EClassifier.html).

An enum restricts the available values. It cannot decide which pairs are compatible. If the domain demands matching signal kinds, first check that both endpoints exist, then compare `source.type` with `target.type`. If “unknown” matters, represent it explicitly rather than treating an omitted type as reliable evidence of a digital signal.

There is a design choice here. The separate `InPort` and `OutPort` classes make connector ends type-specific. An alternative is one `Port` class with a `direction` enum. That would use fewer classes but move the source/target direction rule into validation. Neither design is universally correct; use the distinctions your tools need to enforce or navigate.

## Evolving the language {#s6}

A metamodel evolves as the questions change. Requiring a component with `[+]` rules out previously valid empty architectures. Adding the optional `type` feature to `Port` leaves more room for interpretation. Old models can still load, but accepting a default signal kind may be the wrong migration decision. Check the intended meaning before assigning a type to each old port.

Treat a change as three questions:

1. **Which statements become possible or impossible?** `ref InPort target;` rules out an output port as a valid target. An enum restricts values to its declared literals.
2. **What existing models must change?** Adding a feature can require values in old models. Renaming a feature can leave old Flexmi attributes unresolved or silently fuzzy-matched.
3. **Which rules still need validation?** Ecore describes structure and types; domain rules such as no self-loop and matching signal types require more work.

Open the metamodel diagram of the signal types example. Trace containment down from `Architecture` to ports, then trace references from `Connector` to both port classes. Module 3 uses this revision to write and inspect models. Keep each example with its own metamodel file even when several revisions reuse the same package URI.

## Exercises {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=5
**Attribute, containment or reference?** For each fact, choose `attr`, `val` or `ref`: (a) a component has a display name; (b) an architecture owns components; (c) a connector points to an output port already owned by a component.
:::

::: solution
(a) `attr String name;` stores a plain value. (b) `val Component[*] components;` gives the architecture ownership of its components. (c) `ref OutPort source;` points to an existing port without moving ownership to the connector.
:::

::: exercise #e2 level=1 kind=conceptual minutes=5
**Read the bounds.** What do `String[1]`, `Component[+]` and `Connector[*]` allow? If a loaded architecture has no components but a query runs, is the lower bound on `components` satisfied?
:::

::: solution
Exactly one string, one or more components, and zero or more connectors. An architecture with no components violates `Component[+]`. A successful query alone cannot establish compliance with that bound.
:::

::: exercise #e3 level=1 kind=conceptual minutes=6
**Draw the ownership tree.** In “Owning parts and linking ports”, who contains `OrGate`, its `open` port and the connector? Why should the connector’s `source` be a `ref`?
:::

::: solution
`Alarm` contains `OrGate`; `OrGate` contains `open`; `Alarm` also contains the connector. The connector refers to `open`, which already has a container. Making `source` a containment reference would misstate who owns that port.
:::

::: exercise #e4 level=1 kind=coding minutes=8
**Add a description.** Starting from “A first architecture language”, give `Component` an optional description of type `String`. Describe both components in Flexmi and print each name with its description. Which keyword goes before `String`?
:::

::: solution
Use `attr String description;` because a description is a text value. Omitting brackets gives it multiplicity 0..1. In this solution both components supply a description.

{{EXAMPLE:m02-e4-solution}}
:::

::: exercise #e5 level=2 kind=project minutes=11
**Type a thermostat.** Starting from “Abstract ports and signal types”, build a `Thermostat` architecture. Give `Sensor` an output `reading` of type `ANALOG`. Give `Controller` an input `raw` of type `ANALOG` and an output `command` of type `DIGITAL`. Connect `reading` to `raw`. Run a query that prints each port and its type.
:::

::: solution
Both ends of the connector are analog. The output `command` is digital and has no outgoing connector here. The port query still lists it, since it starts from all ports. Both reference paths start with `Thermostat`.

{{EXAMPLE:m02-e5-solution}}
:::

::: exercise #e6 level=2 kind=coding minutes=10
**Navigate from a port to its owner.** Starting from “Navigate an opposite reference”, give `Component.ports` an opposite called `Port.component`. Print `component.name` and `name` for each port. Does the Flexmi model need an extra `component` attribute?
:::

::: solution
Pair `val Port[*]#component ports;` with `ref Component#ports component;`. The Flexmi nesting already states ownership, so no extra model attribute is needed:

{{EXAMPLE:m02-e6-solution}}
:::

## Self-check quiz {#quiz}

```quiz
? What does `attr String name;` declare when no multiplicity appears?
- [ ] Exactly one name
- [x] Zero or one name
- [ ] Any number of names
- [ ] A reference to another model element
> Omitted brackets give a lower bound of zero and an upper bound of one.

? Which declaration expresses that an architecture owns its components?
- [ ] `attr Component[*] components;`
- [ ] `ref Component[*] components;`
- [x] `val Component[*] components;`
- [ ] `enum Component components;`
> `val` is a containment reference.

? Why is `Connector.source` an ordinary `ref`?
- [ ] It stores a string rather than a model element.
- [x] The source port is already contained by a component.
- [ ] Ordinary references are always required.
- [ ] A connector cannot have attributes.
> The connector points at a port without becoming its container.

? In `val Component[*]#architecture components;`, what does `#architecture` identify?
- [ ] The package URI
- [ ] A component subclass
- [x] The opposite reference on `Component`
- [ ] The Flexmi root element
> It pairs `components` with `Component.architecture`.

? Can a model instantiate an `abstract class Port` directly?
- [ ] Yes, because all classes are instantiable.
- [x] No; instantiate a concrete subclass such as `InPort`.
- [ ] Only if the port has a name.
- [ ] Only in a diagram.
> Abstract classes supply shared features but cannot have direct instances.

? What does an enum help express?
- [ ] Unlimited free-form signal names
- [x] A fixed set of named signal types
- [ ] Ownership of a component
- [ ] A bidirectional reference
> `PortType` offers the declared literals `DIGITAL` and `ANALOG`.

? A query runs on an architecture with zero components, while the metamodel says `Component[+]`. What can you conclude?
- [ ] The bound means zero or more.
- [ ] Ecore changed the bound automatically.
- [x] The query ran, but that architecture violates the declared lower bound.
- [ ] The model must contain a hidden component.
> Executing a query is not the same as checking every declared constraint.
```

## Further reading {#reading}

- The [Emfatic documentation](https://eclipse.dev/emfatic/): syntax for classes, multiplicity, inheritance, enums and opposite references.
- The [Flexmi documentation](https://eclipse.dev/epsilon/doc/flexmi/): how models use containment and resolve references by name.
- Dimitris Kolovos, [*Metamodelling with ChatGPT*](https://www-users.york.ac.uk/dimitris.kolovos/blog/metamodelling-with-chatgpt/) (2022): the stepwise component-language example that inspired this series.
- The [Epsilon Playground guide](https://eclipse.dev/epsilon/doc/articles/playground/): using the browser editor and diagrams.
