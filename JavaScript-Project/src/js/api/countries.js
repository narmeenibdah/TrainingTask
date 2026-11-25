import { getJSON } from './http.js';
export const countryEndpoint =
  'https://restcountries.conventus.de/v3.1/all?fields=name,cca2,capital,region,population,languages,currencies,flags,subregion';
// Convert remote fields to the shape expected by the Country Explorer.
export function normalizeCountries(data) {
  if (!Array.isArray(data))
    throw new Error('The service returned an unexpected country list.');
  return data
    .filter((c) => c?.cca2 && c?.name?.common)
    .map((country) => ({
      id: country.cca2,
      name: country.name.common,
      official: country.name.official ?? country.name.common,
      capital: country.capital?.join(', ') || 'Unavailable',
      region: country.region || 'Unknown',
      subregion: country.subregion || 'Unavailable',
      population: country.population ?? 0,
      languages:
        Object.values(country.languages ?? {}).join(', ') || 'Unavailable',
      currencies:
        Object.entries(country.currencies ?? {})
          .map(([code, c]) => c.name + ' (' + code + ')')
          .join(', ') || 'Unavailable',
      flag: /^https:\/\//.test(country.flags?.png ?? '')
        ? country.flags.png
        : ''
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
export async function loadCountries() {
  const { data } = await getJSON(countryEndpoint);
  return normalizeCountries(data);
}
