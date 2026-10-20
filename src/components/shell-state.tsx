export const SHELL_STATES = ["sample", "empty", "loading", "partial", "failed"] as const;

export type ShellState = (typeof SHELL_STATES)[number];

const LABELS: Record<ShellState, string> = {
  sample: "Sample",
  empty: "Empty",
  loading: "Loading",
  partial: "Partial",
  failed: "Failed",
};

export function ShellStateSwitch({
  value,
  onChange,
}: {
  value: ShellState;
  onChange: (next: ShellState) => void;
}) {
  return (
    <fieldset className="flex flex-wrap items-center gap-2">
      <legend className="text-xs font-medium text-[#5c5878]">Shell state</legend>
      <div className="flex flex-wrap gap-1">
        {SHELL_STATES.map((state) => {
          const selected = value === state;
          return (
            <button
              key={state}
              type="button"
              aria-pressed={selected}
              className={`rounded-full px-3 py-1 text-xs font-medium ${selected ? "bg-[#5347f5] text-white" : "bg-white text-[#5c5878] ring-1 ring-[#e7e4f4]"}`}
              onClick={() => onChange(state)}
            >
              {LABELS[state]}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
