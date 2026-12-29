## MiniJDL brief {#s1}

Design a small language for applications with entities, fields and directed relations. You will check a shop model, generate SQL data definition language (DDL), Java classes and HTML documentation, and transform the same model into a relational model. **MiniJDL** is a teaching language with its own metamodel. Its files use Flexmi syntax. The generated classes describe data, leaving application behaviour and persistence to a separate design.

The idea of generating several artefacts from an entity description is adapted from Dimitris Kolovos’s [*Minimal JHipster JDL Monolith Example*](https://www-users.york.ac.uk/dimitris.kolovos/blog/jhipster-jdl-monolith-example/) (2021). That example uses JHipster’s JDL. We use a smaller language, a shop model and Epsilon programs written for this tutorial. Use the [Module 10 archive](downloads/module_10.zip) locally or open each public example in the Playground.

Each example runs independently with its own copy of the inputs. Treat validation as a decision point. First inspect the correct model, then diagnose a deliberately broken copy. Use the repaired model for generation and transformation. Compare the outputs by following one relation, `Purchase.customer`, across all four representations.

## Define the language {#s2}

Open `minijdl.emf` in the first example. The `Application` class contains entities. Each `Entity` contains `Field` and `Relation` objects. The `FieldType` enumeration offers `STRING`, `INTEGER` and `BOOLEAN`. In [Emfatic](https://eclipse.dev/emfatic/), `val` declares containment and `ref` declares a non-containment reference. A relation belongs to the entity that declares it and points to an existing entity via `target`.

Read `shop.flexmi` as a model of an application called `Shop`. `Customer` declares `email` and `active`, `Product` declares `title` and `price`, and `Purchase` declares `quantity`. The two relations on the purchase point to `Shop.Customer` and `Shop.Product`. The query counts declarations. Check the target names separately because the counts would stay the same if the references were swapped.

{{EXAMPLE:m10-language}}

The example assumes a single application. `Application.all.first()` chooses one root, while generators that iterate `Entity.all` see every entity in the loaded model. Check the root count before generalising to several applications.

Read the multiplicities as well as the types. `String[1]` requires one value but does not ensure a meaningful, unique identifier. Because `ref Entity target` omits the bounds, its multiplicity defaults to `0..1`. EVL will add the requirement that each declared relation has a target.

## Build and validate a model {#s3}

In the next copy both fields of `Customer` are named `email` even though their types differ. `UniqueEntityName` compares each entity against all loaded entities. `UniqueFieldName` searches only the fields of the current field’s owner. Each of the two duplicate fields finds two matches where one was expected. Consequently EVL reports the violation twice, once per field.

`HasTarget` checks that each reference has a value. It cannot tell whether a resolved target is the intended one. Here the files load, and the duplicate names are validation findings. In the Playground, look for notes on the validated model diagram. The EVL console stays empty.

{{EXAMPLE:m10-invalid}}

Exercise 4 checks the repaired copy. As a second experiment, find `quantity` in a copy of the repaired input and remove just its `type` attribute. With the tutorial’s Epsilon 2.8.0 setup, all three checks still pass and the HTML generator displays `STRING`, the first enumeration literal. The rules never ask whether the author supplied the intended type. Check the declaration as well as the value seen by a generator.

## Generate SQL, Java and HTML {#s4}

The EGL template generates a table per entity and adds `id INTEGER PRIMARY KEY` to each. The five declared fields and three identifiers give eight columns. Each relation adds a column ending in `_id` and a foreign-key declaration, bringing the total to ten columns. Check the destination of each key. `Purchase.customer_id` must refer to `Customer(id)` and `Purchase.product_id` to `Product(id)`.

{{EXAMPLE:m10-sql}}

For a concrete check, load the DDL into a fresh SQLite database with [foreign-key enforcement](https://www.sqlite.org/foreignkeys.html) enabled using `PRAGMA foreign_keys = ON` before the transaction. A non-null customer key with no matching customer must fail. Because the template omits `NOT NULL`, a missing customer key can still be `NULL`. The model rule requiring a relation to name an entity and a database rule requiring every purchase row to name a customer are different requirements.

EGX invokes the EGL template once per entity, producing `Customer.java`, `Product.java` and `Purchase.java`. Compare the relationship in the generated Java with the key in SQL. `Customer customer` stores a reference to an object. Persistence code would have to translate between that reference and the key.

{{EXAMPLE:m10-java}}

To check compilation, save each class in its named file in a clean directory, omitting the report’s file separators. With a JDK installed, run `javac Customer.java Product.java Purchase.java` there. The template maps `STRING` to `String`, `INTEGER` to `int` and `BOOLEAN` to `boolean`. The last two are [Java primitive types](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html), so a nullable database value needs an explicit mapping policy.

The HTML template emits a fragment with entity names, field declarations and a relation count for each entity. It uses the source field types and omits generated identifier columns. Check which details of the purchase relations can be recovered from the fragment alone.

{{EXAMPLE:m10-html}}

## Transform to a relational model {#s5}

The ETL example reads the same shop input directly. It maps `Application` to `Schema`, `Entity` to `Table` and `Field` to `Column`. The target model has its own metamodel, `relational.emf`. You can inspect the printed target tree or arrange to pass the model to another validator or generator. The SQL above was generated directly from MiniJDL, so the two routes can be compared independently.

{{EXAMPLE:m10-relational}}

The initial target has three tables, eight columns and no foreign keys. Trace [ETL’s special assignment](https://eclipse.dev/epsilon/doc/etl/) in `t.columns ::= e.fields`. It sets the columns to the target equivalents of the source fields. In this mapping each field produces one column. The rule creates the identifier separately and calls `t.columns.add(id)` **after** assignment so that the assignment does not replace the identifier.

In the first target, `Purchase` has just `quantity` and `id`. Exercise 6 restores the two missing relation columns and adds two foreign keys. A remaining difference is that `Column` has a name and SQL type but no primary-key flag. A later generator would need a convention or an extended metamodel to recover that information.

## Assess and extend the solution {#s6}

Try a change that passes the current EVL rules. Rename `Purchase.quantity` to `customer_id` in a copy. Its field name is unique among declared fields, yet the SQL generator now emits two columns with that name. The second comes from the relation. To catch this before generation, check the names of declared fields, identifiers and relation keys **together** for duplicates within each table.

- **Language.** Can you explain the owner, type and multiplicity of each feature?
- **Model.** Do the references reach the intended entities? Can the same metamodel describe a second application?
- **Validation.** Which rules fail on a deliberately invalid copy? Do they pass after the intended repair?
- **SQL.** Are identifiers legal and distinct for the chosen database? Which null values and foreign keys does it accept?
- **Java.** Are file names and class names consistent? Do the files compile together with the intended packages and imports?
- **HTML.** Do field names and relation counts agree with the model? The template inserts names directly. Escape text for its HTML context before accepting arbitrary names.
- **ETL.** Do column counts match the chosen mapping? Is every foreign key tied to the correct table and an existing local column?
- **Repeatability.** Can you rerun the process after editing the model and compare outputs without manual patches?

If you add another field type, review the SQL, Java and ETL mappings together. Their fallback branches currently assume an integer. A new type could silently receive an integer representation. Test the new case in every output, including the HTML summary.

## Exercises {#exercises}

::: exercise #e1 level=1 kind=conceptual minutes=5
**Trace ownership.** Why does `Entity` use containment for its `Field` objects, while `Relation.target` uses a non-containment reference?
:::

::: solution
A field belongs to its declaring entity. The application already owns the target entity. Giving the relation containment of the same target would move it out of its original container. Several relations can refer to it without changing its owner.
:::

::: exercise #e2 level=1 kind=conceptual minutes=5
**Trace one relation.** Follow `Purchase.customer` through the SQL, Java and HTML examples. Which outputs carry the target name? What does the HTML omit?
:::

::: solution
SQL declares `customer_id` with a foreign key to `Customer`; Java declares a `Customer customer` field. The HTML example reports two relations for `Purchase` but does not list their names or targets, so it is a summary rather than a full schema specification.
:::

::: exercise #e3 level=1 kind=conceptual minutes=5
**Find information loss.** Which details are missing from the first ETL target? How can the transformation succeed despite the omissions?
:::

::: solution
The two relations on `Purchase` produce neither columns nor foreign keys. The generated identifier columns also lack an explicit primary-key designation. ETL can run every applicable rule even when no rule maps a particular concept.
:::

::: exercise #e4 level=2 kind=coding minutes=10
**Repair the model.** In the invalid copy of `shop.flexmi`, change the second `Customer.email` field to `active` and keep its `BOOLEAN` type. Run the same EVL rules.
:::

::: solution
Each field now matches only itself in its owner’s field list. The three entity names are distinct and both relation targets resolve. All three constraints pass.

{{EXAMPLE:m10-e4-solution}}
:::

::: exercise #e5 level=2 kind=coding minutes=10
**Extend Java generation.** Add an `entityName()` method to every generated Java class that returns its entity name.
:::

::: solution
Keep the EGX file naming rule. The EGL template inserts a method before the closing brace of each class. After compiling the generated classes, check that `new Purchase().entityName()` returns `"Purchase"`.

{{EXAMPLE:m10-e5-solution}}
:::

::: exercise #e6 level=3 kind=coding minutes=15
**Extend the relational mapping.** Add a local key column for each relation. Write an ETL rule that creates the corresponding foreign key. Resolve the target table through the transformation trace.
:::

::: solution
`Entity2Table` adds each `_id` column and uses `t.foreignKeys ::= e.relations` to attach the transformed relations. In `Relation2ForeignKey`, `fk.target ::= r.target` resolves the target entity to its table. Check the resulting ten columns and two foreign keys. Under `Purchase`, the `column` property stores a string, so check that each name actually matches a local column.

{{EXAMPLE:m10-e6-solution}}
:::

## Self-check quiz {#quiz}

```quiz
? What is MiniJDL in this module?
- [x] A small teaching language for entities, fields and relations
- [ ] The official JHipster JDL implementation
- [ ] A SQL database engine
- [ ] An Eclipse plugin
> The language is purpose-built for the capstone.

? Which feature owns a `Field`?
- [ ] `Relation.target`
- [x] `Entity.fields`
- [ ] `Schema.tables`
- [ ] `Column.sqlType`
> An entity contains its declared fields.

? Why does the invalid model produce two EVL findings?
- [ ] The `Application` is unnamed.
- [x] `Customer` has two fields called `email`.
- [ ] There are no relations.
- [ ] SQL generation failed.
> The check runs on both duplicate fields within the same entity.

? What does the SQL generator add for each relation?
- [ ] A Java method
- [x] An `_id` column and a foreign-key declaration
- [ ] A new application
- [ ] An HTML heading
> A local column stores the key. A foreign-key constraint identifies its target.

? What does EGX contribute to Java generation?
- [x] Repeating the template for each entity and naming output files
- [ ] Compiling Java source
- [ ] Loading CSV automatically
- [ ] Migrating old models
> EGX coordinates one output file per matching entity.

? What is missing from the first relational target?
- [ ] The schema name
- [ ] Tables
- [ ] Field columns
- [x] Foreign keys for relations
> The first mapping intentionally omits relations.

? How does `Relation2ForeignKey` find the target table?
- [ ] It searches generated SQL.
- [x] It resolves the related entity's ETL equivalent.
- [ ] It copies the source entity into the target.
- [ ] It reads the HTML output.
> The ETL trace links source entities to target tables.

? Which check is needed before claiming production-ready Java output?
- [ ] Only count source entities.
- [x] Compile the generated files and address package and persistence needs.
- [ ] Open the model diagram once.
- [ ] Remove all validation rules.
> Compilation checks the source code. Persistence behaviour requires separate tests.
```

## Further reading {#reading}

- See Dimitris Kolovos’s [*Minimal JHipster JDL Monolith Example*](https://www-users.york.ac.uk/dimitris.kolovos/blog/jhipster-jdl-monolith-example/) (2021) for the whole-application example that inspired this project.
- [EVL](https://eclipse.dev/epsilon/doc/evl/), [EGL](https://eclipse.dev/epsilon/doc/egl/), [EGX](https://eclipse.dev/epsilon/doc/egx/) and [ETL](https://eclipse.dev/epsilon/doc/etl/) references for extending the pipeline.
