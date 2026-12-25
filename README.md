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
- **Insights:** a heatmap of every topic, marks lost by topic and cause, study hours, score trends and estimated grades.
- **Grade planner:** your marks added up with Cambridge’s own grade boundaries (March 2023 to 2026), and what each paper needs for the grade you want.
- **Topic pages:** what a topic is worth, its questions, your mistakes and your notes.
- **Biggest gains:** its own page of topics ranked by how many marks they carry in Cambridge’s free papers and how well you know them.
- **Subject pages:** grade, next paper, every mark by topic and papers for one subject.
- **Chapter papers:** choose chapters, years and a paper. The PDFs are made by a small helper on your own computer and are never published here.
- **Question bank:** every question in Cambridge’s free June 2024 and specimen papers by syllabus topic, with a link to the right page of the paper and mark scheme. Mark yourself, practise sets that start with your weak topics, and add questions from your own papers. `questions.js` is only an index; the questions stay on Cambridge’s site.
- **Past papers by code:** every sitting of each paper, with its boundaries, and links to the papers Cambridge puts online. The figures are in `cambridge.js`.
- **Command bar:** press Ctrl K (or /) and type things like `0625/42 55` (grades that mark), `focus 25 physics`, `rate moles red`, `plan sunday`.

## Your data

Everything is saved in your browser's local storage on that device. Nothing is sent to a server. Use **Settings → Download backup** regularly, and **Restore from a backup** to move to another device.

## Running it

It's plain HTML, CSS and JavaScript with no build step. Open `index.html`, or serve the folder with any static server. GitHub Pages publishes it from the `main` branch.

Predicted grades use Cambridge's published boundaries from past sittings. Boundaries for your own sitting are set after the exam.

## The lock plan

`chapter-lock-plan.json` is the source of truth for every day from 25 December 2026 to 16 January 2027. `lock.js` reads it when the site opens. To change the plan, replace the file and raise the cache version in `sw.js`.

- Ticks are saved by block `id` (in `plans`), and free throws by block `id` (in `hoops`). When the file changes, a tick stays only if its `id` still has the same chapter title. Free-throw logs are never deleted.
- Basketball disappears after `basketball.endsAfter`.
- From the date in the second phase, the daily plan is past papers only.
