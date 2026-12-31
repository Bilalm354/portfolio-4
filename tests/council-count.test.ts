import { afterEach, describe, expect, it, vi } from "vitest";
import { BIN_DAY_COUNCILS, binDayResult, getProject } from "@/content/projects";
import { fetchCouncilCount, parseCouncilCount } from "@/lib/council-count";

afterEach(() => vi.unstubAllGlobals());

describe("Bin Day council count", () => {
  it("reads a believable count", () => {
    expect(parseCouncilCount({ councils: 15 })).toBe(15);
  });

  it("rejects anything else", () => {
    for (const body of [null, {}, "15", { councils: "15" }, { councils: 0 }, { councils: 1.5 }, { councils: 5000 }]) {
      expect(parseCouncilCount(body), JSON.stringify(body)).toBeNull();
    }
  });

  it("returns the live count when Bin Day answers", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ councils: 15 })));
    expect(await fetchCouncilCount()).toBe(15);
  });

  it("returns null when Bin Day is down, so the page falls back to the content", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "unavailable" }, { status: 503 })));
    expect(await fetchCouncilCount()).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("offline"))));
    expect(await fetchCouncilCount()).toBeNull();
    expect(getProject("bin-day")?.result).toBe(binDayResult(BIN_DAY_COUNCILS));
  });
});
