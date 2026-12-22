/**
 * What the four characters on the login screen do, without any DOM: which view the form is
 * in, and where each body should settle for that view. Springs (controller.js) get them there.
 */

/** In the order they grow in and react. */
export const CHARACTERS = ['tun', 'kal', 'daun', 'kak']

/** Position of each face in the 720 x 500 scene, how far the face may travel, and the body lean. */
export const BODY = {
  kal: { x: 285, y: 205, faceX: 40, faceY: 15, lean: 9, segments: 7 },
  daun: { x: 452, y: 265, faceX: 17, faceY: 13, lean: 8, segments: 3 },
  kak: { x: 590, y: 415, faceX: 30, faceY: 15, lean: 7, segments: 0 },
  tun: { x: 130, y: 435, faceX: 9, faceY: 3.4, lean: 6, segments: 0 },
}

/** form: {status, email, password, show, focus} */
export function viewOf({ status, password, email, show, focus }) {
  if (status === 'sending') return 'kirim'
  if (status === 'error') return 'salah'
  if (status === 'invite-only') return 'undang'
  if (status === 'sent') return 'sent'
  if (show && password) return 'lihat'
  if (focus === 'password') return 'pw'
  if (focus === 'email') return email ? 'intip' : 'email'
  return 'diam'
}

const FACES = { diam: 'senyum', email: 'penasaran', intip: 'penasaran', pw: 'penasaran', lihat: 'datar', kirim: 'datar', salah: 'bingung', undang: 'senyum', sent: 'senang' }

export function faceOf(view, who, startled = false) {
  if (startled) return 'kaget'
  // while the calendar peeks, only the leaf that moved aside looks curious
  return view === 'intip' && who !== 'daun' ? 'senyum' : FACES[view]
}

const LEAN = { email: 1, intip: 0.8, pw: 1, kirim: 0.6 }
const FIXED_LEAN = { salah: 0, undang: 0, sent: 3, lihat: -5 }

/**
 * gaze: {who: {gx, gy}} in -1..1, towards whatever that view watches (zero when nothing).
 * strength: 1 full, 0.4 calm. Calm moves the body less; the eyes still follow.
 */
export function pose(view, gaze, strength = 1) {
  const out = {}
  for (const who of CHARACTERS) {
    const { gx = 0, gy = 0 } = gaze[who] ?? {}
    const lean = view === 'diam' ? gx * 2.5 : view in FIXED_LEAN ? FIXED_LEAN[view] : BODY[who].lean * LEAN[view]
    out[who] = { gx, gy, lean, bend: view === 'diam' && who === 'daun' ? gx * 10 : 0, tilt: 0 }
  }
  const set = (who, patch) => Object.assign(out[who], patch)
  const see = (who, gx, gy) => set(who, { gx, gy })
  if (view === 'intip') {
    set('kal', { bend: 38, lean: 1 })
    set('daun', { gx: -0.85, gy: -0.7, bend: 27, lean: 9 })
  }
  if (view === 'email' || view === 'pw') { set('daun', { bend: 12 }); set('kal', { bend: 5 }) }
  if (view === 'lihat') {
    see('kal', -1, -0.8); see('daun', -1, 0.2); see('kak', -0.9, 0.5); see('tun', -1, -0.4)
    set('daun', { bend: -26 }); set('kal', { bend: -9 })
  }
  if (view === 'salah') { set('kal', { bend: -13 }); set('daun', { bend: 17 }); set('tun', { tilt: -6 }); set('kak', { tilt: 5 }) }
  if (view === 'undang') {
    see('kal', -0.6, 1); see('tun', 0.8, -0.9); see('daun', 0.7, 0.9); see('kak', -0.8, -0.8)
    set('daun', { bend: 14 })
  }
  if (strength < 1) for (const p of Object.values(out)) { p.lean *= strength; p.bend *= strength; p.tilt *= strength }
  return out
}
