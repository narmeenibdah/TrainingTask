# Day 12 JavaScript study references

Each of the eight AI-assisted reference files includes the exercise requirements, a complete solution, and examples with expected output. Run any file from the project root with Node.js.

```sh
node exercises/day-12/J-B01.js
```

Change `J-B01.js` to the exercise you want to run. Compare the output with the comments below each solution. To practice explaining the code, predict what another input will return before running it.

Practice with `let`, `const`, primitives, `typeof`, arithmetic, comparisons, logical conditions, switch, loops, functions, arrow functions, arrays, objects, and string and number methods.

## J-B01 · Calculator

Use a switch for +, -, *, and /. Return null for an unsupported operator or division by zero.

- `calculate(8, 2, "/")` → `4`
- `calculate(8, 0, "/")` → `null`
- `calculate(2, 3, "*")` → `6`

## J-B02 · Grade Calculator

Return A for 90–100, B for 80–89.99, C for 70–79.99, D for 60–69.99 and F for lower scores. Return null for invalid or out-of-range numeric input.

- `grade(90)` → `"A"`
- `grade(89.5)` → `"B"`
- `grade(59)` → `"F"`
- `grade(101)` → `null`
- `grade("90")` → `null`

## J-B03 · Discount Engine

Return the price after a percentage discount, rounded to two decimals. Return null for invalid inputs or percentages outside 0–100.

- `discount(100, 20)` → `80`
- `discount(19.99, 15)` → `16.99`
- `discount(100, 102)` → `null`

## J-B04 · Salary Summary

Given records with name and salary, return an object with count, total, and average. Return 0 for the empty average.

- `salarySummary([{"name":"Ari","salary":100},{"name":"Lee","salary":200}])` → `{"count":2,"total":300,"average":150}`
- `salarySummary([])` → `{"count":0,"total":0,"average":0}`

## J-B05 · Array Statistics

For an array of finite numbers, return min, max, sum, and average. For an empty array return null for min, max, and average, with sum 0.

- `arrayStats([8,-2,0])` → `{"min":-2,"max":8,"sum":6,"average":2}`
- `arrayStats([])` → `{"min":null,"max":null,"sum":0,"average":null}`

## J-B06 · Password Rules

Return true for a string of at least eight characters containing an uppercase letter, a lowercase letter and a digit. Return false for other inputs.

- `checkPassword("Arbor123")` → `true`
- `checkPassword("arbor123")` → `false`
- `checkPassword("Ab1")` → `false`
- `checkPassword(123)` → `false`

## J-B07 · Cart Total

Given lines with price and quantity, return the sum of price × quantity rounded to two decimals. An empty cart returns 0. Return null if any price is negative or non-finite or any quantity is not a positive safe integer.

- `cartTotal([{"price":2.5,"quantity":3},{"price":5,"quantity":2}])` → `17.5`
- `cartTotal([])` → `0`
- `cartTotal([{"price":2,"quantity":-1}])` → `null`

## J-B08 · Search by Name

Return records whose name includes the query, case-insensitively. Trim the query. An empty query should return every record.

- `searchByName([{"name":"StockFlow"},{"name":"Harbor"}], " FLOW ")` → `[{"name":"StockFlow"}]`
- `searchByName([{"name":"Desk"}], "missing")` → `[]`
