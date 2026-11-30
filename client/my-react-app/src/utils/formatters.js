/**
 * Indian Rupee formatter.
 * Formats numeric rent using Indian numbering: ₹15,000
 */
export function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

/**
 * Formats an ISO date string (YYYY-MM-DD or full timestamp) to DD/MM/YYYY.
 * Parses date-only strings as local dates to avoid timezone off-by-one shifts.
 * Returns "—" if the input is invalid or empty.
 */
export function formatDateDDMMYYYY(dateInput) {
  if (!dateInput) return "—";

  let d;
  const str = String(dateInput).trim();

  // Date-only (YYYY-MM-DD) or UTC-midnight ISO string (YYYY-MM-DDT00:00:00...) → parse as local date to avoid off-by-one shifts
  const dateOnlyMatch = str.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:$|T00:00:00(?:\.\d+)?(?:Z|[+-]00:00)?$)/
  );
  if (dateOnlyMatch) {
    const [, y, m, day] = dateOnlyMatch;
    d = new Date(Number(y), Number(m) - 1, Number(day));
  } else {
    d = new Date(str);
  }

  if (isNaN(d.getTime())) return "—";

  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}
