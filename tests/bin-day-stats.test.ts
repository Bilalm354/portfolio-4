import { afterEach, describe, expect, it, vi } from "vitest";
import { BIN_DAY_COUNCILS, binDayResult, getProject } from "@/content/projects";
import { fetchStats, parseStats } from "@/lib/bin-day-stats";

afterEach(() => vi.unstubAllGlobals());

describe("Bin Day's live numbers", () => {
  it("reads believable counts", () => {
    expect(parseStats({ councils: 15, reminders: 1200 })).toEqual({ councils: 15, reminders: 1200 });
  });

  it("still uses the council count when the reminder count is missing or odd", () => {
    for (const reminders of [undefined, "61", 0, -1, 1.5]) {
      expect(parseStats({ councils: 15, reminders }), String(reminders)).toEqual({ councils: 15 });
    }
  });

  it("rejects an unbelievable council count", () => {
    for (const body of [null, {}, "15", { councils: "15" }, { councils: 0 }, { councils: 1.5 }, { councils: 5000 }]) {
      expect(parseStats(body), JSON.stringify(body)).toBeNull();
    }
  });

  it("returns the live numbers when Bin Day answers", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ councils: 15, reminders: 61 })));
    expect(await fetchStats()).toEqual({ councils: 15, reminders: 61 });
  });

  it("returns null when Bin Day is down, so the page falls back to the content", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "unavailable" }, { status: 503 })));
    expect(await fetchStats()).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("offline"))));
    expect(await fetchStats()).toBeNull();
    expect(getProject("bin-day")?.result).toBe(binDayResult(BIN_DAY_COUNCILS));
  });

  it("only mentions reminders when the number is known", () => {
    expect(binDayResult(14, 1200)).toBe("Live across 14 UK councils, with 1,200 reminder texts sent and daily accuracy checks");
    expect(binDayResult(14)).toBe("Live across 14 UK councils with daily accuracy checks");
  });
});
