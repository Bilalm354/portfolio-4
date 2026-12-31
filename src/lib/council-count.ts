import { cacheLife } from "next/cache";
import { BIN_DAY_COUNCILS, binDayResult } from "@/content/projects";
import type { Project } from "@/content/types";

const STATS_URL = "https://www.binday.org/api/stats";
const MONTH = 60 * 60 * 24 * 30;

/** The count in Bin Day's answer, or null if it isn't a believable number. The UK has fewer than 400 councils. */
export function parseCouncilCount(body: unknown): number | null {
  const councils = (body as { councils?: unknown } | null)?.councils;
  return typeof councils === "number" && Number.isInteger(councils) && councils > 0 && councils < 400 ? councils : null;
}

/** Asks Bin Day for its live council count. Null if it doesn't answer properly within three seconds. */
export async function fetchCouncilCount(): Promise<number | null> {
  try {
    const response = await fetch(STATS_URL, { signal: AbortSignal.timeout(3000) });
    return response.ok ? parseCouncilCount(await response.json()) : null;
  } catch {
    return null;
  }
}

/** Refreshed hourly. If Bin Day is down, uses the number in the content and tries again after ten minutes. */
async function councilCount(): Promise<number> {
  "use cache";
  const live = await fetchCouncilCount();
  cacheLife({ stale: 300, revalidate: live === null ? 600 : 3600, expire: MONTH });
  return live ?? BIN_DAY_COUNCILS;
}

/** A project's result line, with Bin Day's council count kept live. */
export async function projectResult(project: Project): Promise<string | undefined> {
  return project.slug === "bin-day" ? binDayResult(await councilCount()) : project.result;
}
