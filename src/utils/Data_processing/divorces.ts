// =====================================================================
// Divorces data: type and loading.
// TEMPORARY: public/data/divorces_partial.json is partial sample data
// (a few localities, yearly). Like the other domains, it will later
// come from the server - keep the rest of the code unaware of the source.
// =====================================================================

/** One row of public/data/divorces_partial.json. */
export interface DivorceRow {
  locality: string; // a locality name, or REST_OF_LOCALITIES
  count: number;
  year: number;
}

/** Not a real locality: the sum of all localities that are not listed separately. */
export const REST_OF_LOCALITIES = "שאר היישובים";

export async function loadDivorces(): Promise<DivorceRow[]> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/divorces_partial.json`);
  if (!res.ok) {
    throw new Error(`Failed to load divorces data (${res.status})`);
  }
  return res.json();
}
