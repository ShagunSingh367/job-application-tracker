const test = require("node:test");
const assert = require("node:assert");
const logic = require("../js/logic.js");

const sample = () => [
  logic.createApplication({ company: "Acme", role: "Intern", status: "Applied", dateApplied: "2026-12-20" }),
  logic.createApplication({ company: "Beta Labs", role: "Developer", status: "Interview", dateApplied: "2026-12-22", location: "Noida" }),
  logic.createApplication({ company: "Acme", role: "QA Intern", status: "Rejected", dateApplied: "2026-12-18" }),
];

test("createApplication trims and defaults status/date", () => {
  const app = logic.createApplication({ company: "  Acme ", role: " Intern " }, new Date("2026-12-22T10:00:00Z"));
  assert.strictEqual(app.company, "Acme");
  assert.strictEqual(app.status, "Applied");
  assert.strictEqual(app.dateApplied, "2026-12-22");
  assert.ok(app.id);
});

test("createApplication rejects missing company or role", () => {
  assert.throws(() => logic.createApplication({ role: "Intern" }), /Company/);
  assert.throws(() => logic.createApplication({ company: "Acme" }), /Role/);
});

test("invalid status falls back to Applied", () => {
  assert.strictEqual(logic.createApplication({ company: "A", role: "R", status: "Nope" }).status, "Applied");
});

test("filter by status and search text", () => {
  const apps = sample();
  assert.strictEqual(logic.filterApplications(apps, { status: "Interview" }).length, 1);
  assert.strictEqual(logic.filterApplications(apps, { query: "acme" }).length, 2);
  assert.strictEqual(logic.filterApplications(apps, { query: "noida" }).length, 1);
  assert.strictEqual(logic.filterApplications(apps, { status: "All", query: "" }).length, 3);
});

test("sort newest, oldest and by company", () => {
  const apps = sample();
  assert.strictEqual(logic.sortApplications(apps, "newest")[0].company, "Beta Labs");
  assert.strictEqual(logic.sortApplications(apps, "oldest")[0].dateApplied, "2026-12-18");
  assert.strictEqual(logic.sortApplications(apps, "company")[0].company, "Acme");
});

test("countByStatus counts pipeline stages", () => {
  const counts = logic.countByStatus(sample());
  assert.deepStrictEqual(
    { Total: counts.Total, Applied: counts.Applied, Interview: counts.Interview, Offer: counts.Offer },
    { Total: 3, Applied: 1, Interview: 1, Offer: 0 });
});

test("follow-up due only for open applications past the date", () => {
  const today = new Date("2026-12-22T10:00:00Z");
  const due = logic.createApplication({ company: "A", role: "R", followUpDate: "2026-12-21" });
  const closed = logic.createApplication({ company: "A", role: "R", status: "Rejected", followUpDate: "2026-12-21" });
  assert.strictEqual(logic.isFollowUpDue(due, today), true);
  assert.strictEqual(logic.isFollowUpDue(closed, today), false);
});

test("CSV export escapes commas and quotes", () => {
  const apps = [logic.createApplication({ company: 'Acme, "Inc"', role: "Intern", dateApplied: "2026-12-20" })];
  const csv = logic.toCSV(apps);
  assert.ok(csv.startsWith("Company,Role,Location,Status"));
  assert.ok(csv.includes('"Acme, ""Inc"""'));
});
