## Why validation needs rules {#s1}

The alarm metamodel declares `source` as an `OutPort` reference and `target` as an `InPort` reference. Each has multiplicity `0..1` here. The declarations allow a missing endpoint and say nothing about whether the ports belong to different components or carry compatible signals. Module 4 showed how to query a model. Now we can turn design decisions into **well-formedness rules** with EVL, the Epsilon Validation Language.

In `context Connector`, `self` denotes the connector under review. EVL uses EOL expressions for the optional `guard`, the `check` and the failure `message`. When an applicable check is false, a **constraint** reports an error and a **critique** reports an advisory warning. Compare the local runner's text under each example with the notes on the validated model diagram in the Playground. These EVL programs print nothing to the Playground console.

## Constraints and critiques {#s2}

One wire in this alarm runs from `AndGate.sound` back to `AndGate.armed`. The `NoSelfLoop` constraint compares the components that own the two ports. For each input, the `Connected` critique asks whether any connector targets it.

{{EXAMPLE:m05-basic}}

The self-loop produces one error. Why are there three warnings? `OrGate.door` and `OrGate.window` are external inputs that need no internal wire. `Siren.sound` should have received the second wire and is genuinely disconnected. Although `AndGate.armed` is external too, it receives the misdirected wire, so the unguarded `Connected` check succeeds for it. This check asks only whether a wire arrives.

Write messages that help someone locate the fault. For example, `self.source.eContainer().name` identifies the source component. In a larger model, include both port names too, so a reviewer can distinguish multiple wires on the same component.

## Guards and messages {#s3}

In this module `InPort` has a new Boolean attribute, `external`. The alarm explicitly marks `door`, `window` and `armed` as external. For `AndGate.open` and `Siren.sound` the flag defaults to false. The **guard** `guard: not self.external` makes the critique apply only to these internal inputs.

{{EXAMPLE:m05-guards}}

Two things changed. The second wire now reaches `Siren.sound`, and the critique has a guard. To separate their effects, keep the original wiring and add only the guard. The two warnings about external inputs disappear, but the self-loop error and the warning about `Siren.sound` remain. Rewiring alone would leave warnings for all three external inputs.

A guard decides **when to check**. The `check` decides **what must hold**. A false guard skips the check for that element. A guard that excludes too many elements can hide a fault. The [EVL reference](https://eclipse.dev/epsilon/doc/evl/) explains guards on individual rules and entire contexts.

The next model sets `Siren.sound` to analog while the output feeding it is digital. The connector still points from an output to an input, as the metamodel specifies. A separate rule rejects the mismatch in signal types.

{{EXAMPLE:m05-types}}

`CompatibleTypes` compares the values the model supplies. In this metamodel `DIGITAL` is the first enumeration literal and the default. Removing the `type` attribute from the analog input makes this comparison pass in the local runner, but would lose evidence of the intended signal. Correct the value explicitly after checking the design.

## Dependencies and fixes {#s4}

Sometimes one rule is meaningful only after another passes. In this draft, one component is named `AB` and the other has `name=""`. The `LongEnough` guard calls `self.satisfies("HasName")`. EVL checks the `@lazy` prerequisite on demand and can reuse its result for the same element during validation.

{{EXAMPLE:m05-dependencies}}

`AB` passes `HasName` but fails the minimum length of three. The empty string fails `HasName`, so `LongEnough` is skipped for that component. The empty string has length zero, but a second complaint about length would obscure the missing name. Three spaces would pass both rules. A policy against whitespace-only names needs an additional check. See the [EVL dependency rules](https://eclipse.dev/epsilon/doc/evl/) for `satisfiesAll` and `satisfiesOne`.

An EVL **fix** has a title and an EOL `do` block. The next critique spots a lowercase `siren` and offers a rename. The local runner reports the critique without applying the fix. In Eclipse a user can select a proposed fix. The Playground displays the finding on the validated model diagram, without the interactive Eclipse repair step.

{{EXAMPLE:m05-fix}}

The pattern `[A-Z].*` checks for an initial ASCII capital in these single-line names. The fix assigns the constant `Siren` to any component for which it is chosen. It suits this one-element draft. In a larger model it could erase a different name or create a duplicate. Restrict the fix to the intended case and validate again after applying it.

## Run and inspect EVL {#s5}

For each example, first inspect the Flexmi model and predict which elements should fail. Compare the local runner's `Error [RuleName]` and `Warning [RuleName]` entries with the diagram notes in the Playground. Distinguish an EVL finding from a failure to load or execute the program. In the local runner, a completed run can report violations.

Resolve any model-loading warnings first. The wiring examples assume the endpoints exist and their ports have owners. In a broader rule set, first require `self.source.isDefined() and self.target.isDefined()` on each connector. Make checks that navigate those endpoints depend on that rule so that a missing port is reported in its own right.

## Design a validation set {#s6}

Decide what should prevent generation. For this alarm, a project might require distinct components at connector ends, matching signal types and an incoming connection for every internal input. If the last condition is mandatory, promote the guarded critique to a constraint. To require **exactly one** incoming connector, replace `exists` with `one` and update the message to cover both missing and multiple connections. Forbidding internal wires to external inputs takes a separate rule.

Test models that should pass and ones that should fail. Include external inputs, empty names and duplicate incoming wires. Before using the generators in Module 6, check that the validation rules match the metamodel you use. In particular, the original alarm metamodel has no `external` flag.

## Exercises {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=3
**Choose a severity.** A connector loops back to its own component. A separate input has no incoming wire and is explicitly marked as external. For each case, should you report an error, issue a warning or skip the check? Explain.
:::

::: solution
Under this alarm's wiring policy, report the loop as a constraint error. Skip the incoming-wire check for a known external input. If external status were unknown, a critique could flag the case for review.
:::

::: exercise #e2 level=1 kind=conceptual minutes=2
**Guard or check?** In `guard: not self.external` and `check: Connector.all.exists(c | c.target = self)`, which expression decides applicability, and which decides success?
:::

::: solution
The guard decides whether to evaluate the rule for this input. If the guard passes, the check decides whether the input satisfies the rule.
:::

::: exercise #e3 level=1 kind=conceptual minutes=3
**Dependency.** Why should the length rule depend on `HasName`? What two findings does the dependency example report?
:::

::: solution
`AB` passes the prerequisite and fails the three-character minimum. The other component has an empty name and fails `HasName`. The dependency avoids giving it a second, less useful length error.
:::

::: exercise #e4 level=1 kind=coding minutes=4
**Ignore external inputs.** Add a guard to `Connected` in the bad-wiring example. Then redirect the second connector to `Alarm.Siren.sound`. What does EVL report after each change?
:::

::: solution
With the guard alone, `NoSelfLoop` still fails and `Connected` still warns about `Siren.sound`. After the wiring change, both internal inputs are connected and neither connector loops back. There are no findings.

{{EXAMPLE:m05-e4-solution}}
:::

::: exercise #e5 level=2 kind=coding minutes=4
**Repair a signal type.** In the mismatch example, change `Siren.sound` to `DIGITAL` and rerun `CompatibleTypes`.
:::

::: solution
Both ends of each connector now have the same signal type, so the constraint passes.

{{EXAMPLE:m05-e5-solution}}
:::

::: exercise #e6 level=2 kind=coding minutes=4
**Inspect a fix.** In the naming example, predict the name after selecting the fix in an Eclipse workflow. Then edit the Flexmi model to that name and rerun the rule. Does merely declaring the fix repair the original model?
:::

::: solution
The fix's `do` block assigns `Siren`. Declaring a fix leaves the original name unchanged. The example below uses the edited Flexmi text, so this check passes.

{{EXAMPLE:m05-e6-solution}}
:::

## Self-check quiz {#quiz}

```quiz
? What does `context Connector` select?
- [x] Connector instances to which its rules apply
- [ ] The Flexmi file name
- [ ] Only connectors with errors
- [ ] The target metamodel
> A context specifies the model-element type evaluated by its rules.

? A failed EVL constraint is reported as what?
- [x] An error
- [ ] A warning only
- [ ] A new model element
- [ ] A generated file
> The local runner reports a failed constraint as an error and a failed critique as a warning.

? What is a critique for?
- [ ] Replacing all constraints
- [x] Reporting a non-critical issue as a warning
- [ ] Converting XML to YAML
- [ ] Executing a fix automatically
> Critiques are advisory validation rules.

? What does a guard do?
- [ ] Change the metamodel
- [x] Limit the elements on which a rule is evaluated
- [ ] Print every EOL variable
- [ ] Save a Flexmi resource
> Guards define applicability before a check runs.

? Why use `self.satisfies("HasName")` before a name-length check?
- [ ] To rename the component
- [x] To test a prerequisite and avoid a meaningless length check
- [ ] To generate a file
- [ ] To turn a critique into a constraint
> Dependencies make later checks conditional on earlier results.

? Does declaring an EVL `fix` automatically change the model during the local build?
- [ ] Yes, on every run.
- [x] No. The runner reports findings without applying fixes.
- [ ] Yes, but only for critiques.
- [ ] It deletes the model.
> A fix is an offered action in an interactive workflow, not part of ordinary checking.

? Where are EVL findings shown in the Playground for these examples?
- [ ] Only in the program source
- [x] As notes on the validated model diagram
- [ ] In the Git commit message
- [ ] Only in the generated zip
> The local runner prints a report. The Playground displays diagram notes.
```

## Further reading {#reading}

- The [EVL reference](https://eclipse.dev/epsilon/doc/evl/) covers contexts, guards, dependencies, critiques and fixes.
- The [EOL reference](https://eclipse.dev/epsilon/doc/eol/) explains the expressions used inside EVL rules.
