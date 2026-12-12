export const toQuery = (params: object) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v !== undefined && v !== '' && q.set(k, String(v)));
  return `?${q.toString()}`;
};

// Largest page asked for when collecting a whole list (the contract's maximum page size is still TBD, §11).
const FETCH_ALL_PAGE_SIZE = 100;

/** Loads every page of a paginated list, for printouts and other whole-list views. */
export async function fetchAllPages<T>(load: (page: number, pageSize: number) => Promise<{ data: T[]; pagination: { total_pages: number } }>): Promise<T[]> {
  const first = await load(1, FETCH_ALL_PAGE_SIZE);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.pagination.total_pages - 1) }, (_, i) => load(i + 2, FETCH_ALL_PAGE_SIZE)),
  );
  return [first, ...rest].flatMap((p) => p.data);
}
