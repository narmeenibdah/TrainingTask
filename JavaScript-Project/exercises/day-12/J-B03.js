/** J-B03 Discount Engine
 * Return the price after a percentage discount, rounded to two decimals. Return null for invalid inputs or percentages outside 0–100.
 */
// AI-assisted reference solution for study.
export function discount(price, percentage) {
  if (!Number.isFinite(price) || price < 0) return null;
  if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
    return null;
  }

  // Turn the percentage into the fraction of the price the customer pays.
  const remainingFraction = (100 - percentage) / 100;
  const discountedPrice = price * remainingFraction;

  // Convert the rounded value back to a number.
  return Number(discountedPrice.toFixed(2));
}

// Examples with their expected outputs.
console.log(discount(100, 20)); // 80
console.log(discount(19.99, 15)); // 16.99
console.log(discount(100, 102)); // null
