/** J-B06 Password Rules
 * Return true for a string of at least eight characters containing an uppercase letter, a lowercase letter and a digit. Return false for other inputs.
 */
// AI-assisted reference solution for study.
export function checkPassword(password) {
  if (typeof password !== 'string' || password.length < 8) return false;

  // Each pattern checks for at least one character in its group.
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);

  return hasUppercase && hasLowercase && hasDigit;
}

// Examples with their expected outputs.
console.log(checkPassword('Arbor123')); // true
console.log(checkPassword('arbor123')); // false
console.log(checkPassword('Ab1')); // false
console.log(checkPassword(123)); // false
