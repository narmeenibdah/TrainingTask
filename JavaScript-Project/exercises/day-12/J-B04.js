/** J-B04 Salary Summary
 * Given records with name and salary, return an object with count, total, and average. Return 0 for the empty average.
 */
// AI-assisted reference solution for study.
export function salarySummary(employees) {
  const count = employees.length;
  let total = 0;

  // Add each employee's salary to the running total.
  for (const employee of employees) {
    total += employee.salary;
  }

  // An empty list has no salaries to divide by.
  const average = count === 0 ? 0 : total / count;
  return { count, total, average };
}

// Examples with their expected outputs.
const employees = [
  { name: 'Ari', salary: 100 },
  { name: 'Lee', salary: 200 }
];

console.log(salarySummary(employees)); // { count: 2, total: 300, average: 150 }
console.log(salarySummary([])); // { count: 0, total: 0, average: 0 }
