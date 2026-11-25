export const countrySamples = [
  [
    'CA',
    'Canada',
    'Ottawa',
    'Americas',
    'North America',
    40097761,
    'English, French',
    'Canadian dollar (CAD)'
  ],
  [
    'GB',
    'United Kingdom',
    'London',
    'Europe',
    'Northern Europe',
    68350000,
    'English',
    'Pound sterling (GBP)'
  ],
  [
    'DE',
    'Germany',
    'Berlin',
    'Europe',
    'Western Europe',
    84669800,
    'German',
    'Euro (EUR)'
  ],
  [
    'US',
    'United States',
    'Washington, D.C.',
    'Americas',
    'North America',
    334914895,
    'English',
    'United States dollar (USD)'
  ],
  [
    'NL',
    'Netherlands',
    'Amsterdam',
    'Europe',
    'Western Europe',
    17943809,
    'Dutch',
    'Euro (EUR)'
  ],
  [
    'JP',
    'Japan',
    'Tokyo',
    'Asia',
    'Eastern Asia',
    124516650,
    'Japanese',
    'Japanese yen (JPY)'
  ],
  [
    'KE',
    'Kenya',
    'Nairobi',
    'Africa',
    'Eastern Africa',
    55339003,
    'English, Swahili',
    'Kenyan shilling (KES)'
  ],
  [
    'AU',
    'Australia',
    'Canberra',
    'Oceania',
    'Australia and New Zealand',
    26638544,
    'English',
    'Australian dollar (AUD)'
  ]
].map(
  ([
    id,
    name,
    capital,
    region,
    subregion,
    population,
    languages,
    currencies
  ]) => ({
    id,
    name,
    official: name,
    capital,
    region,
    subregion,
    population,
    languages,
    currencies,
    flag: ''
  })
);
