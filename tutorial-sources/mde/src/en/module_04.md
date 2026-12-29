## Navigate a model {#s1}

The first three modules introduced a modelling language and used it to describe an alarm. How many ports belong to each component? EOL, the **Epsilon Object Language**, lets you ask that question directly of the loaded model. EVL, EGL, EGX and ETL use EOL expressions too, so you can reuse the same navigation when validating and transforming models.

`Component.all` retrieves instances of `Component` and its subtypes from the model. For each component `c`, `c.name` reads an attribute and `c.ports` follows a containment reference. The dot accesses a property or calls an operation. Here `c.ports.size()` counts the ports owned by `c`.

{{EXAMPLE:m04-nav}}

The query uses features from the metamodel. Try it on the thermostat from Module 3, Exercise 4. The sensor, filter and display have one, two and one port respectively. On the alarm, `Port.all` includes five `InPort` and two `OutPort` instances. Because `Port` is abstract, `Port.getAllOfType()` finds no direct instances. See the [EOL type operations](https://eclipse.dev/epsilon/doc/eol/).

To find the source component of a connector, follow `connector.source` to the output port, then use EMF's `eContainer()` to reach its owner. For the first wire, `connector.source.eContainer().name` gives `OrGate`. Reading the owner's name assumes the port has a container.

::: keyidea
A query describes a path through model types and features. You can reuse it on another model that supports the same path and satisfies the query’s assumptions.
:::

## Filter and project collections {#s2}

`Component.all` is a collection. The first-order operation `select(c | condition)` binds `c` to each component in turn and keeps those for which the condition is true. In `collect(c | expression)`, the expression after the bar supplies a result for each item. The next query selects components that have at least one output port, then prints their names in alphabetical order.

{{EXAMPLE:m04-filter}}

Read it inside out. `c.ports` gets a component's ports. `exists(p | p.isTypeOf(OutPort))` asks whether any port has exactly the type `OutPort`. Use `p.isKindOf(OutPort)` to include possible subtypes. The example has no such subtypes. `Siren` has only an input, so `select` drops it. `sortBy(c | c.name)` returns a sorted copy and leaves the source model unchanged.

The loop still receives components after filtering. Try replacing its collection with `producing.collect(c | c.name).sortBy(n | n)`. The loop variable now holds a string, so change the body to `c.println();`. The output stays the same, but you can no longer navigate from that string to the component's ports.

## Quantify and sort {#s3}

`forAll` is true when every element meets a condition. `exists` is true when at least one does. The next example asks whether every connector joins ports with equal signal types and whether any input lacks an incoming connector. The first question assumes both endpoints have resolved. Check for missing references before reading `c.source.type` or `c.target.type` on an unfamiliar model.

{{EXAMPLE:m04-quantify}}

Both answers are true. Each connector joins two digital ports. For the second question, let `p` be `door`. No connector has `c.target = p`, so the inner `exists` is false. The `not` makes `door` a match for the outer `exists`. Inspecting the model reveals two more such inputs, `window` and `armed`. Module 5 records that all three are supplied externally.

Try removing both connectors. The first answer stays true because there is no counterexample. On an empty collection `forAll` is true and `exists` is false. The second answer stays true too, since there are still five inputs and now none has an incoming connector.

`sortBy` sorts by the expression after the bar. In `Port.all.sortBy(p | p.name)` two ports have the key `open` and another two have `sound`. To break ties in this alarm, include the owning component's name in the key. To guarantee distinct labels, require unique component names, unique port names within each component and a separator that cannot occur in either name.

## Define operations {#s4}

When several queries repeat the same calculation, name it as an operation. In EOL, `operation Component inputCount() : Integer` applies to a `Component`. Inside it, `self` is the component that received the call. The example counts input ports and prints a line for each component in name order.

{{EXAMPLE:m04-operations}}

Put the main statements before the operation definitions. In this Epsilon 2.8.0 runner, loose statements after the first operation are skipped. The call `c.inputCount()` works even though its definition comes later. To reuse this operation in another EOL, EVL or EGL program, include the definition there or import an EOL module containing it in a project that supports imports.

An operation does not have to belong to a metamodel class. EOL can define an operation with no context, called like a function, or one on a built-in type such as `String`. Use a context when the question naturally belongs to an element, such as “how many inputs does this component have?” The [EOL documentation](https://eclipse.dev/epsilon/doc/eol/) describes operation dispatch and the collection operations used here.

## Change a model {#s5}

EOL can update a loaded model. Here `selectOne` finds a component named `Siren`. The example assumes exactly one match and that `Bell` is available. On other models, check those assumptions before assigning a new name. `selectOne` can return any match, or an undefined result if there is none.

{{EXAMPLE:m04-mutate}}

The assignment changes the component **in memory**. The connector still points to the same port, whose owner is now named `Bell`. The local runner does not write back to Flexmi. A fresh run from unchanged model text loads `Siren` again. To keep source edits made in the Playground, download the edited example.

If you rename the component in the Flexmi **source text**, also change `Alarm.Siren.sound` to `Alarm.Bell.sound`. Otherwise the path will no longer identify that port when the model is loaded again.

## Choose a useful query {#s6}

A good query makes its assumptions visible. To find components without outputs, inspect their ports. To decide whether an input **should** have an incoming wire, you also need to know where the signal comes from and how the model represents external connections.

Before writing an EOL expression, identify the starting type, the path through the metamodel, and the shape of the answer. Use `select` for a subset, `collect` for reported values, `exists` or `forAll` for a Boolean, and `sortBy` when display order matters. If a repeated expression has a meaningful domain name, make it an operation. These choices will make the next modules' validation and generation rules easier to read.

## Exercises {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=5
**Choose an operation.** Choose `select`, `collect`, `exists` or `forAll` for each task. (a) List all component names. (b) Find components with outputs. (c) Determine whether any connector lacks a target. (d) Determine whether every component has a name.
:::

::: solution
(a) `collect`, because it maps components to names. (b) `select`, because it retains a subset of components. (c) `exists`, because one missing target is enough. (d) `forAll`, because the condition must hold for every component. You may combine these operations with navigation and sorting.
:::

::: exercise #e2 level=1 kind=conceptual minutes=5
**Read a query.** Explain what `Component.all.select(c | c.ports.exists(p | p.isTypeOf(OutPort)))` returns for the alarm, and why `Siren` is absent.
:::

::: solution
The query retains each `Component` with at least one port of exactly the type `OutPort`. Both `OrGate` and `AndGate` qualify. `Siren` has only an `InPort`, so its inner `exists` is false and `select` excludes it.
:::

::: exercise #e3 level=1 kind=conceptual minutes=5
**Observation or rule?** The quantifier example finds unconnected inputs. Does that prove the alarm is invalid? What extra fact would a validation rule need?
:::

::: solution
No. The design assumes `door`, `window` and `armed` are supplied externally. A rule needs to know which inputs require internal connections. Module 5 adds that distinction to the model.
:::

::: exercise #e4 level=1 kind=coding minutes=9
**Find components without outputs.** Start at `Component.all`, use `select` and `exists`, then print the retained names. Would a component with no ports qualify?
:::

::: solution
Negate `exists`. Only `Siren` qualifies in the alarm. A component with no ports would also qualify because `exists` is false on an empty collection.

{{EXAMPLE:m04-e4-solution}}
:::

::: exercise #e5 level=2 kind=coding minutes=10
**Count outgoing connections.** For each component in alphabetical order, count connectors whose source port is contained by that component. A component with no outgoing connector should print zero.
:::

::: solution
Filter `Connector.all` by the source port's container and take the size. Each gate drives one connector. `Siren` drives none. Two wires from the same port would count twice.

{{EXAMPLE:m04-e5-solution}}
:::

::: exercise #e6 level=2 kind=coding minutes=11
**Label ports.** Define a `Port` operation returning `ComponentName.PortName`, then print each label in port-name order. How do your labels distinguish the two `open` ports?
:::

::: solution
The operation combines `self.eContainer().name` and `self.name` to give `OrGate.open` and `AndGate.open`. The loop sorts by the port name alone, so it does not specify which of those labels should come first.

{{EXAMPLE:m04-e6-solution}}
:::

## Self-check quiz {#quiz}

```quiz
? What does `Component.all` return?
- [ ] The `Component` class declaration in Emfatic
- [x] All loaded model elements of type `Component`
- [ ] Only the first component
- [ ] A list of component names
> `Type.all` includes instances of the type and its subtypes in the model.

? Which operation keeps the components that satisfy a condition?
- [x] `select`
- [ ] `collect`
- [ ] `println`
- [ ] `sortBy`
> `select` filters a collection while retaining its elements.

? Which operation produces one reported value for each input element?
- [ ] `exists`
- [x] `collect`
- [ ] `forAll`
- [ ] `selectOne`
> `collect` maps each element to the expression's result.

? What is true when `Connector.all.forAll(c | c.source.type = c.target.type)` returns true?
- [ ] At least one connector must exist.
- [x] Every connector examined has matching signal types at its endpoints.
- [ ] Every input is connected.
- [ ] The metamodel is valid.
> `forAll` also succeeds on an empty collection, where no item violates the condition.

? In a contextual EOL operation, what does `self` mean?
- [ ] The first loaded model
- [ ] The operation's return type
- [x] The object on which the operation was called
- [ ] Every instance of the context type
> `self` is the current receiver, such as one `Component`.

? What happens to the Flexmi file when the mutation example renames `Siren` in this tutorial runner?
- [ ] The file is rewritten with `Bell`.
- [x] The loaded model changes for the run. The source file stays unchanged.
- [ ] Every connector is deleted.
- [ ] The metamodel is updated.
> The runner does not persist its Flexmi resource.

? Why might a report use `sortBy(c | c.name)`?
- [ ] It changes the metamodel order permanently.
- [ ] It makes all names unique.
- [x] It gives the reported collection a predictable name order.
- [ ] It validates every component.
> Sorting changes the result collection's order, not the source model.
```

## Further reading {#reading}

- The [EOL reference](https://eclipse.dev/epsilon/doc/eol/) documents navigation, operations, collections and model changes.
- The [Epsilon Playground guide](https://eclipse.dev/epsilon/doc/articles/playground/) explains how to edit and rerun the examples.
