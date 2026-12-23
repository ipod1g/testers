import { useCallback, useState } from "react";
import { AdventCalendar } from "./advent/AdventCalendar";

/** Demo page: the slider fakes the date, so every state can be tried any time of year. */
function App() {
  const [previewDay, setPreviewDay] = useState<number | null>(null);

  const getNow = useCallback(() => {
    const now = new Date();
    if (previewDay !== null) now.setMonth(11, previewDay);
    return now;
  }, [previewDay]);

  const shown = getNow();

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-10 px-6">
      <div>
        <h1 className="text-4xl font-medium tracking-[-0.04em] text-balance sm:text-5xl">
          There's a gift in the corner.
        </h1>
        <p className="mt-4 text-lg text-pretty text-muted">
          Open it to unwrap the advent calendar. Each door hides a page of the Motion docs.
        </p>
      </div>

      <div className="rounded-2xl bg-card p-4 shadow-raised">
        <div className="flex h-7 items-center justify-between text-sm">
          <label htmlFor="day" className="text-muted">
            Pretend it's{" "}
            <span className="font-medium text-paper tabular-nums">
              {shown.toLocaleDateString("en", { month: "long", day: "numeric" })}
            </span>
          </label>
          {previewDay !== null && (
            <button
              type="button"
              onClick={() => setPreviewDay(null)}
              className="rounded-lg bg-lift px-2.5 py-1 text-[13px] font-medium"
            >
              Use today
            </button>
          )}
        </div>
        <input
          id="day"
          type="range"
          min={1}
          max={25}
          value={shown.getMonth() === 11 ? Math.min(shown.getDate(), 25) : 1}
          onChange={(e) => setPreviewDay(e.target.valueAsNumber)}
          className="mt-3 w-full accent-ribbon-light"
        />
      </div>

      <AdventCalendar getNow={getNow} />
    </main>
  );
}

export default App;
