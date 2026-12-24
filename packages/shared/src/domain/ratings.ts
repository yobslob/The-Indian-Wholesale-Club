/** D-239: whose stars these are, under the average on the website and in the app. */
export const ratingsFrom = (count: number): string =>
  count === 1 ? 'From 1 customer who received it' : `From ${count.toLocaleString('en-US')} customers who received it`;
