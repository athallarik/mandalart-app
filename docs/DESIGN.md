# DESIGN — Mandalart

Mode: **Operate** on every screen. Layout, navigation and controls stay standard web patterns; the world lends palette, type and one signature move.

## World: *Kalender Terakota*

A paper wall-calendar on a wooden desk. Warm and calm, never dark.

| Token | Value | Use |
|---|---|---|
| `--paper` | `#F3EDE2` | page ground |
| `--surface` | `#FFFCF6` | cards |
| `--ink` / `--ink-muted` | `#2B2620` / `#6E655A` | text |
| `--rule` | `#E2D8C7` | card borders, dividers |
| `--kon` (terracotta) | `#B4502C` | goal, primary buttons, the daily CTA, aspect numbers |
| `--done` (sage) | `#5F7F5B` | achieved today, streaks |
| `--level-0..4` | `#EEE6D7 → #4F6E4B` | consistency, light to deep sage |

Why these: terracotta (warm) and sage (cool) are both earth tones of similar strength, so they contrast without fighting. Terracotta means *act*; sage means *done*.

`--leaf-line` (`#8A7F70`) outlines anything that has not grown yet; it keeps 3:1 on paper and surface.

## Type

- **Sofia Sans** (variable) for everything readable, sentence case.
- **Sofia Sans Extra Condensed** 800 for numerals only (`.numeral`): the date and the day's count, like a tear-off calendar.
- `.label` (small capitals) survives on Arsip, Akun and the wizard until those pages are redesigned.

## Shape

- Pages are divided by 2px ink lines, like the edge of a calendar sheet, not by stacked cards. `.card` is for the pages not redesigned yet and for one-off notices.
- Round buttons (44px) step numbers; terracotta pills act; underlined bold text links.

## Signature move: *the stem*

**One action is one leaf.** Tunas' pot stands at the bottom of Catat, its stem runs up the sheet, and every achieved action grows a leaf beside its own row. The stem turns green from the pot up as the day fills; a full sheet opens a flower at the top.

- **Each aspect grows on its own limb** (`log/Branch.jsx`), which starts at the stem under the aspect's name. It turns green as the aspect's actions are reached; when all of them are, it carries leaves and a flower. The count beside the name says the same in words.
- `shared/ui/leafShape.js` holds the leaf. A leaf fills from its base, and a tick inside says "reached", so colour is never the only cue.
- The same leaf means the same thing everywhere: on the grid its size is the week's consistency, on the action page one leaf is one day.

## Navigation

- Tabs: **Catat, Grid, Arsip**. Catat is the landing page (`/` redirects to `/catat`); the grid lives at `/grid`.
- Account sits behind the person icon: Akun & pengaturan, Gerak karakter, Keluar.
- On phones Catat, Grid and Aksi open with their own header; the other pages keep the app header.

## Catat

- Phones: date header, one list along the stem (leaves alternate left and right), the pot bar with the count and one line of text. From 900px the stem stands in the middle with aspects on both sides, split to equal height; one long aspect continues on the other side as "…, lanjutan".
- From 1200px the calendar becomes a panel on the left: date, period map fitted to the panel (long periods wrap into bands), and a card for the note. The plant fills the rest: rows spread over the full height, and a short list is drawn up to 1.6× larger (`sheetScale`). Hairlines tie the `+` at the edge to its row.
- Very wide windows (1800px and up) draw the pot and the action page larger (`--big`); the grid grows from 2300px.
- **A tap on the leaf reaches the target**; a second tap brings the earlier number back, so a slip loses nothing. Yes/no and one-off actions take that tap anywhere on the row. For a number the name and amount open exact entry instead, so a stray tap while scrolling never logs a full target. `−` and `+` move by a round share of the target (`stepOf`).
- The period map (GitHub style, start to end date) is on the page on desktop and in the calendar sheet on phones. The calendar sheet has finger-sized days; the small map squares are a mouse shortcut only.
- The note saves by itself after a pause; its button saves at once and reads Simpan, Menyimpan..., Tersimpan or Coba lagi. Unsent text stays on the device (`data/noteDrafts.js`) and is sent later, always to the day it was written.
- Any day from day 1 opens (`/catat?tgl=YYYY-MM-DD`). The last 7 days are editable, older ones are view-only.

## Grid

- Every 3×3 block is a rosette: leaves start at the middle cell and point outward. The goal cell is Tunas' pot.
- From 1200px the full 9×9 with the chosen aspect in a side panel; below that, the eight aspects first, and a tap opens one from its cell. The panel logs today's actions directly.
- "Ubah tujuan" sits under the goal, "Ubah aspek" under the aspect's name. Deleting an aspect deletes its actions and their history for good, so it asks first; deleting an action keeps its history.
- Ending the period early stands apart at the bottom, says it is about the whole Mandalart, and asks to type AKHIRI: there is no way back.

## Action page

- Phones: today's row, the leaf chart (14 days), a target suggestion if there is one, then plain facts and the month. From 900px facts and month stand on the left, the chart (30 days) and the suggestion on the right. "Periode" switches to a line chart for the whole period.
- The young leaf stands on the ground line of the chart. A suggested target is a dashed terracotta mark, an accepted one that starts tomorrow is solid.
- The chart is one tab stop: the arrow keys walk through the days, Escape lets go.
- One huge day never flattens the chart: it tops out at 1.8× the target. Pointing at a day spells out its number.

## Schedules

- Every recurring action has a schedule: **Tiap hari** (default), **Hari tertentu**, or **Per minggu** (X times, any day). Set in the same editor everywhere: wizard, "Tambah aksi", "Ubah aksi".
- *Hari tertentu* actions are absent from other days' sheets. *Per minggu* actions are always there with "2/3 minggu ini"; they add to the tally when done but never block a full sheet. *Sekali jadi* actions work the same way: they count on the day they are finished.
- Consistency, streaks, target suggestions and the reminder all follow the schedule. Days with nothing scheduled do not break a streak.
- A change applies from Monday of the current week; older weeks keep the rule they were judged by. Actions from before schedules existed take their first schedule for the past too.

## Note and reminder

- **Jurnal harian**: one free-text note closing the day's sheet, same edit window as the sheet. Archived periods list their notes.
- **Pengingat**: at most one notification a day, only when the sheet is not full, never guilt-tripping. Offered once on Catat, managed in Akun; tapping it opens Catat.

## The four characters

Each one means the same thing on every page. A page has one host; on Catat and Grid Tunas may have one companion. All four together only on sign-in (and later at the end of the wizard and of a period).

| Character | Means | Where | Tapped | Held |
|---|---|---|---|---|
| Tunas (`tun`) | today | the pot on Catat and Grid | streak, aspect closest to done | closes its eyes |
| Kalender (`kal`) | time | the date on Catat, the period map | day number, days left; on phones the map opens at once | its pages flutter |
| Daun muda (`daun`) | growth | beside the chart on the action page | what the numbers show; brings target suggestions | bends with the finger, springs back |
| Kaktus (`kak`) | rest and trouble | Catat on a day off or when loading fails | rest, or that saved things are safe | its flower opens; four quick taps tickle |

- `features/characters/`: `shapes.jsx` (bodies, also used by the sign-in scene), `Face.jsx`, `Character.jsx` (one character, a real button when it answers), `stage.js` (moves everyone), `lines.js` (what they say), `useAnswer.js` (the next line on a tap).
- Lines are written beforehand, at most 60 letters, at least four per situation, and only claim what the data shows. One speaker at a time, always in the place the page reserves for it, never in a popup.
- They look at the mouse, or on touch at what was touched last. When one moves in a big way or speaks, the other glances over.
- Nothing is only reachable through a character: the map has its own button, retry is a button.
- Never in serious places (deleting the account, sign-in errors), never covering text, never sad about a skipped day.
- Catat without a schedule shows the next days as outlined leaves; without data, grey bars. `data/useTrouble.js` tells offline, retrying and "the connection is back" apart.

## Tunas

The pot is part of the page, not a popup. Its face and line always follow the open sheet; a moment talks over it briefly, then it goes back.

| State | Sheet | Face |
|---|---|---|
| Belum mulai | 0% | asleep |
| Sedang jalan | under 70% | smile |
| Hampir penuh | 70% and up | wide smile, names what is left |
| Penuh | 100% | wide smile and the flower |

| Moment, biggest first | Trigger | Line stays |
|---|---|---|
| Lembar penuh | last action of the day; the only confetti | 4.2s |
| Target naik | a suggestion was accepted | 3.2s |
| Beruntun | first action achieved today | 2.6s |
| Aspek penuh | all of an aspect | 2.2s |
| Kembali | opening Catat after 2 or more skipped days | 4s |
| Satu aksi | every achieved action, no cooldown | 1.1s |

- When moments coincide only the biggest one speaks; a small one still moves the body.
- Tapping the pot always answers: the streak and the aspect closest to done.
- Tunas never wilts, scolds or mentions what was missed.
- **Gerak karakter** (Aktif / Kalem / Mati) is about motion of all four: Kalem uses about a third of it and no confetti, Mati changes everything instantly. Reduced motion acts like Mati with short fades.

## Sign-in

- `features/auth/LoginPage.jsx` holds the form, `features/auth/cast/` the scene with all four characters (drawn by `features/characters/shapes.jsx`). They are decorative (`aria-hidden`); whatever they show, the form also says in words.
- `pose.js` decides the view (`viewOf`) and where each body settles (`pose`), without DOM. `controller.js` moves them with the springs of `mascot/physics.js`, so any movement can be interrupted. `useCast.js` connects them to the form.
- They watch the email as it is typed. The password is always one fixed spot, so the gaze never gives away its length. When the password is shown, everyone looks away.
- They grow out of the ground on opening; the form can be used from the first frame.
- They follow Gerak karakter (Aktif / Kalem / Mati) and the device's reduced motion setting.
- Buttons in the form keep focus in the field, so the phone keyboard stays open.
- Under 900px the characters sit above the form and shrink while a field is focused on touch devices. From 900px they stand beside it.

## Motion

- Leaves, stem and flower are CSS transitions; the characters are moved by springs (`characters/stage.js`, `mascot/physics.js`); the loop stops when everyone is still. Both continue from where they are, so any reaction can be interrupted.
- Everyday feedback stays under 300ms; only big moments run longer, and any tap clears the confetti. Only `transform` and `opacity` move, plus `clip-path` on the limbs. Input never waits for motion.
- `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`; growth overshoots a little with `cubic-bezier(0.34, 1.5, 0.64, 1)`. Press = `scale(0.97)`.

## Trying it out

`npm run dev`, then `http://localhost:5173/src/dev/app-harness.html?path=/catat&panel=1`: the real pages with sample data and a test panel for every moment. `&empty=1` starts an empty day, `&gap=3` skips the last three days, `&rest=1` has nothing scheduled today, `&cut=1` cannot load the sheet. Development only, nothing is saved.
