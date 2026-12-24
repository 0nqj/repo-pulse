import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const dataPath = resolve("public/data/snapshots.json");
export const timeZone = "America/Sao_Paulo";
const calendar = new Intl.DateTimeFormat("en-CA", {
  timeZone, year: "numeric", month: "2-digit", day: "2-digit",
});
export const localDay = (timestamp) => calendar.format(new Date(timestamp));

export async function readSnapshots() {
  try {
    return JSON.parse(await readFile(dataPath, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return [];
  }
}

async function github(path) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("GITHUB_TOKEN não está disponível para consultar a API.");
  const apiUrl = process.env.GITHUB_API_URL ?? "https://api.github.com";
  const response = await fetch(`${apiUrl}${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "User-Agent": "repo-pulse-transparent-metrics",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });
  if (!response.ok) throw new Error(`GitHub API respondeu ${response.status} em ${path}.`);
  return response.json();
}

export async function collectMetrics({ expectedDay, manualRunId } = {}) {
  const repository = process.env.GITHUB_REPOSITORY;
  if (!repository || !repository.includes("/")) {
    throw new Error("GITHUB_REPOSITORY deve estar no formato owner/repository.");
  }

  const snapshots = await readSnapshots();
  const last = snapshots.at(-1);
  if (last && Date.now() - Date.parse(last.collectedAt) < 60_000) return null;
  if (manualRunId && snapshots.some((row) => row.manualRunId === manualRunId)) return null;

  const repo = await github(`/repos/${repository}`);
  const branch = await github(`/repos/${repository}/branches/${encodeURIComponent(repo.default_branch)}`);
  const now = new Date();
  if (expectedDay && localDay(now) !== expectedDay) return null;

  const collectedAt = now.toISOString();
  snapshots.push({
    automated: true,
    branchHead: branch.commit.sha,
    collectedAt,
    defaultBranch: repo.default_branch,
    forks: repo.forks_count,
    language: repo.language,
    ...(manualRunId && { manualRunId }),
    openItems: repo.open_issues_count,
    repository,
    sizeKb: repo.size,
    source: "github-api",
    stars: repo.stargazers_count,
    subscribers: repo.subscribers_count,
  });

  await mkdir(dirname(dataPath), { recursive: true });
  await writeFile(dataPath, `${JSON.stringify(snapshots.slice(-3600), null, 2)}\n`, "utf8");
  console.log(`Leitura registrada em ${collectedAt} com dados da API do GitHub.`);
  return collectedAt;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await collectMetrics();
}
