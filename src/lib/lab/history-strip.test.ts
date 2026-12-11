import { describe, expect, it } from "vitest";

import {
  HISTORY_STRIP_LIMIT,
  formatHistoryNumber,
  gradientHistoryRows,
  kmeansHistoryRows,
  lastHistoryRows,
  type HistoryRow,
} from "./history-strip";

describe("history strip helper, Step 4.5", () => {
  it("shows the last five rows and keeps the first shown delta against the unseen previous row", () => {
    const rows: HistoryRow[] = Array.from({ length: 7 }, (_, index) => ({
      step: index + 1,
      parameters: `p ${index}`,
      parameterChange: "+1.0000",
      loss: 10 - index,
      lossChange: index === 0 ? null : -1,
    }));
    const shown = lastHistoryRows(rows);
    expect(HISTORY_STRIP_LIMIT).toBe(5);
    expect(shown.map((row) => row.step)).toEqual([3, 4, 5, 6, 7]);
    expect(shown[0].lossChange).toBe(-1);
  });

  it("linear rows use exact before and after parameters and signed loss change, including divergence", () => {
    const rows = gradientHistoryRows(
      [
        {
          step: 1,
          before: [0, 0],
          after: [1.5, -0.25],
          lossBefore: 10,
          lossAfter: 6,
        },
        {
          step: 2,
          before: [1.5, -0.25],
          after: [3, -1],
          lossBefore: 6,
          lossAfter: 9,
        },
      ],
      ["m", "c"],
    );
    expect(rows[0].parameters).toBe("m 0.0000 to 1.5000, c 0.0000 to -0.2500");
    expect(rows[0].parameterChange).toBe("m +1.5000, c -0.2500");
    expect(rows[0].loss).toBe(6);
    expect(rows[0].lossChange).toBe(-4);
    expect(rows[1].lossChange).toBe(3);
  });

  it("logistic rows label w and b and keep a falling log loss negative", () => {
    const rows = gradientHistoryRows(
      [
        {
          step: 1,
          before: [0, 0],
          after: [0.4, -0.1],
          lossBefore: 0.6931,
          lossAfter: 0.6,
        },
      ],
      ["w", "b"],
    );
    expect(rows[0].parameters).toContain("w 0.0000 to 0.4000");
    expect(rows[0].parameterChange).toBe("w +0.4000, b -0.1000");
    expect(rows[0].lossChange).toBeCloseTo(-0.0931, 10);
  });

  it("kmeans rows show centroid moves and WCSS change, with zero change on convergence", () => {
    const rows = kmeansHistoryRows([
      {
        step: 1,
        centroidsBefore: [
          [0, 0],
          [10, 10],
        ],
        centroidsAfter: [
          [1, -2],
          [9, 12],
        ],
        clusterSizes: [3, 4],
        wcssBefore: 50,
        wcssAfter: 35,
        converged: false,
      },
      {
        step: 2,
        centroidsBefore: [
          [1, -2],
          [9, 12],
        ],
        centroidsAfter: [
          [1, -2],
          [9, 12],
        ],
        clusterSizes: [3, 4],
        wcssBefore: 35,
        wcssAfter: 35,
        converged: true,
      },
    ]);
    expect(rows[0].parameters).toContain("C1 (1.0000, -2.0000)");
    expect(rows[0].parameterChange).toContain("C1 (+1.0000, -2.0000)");
    expect(rows[0].parameterChange).toContain("C2 (-1.0000, +2.0000)");
    expect(rows[0].lossChange).toBe(-15);
    expect(rows[1].lossChange).toBe(0);
    expect(rows[1].parameters).toContain("converged");
  });

  it("formats consistently without negative zero and keeps huge diverged values readable", () => {
    expect(formatHistoryNumber(-0.00001)).toBe("0.0000");
    expect(formatHistoryNumber(0, 4, true)).toBe("0.0000");
    expect(formatHistoryNumber(-1.25, 4, true)).toBe("-1.2500");
    expect(formatHistoryNumber(123456)).toBe("1.2346e+5");
    expect(formatHistoryNumber(Number.POSITIVE_INFINITY)).toBe("infinity");
  });
});
