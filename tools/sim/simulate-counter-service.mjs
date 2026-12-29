import { pathToFileURL } from "node:url";
import { financed } from "./simulate-finance.mjs";
import { openRush } from "./simulate-open.mjs";
import { aisleWalk } from "./simulate-aisle.mjs";
import { afterStock } from "../../src/labor.js";

export function service(previous, seconds, observe, equipment = [], finishHalf = false) {
  const walk = aisleWalk();
  let restarts = 0;
  const run = openRush(previous, true, Infinity, seconds, null, true, {
    walk,
    timed: 0,
    equipment,
    finishHalf,
    observe,
    afterAction(s, id) {
      if (id === "大口阀" && s.jug.running && s.jug.dock.tea) restarts++;
    },
  });
  const s = run.closed;
  const receipt = s.phase === "closed" && s.history[0];
  if (!receipt)
    throw Error(JSON.stringify([run.stuck, run.remaining, run.net]));
  const adjusted = afterStock([receipt]);
  return {
    seconds,
    cups: run.served,
    atCut: run.salesAtCut,
    secondsToFinish: run.time,
    metres: walk.metres(),
    pumped: receipt.pumpFills ?? 0,
    restarts,
    missed: run.missed,
    errors: run.errors,
    spilled: receipt.spilled,
    cash: run.net,
    adjusted: adjusted && adjusted.total / 100,
    wasteTea: Math.round(receipt.wasteTea),
  };
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const rows = [];
  const grid = process.argv.includes("--grid");
  const windows = grid
    ? Array.from({ length: 13 }, (_, i) => 150 + i * 75)
    : [300, 600, 900];
  if (process.argv.includes("--half")) {
    const { s } = financed(false);
    for (const seconds of windows)
      for (const half of ["整升", "半升", "收尾换档", "提示换档", "整组拆退"])
        rows.push({
          half,
          ...service(s, seconds, undefined, half === "半升" ? ["半升档"] : [], half === "整组拆退" ? "split" : half === "提示换档" ? "hint" : half === "收尾换档"),
        });
  } else for (const buffer of grid ? [25] : [25, Infinity]) {
    const { s } = financed(false, buffer);
    for (const seconds of windows)
      rows.push({ pump: !!s.press?.pump, ...service(s, seconds) });
  }
  console.table(rows);
}
