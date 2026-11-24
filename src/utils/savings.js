export function toKobo(value) {
  const text = String(value).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(text)) throw new Error('Enter a valid amount with up to two decimal places.');
  const amount = Math.round(Number(text) * 100);
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Enter an amount greater than zero.');
  return amount;
}
export function savingsDays(date, now = new Date()) {
  const end = new Date(date + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(end.getTime()) || end.toISOString().slice(0, 10) !== date) throw new Error('Choose a valid target date.');
  const start = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((end.getTime() - start) / 86400000);
  if (!Number.isFinite(days) || days < 90) throw new Error('Choose a target date at least 90 days away.');
  return days;
}
