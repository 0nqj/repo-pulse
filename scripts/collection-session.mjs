import { execFileSync } from "node:child_process";
import { createHash, randomInt } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { collectMetrics, localDay, readSnapshots, timeZone } from "./collect-metrics.mjs";

const clock = new Intl.DateTimeFormat("pt-BR", {
  timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function collectionPlan(repository, instant) {
  const day = localDay(instant);
  // O mesmo repositório retoma a mesma meta após atrasos e reexecuções.
  const seed = createHash("sha256").update(repository + "/" + day).digest();
  const target = 12 + seed.readUInt32BE() % 9;
  const hour = Number(clock.format(instant).slice(0, 2));
  const stage = hour < 13 ? 1 : hour < 18 ? 2 : 3;
  return { day, target, due: Math.ceil(target * stage / 3) };
}

export async function runSession({ repository, single = false, now, count, record, wait }) {
  const { day, due, target } = collectionPlan(repository, now());
  const limit = single ? target : due;
  console.log(`Meta de ${day}: ${target} leituras. Limite desta sessão: ${limit}.`);
  while (localDay(now()) === day) {
    const current = await count(day);
    if (current >= limit || localDay(now()) !== day) return;
    const added = await record(day);
    if (single || (added && current + 1 >= limit)) return;
    await wait(randomInt(60, 181));
  }
}

function git(...args) {
  execFileSync("git", args, { stdio: "inherit" });
}

async function record(day, manualRunId) {
  const collectedAt = await collectMetrics({ expectedDay: day, manualRunId });
  if (!collectedAt) return false;
  const owner = process.env.GITHUB_REPOSITORY_OWNER;
  const ownerId = process.env.GITHUB_REPOSITORY_OWNER_ID;
  const author = `${owner} <${ownerId}+${owner}@users.noreply.github.com>`;
  const localTime = clock.format(new Date(collectedAt));
  git("add", "--", "public/data/snapshots.json");
  git("commit", "--author", author,
    "-m", `chore(metrics): record ${localTime} repository snapshot [bot]`,
    "-m", `GitHub Actions collected these metrics from the GitHub API at ${collectedAt}.`);
  try {
    git("push", "origin", "HEAD:main");
  } catch {
    git("pull", "--rebase", "origin", "main");
    git("push", "origin", "HEAD:main");
  }
  return true;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const single = process.argv.includes("--single");
  git("config", "user.name", "github-actions[bot]");
  git("config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com");
  await runSession({
    repository: process.env.GITHUB_REPOSITORY,
    single,
    now: () => new Date(),
    count: async (day) => {
      git("pull", "--ff-only", "origin", "main");
      const snapshots = await readSnapshots();
      return snapshots.filter((row) => localDay(row.collectedAt) === day).length;
    },
    record: (day) => record(day, single ? process.env.GITHUB_RUN_ID : undefined),
    wait: (seconds) => setTimeout(seconds * 1000),
  });
}
