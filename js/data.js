// All dates live here. To change a date, edit only this file.
// type: "Test" or "Deadline".   official: true = taken from the organiser's own website.
const LAST_UPDATED = "29 November 2026";

const COMSATS_SOURCE = "https://pakera.pk/comsats-admission-spring-2027-last-date-18-december-entry-test-fee/";
const IBA_SOURCE = "https://admissions.iba.edu.pk/admissions_schedule.php";
const NAT_SOURCE = "https://dareecha.pk/admissions-calendar-2027/nts-nat";
const LUMS_SOURCE = "https://pakera.pk/lums-undergraduate-admission-2027-last-date-27-january-sat-lcat/";

const EVENTS = [
  { date: "2026-12-06", type: "Test", title: "COMSATS entry test (Islamabad campus sitting)", official: false, source: COMSATS_SOURCE },
  { date: "2026-12-07", type: "Deadline", title: "NTS NAT-XII registration closes", official: false, source: NAT_SOURCE },
  { date: "2026-12-09", type: "Deadline", title: "IBA Karachi Round 1 form submission closes", official: true, source: IBA_SOURCE },
  { date: "2026-12-13", type: "Test", title: "NTS NAT-XII", official: false, source: NAT_SOURCE },
  { date: "2026-12-13", type: "Test", title: "COMSATS entry test (Lahore campus sitting)", official: false, source: COMSATS_SOURCE },
  { date: "2026-12-18", type: "Deadline", title: "COMSATS Islamabad Spring 2027 application closes", official: false, source: COMSATS_SOURCE },
  { date: "2026-12-20", type: "Test", title: "IBA Karachi aptitude test, Round 1", official: true, source: IBA_SOURCE },
  { date: "2027-01-04", type: "Deadline", title: "COMSATS Lahore Spring 2027 application closes", official: false, source: COMSATS_SOURCE },
  { date: "2027-01-27", type: "Deadline", title: "LUMS Fall 2027 application closes", official: false, source: LUMS_SOURCE },
  { date: "2027-03-08", type: "Deadline", title: "IBA Karachi Round 2 form submission closes", official: true, source: IBA_SOURCE },
  { date: "2027-03-21", type: "Test", title: "IBA Karachi aptitude test, Round 2", official: true, source: IBA_SOURCE },
  { date: "2027-03-21", type: "Test", title: "LUMS LCAT", official: false, source: LUMS_SOURCE },
  { date: "2027-06-09", type: "Deadline", title: "IBA Karachi Round 3 form submission closes", official: true, source: IBA_SOURCE },
  { date: "2027-06-20", type: "Test", title: "IBA Karachi aptitude test, Round 3", official: true, source: IBA_SOURCE }
];

// Whole days from today to a date such as "2026-12-20"
function daysLeft(dateText) {
  const [year, month, day] = dateText.split("-").map(Number);
  const target = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

// Only future (or today's) events, nearest first
function upcomingEvents() {
  return EVENTS.filter((e) => daysLeft(e.date) >= 0)
               .sort((a, b) => a.date.localeCompare(b.date));
}

function niceDate(dateText) {
  const [year, month, day] = dateText.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function daysLabel(n) {
  if (n === 0) return "Today";
  return n === 1 ? "1 day left" : n + " days left";
}

// Builds the HTML for one date row
function dateRow(e) {
  const n = daysLeft(e.date);
  return `<article class="date-row ${n <= 14 ? "soon" : ""}">
    <strong>${niceDate(e.date)}</strong>
    <div><span class="tag">${e.type}</span><span class="tag">${e.official ? "Official source" : "Reported: confirm"}</span>
      <h3>${e.title}</h3><a class="small" href="${e.source}" target="_blank" rel="noopener">View source</a></div>
    <span class="days">${daysLabel(n)}</span>
  </article>`;
}
