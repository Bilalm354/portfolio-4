import { cacheLife } from "next/cache";
import { BIN_DAY_COUNCILS, binDayResult } from "@/content/projects";
import type { Project } from "@/content/types";

const STATS_URL = "https://www.binday.org/api/stats";
const MONTH = 60 * 60 * 24 * 30;

export interface BinDayStats {
  councils: number;
  /** Reminder texts sent so far, if Bin Day says. */
  reminders?: number;
}

const isCount = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value > 0;

/** Bin Day's numbers, or null if the council count isn't believable. The UK has fewer than 400 councils. */
export function parseStats(body: unknown): BinDayStats | null {
  const { councils, reminders } = (body ?? {}) as { councils?: unknown; reminders?: unknown };
  if (!isCount(councils) || councils >= 400) return null;
  return isCount(reminders) ? { councils, reminders } : { councils };
}

/** Asks Bin Day for its live numbers. Null if it doesn't answer properly within three seconds. */
export async function fetchStats(): Promise<BinDayStats | null> {
  try {
    const response = await fetch(STATS_URL, { signal: AbortSignal.timeout(3000) });
    return response.ok ? parseStats(await response.json()) : null;
  } catch {
    return null;
  }
}

/** Refreshed hourly. If Bin Day is down, uses the council count in the content and tries again after ten minutes. */
async function binDayStats(): Promise<BinDayStats> {
  "use cache";
  const live = await fetchStats();
  cacheLife({ stale: 300, revalidate: live === null ? 600 : 3600, expire: MONTH });
  return live ?? { councils: BIN_DAY_COUNCILS };
}

/** A project's result line, with Bin Day's numbers kept live. */
export async function projectResult(project: Project): Promise<string | undefined> {
  if (project.slug !== "bin-day") return project.result;
  const { councils, reminders } = await binDayStats();
  return binDayResult(councils, reminders);
}
