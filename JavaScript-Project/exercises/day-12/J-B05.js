/** J-B05 Array Statistics
 * For an array of finite numbers, return min, max, sum, and average. For an empty array return null for min, max, and average, with sum 0.
 */
// AI-assisted reference solution for study.
export function arrayStats(numbers) {
  const count = numbers.length;
  if (count === 0) {
    return { min: null, max: null, sum: 0, average: null };
  }

  // Start with a real array value so negative numbers work as expected.
  let min = numbers[0];
  let max = numbers[0];
  let sum = 0;
  for (const number of numbers) {
    min = Math.min(min, number);
    max = Math.max(max, number);
    sum += number;
  }

  return { min, max, sum, average: sum / count };
}

// Examples with their expected outputs.
console.log(arrayStats([8, -2, 0])); // { min: -2, max: 8, sum: 6, average: 2 }
console.log(arrayStats([])); // { min: null, max: null, sum: 0, average: null }
