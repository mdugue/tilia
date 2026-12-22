/** Letters to change, add or leave out to make one text the other. */
export const editDistance = (a: string, b: string): number => {
  let before = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let row = 0; row < a.length; row += 1) {
    const current = [row + 1];
    for (let column = 1; column <= b.length; column += 1) {
      current.push(
        Math.min(
          (before[column] ?? 0) + 1,
          (current[column - 1] ?? 0) + 1,
          (before[column - 1] ?? 0) + (a[row] === b[column - 1] ? 0 : 1)
        )
      );
    }
    before = current;
  }
  return before.at(-1) ?? 0;
};
