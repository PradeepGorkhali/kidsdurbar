export function formatCurrency(amount, symbol = 'NPR ') {
  return `${symbol}${Number(amount || 0).toLocaleString('en-US')}`;
}
