# IGCSE command centre

A study command centre for the Cambridge IGCSE March 2027 series: ICT 0417, International Maths 0607, Physics 0625, Chemistry 0620, English First Language 0500, Literature 0475, Spanish 0530 and Additional Maths 0606.

**Live site:** https://thakaraadit-tech.github.io/igcse-command-centre/

## What it does

- **Home:** countdown to the next paper, today's study plan, readiness per subject, streak and every paper date. On a laptop, today sits beside the countdown.
- **Plan:** a day-by-day plan to the last paper that replans itself from your ratings, ticks and days off. Each topic is due by the next paper that tests it. Every paper gets two timed sittings (8 to 14 days before, then 2 to 6), open mistakes come back every few days, and there is an exam-eve block the day before.
- **Syllabus tracker:** all 367 topics, rated red, amber or green, with your own notes links.
- **Mistake bank:** log every lost mark with the fix and the cause, then redo them until they stick.
- **Paper room:** timed past papers with real durations, score log and rough grade estimates.
- **Flashcards:** 249 built-in cards (formulas, definitions, chemical tests, Midsummer quotes, Spanish vocab) plus your own, with spaced repetition.
- **Focus:** Pomodoro timer that logs hours per subject.
- **Spanish speaking:** conversation questions and role plays, read aloud, timed, recorded and checked for tenses, connectives and opinions.
- **Writing room:** timed English, Literature and Spanish writing with word counts and a self-check.
- **Insights:** a heatmap of every topic, marks lost by topic and cause, study hours, score trends and estimated grades.
- **Cram sheets:** a printable one-page cram sheet for any paper.
- **Command bar:** press Ctrl K (or /) and type things like `focus 25 physics`, `rate moles red`, `cram chem 42`, `plan sunday`.

## Your data

Everything is saved in your browser's local storage on that device. Nothing is sent to a server. Use **Settings → Download backup** regularly, and **Restore from a backup** to move to another device.

## Running it

It's plain HTML, CSS and JavaScript with no build step. Open `index.html`, or serve the folder with any static server. GitHub Pages publishes it from the `main` branch.

Estimated grades use fixed cut-offs and are only a rough guide. Check Cambridge's grade threshold tables for real boundaries.
