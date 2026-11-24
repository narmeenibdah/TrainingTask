const billingInputs = document.querySelectorAll('input[name="billing"]');
const prices = document.querySelectorAll('[data-monthly]');
const billingStatus = document.querySelector('#billing-status');
const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  trailingZeroDisplay: 'stripIfInteger',
});

function updateBilling(announce = false) {
  const yearly = billingInputs[1].checked;
  const amounts = [];
  for (const price of prices) {
    const monthly = Number(price.dataset.monthly);
    const discounted = monthly * 0.8;
    price.textContent = usd.format(yearly ? discounted : monthly);
    price.closest('.plan').querySelector('.billing-detail').textContent = yearly
      ? `${usd.format(discounted * 12)} billed yearly`
      : 'Billed monthly';
    amounts.push(price.textContent);
  }
  if (announce) {
    billingStatus.textContent = `${yearly ? 'Yearly' : 'Monthly'} prices per month: Starter ${amounts[0]}, Professional ${amounts[1]}, Premium ${amounts[2]}.`;
  }
}

for (const input of billingInputs) {
  input.addEventListener('change', () => updateBilling(true));
}
window.addEventListener('pageshow', () => updateBilling());
