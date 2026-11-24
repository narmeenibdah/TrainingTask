export const currencies = ['USD', 'EUR', 'GBP'];
export const defaultBusiness = Object.freeze({ name: 'Studio Bloom', opens: '09:00', closes: '18:00', currency: 'USD' });
export function businessPreferences(data) {
  return { ...defaultBusiness, ...data.business };
}
