import { DurableObject } from "cloudflare:workers";

import { isUsageDate, isUsageMetric, usageDay } from "./usage-rules";

export interface UsageBindings {
  USAGE?: DurableObjectNamespace;
}

/** One object per UTC day, holding `metric -> count`. */
export class Usage extends DurableObject {
  async increment(metrics: string[]): Promise<void> {
    const valid = metrics.filter(isUsageMetric);
    if (valid.length === 0) return;
    const current = await this.ctx.storage.get<number>(valid);
    const next: Record<string, number> = {};
    for (const metric of valid) next[metric] = (current.get(metric) || 0) + 1;
    await this.ctx.storage.put(next);
  }

  async snapshot(): Promise<Record<string, number>> {
    const entries = await this.ctx.storage.list<number>();
    return Object.fromEntries(entries);
  }
}

function usageStub(env: UsageBindings, date: string) {
  return env.USAGE!.get(env.USAGE!.idFromName(`day:${date}`)) as DurableObjectStub<Usage>;
}

/** Best-effort: never throws, so counting can't break signaling. */
export async function countUsage(env: UsageBindings, metrics: string[]): Promise<void> {
  if (!env.USAGE) return;
  try {
    await usageStub(env, usageDay()).increment(metrics);
  } catch {
    // ignore
  }
}

export async function readUsage(env: UsageBindings, date: string): Promise<Record<string, number>> {
  if (!env.USAGE || !isUsageDate(date)) return {};
  return usageStub(env, date).snapshot();
}
