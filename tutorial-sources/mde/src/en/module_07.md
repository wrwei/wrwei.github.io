## Two metamodels and one mapping {#s1}

Module 6 generated DOT text for the alarm. Suppose the next tool needs to navigate a graph, following edges to node objects. A **model-to-model transformation** can create those objects directly. The source model uses `components.emf`. The target uses `graph.emf`. These metamodels define the two languages. The transformation reads instances of one and creates instances of the other.

In the basic mapping, each `Architecture` becomes a `Graph`, each `Component` becomes a `Node` and each `Connector` becomes an `Edge`. A component-level reachability query needs the direction of each connection but can omit the port names. **ETL**, the Epsilon Transformation Language, expresses the mapping in rules whose bodies use EOL.

## Write ETL rules {#s2}

Each rule names a source element after `transform` and a target element after `to`. For an applicable rule, ETL creates its target before filling in the details in the body. `Architecture2Graph` populates the graph, `Component2Node` copies a component name and `Connector2Edge` links two existing or newly resolved nodes.

{{EXAMPLE:m07-basic}}

The runner registers the models as `Source` and `Target`. Those names qualify the types in `Source!Component` and `Target!Node`. Under the program, inspect `graph.emf`. In `Graph`, `val` declares containment of nodes and edges. In `Edge`, `ref` declares references to the nodes, which remain owned by the graph.

In `g.nodes ::= a.components`, ETL resolves the components to their target nodes and assigns those nodes to the graph. Trace the first wire. Its source port belongs to `OrGate` and its target port to `AndGate`. In `e.source ::= c.source.eContainer()`, the right side finds the source component. The special assignment then resolves its node. The second wire starts at the same `AndGate` node that the first wire ends at.

The captured tree has one `Alarm` graph, three nodes and two edges. Indentation shows containment. The arrows on each edge line show references using node names as labels. The local runner prints this view of the in-memory model without saving it to XMI.

## Resolve transformed counterparts {#s3}

ETL keeps a **transformation trace** recording which rules produced which targets for a given source element. Resolving a counterpart can reuse a recorded result or trigger an applicable rule. These operations use the source object and the rule. Two components with the same name could still have distinct target nodes, even if the printed labels were indistinguishable.

{{EXAMPLE:m07-equivalent}}

The two programs produce the same graph because each component or connector has exactly one counterpart here. Compare `g.nodes ::= a.components` with the explicit loop that calls `c.equivalent()` on each component. The [ETL resolution rules](https://eclipse.dev/epsilon/doc/etl/#source-elements-resolution) explain why these forms can differ in other mappings.

For **one** source object, `equivalents()` returns the applicable results and `equivalent()` picks the first, or yields an undefined result if there is none. On a **collection**, `equivalent()` flattens the results for all its members. The special assignment `::=` uses `equivalent()` on the whole right-hand side. Consequently a collection assignment can include several counterparts per source object.

## Guards and lazy rules {#s4}

A **guard** restricts which source elements a rule transforms. In the next model, only `Siren.sound` has changed to analog. The `Connector2Edge` guard requires the same signal type at both endpoints. All three components still become nodes. Only the edge from `OrGate` to `AndGate` remains.

{{EXAMPLE:m07-guard}}

`g.edges ::= a.connectors` gathers only the edges that were produced. If you adapt the earlier explicit loop, check that the result of `wire.equivalent()` is defined before calling `g.edges.add(...)`. Otherwise the rejected wire would cause an attempt to add a null element.

The omission changes reachability. There is no longer a path from `OrGate` to `Siren`. If the downstream task requires complete wiring, reject incompatible inputs with EVL before transforming. If the intention is to show only compatible connections, report which ones were dropped. The guard itself gives no diagnostic.

A **lazy rule** runs on demand. This example creates one node per port and defines no edge rule. The call `p.equivalent("Port2Node")` names the rule to use. The two annotations do separate jobs. `@lazy` delays work until requested. `@greedy` allows `Port2Node` to match subtypes of its declared source type `Port`.

{{EXAMPLE:m07-lazy}}

The loop asks for all five inputs and two outputs. Try removing the loop. With no requests, the graph has no nodes. Instead, if you keep the loop and remove `@greedy`, the rule matches neither `InPort` nor `OutPort`. The declared `Port` is abstract. In Epsilon 2.8.0 the subsequent `add` fails because it receives no node. See [ETL rule scheduling](https://eclipse.dev/epsilon/doc/etl/#rule-execution-scheduling).

The loop uses `Port.all`, which works here because the source has just one architecture. For several architectures, iterate over the components and ports owned by the current architecture so that graphs do not compete for the same contained nodes.

## Primary rules and trace {#s5}

Now each component has two counterparts. `Component2Node` makes an ordinary node and `Component2Audit` makes an audit node. Marking the former `@primary` puts its result first, so `c.equivalent()` selects the ordinary node even if you move the audit rule above it.

{{EXAMPLE:m07-primary}}

The graph contains three ordinary nodes. The three audit nodes are roots at the same indentation level as the graph. There are no edges in this variant. **Primary controls result order.** Both rules still run. A named call such as `c.equivalent("Component2Audit")` restricts the lookup to that rule.

Try replacing the entire loop with `g.nodes ::= a.components;`. In Epsilon 2.8.0 all six nodes now belong to the graph. Resolving a collection gathers both results for each component. The original loop requested only the first result for each. If audit nodes should never exist, remove their rule.

## Check the target model {#s6}

A successful run can still lose information. Three nodes and two edges are necessary for the basic alarm mapping, but reversing one arrow would leave those counts unchanged. Check that the source and target of each edge correspond to the owners of the original connector's output and input, respectively. Confirm that both endpoints belong to the same graph as the edge.

The mapping assumes resolved connector references and ports owned by components. Validate these conditions in the source first. Then check the target for unexpected roots, missing references and any information the next task needs. If labels can repeat, compare the actual references using the model and trace. The printed names alone cannot show object identity. Module 10 applies the same reasoning to a relational model.

## Exercises {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=5
**Map the types.** List the source type that becomes each of `Graph`, `Node` and `Edge`. Which source information does the basic target omit?
:::

::: solution
`Architecture` becomes `Graph`, `Component` becomes `Node` and `Connector` becomes `Edge`. The graph retains the architecture name, component names and directed component connections. It omits the ports, their names and their signal types.
:::

::: exercise #e2 level=1 kind=conceptual minutes=5
**Read `::=`.** Why is `g.nodes ::= a.components` meaningful while assigning `a.components` directly to target `Node` containment would be wrong?
:::

::: solution
The right-hand side contains source `Component` elements. ETL's `::=` resolves their transformed `Node` counterparts and assigns those to `g.nodes`. Direct assignment would mix elements from incompatible metamodels.
:::

::: exercise #e3 level=1 kind=conceptual minutes=5
**Interpret primary.** In the primary example, why are audit nodes printed even though the graph's `nodes` contain only ordinary nodes?
:::

::: solution
`Component2Audit` is non-lazy, so it still runs for every component. With `@primary`, `equivalent()` returns the ordinary node for each component. Only those nodes are added to the graph. The audit nodes remain separate roots.
:::

::: exercise #e4 level=2 kind=coding minutes=10
**Label the edges.** The target `Edge` already declares `label`. In `Connector2Edge`, set this attribute to `<source port> to <target port>` using the port names. Check both labels and both endpoint mappings.
:::

::: solution
Use `c.source.name` and `c.target.name` for the label, then use the owners for the endpoint nodes. The labels are `open to open` and `sound to sound`. The repeated port names refer to distinct ports on different components.

{{EXAMPLE:m07-e4-solution}}
:::

::: exercise #e5 level=2 kind=coding minutes=10
**Test a guarded model.** Run the guarded transformation on the correctly typed alarm. How many edges should the result contain, and why?
:::

::: solution
Both connectors pass the signal-type guard, so the two edges restore the directed path from `OrGate` through `AndGate` to `Siren`.

{{EXAMPLE:m07-e5-solution}}
:::

::: exercise #e6 level=2 kind=coding minutes=10
**Request only output ports.** Adapt the lazy example so the graph receives nodes only for `OutPort` instances. Use full `Component.Port` labels. Do you still need `@greedy`?
:::

::: solution
The solution iterates over `OutPort.all` and declares `Source!OutPort` as the rule's source type. Both outputs have that exact type, so this version needs no `@greedy`. If you changed only the loop and kept `Source!Port`, you would still need `@greedy`.

{{EXAMPLE:m07-e6-solution}}
:::

## Self-check quiz {#quiz}

```quiz
? What does the basic ETL example create?
- [ ] Only formatted text
- [x] A target model with a graph, nodes and edges
- [ ] A new Git branch
- [ ] Only warnings
> The tree is the runner's printed view of the target model.

? What does `Source!Component` identify?
- [x] The `Component` type in the source model
- [ ] A Java class generated by EGL
- [ ] A target graph node
- [ ] A Flexmi filename
> Model-qualified types distinguish source and target languages.

? What does ETL's `::=` do here?
- [ ] Assign the source element directly to the target.
- [x] Assign transformed counterpart elements.
- [ ] Delete the source model.
- [ ] Sort target nodes.
> Special assignment resolves equivalents through the transformation trace.

? What does a guard on `Connector2Edge` control?
- [ ] Whether the source metamodel parses
- [x] Which connectors this rule transforms
- [ ] The names of all nodes
- [ ] Whether every rule is lazy
> A false guard skips the rule for that source element.

? Why does the lazy `Port2Node` rule use `@greedy`?
- [ ] To create extra copies of each node
- [ ] To write files faster
- [x] To let a rule declared for `Port` match `InPort` and `OutPort` instances
- [ ] To suppress the architecture rule
> Without it, exact-type matching would miss the concrete subclasses.

? What does `@primary` guarantee in the example?
- [ ] No other rule transforms a component.
- [x] The ordinary node is first when a single equivalent is selected.
- [ ] Audit nodes are deleted.
- [ ] Every edge is compatible.
> `@primary` puts a rule's results first. Other applicable rules can still create targets.

? What should be checked after a transformation?
- [ ] Only that the program had no parse error.
- [x] That the target has the intended nodes, edges and preserved information.
- [ ] Only the source filename.
- [ ] Whether the HTML renderer ran.
> A successful run can still omit or mis-map data.
```

## Further reading {#reading}

- The [ETL reference](https://eclipse.dev/epsilon/doc/etl/) documents rules, guards, traces, lazy and primary behaviour.
- The [EOL reference](https://eclipse.dev/epsilon/doc/eol/) explains expressions used inside rule bodies.
