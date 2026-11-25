/** J-B08 Search by Name
 * Return records whose name includes the query, case-insensitively. Trim the query. An empty query should return every record.
 */
// AI-assisted reference solution for study.
export function searchByName(records, query) {
  // Normalize the query once, then compare it with each lowercase name.
  const searchTerm = query.trim().toLowerCase();
  if (searchTerm === '') return records.slice();

  return records.filter((record) =>
    record.name.toLowerCase().includes(searchTerm)
  );
}

// Examples with their expected outputs.
const records = [{ name: 'StockFlow' }, { name: 'Harbor' }];

console.log(searchByName(records, ' FLOW ')); // [ { name: 'StockFlow' } ]
console.log(searchByName(records, 'missing')); // []
console.log(searchByName(records, ' ')); // [ { name: 'StockFlow' }, { name: 'Harbor' } ]
