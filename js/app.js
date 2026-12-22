/* UI layer for the Job Application Tracker.
   All reusable logic lives in logic.js; this file handles DOM + localStorage. */
(function () {
  "use strict";
  var L = window.TrackerLogic;
  var STORAGE_KEY = "job-application-tracker-v1";

  var form = document.getElementById("app-form");
  var dashboardEl = document.getElementById("dashboard");
  var listEl = document.getElementById("app-list");
  var emptyEl = document.getElementById("empty-state");
  var noResultsEl = document.getElementById("no-results");
  var resultCountEl = document.getElementById("result-count");
  var errorEl = document.getElementById("form-error");
  var searchEl = document.getElementById("search");
  var filterEl = document.getElementById("filter-status");
  var sortEl = document.getElementById("sort");
  var submitBtn = document.getElementById("submit-btn");
  var cancelBtn = document.getElementById("cancel-edit");
  var formHeading = document.getElementById("form-heading");

  var fields = {
    id: document.getElementById("field-id"),
    company: document.getElementById("field-company"),
    role: document.getElementById("field-role"),
    location: document.getElementById("field-location"),
    status: document.getElementById("field-status"),
    dateApplied: document.getElementById("field-date"),
    followUpDate: document.getElementById("field-followup"),
    link: document.getElementById("field-link"),
    notes: document.getElementById("field-notes"),
  };

  L.STATUSES.forEach(function (s) {
    fields.status.add(new Option(s, s));
    filterEl.add(new Option(s, s));
  });
  filterEl.insertBefore(new Option("All statuses", "All"), filterEl.firstChild);
  filterEl.value = "All";

  function load() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
    catch (e) { return []; }
  }
  function save(apps) { localStorage.setItem(STORAGE_KEY, JSON.stringify(apps)); }
  var applications = load();

  function escapeHtml(text) {
    return String(text || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function renderDashboard() {
    var counts = L.countByStatus(applications);
    dashboardEl.innerHTML = "";
    ["Total"].concat(L.STATUSES).forEach(function (label) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "stat" + ((filterEl.value === label || (label === "Total" && filterEl.value === "All")) ? " active" : "");
      btn.setAttribute("aria-label", "Show " + label + " applications (" + counts[label] + ")");
      btn.innerHTML = '<span class="count">' + counts[label] + '</span><span class="label">' + label + "</span>";
      btn.addEventListener("click", function () {
        filterEl.value = label === "Total" ? "All" : label;
        render();
      });
      dashboardEl.appendChild(btn);
    });
  }

  function renderList() {
    var visible = L.sortApplications(
      L.filterApplications(applications, { query: searchEl.value, status: filterEl.value }),
      sortEl.value);
    resultCountEl.textContent = applications.length
      ? "Showing " + visible.length + " of " + applications.length + " applications"
      : "";
    emptyEl.hidden = applications.length !== 0;
    noResultsEl.hidden = !(applications.length > 0 && visible.length === 0);
    listEl.innerHTML = "";
    visible.forEach(function (app) {
      var li = document.createElement("li");
      li.className = "app-item";
      var due = L.isFollowUpDue(app)
        ? ' <span class="follow-up">Follow-up due</span>' : "";
      var link = app.link
        ? ' · <a href="' + escapeHtml(app.link) + '" target="_blank" rel="noopener noreferrer">Job link</a>' : "";
      li.innerHTML =
        "<div><h3>" + escapeHtml(app.role) + " — " + escapeHtml(app.company) + "</h3>" +
        '<p class="meta"><span class="badge ' + app.status + '">' + app.status + "</span>" + due + "</p>" +
        '<p class="meta">' + escapeHtml(app.location || "Location not set") +
        " · Applied " + escapeHtml(app.dateApplied) +
        (app.followUpDate ? " · Follow-up " + escapeHtml(app.followUpDate) : "") + link + "</p>" +
        (app.notes ? '<p class="meta">' + escapeHtml(app.notes) + "</p>" : "") + "</div>" +
        '<div class="app-actions">' +
        '<button type="button" class="btn" data-action="edit" data-id="' + app.id + '">Edit</button>' +
        '<button type="button" class="btn danger" data-action="delete" data-id="' + app.id + '">Delete</button></div>';
      listEl.appendChild(li);
    });
  }

  function render() { renderDashboard(); renderList(); }

  function resetForm() {
    form.reset();
    fields.id.value = "";
    fields.status.value = "Applied";
    fields.dateApplied.value = new Date().toISOString().slice(0, 10);
    formHeading.textContent = "Add application";
    submitBtn.textContent = "Add application";
    cancelBtn.hidden = true;
    errorEl.hidden = true;
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    try {
      var app = L.createApplication({
        id: fields.id.value || undefined,
        company: fields.company.value, role: fields.role.value,
        location: fields.location.value, status: fields.status.value,
        dateApplied: fields.dateApplied.value, followUpDate: fields.followUpDate.value,
        link: fields.link.value, notes: fields.notes.value,
      });
      var index = applications.findIndex(function (a) { return a.id === app.id; });
      if (index >= 0) applications[index] = app; else applications.push(app);
      save(applications);
      resetForm();
      render();
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
    }
  });

  cancelBtn.addEventListener("click", resetForm);

  listEl.addEventListener("click", function (event) {
    var btn = event.target.closest("button[data-action]");
    if (!btn) return;
    var app = applications.find(function (a) { return a.id === btn.dataset.id; });
    if (!app) return;
    if (btn.dataset.action === "delete") {
      if (!window.confirm("Delete the application for " + app.role + " at " + app.company + "?")) return;
      applications = applications.filter(function (a) { return a.id !== app.id; });
      save(applications);
      render();
    } else {
      Object.keys(fields).forEach(function (key) { fields[key].value = app[key] || ""; });
      formHeading.textContent = "Edit application";
      submitBtn.textContent = "Save changes";
      cancelBtn.hidden = false;
      fields.company.focus();
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  [searchEl, filterEl, sortEl].forEach(function (el) {
    el.addEventListener("input", render);
    el.addEventListener("change", render);
  });

  document.getElementById("export-btn").addEventListener("click", function () {
    if (!applications.length) { window.alert("Nothing to export yet — add an application first."); return; }
    var blob = new Blob([L.toCSV(L.sortApplications(applications, "newest"))], { type: "text/csv" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "job-applications.csv";
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById("demo-btn").addEventListener("click", function () {
    // Clearly-labelled demo entries so first-time visitors can try the UI.
    applications = [
      L.createApplication({ company: "Demo Company A", role: "Software Developer Intern", location: "Noida", status: "Interview", notes: "Demo entry — delete me" }),
      L.createApplication({ company: "Demo Company B", role: "Frontend Developer Intern", location: "Remote", status: "Applied", notes: "Demo entry — delete me" }),
      L.createApplication({ company: "Demo Company C", role: "Data Analyst Intern", location: "Gurugram", status: "Screening", notes: "Demo entry — delete me" }),
    ];
    save(applications);
    render();
  });

  resetForm();
  render();
})();
