import assert from "node:assert/strict";
import test from "node:test";
import { collectionPlan, runSession } from "../scripts/collection-session.mjs";

const repository = "octo/repo";
const at = (date, hour) => new Date(date + "T" + hour + ":00-03:00");

test("sorteia uma meta estável por dia local e aumenta a cota até o fim do dia", () => {
  const targets = new Set();
  for (let day = 1; day <= 31; day++) {
    const date = "2026-12-" + String(day).padStart(2, "0");
    const morning = collectionPlan(repository, at(date, "08:00"));
    const midday = collectionPlan(repository, at(date, "13:00"));
    const late = collectionPlan(repository, at(date, "23:59"));
    assert.equal(late.day, date);
    assert.equal(morning.target, late.target);
    assert.equal(midday.target, late.target);
    assert.ok(12 <= late.target && late.target <= 20);
    assert.ok(morning.due < midday.due && midday.due < late.due);
    assert.equal(late.due, late.target);
    targets.add(late.target);
  }
  assert.ok(targets.size > 1);
});

test("um único disparo tardio recupera o dia com leituras espaçadas e uma repetição não duplica", async () => {
  let now = at("2026-12-23", "18:30");
  const countAtStart = 2;
  const observations = [];
  const waits = [];
  const operations = {
    repository,
    now: () => now,
    count: () => countAtStart + observations.length,
    record: () => { observations.push(now); return true; },
    wait: (seconds) => {
      waits.push(seconds);
      now = new Date(now.getTime() + seconds * 1000);
    },
  };
  const target = collectionPlan(repository, now).target;
  await runSession(operations);
  assert.equal(observations.length, target - countAtStart);
  assert.equal(waits.length, observations.length - 1);
  assert.ok(waits.every((seconds) => seconds >= 60 && seconds <= 180));
  await runSession(operations);
  assert.equal(observations.length, target - countAtStart);
});

test("não completa a cota de ontem depois da meia-noite", async () => {
  let now = at("2026-12-23", "23:59");
  let records = 0;
  await runSession({
    repository, now: () => now, count: () => records,
    record: () => { records++; return true; },
    wait: () => { now = at("2026-12-24", "00:02"); },
  });
  assert.equal(records, 1);
});
