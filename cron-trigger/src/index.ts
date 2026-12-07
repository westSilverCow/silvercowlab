interface Env {
  GITHUB_PAT?: string;
}

interface ScheduledController {
  cron: string;
  scheduledTime: number;
  noRetry(): void;
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

const GITHUB_OWNER = "westSilverCow";
const GITHUB_REPO = "silvercowlab";
const WORKFLOW_FILE = "daily-scan.yml";

function githubHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "silvercowlab-cron-worker",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
  };
}

async function hasRecentOrActiveRun(token: string): Promise<boolean> {
  const url = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/actions/workflows/${WORKFLOW_FILE}/runs?per_page=3`;
  const res = await fetch(url, { headers: githubHeaders(token) });
  if (!res.ok) {
    console.log(`Could not query recent runs: ${res.status}`);
    return false;
  }
  const data = (await res.json()) as {
    workflow_runs?: Array<{ status?: string; created_at?: string }>;
  };
  const nowMs = Date.now();
  for (const run of data.workflow_runs || []) {
    if (run.status === "in_progress" || run.status === "queued" || run.status === "waiting") {
      return true;
    }
    if (run.created_at) {
      const ageMs = nowMs - Date.parse(run.created_at);
      // Skip if a run already triggered within the last 3 hours (e.g. GitHub schedule backup)
      if (Number.isFinite(ageMs) && ageMs >= 0 && ageMs < 3 * 60 * 60 * 1000) {
        return true;
      }
    }
  }
  return false;
}

async function triggerDailyWorkflow(token: string): Promise<void> {
  if (await hasRecentOrActiveRun(token)) {
    console.log("Workflow already active or triggered within 3h; skipping duplicate dispatch.");
    return;
  }

  const dispatchUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/actions/workflows/${WORKFLOW_FILE}/dispatches`;
  const res = await fetch(dispatchUrl, {
    method: "POST",
    headers: githubHeaders(token),
    body: JSON.stringify({ ref: "main" }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub dispatch failed (${res.status}): ${text}`);
  }
  console.log("Dispatched daily-scan.yml cleanly.");
}

const worker = {
  async fetch(): Promise<Response> {
    return new Response(
      JSON.stringify({
        ok: true,
        service: "silvercowlab-cron",
        schedule: "20 7 * * 1-5 (16:20 KST Mon-Fri)",
      }),
      {
        status: 200,
        headers: { "content-type": "application/json; charset=utf-8" },
      }
    );
  },

  async scheduled(
    _controller: ScheduledController,
    env: Env,
    ctx: ExecutionContext
  ): Promise<void> {
    if (!env.GITHUB_PAT) {
      console.error("GITHUB_PAT secret is not configured on silvercowlab-cron.");
      return;
    }
    ctx.waitUntil(triggerDailyWorkflow(env.GITHUB_PAT));
  },
};

export default worker;
