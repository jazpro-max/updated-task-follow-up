/** Format number as Ugandan Shillings */
export function formatUGX(amount) {
  const n = Number(amount) || 0;
  return `UGX ${n.toLocaleString('en-UG', { maximumFractionDigits: 0 })}`;
}

export function formatUGXShort(amount) {
  const n = Number(amount) || 0;
  if (Math.abs(n) >= 1_000_000) {
    return `UGX ${(n / 1_000_000).toFixed(1)}M`;
  }
  if (Math.abs(n) >= 1_000) {
    return `UGX ${(n / 1_000).toFixed(1)}K`;
  }
  return formatUGX(n);
}
