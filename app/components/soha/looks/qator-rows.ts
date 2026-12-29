/**
 * Rows of a wall of `n` products: two large first, then four in a row, and a
 * last row of three or two, so that none has a hole. Three or four in all
 * stand in one row.
 */
export function wallRows(n: number): number[] {
  if (n <= 4) return n > 0 ? [n] : [];
  return [2, ...restRows(n - 2)];
}

/** The rows of a product's photos: the first two large, one or three laid out by the stylesheet. */
export function photoRows(n: number): number[] {
  return n < 4 ? (n > 0 ? [n] : []) : [2, ...restRows(n - 2)];
}

function restRows(n: number): number[] {
  const rows: number[] = [];
  let left = n;
  while (left > 0) {
    const row = left === 5 ? 3 : Math.min(left, 4);
    rows.push(row);
    left -= row;
  }
  return rows;
}

/** For each of the `n` places, how many share its row. */
export const perRow = (rows: number[]): number[] => rows.flatMap((row) => Array<number>(row).fill(row));
