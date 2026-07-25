# TypeScript

```mermaid
mindmap
  root(("TypeScript"))
    ("Generics")
      ("GENERICS enforce that the same type flows through a function's inputs and output without fixing what that type is, as in 'getRandomElement&amp;lt;T&amp;gt;(items: T[]): T'")
      ("A generic call can name its type explicitly, 'getRandomElement&amp;lt;number&amp;gt;(numbers)', but inference normally makes that unnecessary")
      ("Several type parameters are declared together, 'function merge&amp;lt;U, V&amp;gt;(obj1: U, obj2: V)'")
      ("A generic class implementing a generic interface repeats '&amp;lt;T&amp;gt;' on both, tying the interface's methods to the type supplied at instantiation")
      ("A generic class is instantiated with its type in angle brackets, 'new Stack&amp;lt;number&amp;gt;(5)'")
      ("A generic index type covers objects keyed by string, 'interface Options&amp;lt;T&amp;gt; { [name: string]: T }'")
    ("Types &amp; Assertions")
      ("An INDEX SIGNATURE types an object with any number of keys, '[key: string]: any'")
      ("A type assertion is written either 'value as string' or '&amp;lt;string&amp;gt;value'")
      ("An INTERSECTION type combines types with '&amp;' so the result has all their features, while a UNION with '|' means either one")
      ("The 'in' operator narrows a union by testing for a property, &quot;if ('isCreditAllowed' in partner)&quot;")
      ("'instanceof' narrows a union by testing against a class")
      ("The bang operator asserts a value is neither null nor undefined, suppressing TypeScript's nullability check")
      ("A TUPLE is ordered and immutable — in TypeScript an array literal becomes one with 'as const'")
      ("A 'type' can express things an 'interface' cannot, such as a union or an alias for a primitive like 'type MyStringType = string'")
    ("Project Setup")
      ("A TypeScript project is set up with 'npx tsc --init' for the tsconfig, 'nodemon --exec ts-node src/index.ts' to run it in development, and 'npx tsc' to compile")
      ("A path alias is configured in tsconfig.json's 'paths', mapping a prefix such as '@/*' to a directory relative to the config file")
```
