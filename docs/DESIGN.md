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

## Type

- **Instrument Sans** (variable) for everything readable.
- **Anton** for numerals only (`.numeral`): tallies, percentages, dates, aspect numbers. Like the big date on a tear-off calendar.
- Labels: 11px, 600, uppercase, `0.1em` tracking (`.label`).

## Shape

- Cards: 12px radius, 1px `--rule` border, soft shadow (`.card`). Controls: 8px radius, 44px tall.
- Calendar-sheet header (`.sheet-head`): a dark or terracotta strip on top of a card, used for "Lembar hari ini" and archive periods.

## Signature move — *the sage grid*

The 9×9 Mandalart is home and brand. Each 3×3 block is a card; cells are rounded tiles filled by consistency level. The core block has a 2px ink border with the goal in terracotta. A cell reached today gets a sage ring and a small sage seal.

## Navigation

- Tabs: **Catat · Grid · Arsip**. Catat is the landing page (`/` redirects to `/catat`); the grid lives at `/grid`.
- Account lives behind the avatar (top right): Akun & pengaturan, Maskot mode, Keluar.
- Header shows today's date and **"Hari ke N"** of the active period. Phones: 3-tab bottom bar, avatar in the header.

## Catat: the period map

- A GitHub-style map of the whole period, from the start date to the end date. Days before the start are never drawn, so a new Mandalart has no "Kemarin".
- Cell colour = share of the day's sheet achieved (5 steps). Future days are outlined only. Today has a terracotta ring, the open day an ink ring.
- Every day from day 1 to today opens its sheet (`/catat?tgl=YYYY-MM-DD`). The last 7 days are editable and carry a small terracotta dot; older sheets are read-only with a "Hanya lihat" strip. Hover text: "Hari ke 23 · 12 Des · 12/18 tercapai".
- Periods up to 14 weeks get big, numbered cells. On phones the map scrolls and starts at this week.
- Below the map: "Hari ke N · 3 hari lalu" with ‹ › and "Kembali ke hari ini".

## Schedules

- Every recurring action has a schedule: **Tiap hari** (default), **Hari tertentu**, or **Per minggu** (X times, any day). Set in the same editor everywhere: wizard, "Tambah aksi", "Ubah aksi".
- *Hari tertentu* actions are absent from other days' sheets. *Per minggu* actions are always there with "2/3 minggu ini"; they add to the tally when done but never block a full sheet.
- Consistency, streaks, Tunas, target suggestions and the reminder all follow the schedule. Days with nothing scheduled do not break a streak.
- A change applies from Monday of the current week; older weeks keep the rule they were judged by. Actions from before schedules existed take their first schedule for the past too.

## Note and reminder

- **Catatan harian**: one free-text note closing the day's sheet, same edit window as the sheet. Archived periods list their notes.
- **Pengingat**: at most one notification a day, only when the sheet is not full, never guilt-tripping. Offered once on Catat, managed in Akun; tapping it opens Catat.

## Tunas (mascot)

An original terracotta pot with a sage sprout. Lives on **Catat** (bottom-right card) and grows on the grid sidebar.

- Moments, biggest wins: lembar penuh (12/12, the only confetti) > naik target (flower) > beruntun 3/7/14/30 (new leaf, once per period) > aspek penuh > balik setelah bolong ≥2 hari > 1 aksi (max once per 10 minutes).
- Lines are picked at random from 5–7 per moment and never repeat back to back.
- Akun → Maskot: **Aktif / Kalem** (no motion) **/ Mati**. Reduced-motion users get Kalem motion automatically.
- Motion is transform-only and stays under ~1s per loop; cards pause their timer while hovered.

## Motion

`--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`. Press = `scale(0.97)`. Grid cells enter once with a short non-uniform stagger. Nothing animates on keyboard-driven repeats.
