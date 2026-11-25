/** J-B07 Cart Total
 * Given lines with price and quantity, return the sum of price × quantity rounded to two decimals. An empty cart returns 0. Return null if any price is negative or non-finite or any quantity is not a positive safe integer.
 */
// AI-assisted reference solution for study.
export function cartTotal(lines) {
  if (!Array.isArray(lines)) return null;

  let total = 0;
  for (const line of lines) {
    if (!line) return null;

    // Validate each line before adding its cost to the total.
    const { price, quantity } = line;
    if (!Number.isFinite(price) || price < 0) return null;
    if (!Number.isSafeInteger(quantity) || quantity <= 0) return null;

    total += price * quantity;
  }

  // Round the whole cart once, after adding every line.
  return Number(total.toFixed(2));
}

// Examples with their expected outputs.
const cart = [
  { price: 2.5, quantity: 3 },
  { price: 5, quantity: 2 }
];

console.log(cartTotal(cart)); // 17.5
console.log(cartTotal([])); // 0
console.log(cartTotal([{ price: 2, quantity: -1 }])); // null
