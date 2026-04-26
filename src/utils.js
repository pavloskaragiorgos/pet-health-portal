export function toGreekUpperNoTonos(str) {
  if (!str) return "";
  
  // First uppercase the string
  let result = str.toUpperCase();
  
  // Then normalize to NFD and remove combining diacritical marks
  result = result
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  
  return result;
}

export function isoToday() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function isoNDaysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}