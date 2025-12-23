/**
 * Formats a number as a percentage with specified decimal places
 */
export function formatPercentage(value, decimals = 2) {
  const sign = value >= 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}%`;
}

/**
 * Formats a date for display
 */
export function formatDate(date) {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

/**
 * Formats a number as currency
 */
export function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

/**
 * Gets color class for returns (green for positive, red for negative)
 */
export function getReturnColorClass(value) {
  return value >= 0 ? 'positive' : 'negative';
}

/**
 * Transforms trailing returns for table display
 */
export function transformTrailingReturnsForTable(returns) {
  return [
    { period: 'YTD', value: returns.ytd, formatted: formatPercentage(returns.ytd) },
    { period: '1M', value: returns['1m'], formatted: formatPercentage(returns['1m']) },
    { period: '3M', value: returns['3m'], formatted: formatPercentage(returns['3m']) },
    { period: '6M', value: returns['6m'], formatted: formatPercentage(returns['6m']) },
    { period: '1Y', value: returns['1y'], formatted: formatPercentage(returns['1y']) },
    { period: '3Y', value: returns['3y'], formatted: formatPercentage(returns['3y']) },
    { period: '5Y', value: returns['5y'], formatted: formatPercentage(returns['5y']) }
  ];
}

/**
 * Prepares chart data from portfolio data
 */
export function prepareChartData(data) {
  return data.map(item => ({
    date: formatDate(item.date),
    nav: item.nav,
    drawdown: item.drawdown || 0
  }));
}

