# Test to Campus

**Pakistan's university entry tests in one place.** Test to Campus helps students find entry tests (MDCAT, ECAT, NUST NET, FAST and more), track test dates and deadlines, practise with quizzes, study from official and free material, and estimate their merit aggregate.

A first-semester AICT group project (submitted to Sir Muhammad Ayaz). Built with plain **HTML5, CSS3 and vanilla JavaScript**: no frameworks, no libraries, no server. Built with AI assistance (Claude).

**Live site:** https://muhammadumarmalik116.github.io/testtocampus/

> **New: the paid product.** The [`web/`](web/) folder holds the next version of Test to Campus, with accounts, saved progress, timed mocks and passes (Next.js + Supabase). See [web/README.md](web/README.md) to run it. The static site below stays as it is until the new one goes live.

## Quality results (11 December 2026)

| Check | Result |
|---|---|
| Google Lighthouse, Home page, phone | Performance 95, Accessibility 100, Best Practices 100, SEO 100 |
| Google Lighthouse, Home page, desktop | Performance 99, Accessibility 100, Best Practices 100, SEO 100 |
| Google Lighthouse, all 9 pages, phone | Accessibility 100, Best Practices 100 and SEO 100 on every page; Performance 93 to 100 |
| W3C HTML validator (Nu Html Checker), all 9 pages | No errors, no warnings |
| Responsive | Tested at 1366 px (laptop) and 390 px (phone) wide, in light and dark mode |

## Pages

| Page | File | What it does |
|---|---|---|
| Home | `index.html` | Hero with search, live countdown to the next test, count-up stats, upcoming dates, question of the day |
| Entry Tests | `tests.html` | All 10 tests with search, field filters, "My tests" stars and a comparison table |
| Test details | `test.html?id=...` | One page for every test: eligibility, pattern, marking, fee, how to apply, merit formula, dates |
| Test Dates | `dates.html` | Timeline of upcoming tests and deadlines, days left, add to calendar |
| Quizzes | `quizzes.html` | Practice quizzes, timed mock tests and mistake review, with saved progress |
| Prep Material | `prep.html` | Books & PDFs for each test (official syllabi, free textbooks, recommended books) plus quick notes |
| Calculator | `calculator.html` | Merit aggregate calculator with different universities' formulas |
| About & Contact | `about.html` | Team, FAQ and a feedback form with validation |
| Not found | `404.html` | Friendly page for broken links |

## Features
- Professional header (sticky, frosted glass, sun/moon theme icon, phone menu) and four-column footer on every page
- Light and dark themes that remember your choice (`localStorage`)
- Fully responsive layout (CSS Grid and Flexbox, media queries)
- Animations: scroll reveal, count-up numbers, page transitions, live countdown, score ring, confetti, toast messages (turned off for people who choose "reduce motion")
- Accessible: skip link, labels on every input, `aria` labels on icon buttons, keyboard friendly, correct heading order
- SEO: page titles and descriptions, social preview image, `sitemap.xml` and `robots.txt`

## Folder structure
```
index.html ... 404.html   the 9 pages
css/style.css             one stylesheet for the whole site (sections 1 to 16)
js/main.js                every page: theme button, phone menu, accordions
js/effects.js             every page: animations and small helpers
js/data.js                the data: tests, dates, LAST_UPDATED
js/questions.js           quiz questions
js/home.js, tests.js, test.js, dates.js, quiz.js, calculator.js, contact.js   one script per page
images/                   logos, favicon, social preview image
sitemap.xml, robots.txt   for search engines
```

## Team and files
| Member | Role | Files |
|---|---|---|
| Muhammad Umar Malik | Team Lead and Lead Developer | index.html, js/main.js, js/home.js, js/tests.js, js/test.js, js/quiz.js, calculator.html, js/calculator.js, 404.html |
| Farzeen Mumtaz | UI/UX Designer and CSS Developer | css/style.css, js/effects.js, images/ |
| Talha Qureshi | HTML Developer and Content Writer | tests.html, test.html, dates.html, js/data.js, js/dates.js |
| Areeba Khalid | Documentation Lead | prep.html, README.md, project report |
| Aneeqa Munir | Quiz Content Developer and QA Tester | js/questions.js, quizzes.html, about.html, js/contact.js |

## Team rules
1. Only edit your own files.
2. Write a clear commit message, e.g. "Update NET dates".
3. Tell Umar when you upload something so he can review it.

## Run it
Open `index.html` in any modern browser. Nothing to install.

## Updating tests and dates
Edit the `TESTS` and `EVENTS` lists in `js/data.js` and change `LAST_UPDATED`. Also update the "Waiting for exact dates" note in `dates.html`.

## Disclaimer
Not an official website of any university or testing body. Always confirm dates and rules on the official source.

## Deadline
Final submission: 11 December 2026
