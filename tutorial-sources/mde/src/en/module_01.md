## Why model-driven engineering? {#s1}

Suppose you rename a field in the design of a web application. The database schema, server code, user interface and documentation may all need the same change. If you update each copy by hand, how will you find the one you missed?

Model-driven engineering (MDE) brings two ideas together. **Abstraction** lets us describe just the aspects of a system that matter for a particular question. **Automation** lets tools use a precise description to check consistency, analyse alternatives or produce code, documentation and test data. We call these descriptions **models**. In MDE, a model can be a primary engineering artefact that other work depends on.

Consider [JHipster’s JDL](https://www.jhipster.tech/jdl/intro/), a domain-specific language for describing applications. In Dimitris Kolovos’s [*Minimal JHipster JDL Monolith Example*](https://www-users.york.ac.uk/dimitris.kolovos/blog/jhipster-jdl-monolith-example/) (2021, based on an example by Matt Raible), a short model declares blogs, posts, tags and their relationships, and selects MySQL for production. JHipster can use the declarations to generate database changes, server code and a web interface together. This reduces duplicate work, but regeneration can overwrite local edits. Review the [generation options](https://www.jhipster.tech/jdl/getting-started/) and the resulting changes.

The same approach can serve different purposes. [Simulink Coder](https://www.mathworks.com/products/simulink-coder.html) can generate C and C++ code from supported models. Systems engineers can use SysML to describe requirements, structure and behaviour, as the site’s [SysML v2](../sysml/SysMLv2_Module1_Foundations_EN.html) and [MBSE](../mbse/index.html) series illustrate.

::: keyidea
A tool can propagate a correction or a mistake. Keep the model up to date, check it against the requirements and review the artefacts generated from it.
:::

This module gives you the vocabulary and a first taste of the tools. Sections 2 to 4 explain what models, metamodels and modelling languages are. Section 5 introduces the four core tasks that tools perform on models, using Eclipse Epsilon. Section 6 shows how to work with the examples in the Epsilon Playground, in your browser.

## Models {#s2}

In [Dimitris Kolovos’s terminology](https://www-users.york.ac.uk/dimitris.kolovos/blog/mde-terminology/), a model describes a system of interest. The system might be a building, a payroll application or the burglar alarm we will study here. The description might be a drawing, a structured text file or a collection of objects inside a tool.

To distinguish two common purposes, ask whether you are recording what exists or specifying what should exist.

- A **descriptive** model describes a system that already exists. The floor plan of an existing building is descriptive. So is a class diagram that a team reverse-engineers from a legacy code base to find their way around it.
- A **prescriptive** model sets out what should be built or changed. An architect’s plan for a new house is prescriptive. So is a design for the next version of an existing application.

Prescriptive models vary a great deal in how complete and precise they are. Kolovos places them on a continuum:

- **Models as sketches** capture just enough for an informal discussion, like a free-form drawing on a whiteboard.
- **Models as blueprints** give engineers enough detail to guide implementation, leaving some decisions open. A UML class diagram can serve as a blueprint for class structure while leaving the algorithms to its implementers.
- **Models as programs** give a tool enough detail to automate a task such as generating an implementation or verifying a property. A Simulink model used to generate control code plays this role.

Precision is relative to the task. A class diagram may be enough to generate field declarations while leaving too much open to generate the behaviour of the application.

A model selects the details relevant to its purpose. What question can it answer, and what information did it leave out?

::: analogy
A city’s metro map and its street map describe the same place. A schematic metro map may distort distances to make interchanges easy to find. For a walk from the station to your hotel, the streets and distances matter again.
:::

(Adapted from Dimitris Kolovos, [*Model-Driven Engineering Terminology*](https://www-users.york.ac.uk/dimitris.kolovos/blog/mde-terminology/), 2022.)

## Metamodels and conformance {#s3}

Which kinds of element can a model contain? What data can each hold, and how can they be connected? Together these concepts and relationships form the language’s **abstract syntax**, independent of how the model is drawn or written. A **metamodel** specifies this structure. We use the object-oriented approach discussed in Kolovos’s [*Model-Driven Engineering Terminology*](https://www-users.york.ac.uk/dimitris.kolovos/blog/mde-terminology/) (2022). Defining a metamodel is called metamodelling. Languages for this work include Ecore in the [Eclipse Modeling Framework (EMF)](https://eclipse.dev/emf/) and the Object Management Group’s [MOF](https://www.omg.org/mof/).

Our running example uses a small language for component-and-connector architectures. An architecture can own components and connectors. Each component can have input ports, output ports, both or neither. A complete connector identifies an output port as its source and an input port as its target. Dimitris Kolovos’s [*Metamodelling with ChatGPT*](https://www-users.york.ac.uk/dimitris.kolovos/blog/metamodelling-with-chatgpt/) (2022) inspired this example. His metamodel gives ports a type attribute. Ours uses separate port classes for the two directions and explicit ownership. Module 2 builds it step by step.

The first example below shows the metamodel written in Emfatic, a textual notation for Ecore. You will learn to write Emfatic in Module 2. For now, read it like a set of class declarations:

- `class Component { … }` declares a class of model elements. `abstract class Port` cannot be instantiated directly. `class InPort extends Port {}` declares a subclass that inherits the features of `Port`.
- `attr String name;` declares an attribute that holds a text value.
- `val Component[*] components;` declares a **containment** reference. The architecture owns zero or more components.
- `ref OutPort source;` declares a non-containment reference. A connector can point to a port without owning it. The omitted multiplicity is 0..1, as the [Emfatic reference](https://eclipse.dev/emfatic/) explains.

The model uses the XML form of [Flexmi](https://eclipse.dev/epsilon/doc/flexmi/), a compact notation for EMF models. Here `<architecture>`, `<component>` and `<inPort>` create instances of `Architecture`, `Component` and `InPort`. The XML attribute `name="OrGate"` gives a component its name. For **structural conformance**, each model element must have a permitted concrete type and respect the types, multiplicities and relationships of its features, including inherited ones. A successful load alone does not establish conformance.

The program is a short query in [EOL](https://eclipse.dev/epsilon/doc/eol/), the base language of Epsilon. Read the three files, press **Open in Playground** and run the example. Compare what you see with the captured output below. Use only public examples in the Playground, which sends work to a remote service.

{{EXAMPLE:m01-tour}}

Each output line names one component and lists its ports in containment order. `Component.all` finds the components without naming the alarm. For `OrGate`, the three ports are `door`, `window` and `open`. Exercise 6 reuses the query on another architecture with the same metamodel.

Trace the first connector from `Alarm.OrGate.open` to `Alarm.AndGate.open`. Each fully qualified name follows the named containment path from architecture to component to port. The two ports share a local name but their full paths differ. In this metamodel Flexmi uses `name` to identify elements.

::: pitfall
A model *conforms to* a metamodel. A particular model element is an *instance of* a class in that metamodel. An *inheritance* relationship, such as the one from `InPort` to `Port`, relates two classes. [Kolovos](https://www-users.york.ac.uk/dimitris.kolovos/blog/mde-terminology/) explains why keeping these relationships distinct matters.
:::

What if the text asks for a connection the loader cannot make? In the next example the program and metamodel are unchanged. The last connector names `Alarm.Siren.sond` as its target instead of `Alarm.Siren.sound`.

{{EXAMPLE:m01-conformance}}

The first line of the captured output is a warning about line 18 of the model. Flexmi could not resolve `Alarm.Siren.sond` and left the target unset. The query still prints the same three component lines because it traverses components and ports without inspecting connectors.

Separate the text from the loaded object. The reference in the text is broken. In the loaded object, `ref InPort target;` permits an absent target, so the omission alone **does not violate the multiplicity**. To require exactly one target, declare `ref InPort[1] target;` and validate the loaded model against that bound. Investigate loader warnings even when the query seems to work.

In the Playground, this query’s console can show just the three component lines without the loader warning. Open the diagram on the model panel. In the default view each connector has an arrow to each resolved endpoint. The second connector points only to the AND gate’s `sound` port. Its arrow to the siren is missing.

## Abstract and concrete syntax {#s4}

The metamodel defines components, ports and connectors. It assigns names to components and ports, but it does not prescribe a drawing. A **concrete syntax** provides a way to write or display models. One abstract syntax can support textual, graphical, tabular or tree-based notations. See [Kolovos’s discussion of syntax](https://www-users.york.ac.uk/dimitris.kolovos/blog/mde-terminology/).

Compare three representations derived from the alarm example.

- The Flexmi text records the model, including the connector endpoints.
- The model diagram in the first Playground example displays the components, ports and connections.
- The HTML parts list in Section 5 summarises the number of inputs and outputs per component.

The list is a partial view. It cannot tell you which ports are connected. Even the broken model above yields the same counts. To reconstruct the wiring from a table, you would also need rows identifying each connector’s two endpoints.

This is why Kolovos argues that, strictly speaking, languages are not textual or graphical: only their concrete syntaxes are. Calling a language textual or graphical is a useful shorthand: it means that its default or dominant concrete syntax is textual or graphical. SysML v2 makes the point well: one abstract syntax has both a textual and a graphical notation (see the site's [SysML v2 series](../sysml/SysMLv2_Module1_Foundations_EN.html)).

How do we distinguish a **modelling language** from a **programming language**? Kolovos suggests looking at the engineer’s intent. Sketching classes to understand a domain is a modelling activity. Writing those classes to produce an executable application is programming. You can do both with Java. The labels applied to languages reflect their typical use in this account. A choice of text or diagrams alone cannot tell you what someone intends to do.

(Adapted from Dimitris Kolovos, [*Model-Driven Engineering Terminology*](https://www-users.york.ac.uk/dimitris.kolovos/blog/mde-terminology/), 2022.)

## Model management with Epsilon {#s5}

Once tools can read models, they can automate work on them. This is **model management**. We will focus on four tasks.

- **Querying** extracts information, such as which components have no outputs.
- **Validation** checks whether a model satisfies specified rules, including domain rules beyond its basic structure.
- **Model-to-text transformation** produces text such as code, documentation or reports.
- **Model-to-model transformation** produces a target model from a source model. The two may use the same metamodel or different ones.

Further tasks build on these: comparing two models, merging them, and migrating models when their metamodel changes. Module 9 points to Epsilon's languages for them.

[Eclipse Epsilon](https://eclipse.dev/epsilon/doc/) provides languages and tools for model management. The validation and transformation languages in the table share expressions and operations with EOL, the Epsilon Object Language. Each adds constructs for its task.

| Task | Epsilon language | Taught in |
|---|---|---|
| Querying | EOL | Module 4 |
| Validation | EVL | Module 5 |
| Model-to-text transformation | EGL, EGX | Module 6 |
| Model-to-model transformation | ETL | Module 7 |

You have already seen a query. The next three examples preview validation and both kinds of transformation. For now, follow the model elements each program reads and the results it produces.

The first example is a validation program written in EVL. Its model is a variant of the alarm with a wiring mistake: the second connector feeds the AND gate's output back into its own `armed` input.

{{EXAMPLE:m01-validate}}

This [EVL](https://eclipse.dev/epsilon/doc/evl/) program groups rules under `context Connector` and `context InPort`. Each `check` evaluates a condition for each applicable element. An optional `message` explains a failure. A failed **constraint** is an error, while a failed **critique** is a warning. The first rule compares the components that own the endpoints. It assumes both references have resolved.

The captured output shows one error and three warnings. The error is the self-loop. `Siren.sound` is not connected any more, because the faulty connector goes to the AND gate instead. `OrGate.door` and `OrGate.window` are flagged too, although they are meant to be fed by sensors outside the architecture: the language has no way to say so, and Exercise 5 asks you to fix that. In the Playground this example leaves the console empty. Look for the error and warnings as notes on the model diagram.

The next example generates text from the original, correctly wired alarm.

{{EXAMPLE:m01-generate}}

An [EGL](https://eclipse.dev/epsilon/doc/egl/) template interleaves fixed text with dynamic sections. Here `[% %]` encloses loop code and `[%= %]` inserts expression values. The generated table has three data rows. `OrGate` and `AndGate` each have two inputs and one output. `Siren` has one input and no outputs. The Playground renders the HTML, while the captured output shows the markup. These examples use simple, trusted names. For arbitrary text, follow [OWASP’s guidance on output encoding](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html) for the destination in the HTML.

This is the idea behind JHipster on a small scale. The output is derived from the model, so when the model changes, you generate the output again instead of editing it by hand.

The last example transforms the alarm into a model of a different language: a plain directed graph, whose metamodel is shown under the program.

{{EXAMPLE:m01-transform}}

[ETL](https://eclipse.dev/epsilon/doc/etl/) rules relate source and target elements. `Source!Component` and `Target!Node` identify types in the two models. Here `Component2Node` maps each component to a same-named node. `Connector2Edge` maps its connector to an edge between the nodes representing the port owners. The operator `::=` looks up transformation equivalents. In this one-to-one mapping, `g.nodes ::= a.components` gives the graph one node per component.

The captured tree contains one graph, three nodes and two edges. The edges lead from `OrGate` to `AndGate` and from `AndGate` to `Siren`. The graph preserves component-level connectivity but loses port names. It can answer a reachability query, but it cannot reconstruct the exact original wiring.

## Working in the Playground {#s6}

The [Epsilon Playground](https://eclipse.dev/epsilon/doc/articles/playground/) lets you edit and run examples in a browser. Program execution and diagram rendering use a remote service. Use public examples only and keep private models, programs and data out of the Playground. When you press **Open in Playground** on a lesson page, the example’s files load into panels.

- the **program** panel holds the Epsilon program (EOL, EVL, EGL, EGX or ETL);
- the **model** panel holds the Flexmi model and the **metamodel** panel the Emfatic metamodel, and both can show a diagram instead of text;
- the **console** can show printed text and execution errors. A missing endpoint may be visible only in the diagram. In our EVL example, look for validation notes on the diagram.
- depending on the language, further panels show generated text, rendered HTML, the validated model or the target model of a transformation.

Press **Run** on the program panel or use Ctrl+S (Cmd+S on a Mac). This shortcut runs the program. Change one input, predict the effect and run it again. The examples menu loaded from this course groups examples by module and uses their English titles.

Keep two things in mind:

- Use **Download** to keep a local copy of your edits before changing examples or closing the tab. Running a program does not update the course files.
- Each example on these pages shows output captured locally with Epsilon 2.8.0. The Playground may use another version and display results differently. Compare the program’s output separately from loader warnings and validation reports.

::: tip
Keep the lesson open in one browser tab and the Playground in another, and switch between them as you read.
:::

## Exercises {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=6
**Descriptive or prescriptive?** For each model, say whether it is descriptive or prescriptive. For each prescriptive model, also say whether it is a sketch, a blueprint or a program.

1. A detailed floor plan that builders will use to lay out the rooms in a proposed house.
2. A class diagram reverse-engineered from an existing code base to help new developers find their way.
3. A Simulink model from which a car's cruise-control code is generated.
4. A whiteboard drawing a team makes while discussing how a new feature should work, photographed and then wiped.
:::

::: solution
1. **Prescriptive, blueprint.** It describes a house that does not exist yet, in enough detail for builders to work from, though they still settle many details themselves.
2. **Descriptive.** It records a system that already exists. The sketch–blueprint–program scale applies to prescriptive models, so it does not place this one.
3. **Prescriptive, program.** It is complete and precise enough for a tool to generate the code from it.
4. **Prescriptive, sketch.** The team is exploring a proposed feature and needs only enough detail for one discussion.

The purpose determines the classification. A floor plan might document today’s layout or specify how those same rooms should be remodelled.
:::

::: exercise #e2 level=1 kind=conceptual minutes=5
**Spot the misused terms.** Which statements use MDE vocabulary correctly? Rewrite the others.

1. "Our model implements the UML metamodel."
2. "`alarm.flexmi` conforms to `components.emf`."
3. "`Port` is a model element of the alarm model."
4. "The metamodel defines the abstract syntax of the components language."
:::

::: solution
1. **Misused.** Models *conform to* metamodels; "implements" describes a class and an interface in a programming language. Better: "Our model conforms to the UML metamodel."
2. **Correct** as shorthand for the model and metamodel represented by those files in the first example.
3. **Misused.** `Port` is a type (an abstract class) in the metamodel. The alarm model's elements are instances, such as the component `OrGate` or its input port `door`. Better: "`door` is a model element of the alarm model, and its type is `InPort`."
4. **Correct.**
:::

::: exercise #e3 level=1 kind=coding minutes=8
**Query: components with no outputs.** Open the first example of this module in the Playground and change the program so that it prints the names of the components that have no output ports. Hint: combine `select`, `exists` and `isTypeOf(OutPort)`.
:::

::: solution
Select the components for which no port is an output port, then collect their names:

{{EXAMPLE:m01-e3-solution}}

Only `Siren` qualifies in this model. The condition also admits a component with no ports at all. To require a receiver, check for at least one input as well. Module 4 covers `select`, `exists` and `collect` in depth.
:::

::: exercise #e4 level=1 kind=coding minutes=4
**Repair the model.** Open “An unresolved connector target” in the Playground and view the model diagram. Find the connector that has only one endpoint arrow, restore the missing link and run the query again. Compare the diagram and the query output before and after the edit.
:::

::: solution
The last connector names a port that does not exist: `Alarm.Siren.sond` should be `Alarm.Siren.sound`. With the name corrected, Flexmi resolves the reference. In the Playground's diagram, the second connector now has an arrow to the siren's `sound` port, and in the build the warning disappears from the captured output:

{{EXAMPLE:m01-e4-solution}}

The diagram changes but the query output does not. The query checks neither endpoint. To test the repair directly, inspect the references as well as the counts or names of the components.
:::

::: exercise #e5 level=2 kind=project minutes=12
**Distinguish external inputs.** In “Validation: check the wiring”, the `Connected` critique flags `door` and `window`, which receive signals from outside the architecture. Start with the correctly wired alarm in the first example. Extend the metamodel so that inputs can be marked external. Mark `door`, `window` and `armed` as external and add a guard so that the critique skips them.
:::

::: solution
Add a boolean attribute to `InPort`, set it in the model, and guard the critique with it:

{{EXAMPLE:m01-e5-solution}}

With `guard: not self.external`, the critique checks the two remaining inputs, `AndGate.open` and `Siren.sound`. Both have incoming connections. The separate self-loop constraint still applies to both connectors. Skipping external inputs does not prohibit an internal wire to one. That would take another rule.
:::

::: exercise #e6 level=2 kind=project minutes=10
**A second architecture.** Return to the first example’s metamodel. Model a thermostat in Flexmi with a `Sensor` whose output is `reading`, a `Filter` whose input is `raw` and output is `smoothed`, and a `Display` whose input is `value`. Wire them in that order and run the first query.
:::

::: solution
{{EXAMPLE:m01-e6-solution}}

References use fully qualified names that start with the architecture's name, such as `Thermostat.Sensor.reading`. The same query works unchanged on a new model because it was written against the metamodel, not against one particular model.
:::

## Self-check quiz {#quiz}

```quiz
? A metamodel…
- [ ] is a model that has passed a validation tool's checks
- [x] defines the concepts, attributes and relationships that models in a language can use: the language's abstract syntax
- [ ] is the diagram notation that a modelling tool draws
- [ ] is a model of a model's file format
> A metamodel specifies a language's abstract syntax. Diagrams and text are concrete syntaxes for it.

? In the first example, which term describes the structural relationship of the model in `alarm.flexmi` to the metamodel in `components.emf`?
- [ ] The model implements the metamodel.
- [ ] The model inherits from the metamodel.
- [x] The model conforms to the metamodel.
- [ ] The model depends on the metamodel.
> Models conform to metamodels; their elements are instances of the metamodel's types.

? A team writes a model of a legacy payroll system to understand it before replacing it. What kind of model is it?
- [x] Descriptive
- [ ] Prescriptive
- [ ] A program
- [ ] A metamodel
> It describes a system that already exists.

? In the terminology this module uses, what separates a modelling language from a programming language?
- [ ] Modelling languages are graphical; programming languages are textual.
- [ ] Programming languages have a metamodel; modelling languages do not.
- [x] How engineers intend to use it, not a technical property of the language.
- [ ] Modelling languages cannot be executed.
> Kolovos argues that the difference lies in intent: understanding and communication, or producing executable artefacts.

? In EVL, what is the difference between a constraint and a critique?
- [ ] Constraints check only attributes and critiques check only references.
- [x] A failed constraint is an error; a failed critique is a warning.
- [ ] Critiques run before constraints.
- [ ] Constraints can have guards; critiques cannot.
> Both evaluate a condition and can supply a message. The severity of a failed check distinguishes them.

? You want to generate an HTML report from a model. Which Epsilon language fits?
- [ ] EVL
- [ ] ETL
- [x] EGL
- [ ] Flexmi
> EGL is Epsilon's model-to-text (template) language; ETL produces models, not text.

? In “An unresolved connector target”, the model refers to `Alarm.Siren.sond`. What happens in the local Epsilon 2.8.0 run?
- [ ] The program stops with an error before printing anything.
- [x] Flexmi reports a warning, leaves the reference unset, and the program still runs.
- [ ] Flexmi creates a new port called `sond`.
- [ ] Epsilon silently corrects the name to `sound`.
> The warning precedes the query’s normal output. The query never follows the broken reference, and the target is optional in the metamodel. The Playground console may omit the warning.
```

## Further reading {#reading}

- Dimitris Kolovos, [*Model-Driven Engineering Terminology*](https://www-users.york.ac.uk/dimitris.kolovos/blog/mde-terminology/) (2022): the source of this module's vocabulary, with more on how the terms are commonly misused.
- Dimitris Kolovos, [*Metamodelling with ChatGPT*](https://www-users.york.ac.uk/dimitris.kolovos/blog/metamodelling-with-chatgpt/) (2022): the metamodel that inspired this series' running example. Module 2 builds on it.
- Dimitris Kolovos, [*Minimal JHipster JDL Monolith Example*](https://www-users.york.ac.uk/dimitris.kolovos/blog/jhipster-jdl-monolith-example/) (2021): a whole web application generated from a short textual model.
- Dimitris Kolovos, [public lectures](https://www.youtube.com/playlist?list=PLRwHao6Ue0YUecg7vEUQTrtySIWwrd_mI) (video playlist).
- The [Epsilon Playground documentation](https://eclipse.dev/epsilon/doc/articles/playground/) and the [Epsilon documentation](https://eclipse.dev/epsilon/doc/).
- Marco Brambilla, Jordi Cabot and Manuel Wimmer, [*Model-Driven Software Engineering in Practice*](https://link.springer.com/book/10.1007/978-3-031-02549-5), 2nd edition (2017).
