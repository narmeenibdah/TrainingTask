/** J-B02 Grade Calculator
 * Return A for 90–100, B for 80–89.99, C for 70–79.99, D for 60–69.99 and F for lower scores. Return null for invalid or out-of-range numeric input.
 */
// AI-assisted reference solution for study.
export function grade(score) {
  // Reject values outside the grading scale and values that are not finite numbers.
  if (!Number.isFinite(score) || score < 0 || score > 100) return null;

  // Check the highest cutoff first so each score gets the right grade.
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

// Examples with their expected outputs.
console.log(grade(90)); // A
console.log(grade(89.5)); // B
console.log(grade(75)); // C
console.log(grade(60)); // D
console.log(grade(59)); // F
console.log(grade(101)); // null
console.log(grade('90')); // null
