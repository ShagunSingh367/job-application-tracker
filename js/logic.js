/* Pure logic for the Job Application Tracker.
   No DOM code here, so it can be unit-tested with Node (tests/logic.test.js)
   and also loaded directly in the browser. */
(function (global) {
  "use strict";

  var STATUSES = ["Applied", "Screening", "Interview", "Offer", "Rejected"];

  function createApplication(input, now) {
    input = input || {};
    var company = String(input.company || "").trim();
    var role = String(input.role || "").trim();
    if (!company) throw new Error("Company is required.");
    if (!role) throw new Error("Role is required.");
    var status = STATUSES.indexOf(input.status) >= 0 ? input.status : "Applied";
    var dateApplied = input.dateApplied || (now || new Date()).toISOString().slice(0, 10);
    return {
      id: input.id || "app-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      company: company,
      role: role,
      location: String(input.location || "").trim(),
      status: status,
      dateApplied: dateApplied,
      followUpDate: input.followUpDate || "",
      link: String(input.link || "").trim(),
      notes: String(input.notes || "").trim(),
    };
  }

  function filterApplications(apps, filters) {
    filters = filters || {};
    var query = String(filters.query || "").trim().toLowerCase();
    return apps.filter(function (app) {
      if (filters.status && filters.status !== "All" && app.status !== filters.status) return false;
      if (!query) return true;
      var haystack = (app.company + " " + app.role + " " + app.location + " " + app.notes).toLowerCase();
      return haystack.indexOf(query) >= 0;
    });
  }

  function sortApplications(apps, sortBy) {
    var copy = apps.slice();
    if (sortBy === "company") {
      copy.sort(function (a, b) { return a.company.localeCompare(b.company); });
    } else if (sortBy === "oldest") {
      copy.sort(function (a, b) { return a.dateApplied.localeCompare(b.dateApplied); });
    } else { // newest first (default)
      copy.sort(function (a, b) { return b.dateApplied.localeCompare(a.dateApplied); });
    }
    return copy;
  }

  function countByStatus(apps) {
    var counts = { Total: apps.length };
    STATUSES.forEach(function (s) { counts[s] = 0; });
    apps.forEach(function (app) { if (counts.hasOwnProperty(app.status)) counts[app.status] += 1; });
    return counts;
  }

  function isFollowUpDue(app, today) {
    if (!app.followUpDate) return false;
    if (app.status === "Offer" || app.status === "Rejected") return false;
    var todayStr = (today || new Date()).toISOString().slice(0, 10);
    return app.followUpDate <= todayStr;
  }

  function csvEscape(value) {
    var text = String(value == null ? "" : value);
    return /[",\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  }

  function toCSV(apps) {
    var header = ["Company", "Role", "Location", "Status", "Date Applied", "Follow-up Date", "Link", "Notes"];
    var lines = [header.join(",")];
    apps.forEach(function (app) {
      lines.push([app.company, app.role, app.location, app.status,
                  app.dateApplied, app.followUpDate, app.link, app.notes].map(csvEscape).join(","));
    });
    return lines.join("\n");
  }

  var api = { STATUSES: STATUSES, createApplication: createApplication,
              filterApplications: filterApplications, sortApplications: sortApplications,
              countByStatus: countByStatus, isFollowUpDue: isFollowUpDue, toCSV: toCSV };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.TrackerLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
