export const challenges = [
  [
    'J-B01',
    'Calculator',
    'calculate',
    'a, b, operator',
    'Use a switch for +, -, *, and /. Return null for an unsupported operator or division by zero.',
    [
      [[8, 2, '/'], 4],
      [[8, 0, '/'], null],
      [[2, 3, '*'], 6]
    ]
  ],
  [
    'J-B02',
    'Grade Calculator',
    'grade',
    'score',
    'Return A for 90–100, B for 80–89.99, C for 70–79.99, D for 60–69.99 and F for lower scores. Return null for invalid or out-of-range numeric input.',
    [
      [[90], 'A'],
      [[89.5], 'B'],
      [[59], 'F'],
      [[101], null],
      [['90'], null]
    ]
  ],
  [
    'J-B03',
    'Discount Engine',
    'discount',
    'price, percentage',
    'Return the price after a percentage discount, rounded to two decimals. Return null for invalid inputs or percentages outside 0–100.',
    [
      [[100, 20], 80],
      [[19.99, 15], 16.99],
      [[100, 102], null]
    ]
  ],
  [
    'J-B04',
    'Salary Summary',
    'salarySummary',
    'employees',
    'Given records with name and salary, return an object with count, total, and average. Return 0 for the empty average.',
    [
      [
        [
          [
            {
              name: 'Ari',
              salary: 100
            },
            {
              name: 'Lee',
              salary: 200
            }
          ]
        ],
        {
          count: 2,
          total: 300,
          average: 150
        }
      ],
      [
        [[]],
        {
          count: 0,
          total: 0,
          average: 0
        }
      ]
    ]
  ],
  [
    'J-B05',
    'Array Statistics',
    'arrayStats',
    'numbers',
    'For an array of finite numbers, return min, max, sum, and average. For an empty array return null for min, max, and average, with sum 0.',
    [
      [
        [[8, -2, 0]],
        {
          min: -2,
          max: 8,
          sum: 6,
          average: 2
        }
      ],
      [
        [[]],
        {
          min: null,
          max: null,
          sum: 0,
          average: null
        }
      ]
    ]
  ],
  [
    'J-B06',
    'Password Rules',
    'checkPassword',
    'password',
    'Return true for a string of at least eight characters containing an uppercase letter, a lowercase letter and a digit. Return false for other inputs.',
    [
      [['Arbor123'], true],
      [['arbor123'], false],
      [['Ab1'], false],
      [[123], false]
    ]
  ],
  [
    'J-B07',
    'Cart Total',
    'cartTotal',
    'lines',
    'Given lines with price and quantity, return the sum of price × quantity rounded to two decimals. An empty cart returns 0. Return null if any price is negative or non-finite or any quantity is not a positive safe integer.',
    [
      [
        [
          [
            {
              price: 2.5,
              quantity: 3
            },
            {
              price: 5,
              quantity: 2
            }
          ]
        ],
        17.5
      ],
      [[[]], 0],
      [
        [
          [
            {
              price: 2,
              quantity: -1
            }
          ]
        ],
        null
      ]
    ]
  ],
  [
    'J-B08',
    'Search by Name',
    'searchByName',
    'records, query',
    'Return records whose name includes the query, case-insensitively. Trim the query. An empty query should return every record.',
    [
      [
        [
          [
            {
              name: 'StockFlow'
            },
            {
              name: 'Harbor'
            }
          ],
          ' FLOW '
        ],
        [
          {
            name: 'StockFlow'
          }
        ]
      ],
      [
        [
          [
            {
              name: 'Desk'
            }
          ],
          'missing'
        ],
        []
      ]
    ]
  ]
];
