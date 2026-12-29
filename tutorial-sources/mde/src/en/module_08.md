## LLMs as drafting assistants {#s1}

A language model can suggest a metamodel, an example model or an Epsilon program. Treat its answer as a **draft**. A program can run perfectly and answer the wrong question. For the alarm in this module, start with a requirement you can check independently. Every connector must run from an output port to an input port. Can the proposed metamodel admit a counterexample?

This approach is adapted from Dimitris Kolovos’s [*Metamodelling with ChatGPT*, Episode 2](https://www-users.york.ac.uk/~dk135/blog/metamodelling-with-chatgpt/episode-2/). In that experiment, supplying an Emfatic example helped with syntax, but the assistant still confused two kinds of reference. Later, feedback helped remove an unwanted row from a generated EGL template. The examples below use **illustrative drafts written for this tutorial**. They make no calls to an LLM service.

## Review a metamodel draft {#s2}

The draft widens both `Connector.source` and `Connector.target` to the abstract class `Port`. Open `components.emf` and `alarm.flexmi` under **More files**. In the first connector, `AndGate.open` is an `InPort` and `OrGate.open` is an `OutPort`. Both classes extend `Port`, so the draft admits this reversed connection. The EOL query prints the component and port names. You need the declarations in the model to see why the first line is wrong.

{{EXAMPLE:m08-draft}}

Ask for one valid model and one counterexample. For each class, check ownership, multiplicity and reference types. In [Emfatic](https://eclipse.dev/emfatic/), `val` declares containment. A component owns its ports, and a connector uses `ref` to point to those same objects. Changing an endpoint to containment would give it an ownership role. It would not automatically copy the port.

## Check a model draft {#s3}

The EVL constraint `OutputToInput` checks every loaded connector. Trace the first connector against its two tests. Its source fails `isTypeOf(OutPort)`, and its target fails `isTypeOf(InPort)`. One connector violates one constraint, so the report has one finding. The page shows a local run. In the Playground, the EVL console stays empty and findings appear as notes on the validated model diagram.

{{EXAMPLE:m08-check}}

To isolate the wiring mistake, first swap the two references on the first connector in a copy of `alarm.flexmi`. Keep the broad metamodel and rerun the same constraint. It now passes. The next example also strengthens the metamodel, restricting the source to `OutPort` and the target to `InPort`. Its first connector runs from `OrGate.open` to `AndGate.open`.

{{EXAMPLE:m08-correct}}

Two limits matter here. With no explicit multiplicity, each endpoint reference has bounds `0..1`. A type restriction alone therefore allows an absent endpoint. Also, [EOL’s `isTypeOf`](https://eclipse.dev/epsilon/doc/eol/) tests the exact type. If a later design permits specialised port subclasses, consider `isKindOf` and test an instance of the subclass.

As a boundary test, remove both connectors from a copy. The direction constraint still passes because it has nothing to check. To check completeness, use Module 5’s distinction between external and internal inputs. This smaller metamodel lacks the `external` attribute, so you must first represent that distinction.

## Validate generated claims {#s4}

Suppose an assistant reports three connectors. Trace the references in the corrected model before looking at the EVL output. One connector links the two gates. The other connects the second gate to the siren. The following constraint tests the assistant’s claim about this particular alarm.

{{EXAMPLE:m08-claims}}

A failed check tells you where the model and the statement disagree. Return to the requirement before deciding which to change. A count of two is a useful regression check for this example. Imposing it on every possible architecture would rule out legitimate designs with additional components and connections.

## Generate prompts from models {#s5}

EGX invokes an EGL template for each component. The three distinct names produce three review files. Look at `Siren-review.txt`. The prompt lists one input and leaves the output list empty, just as the model specifies. This is a model-to-text transformation. The generated prompts are available for review before anyone decides whether to use them.

{{EXAMPLE:m08-prompt}}

The prompt asks for a check of missing inputs and type mismatches, but lists only names grouped by direction. It omits signal types, connector endpoints and any distinction between internal and external inputs. A reviewer needs the model or further evidence to answer. Exercise 6 supplies the types. It still leaves the wiring to be checked separately.

The [Playground guide](https://eclipse.dev/epsilon/doc/articles/playground/) explains that programs run on a remote service. Use the public examples there. For private inputs, use the local setup in Module 9. Generating a prompt and submitting it to a language model are separate steps.

## Use an evidence loop {#s6}

Write down the requirement and an expected result before asking for a draft. Review generated programs before running them on disposable copies of normal, boundary and invalid models. Record the inputs, tool version and actual findings. After a correction, rerun the cases that passed as well as the one that failed.

Match each tool to the question. Emfatic syntax checking concerns the metamodel. Flexmi loads the model, so inspect any warnings and confirm that references resolved. EVL checks the rules you supplied. ETL constructs a target model whose contents need their own checks. With EGL and EGX, inspect the generated text and file names. Save any later LLM response separately until you have checked it against the same evidence.

## Exercises {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=5
**Find the gap.** Why can the query run even though the first connector is reversed?
:::

::: solution
Both references accept `Port` and its subtypes. Both endpoints resolve, so the query can read their names. It never tests which endpoint is an output.
:::

::: exercise #e2 level=1 kind=conceptual minutes=5
**Separate evidence.** What does a successful Emfatic parse establish? What does the EVL direction constraint establish?
:::

::: solution
Parsing establishes that the metamodel syntax can be processed. EVL checks direction on each connector in the loaded model. A model with no connectors shows why neither test establishes completeness.
:::

::: exercise #e3 level=1 kind=conceptual minutes=5
**Review a claim.** A generated paragraph says there are three components and three connectors. Which part is true for the corrected alarm?
:::

::: solution
The components are `OrGate`, `AndGate` and `Siren`. There are only two connectors, one from each gate.
:::

::: exercise #e4 level=2 kind=coding minutes=10
**Check the draft’s direction.** Add an EVL constraint that requires an `OutPort` source and an `InPort` target in the broad draft.
:::

::: solution
Join both endpoint tests with `and`. A connector must meet both conditions. The reversed connector fails this check.

{{EXAMPLE:m08-e4-solution}}
:::

::: exercise #e5 level=2 kind=coding minutes=10
**Verify a count.** Replace the false three-connector claim with a check that the corrected alarm has exactly two connectors.
:::

::: solution
Count `self.connectors` within each architecture. The corrected alarm passes. A different pair of connectors could also pass this count check, so keep the direction check.

{{EXAMPLE:m08-e5-solution}}
:::

::: exercise #e6 level=2 kind=coding minutes=10
**Improve a prompt.** Add each port's signal type and concrete port class to the generated review prompt.
:::

::: solution
The template reads `p.type` for the signal type and `p.eClass().name` for the port class. In the two gate files the ports called `open` have the same signal type but opposite directions.

{{EXAMPLE:m08-e6-solution}}
:::

## Self-check quiz {#quiz}

```quiz
? How should an LLM-suggested metamodel first be treated?
- [x] As a draft to check against requirements and examples
- [ ] As a validated domain definition
- [ ] As executable Java
- [ ] As a replacement for the model
> A fluent draft can encode the wrong structure or rules.

? What does the broad `Port` endpoint type allow?
- [ ] Only output-to-input connections
- [x] Input or output ports at either end
- [ ] No connectors
- [ ] Only external ports
> Both concrete port types extend `Port`.

? Which check flags the reversed connector as a rule violation?
- [ ] The plain EOL printout alone
- [x] The EVL endpoint constraint
- [ ] The EGX prompt generator
- [ ] A Git commit
> The EVL check states the expected direction.

? How many connectors are in the corrected alarm model?
- [ ] One
- [x] Two
- [ ] Three
- [ ] Four
> One connector links the gates and one leads to the siren.

? What does the EGX example do?
- [x] Generate a text prompt for each component
- [ ] Call an online LLM
- [ ] Validate all possible outputs
- [ ] Change the metamodel
> The rule names each file and the template supplies its text. There is no LLM call.

? What should happen after receiving a later LLM response?
- [ ] Trust it if it is well written.
- [x] Save it as a draft and check its claims or artefacts.
- [ ] Delete the original model.
- [ ] Skip the invalid cases.
> Check the new draft with the same examples and requirements.

? What does a successful evaluation of a constraint establish?
- [ ] The whole system is correct.
- [x] The checked property held for the elements evaluated in that run.
- [ ] The LLM was trained on the model.
- [ ] All generated code compiles.
> An element outside the rule’s scope supplies no evidence about that property.
```

## Further reading {#reading}

- Dimitris Kolovos, [*Metamodelling with ChatGPT*, Episode 2](https://www-users.york.ac.uk/~dk135/blog/metamodelling-with-chatgpt/episode-2/), for the experiment adapted here.
- Consult the [EVL reference](https://eclipse.dev/epsilon/doc/evl/) for constraints and the [EGX reference](https://eclipse.dev/epsilon/doc/egx/) for template coordination.
