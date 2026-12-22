export function InviteOnlyNotice({ email }) {
  return (
    <div className="login-note" role="status" data-watch="message">
      <p className="font-bold">Web ini masih tertutup</p>
      <p>
        {email ? <><b>{email}</b> belum diundang. </> : null}
        Minta undangan ke pemilik, lalu masuk lagi dengan email yang diundang.
      </p>
    </div>
  )
}
