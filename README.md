# Game Plan

Interactive careers and electives guide for students and applicants in the School of Sport and Physical Activity, Sheffield Hallam University. **Draft for review.**

- Static site (HTML, CSS, JavaScript), no build step and no server. Hosted with GitHub Pages.
- Content lives in `data/`:
  - `data.js`: courses, electives, career lines, career profiles and postgraduate courses
  - `jobs.js`: real job summaries from the weekly job search
  - `modules.js`: elective module summaries (add module leader video links here: `video` for the public 2–3 minute taster, `videoFull` for the Hallam-only full video)
  - `stories.js`: graduate stories (only with written consent), the story form link and the site address
  - `glossary.js`: plain-English explanations of terms
- Nothing about students is stored: quiz results and the skills passport stay in the student's own browser.

Maintained by Dr Matt Debney (m.debney@shu.ac.uk).

## Weekly job updates

Scheduled searches (Monday night and Thursday night) update the job finds and then run:

    python3 tools/build_jobs.py /path/to/data.json

This rewrites `data/jobs.js` only. Pages, styles and other data are never changed by the automatic runs.
