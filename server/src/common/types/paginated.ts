// The body of every paginated list: { items, total, page, pageSize }
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
