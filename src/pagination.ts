/** What every paged operation returns. */
export interface Page<Row> {
  items: readonly Row[];
  count: number;
}

const pageSize = 100;

/** Yield every row, reading pages as needed: `paginate((page) => client.listOrders({ is_paid: true, ...page }))`. */
export async function* paginate<Row>(readPage: (page: { limit: number; offset: number }) => Promise<Page<Row>>): AsyncGenerator<Row, void, void> {
  for (let offset = 0; ; ) {
    const { items, count } = await readPage({ limit: pageSize, offset });
    yield* items;
    offset += items.length;
    if (items.length === 0 || offset >= count) return;
  }
}
