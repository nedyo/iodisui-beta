// Small GitHub REST helpers shared by gate-guard and the report. No dependencies; uses the runner's fetch.
const api = process.env.GITHUB_API_URL || "https://api.github.com";
const repo = process.env.GITHUB_REPOSITORY;

export async function gh(path, { method = "GET", body } = {}) {
  const res = await fetch(`${api}/repos/${repo}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      "content-type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

export async function ghAll(path) {
  const out = [];
  for (let page = 1; ; page++) {
    const batch = await gh(`${path}${path.includes("?") ? "&" : "?"}per_page=100&page=${page}`);
    out.push(...batch);
    if (batch.length < 100) return out;
  }
}

// The PR this run is about: the event's PR, or the open PR whose head is the given commit (workflow_dispatch runs).
export async function findPullRequest(sha) {
  const number = Number(process.env.PR_NUMBER);
  if (number) return gh(`/pulls/${number}`);
  const prs = await gh(`/commits/${sha}/pulls`);
  return prs.find((p) => p.state === "open" && p.head.sha === sha) ?? null;
}
