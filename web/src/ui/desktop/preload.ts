/** Real resource preloading with progress. Never blocks forever: every resource has a timeout and so does the whole run. */
export const TIMING = {
  minShowMs: 1200,        // avoid a flash of the loading screen when everything is cached
  holdMs: 350,            // time the full bar stays visible
  failedHoldMs: 1600,     // extra time to read the "some files failed" note
  fadeMs: 450,
  resourceTimeoutMs: 12000,
  totalTimeoutMs: 20000,
};

export interface Resource {
  id: string;
  weight: number;
  load: () => Promise<unknown>;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function withTimeout<T>(p: Promise<T>, ms: number, id: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout loading ${id}`)), ms);
    p.then((v) => { clearTimeout(timer); resolve(v); }, (e) => { clearTimeout(timer); reject(e); });
  });
}

export interface PreloadResult { failed: string[] }

export async function runPreload(resources: Resource[], onProgress: (fraction: number) => void): Promise<PreloadResult> {
  const total = resources.reduce((s, r) => s + r.weight, 0) || 1;
  const settled = new Set<string>();
  const failed: string[] = [];
  let done = 0;
  const settle = (r: Resource, ok: boolean) => {
    if (settled.has(r.id)) return;
    settled.add(r.id);
    done += r.weight;
    if (!ok) failed.push(r.id);
    onProgress(Math.min(1, done / total));
  };
  const tasks = resources.map((r) =>
    withTimeout(Promise.resolve().then(r.load), TIMING.resourceTimeoutMs, r.id).then(
      () => settle(r, true),
      () => settle(r, false),
    ),
  );
  await Promise.race([Promise.all(tasks), sleep(TIMING.totalTimeoutMs)]);
  for (const r of resources) settle(r, false); // anything still pending after the hard limit counts as failed
  return { failed };
}
