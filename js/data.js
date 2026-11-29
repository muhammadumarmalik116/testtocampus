// All dates live here. To change a date, edit only this file.
// type: "Test" or "Deadline".   official: true = taken from the organiser's own website.
const LAST_UPDATED = "29 November 2026";

const COMSATS_SOURCE = "https://pakera.pk/comsats-admission-spring-2027-last-date-18-december-entry-test-fee/";
const IBA_SOURCE = "https://admissions.iba.edu.pk/admissions_schedule.php";
const NAT_SOURCE = "https://dareecha.pk/admissions-calendar-2027/nts-nat";
const LUMS_SOURCE = "https://pakera.pk/lums-undergraduate-admission-2027-last-date-27-january-sat-lcat/";

// Everything about each test lives here. Entry Tests, test pages and Compare all read this list.
// CHECK means we have not confirmed it from the organiser, so the student must check.
const CHECK = "Not confirmed by us. Check the official website.";

const TESTS = [
  { id: "mdcat", name: "MDCAT", fields: ["medical"],
    organiser: "PMDC, with provincial admitting universities",
    dateNote: "2026 test was held on 20 September 2026. 2027 date not announced.",
    pattern: "180 MCQs: Biology 81, Chemistry 45, Physics 36, English 9, Logical Reasoning 9 (2026).",
    marking: "No negative marking (2026).",
    eligibility: "At least 60% in HSSC or equivalent, with Biology, Chemistry, and Physics or Mathematics (reported 2026-27 rules).",
    fee: CHECK, apply: "Register through the official channel announced by PMDC for the year.",
    merit: "MBBS and BDS: MDCAT 50%, HSSC 40%, Matric 10% (reported 2026-27 rules).",
    link: "https://pmdc.pk", source: "https://www.app.com.pk/?p=1298899" },
  { id: "ecat", name: "ECAT", fields: ["engineering", "computer"],
    organiser: "University of Engineering and Technology (UET) Lahore",
    dateNote: "2027 schedule not listed yet.",
    pattern: "100 questions, 100 minutes: 10 English and 90 split across your subject combination.",
    marking: "4 marks per correct answer, no negative marking.",
    eligibility: CHECK, fee: CHECK,
    apply: "On the ECAT website: verify your CNIC, fill in the form, generate the challan, then get your admit card.",
    merit: CHECK,
    link: "https://ecat.uet.edu.pk/General/Ecat", source: "https://ecat.uet.edu.pk/General/Ecat" },
  { id: "net", name: "NUST NET", fields: ["medical", "engineering", "computer", "business"],
    organiser: "National University of Sciences and Technology (NUST)",
    dateNote: "Tentative: NET-2 in Jan to Mar 2027, NET-3 in Apr 2027, NET-4 in Jun to Jul 2027.",
    pattern: "200 MCQs in 3 hours. Engineering paper: Maths 50%, Physics 30%, English 20% (2026).",
    marking: CHECK,
    eligibility: "60% in SSC. HSSC students must have passed Part I; those who finished HSSC need 60%.",
    fee: "Rs. 5,000 per NET attempt for national applicants.",
    apply: "Apply on ugadmissions.nust.edu.pk with CNIC, Form B or NICOP, pay the fee and choose a session.",
    merit: "NET 75%, HSSC 15%, Matric 10%.",
    link: "https://ugadmissions.nust.edu.pk", source: "https://nust.edu.pk/admissions/undergraduates/salient-features/" },
  { id: "fast", name: "FAST-NUCES Test", fields: ["engineering", "computer", "business"],
    organiser: "National University of Computer and Emerging Sciences",
    dateNote: "2027 dates not announced. Tests were scheduled for June to July in 2026.",
    pattern: "Computer-based. Sections depend on the programme.",
    marking: CHECK,
    eligibility: "SSC 60%. HSSC 60% for engineering, 50% for computing and business, with the required subjects.",
    fee: CHECK, apply: "Apply through the FAST admissions website and choose one admission test option.",
    merit: "Computing and business: test 50%, HSSC 40%, SSC 10%. Engineering: test 33%, HSSC 50%, SSC 17%.",
    link: "https://nu.edu.pk/Admissions/Schedule", source: "https://nu.edu.pk/admissions/eligibilitycriteria" },
  { id: "giki", name: "GIKI Admission Test", fields: ["engineering", "computer", "business"],
    organiser: "Ghulam Ishaq Khan Institute, Topi",
    dateNote: "2027 undergraduate test date: check the official site.",
    pattern: CHECK, marking: CHECK, eligibility: CHECK, fee: CHECK, apply: "Apply through the GIKI admissions page.", merit: CHECK,
    link: "https://giki.edu.pk/admissions/admissions-undergraduates/", source: "" },
  { id: "iba", name: "IBA Karachi Aptitude Test", fields: ["business", "computer"],
    organiser: "Institute of Business Administration, Karachi",
    dateNote: "Round 1: 20 Dec 2026. Round 2: 21 Mar 2027. Round 3: 20 Jun 2027.",
    pattern: "Aptitude test for business, computer science, maths and social science programmes.",
    marking: CHECK, eligibility: CHECK, fee: CHECK, apply: "Submit the IBA admission form before the round deadline, then download your admit card.", merit: CHECK,
    link: "https://admissions.iba.edu.pk/admissions_schedule.php", source: "https://admissions.iba.edu.pk/admissions_schedule.php" },
  { id: "cui", name: "COMSATS Entry Test", fields: ["engineering", "computer", "business"],
    organiser: "COMSATS University Islamabad (CUI)",
    dateNote: "Spring 2027 sittings run December 2026 to January 2027, by campus (reported).",
    pattern: "CUI's own computer-based test. NTS NAT and some other scores are also reported as accepted.",
    marking: CHECK, eligibility: CHECK, fee: CHECK, apply: "Apply on the CUI admissions website before your campus deadline.", merit: CHECK,
    link: "https://admissions.comsats.edu.pk", source: "https://pakera.pk/comsats-admission-spring-2027-last-date-18-december-entry-test-fee/" },
  { id: "nat", name: "NTS NAT", fields: ["engineering", "computer", "business", "medical"],
    organiser: "National Testing Service (NTS)",
    dateNote: "Held in several series through the year.",
    pattern: "Aptitude test with verbal, quantitative, analytical and subject sections.",
    marking: CHECK, eligibility: CHECK, fee: CHECK, apply: "Register on the NTS website for an announced series.", merit: "Set by each university that accepts the score.",
    link: "https://www.nts.org.pk", source: "" },
  { id: "lcat", name: "LUMS LCAT", fields: ["business", "computer", "engineering"],
    organiser: "Lahore University of Management Sciences",
    dateNote: "LCAT: 21 March 2027. Application closes 27 January 2027 (reported).",
    pattern: "LUMS also accepts SAT and ACT. Check LUMS for the current format.",
    marking: CHECK, eligibility: CHECK, fee: CHECK, apply: "Apply through the LUMS admissions website.", merit: CHECK,
    link: "https://lums.edu.pk", source: "https://pakera.pk/lums-undergraduate-admission-2027-last-date-27-january-sat-lcat/" },
  { id: "pieas", name: "PIEAS Written Test", fields: ["engineering", "computer"],
    organiser: "Pakistan Institute of Engineering and Applied Sciences",
    dateNote: "2026 tests were on 12 April and 12 July. 2027 dates not announced.",
    pattern: "Written test for engineering and computing programmes.",
    marking: CHECK, eligibility: CHECK, fee: CHECK, apply: "Apply through the PIEAS admissions website.", merit: CHECK,
    link: "https://admissions.pieas.edu.pk", source: "https://admissions.pieas.edu.pk/Admissions/schedule.html" }
];

const FIELD_NAMES = { medical: "Medical", engineering: "Engineering", computer: "Computer Science", business: "Business" };

// "My tests": the ids the student starred, kept in localStorage as JSON text
function myTests() {
  try {
    const saved = JSON.parse(localStorage.getItem("my-tests"));
    return Array.isArray(saved) ? saved : [];
  } catch (e) { return []; }
}
function toggleMyTest(id) {
  const saved = myTests();
  const next = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id];
  try { localStorage.setItem("my-tests", JSON.stringify(next)); }
  catch (e) { alert("Saving is turned off in this browser."); }
}
function starButton(id) {
  const saved = myTests().includes(id);
  return `<button type="button" class="chip ${saved ? "active" : ""}" data-star="${id}" aria-pressed="${saved}">${saved ? "★ Saved" : "☆ Save to My tests"}</button>`;
}

const EVENTS = [
  { date: "2026-12-06", type: "Test", title: "COMSATS entry test (Islamabad campus sitting)", testId: "cui", official: false, source: COMSATS_SOURCE },
  { date: "2026-12-07", type: "Deadline", title: "NTS NAT-XII registration closes", testId: "nat", official: false, source: NAT_SOURCE },
  { date: "2026-12-09", type: "Deadline", title: "IBA Karachi Round 1 form submission closes", testId: "iba", official: true, source: IBA_SOURCE },
  { date: "2026-12-13", type: "Test", title: "NTS NAT-XII", testId: "nat", official: false, source: NAT_SOURCE },
  { date: "2026-12-13", type: "Test", title: "COMSATS entry test (Lahore campus sitting)", testId: "cui", official: false, source: COMSATS_SOURCE },
  { date: "2026-12-18", type: "Deadline", title: "COMSATS Islamabad Spring 2027 application closes", testId: "cui", official: false, source: COMSATS_SOURCE },
  { date: "2026-12-20", type: "Test", title: "IBA Karachi aptitude test, Round 1", testId: "iba", official: true, source: IBA_SOURCE },
  { date: "2027-01-04", type: "Deadline", title: "COMSATS Lahore Spring 2027 application closes", testId: "cui", official: false, source: COMSATS_SOURCE },
  { date: "2027-01-27", type: "Deadline", title: "LUMS Fall 2027 application closes", testId: "lcat", official: false, source: LUMS_SOURCE },
  { date: "2027-03-08", type: "Deadline", title: "IBA Karachi Round 2 form submission closes", testId: "iba", official: true, source: IBA_SOURCE },
  { date: "2027-03-21", type: "Test", title: "IBA Karachi aptitude test, Round 2", testId: "iba", official: true, source: IBA_SOURCE },
  { date: "2027-03-21", type: "Test", title: "LUMS LCAT", testId: "lcat", official: false, source: LUMS_SOURCE },
  { date: "2027-06-09", type: "Deadline", title: "IBA Karachi Round 3 form submission closes", testId: "iba", official: true, source: IBA_SOURCE },
  { date: "2027-06-20", type: "Test", title: "IBA Karachi aptitude test, Round 3", testId: "iba", official: true, source: IBA_SOURCE }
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
    <div class="days">${daysLabel(n)}<br><button type="button" class="icon-btn" data-ics="${EVENTS.indexOf(e)}">Add to calendar</button></div>
  </article>`;
}

// ----- Add to calendar: build a small .ics file and download it -----
function icsDate(date) {
  const two = (n) => String(n).padStart(2, "0");
  return "" + date.getFullYear() + two(date.getMonth() + 1) + two(date.getDate());
}
function icsText(e) {
  const [y, m, d] = e.date.split("-").map(Number);
  const clean = (t) => t.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Test to Campus//EN", "BEGIN:VEVENT",
    "UID:" + e.date + "-" + EVENTS.indexOf(e) + "@testtocampus",
    "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z",
    "DTSTART;VALUE=DATE:" + icsDate(new Date(y, m - 1, d)),
    "DTEND;VALUE=DATE:" + icsDate(new Date(y, m - 1, d + 1)),
    "SUMMARY:" + clean(e.title + " (" + e.type + ")"),
    "DESCRIPTION:" + clean("Confirm this date at " + e.source),
    "END:VEVENT", "END:VCALENDAR"
  ].join("\r\n");
}
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-ics]");
  if (!button) return;
  const e = EVENTS[Number(button.dataset.ics)];
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([icsText(e)], { type: "text/calendar" }));
  link.download = "test-to-campus-" + e.date + ".ics";
  link.click();
  URL.revokeObjectURL(link.href);
});
