/**
 * History labels only. There is no TestRun store, so these rows are not a
 * series and must not be drawn as a comparable trend.
 */

export const HISTORY_SAMPLE_ROWS = [
  {
    id: "label-a",
    label: "Sample diagnosis label",
    when: "Not a stored date",
    note: "Illustrative row. No TestRun was saved. This row cannot be compared with another period.",
  },
  {
    id: "label-b",
    label: "Another sample label",
    when: "Not a stored date",
    note: "A second illustrative row is still not a trend.",
  },
] as const;
