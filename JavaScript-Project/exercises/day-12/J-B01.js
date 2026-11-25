/** J-B01 Calculator
 * Use a switch for +, -, *, and /. Return null for an unsupported operator or division by zero.
 */
// AI-assisted reference solution for study.
export function calculate(a, b, operator) {
  // Choose the arithmetic operation based on the operator.
  switch (operator) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '*':
      return a * b;
    case '/':
      // Division by zero has no result in this calculator.
      return b === 0 ? null : a / b;
    default:
      return null;
  }
}

// Examples with their expected outputs.
console.log(calculate(5, 3, '+')); // 8
console.log(calculate(5, 3, '-')); // 2
console.log(calculate(2, 3, '*')); // 6
console.log(calculate(8, 2, '/')); // 4
console.log(calculate(8, 0, '/')); // null
console.log(calculate(5, 3, '%')); // null
