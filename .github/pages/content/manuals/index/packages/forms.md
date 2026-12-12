---
title: "Forms"
description: "Feluqa forms keep the application's typed inputs on the server and render the"
---
Feluqa forms keep the application's typed inputs on the server and render the
field definitions in React. Hide a field with `HiddenIf`, enforce a requirement
with `RequiredIf`, and drop an inapplicable value at submission with `OmitIf`.

```go
business := schemas.CondEq("customer_type", "business")
s.Text("company").
    HiddenIf(schemas.CondNot(business)).
    RequiredIf(business).
    OmitIf(schemas.CondNot(business))
```

Within a repeater, a condition reads the current row. Prefix a field path
with `/` to read from the root form. Use `LockedUsing` for a value that
must come from the server's request context. An input being hidden or disabled
is a presentation decision. Resolve access to the operation and its records
through your application's authorization rules.

A select can use `DependsOn` with `Search` to reload choices when another
input changes. Keep the lookup scoped to the current actor and verify the
chosen ID when saving. Text and number comparisons use JSON value types.
