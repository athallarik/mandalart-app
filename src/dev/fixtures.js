// Dev-only fixture data for the visual harness (harness.html). Not shipped.
import { addDays, todayInTz } from '@/domain/dates'

export const today = todayInTz('Asia/Jakarta')
const A = (id, title, type = 'numeric', unit = 'menit', target = 20, extra = {}) => ({
  id, title, type, unit: type === 'numeric' ? unit : null, currentTarget: type === 'numeric' ? target : null,
  createdOn: '2026-11-20', completedOn: null, removedOn: null,
  targetHistory: type === 'numeric' ? [{ target: target * 0.8, effectiveFrom: '2026-11-20' }, { target, effectiveFrom: '2026-12-05' }] : [],
  ...extra,
})
const titles = [
  ['Skill ML', [A('a1', 'Belajar machine learning', 'numeric', 'menit', 45), A('a2', 'Baca 1 paper', 'boolean'), A('a3', 'Latihan soal Kaggle', 'numeric', 'soal', 3), A('a4', 'Sertifikat TensorFlow Developer', 'milestone'), A('a5', 'Review catatan kuliah', 'numeric', 'menit', 15), null, A('a6', 'Bikin 1 notebook eksperimen', 'boolean'), null]],
  ['Kesehatan', [A('b1', 'Tidur sebelum jam 12', 'boolean'), A('b2', 'Lari pagi', 'numeric', 'km', 2.5, { schedules: [{ kind: 'weekly', times: 3, from: '2026-11-20' }] }), A('b3', 'Minum air 2 liter', 'boolean'), null, A('b4', 'Push up', 'numeric', 'kali', 20), null, null, null]],
  ['Portofolio', [A('c1', 'Push 1 repo', 'boolean'), A('c2', 'Hidupkan lagi fdktfhuir.com', 'milestone', null, null, { completedOn: '2026-12-10' }), A('c3', 'Post karya di Instagram', 'boolean'), null, null, null, null, null]],
  ['Kuliah', [A('d1', 'Kerjakan tugas H-2', 'boolean'), A('d2', 'Baca materi sebelum kelas', 'numeric', 'halaman', 10, { schedules: [{ kind: 'days', days: [0, 2, 4], from: '2026-11-20' }] }), null, null, null, null, null, null]],
  ['Keuangan', [A('e1', 'Catat pengeluaran', 'boolean'), null, null, null, null, null, null, null]],
  [null, []],
  ['Relasi', [A('g1', 'Hubungi 1 teman lama', 'boolean'), null, null, null, null, null, null, null]],
  ['Mental', [A('h1', 'Journaling', 'numeric', 'menit', 10), A('h2', 'Tanpa HP setelah jam 10 malam', 'boolean'), null, null, null, null, null, null]],
]

export const tree = {
  id: 'm1', goal: 'Lulus IPK ≥ 3,8 dan siap kerja sebagai ML engineer', periodStart: '2026-11-20', periodEnd: '2027-11-19', status: 'active', archivedOn: null,
  aspects: titles.map(([title, acts], i) => ({
    id: title ? `asp${i}` : null, position: i, title,
    actions: Array.from({ length: 8 }, (_, j) => (acts[j] ? { ...acts[j], aspectId: `asp${i}`, position: j } : null)),
    removedActions: [],
  })),
}

// deterministic pseudo-random consistency per action
const rates = { a1: 0.95, a2: 0.6, a3: 0.3, a5: 0.8, a6: 0.15, b1: 0.85, b2: 0.5, b3: 1, b4: 0.7, c1: 0.4, c3: 0.2, d1: 0.9, d2: 0.65, e1: 0.75, g1: 0.1, h1: 0.55, h2: 0.35 }
export const logs = []
for (const [id, r] of Object.entries(rates)) {
  for (let i = 0; i < 25; i++) {
    const d = addDays(today, -i)
    const hit = ((i * 37 + id.charCodeAt(1) * 11) % 100) / 100 < r
    if (!hit) continue
    const a = tree.aspects.flatMap((x) => x.actions).find((x) => x?.id === id)
    logs.push({ actionId: id, date: d, value: a.type === 'numeric' ? a.currentTarget + (i % 3) : null, done: a.type === 'boolean' ? true : null })
  }
}
export const suggestions = [{ id: 's1', action_id: 'a1', kind: 'up', from_target: 45, to_target: 50, resolved: null }]

// ?sparse=1: two aspects, one much longer, first day of half a year
const week3 = { schedules: [{ kind: 'weekly', times: 3, from: today }] }
const sparse = [
  ['Olahraga', [A('s1', 'Gym', 'boolean'), A('s2', 'Lari', 'numeric', 'menit', 60), A('s3', 'Peregangan', 'numeric', 'menit', 20), A('s4', 'Conditioning', 'numeric', 'menit', 15, week3), A('s5', 'Teknik bela diri', 'numeric', 'menit', 20, week3), A('s6', 'Mandi es', 'numeric', 'menit', 20, week3), A('s7', 'Sauna', 'numeric', 'menit', 30, week3), A('s8', 'Jalan santai', 'numeric', 'menit', 20)]],
  ['Makan & gizi', [A('s9', 'Memenuhi kebutuhan protein harian', 'numeric', 'gram', 140), A('s10', 'Makan tinggi mikronutrien', 'boolean'), A('s11', 'Memenuhi kalori harian', 'numeric', 'kalori', 1500)]],
]
export const sparseTree = {
  ...tree, periodStart: today, periodEnd: addDays(today, 181),
  aspects: Array.from({ length: 8 }, (_, i) => ({
    id: sparse[i] ? `asp${i}` : null, position: i, title: sparse[i]?.[0] ?? null, removedActions: [],
    actions: Array.from({ length: 8 }, (_, j) => (sparse[i]?.[1][j] ? { ...sparse[i][1][j], createdOn: today, aspectId: `asp${i}`, position: j } : null)),
  })),
}

// ?rest=1: every action runs on chosen weekdays, none of them today
const todayIs = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7
const otherDays = { schedules: [{ kind: 'days', days: [1, 2, 4].map((n) => (todayIs + n) % 7), from: '2026-11-20' }] }
export const restTree = {
  ...tree,
  aspects: tree.aspects.map((a) => ({ ...a, actions: a.actions.map((x) => (x && x.type !== 'milestone' ? { ...x, ...otherDays } : null)) })),
}
