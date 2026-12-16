# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Six roles share one web client; the role only changes the menu and the available screens.

- **Candidate** (external, rare use, no training): looks for a vacancy, applies with a form and a CV, solves a one-time contest, joins a live-coding interview by invitation, tracks the status of applications.
- **HR** (internal, daily, heavy use): works through the queue of applications, reads the form, the CV and the contest results, scores six metrics from 0 to 10; every application is scored by two HR independently. Also creates accounts of internal users and enrolls hired candidates into teams.
- **Team Lead** (internal, several times a week): opens vacancies for the team, keeps the task library, searches candidates by metrics, schedules and runs live-coding interviews, leaves feedback and makes the final decision (approve, postpone, reject).
- **Employee / Developer** (internal): edits the profile, sees personal GitHub metrics and evaluations, applies to internal vacancies.
- **Manager** (internal, several times a week): hiring funnel, team and personal productivity over a period, PDF and CSV reports.
- **Administrator** (internal, deep knowledge): service health, system log, companies, users, dictionaries, global settings.

Work happens on desktops and laptops (minimum 1280×720, target 1920×1080). Mobile layout is not a main scenario.

## Product Purpose

A single platform for hiring and growing technical staff in IT companies: vacancies, applications with a form, auto-graded contests in an isolated sandbox, double HR screening with a recommended score, live-coding interviews with video, team rosters and productivity metrics from GitHub. Success: hiring costs less because first screening is automated and the tools are in one place; candidates and employees are evaluated more objectively; team leads pick people by explicit criteria.

## Positioning

The whole path from a public vacancy to a person in a team, including the technical checks themselves (judged contest, shared-editor interview with recording), lives in one system with one data model, so every decision screen can show the full evidence about a person at once.

## Operating Context

- University course project (ITMO, «Информационные системы»), defended in front of a teacher; the business logic runs on the Helios server. Demo accounts exist for every role.
- Vue 3 + TypeScript SPA, CodeMirror 6 editor, LiveKit video, TanStack Query. All styles come from one tokens file; components hold no own colors or sizes.
- Interface language is Russian; all system messages and emails are in Russian.

## Capabilities and Constraints

- Verdict codes of the judge: OK, WA, TL, ML, CE (compilation error); submission states «В очереди», «Тестируется».
- Languages of solutions: C++17, Python 3.10, Java 21.
- Application stages: contest pending, HR screening, awaiting second review, interview scheduled, interview finished, decision, offer, rejection.
- Recommended score: weighted formula over HR metrics and contest result, weights set by Team Lead.
- Light and dark themes are both required; the choice persists, the OS preference is used until the first switch. Dark is tuned for its surface, not an inversion.
- Field errors next to the field; system messages as a banner at the top of the work area with icon, reason, action and dismiss; separate screens for 403 and 404 with a link to the role's start page.
- Under the minimum width two-column screens fall into one column, tables scroll horizontally, the section row collapses into a menu button.
- Fonts must be free to use: Muller (my.itmo display face) is not licensed. JetBrains Mono for code and technical values.
- Personal data under 152-FZ: explicit consent checkbox before sending the form; candidate data must not go to third-party services.

## Brand Commitments

- Name: «IT's MOre than TEAM» (itmorethan.team); logo is the group-of-people mark in `src/shared/ui/BrandLogo.vue`.
- The design of my.itmo (export in `.reference/`) is the agreed starting point for the component vocabulary, density and calm tone, not a binding identity: colors and character may change. The product is not presented as an official ITMO service.

## Evidence on Hand

- `.reference/*.pdf` and `*-structure.json`: full export of the my.itmo UI kit (colors, typography, buttons, inputs, sidebar, header, tables, cards, tags, badges, alerts, modals, dropdowns, calendar, drag and drop, pagination, tabs, toggles, loaders, icons).
- `../itmo-team-core/doc/srs.pdf`: requirements, role screens (table 2), use cases UC-01…UC-21.
- Demo data from `../itmo-team/db/scripts/`. No real customer companies, testimonials or metrics exist; any figures in mockups are synthetic.

## Product Principles

1. Evidence on one screen: a decision screen shows everything needed for the decision without switching tabs.
2. Color carries meaning: one brand color for actions and the current section, status colors only for statuses and verdicts, everything else neutral.
3. One system for six roles: the same layout, components and words everywhere; roles differ only by menu and screens.
4. Fair and transparent evaluation: people see the metrics and evaluations collected about them; scores show how they were formed.

## Accessibility & Inclusion

Keyboard operation of all controls, visible focus, WCAG AA contrast in both themes, status never by color alone (text or icon next to it), reduced motion respected.
