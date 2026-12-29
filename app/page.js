'use client'
import { useEffect, useState, useCallback, Fragment } from 'react'
import { db } from '../lib/supabase'

const GURUH = { davlat: 'Davlat xaridlari', spot: 'Spot', eauksion: 'E-auksion', boshqa: 'Boshqa xizmatlar' }
const XARID = {
  davlat: ['uzex(dokon)', 'uzex(auksion)', 'uzex(tender)', 'xt-xarid(dokon)', 'xt-xarid(auksion)', 'xt-xarid(tender)', 'e-birja(dokon)', 'e-birja(auksion)', 'e-birja(tender)', 'Cooperation', "Taklif so'rovi"],
  spot: ['Spot(eski)', 'Spot(yangi)'], eauksion: ['e-auksion'], boshqa: ['Boshqa xizmatlar'],
}
const YOL = { davlat: ['qabul_qilindi', 'lot_berilgan', 'oyinda'], spot: ['qabul_qilindi', 'oyinda'], eauksion: ['qabul_qilindi', 'royxatdan_otkazish', 'ariza_berildi', 'oyinda'], boshqa: ['qabul_qilindi', 'bajarilmoqda'] }
const HOLAT = { yangi: 'Yangi', qabul_qilindi: 'Qabul qilindi', lot_berilgan: 'Lot berilgan', royxatdan_otkazish: "Ro'yxatdan o'tkazilmoqda", ariza_berildi: 'Ariza berildi', oyinda: "O'yinda", bajarilmoqda: 'Bajarilmoqda', yutgan: 'Yutgan', yutqizgan: 'Yutqizgan', bajarilmadi: 'Bajarilmadi', bekor: "Bekor bo'ldi" }
const YOPIQ = ['yutgan', 'yutqizgan', 'bajarilmadi', 'bekor']
const BOLIM = ['xaridorlar', 'buyurtmachilar', 'stavkalar', 'tolovlar', 'xarajatlar', 'maosh', 'hisobot']
const pul = v => v == null ? '—' : Number(v).toLocaleString('ru-RU')
const vaqt = v => v ? new Date(v).toLocaleString('ru-RU', { timeZone: 'Asia/Tashkent', dateStyle: 'short', timeStyle: 'short' }) : ''

// Oddiy ro'yxat bo'limlari: [maydon, nomi, turi, majburiy]
const JADVAL = {
  xaridorlar: { nom: 'Xaridorlar', f: [['nomi', 'Korxona nomi', 'text', 1], ['stir', 'STIR', 'text', 1], ['egasi', 'Egasi'], ['telefon', 'Telefon'], ['boshlangich_qoldiq', "Boshlang'ich qoldiq (qarz)", 'number', 0, 'admin']] },
  buyurtmachilar: { nom: 'Buyurtmachilar', f: [['nomi', 'Korxona nomi', 'text', 1], ['stir', 'STIR', 'text', 1], ['telefon', 'Telefon']] },
  stavkalar: { nom: 'Stavkalar', f: [['xaridor_id', 'Xaridor', 'xaridor', 1], ['guruh', 'Guruh', GURUH, 1], ['tur', 'Stavka turi', { foiz: 'Foiz', bhm: 'BHM', spreed: 'Spreed' }, 1], ['qiymat', 'Foiz / BHM soni / Spreed soni', 'number', 1], ['sanadan', 'Qaysi sanadan', 'date', 1]] },
  tolovlar: { nom: "Olingan pullar", f: [['xaridor_id', 'Xaridor', 'xaridor', 1], ['sana', 'Sana', 'date', 1], ['summa', 'Summa', 'number', 1], ['usul', "To'lov usuli", { 'Kartaga': 'Kartaga', 'Naqd': 'Naqd', 'Xisob raqamga(amu river)': 'Xisob raqamga(amu river)', 'Xisob raqamga(brok on)': 'Xisob raqamga(brok on)' }, 1], ['izoh', 'Izoh']] },
  xarajatlar: { nom: 'Xarajatlar', f: [['sana', 'Sana', 'date', 1], ['summa', 'Summa', 'number', 1], ['izoh', 'Izoh']] },
  ulushlar: { nom: 'Ulush foizlari', key: ['user_id', 'sanadan'], f: [['user_id', 'Xodim', 'xodim', 1], ['foiz', 'Sof foydadan, %', 'number', 1], ['sanadan', 'Qaysi sanadan', 'date', 1]] },
  maosh_tolovlari: { nom: "Maosh to'lovlari", f: [['user_id', 'Xodim', 'xodim', 1], ['oy', 'Qaysi oy uchun', 'date', 1], ['sana', 'Berilgan sana', 'date', 1], ['summa', 'Summa', 'number', 1], ['izoh', 'Izoh']] },
  bhm: { nom: 'BHM', key: 'sanadan', f: [['sanadan', 'Qaysi sanadan', 'date', 1], ['summa', "1 BHM, so'm", 'number', 1]] },
}

export default function Page() {
  const [session, setSession] = useState(undefined)
  useEffect(() => {
    db.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = db.auth.onAuthStateChange((_, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (session === undefined) return <p>Yuklanmoqda…</p>
  return session ? <IkkiBosqich key={session.user.id}><App uid={session.user.id} /></IkkiBosqich> : <Login />
}

function Login() {
  const [xato, setXato] = useState('')
  async function kirish(e) {
    e.preventDefault()
    const f = new FormData(e.target)
    const { error } = await db.auth.signInWithPassword({ email: f.get('email'), password: f.get('parol') })
    setXato(error ? 'Email yoki parol xato' : '')
  }
  return <form onSubmit={kirish} style={{ flexDirection: 'column', maxWidth: 300, margin: '60px auto', alignItems: 'stretch' }}>
    <h2>Hisob-kitob</h2>
    <label>Email<input name="email" type="email" required /></label>
    <label>Parol<input name="parol" type="password" required /></label>
    <button>Kirish</button><span className="xato">{xato}</span>
  </form>
}

// Paroldan keyin Google Authenticator kodi
// Hozircha o'chirilgan. Yoqish: true qiling va bazada 02_ikki_bosqich.sql ni ishga tushiring.
const IKKI_BOSQICH = false
function IkkiBosqich({ children }) {
  return IKKI_BOSQICH ? <KodSorash>{children}</KodSorash> : children
}

function KodSorash({ children }) {
  const [holat, setHolat] = useState(null) // { ok } yoki { factorId, qr, secret }
  const [xato, setXato] = useState('')
  useEffect(() => {
    let bekor = false
    ;(async () => {
      const { data: daraja, error } = await db.auth.mfa.getAuthenticatorAssuranceLevel()
      if (error) return setXato(error.message)
      if (daraja.currentLevel === 'aal2') return setHolat({ ok: true })
      const { data: f, error: e2 } = await db.auth.mfa.listFactors()
      if (e2) return setXato(e2.message)
      if (bekor) return
      if (f.totp.length) return setHolat({ factorId: f.totp[0].id })
      // Yarim qolgan urinishlarni tozalab, yangi QR kod yaratamiz
      for (const x of f.all.filter(x => x.status === 'unverified')) await db.auth.mfa.unenroll({ factorId: x.id })
      const { data, error: e3 } = await db.auth.mfa.enroll({ factorType: 'totp', friendlyName: `Hisob-kitob ${Date.now()}` })
      if (e3) return setXato(e3.message)
      if (!bekor) setHolat({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret })
    })()
    return () => { bekor = true }
  }, [])
  async function tekshir(e) {
    e.preventDefault()
    const code = new FormData(e.target).get('kod').replace(/\s/g, '')
    const { error } = await db.auth.mfa.challengeAndVerify({ factorId: holat.factorId, code })
    if (error) return setXato("Kod noto'g'ri yoki eskirgan")
    setXato(''); setHolat({ ok: true })
  }
  if (holat?.ok) return children
  return <form onSubmit={tekshir} style={{ flexDirection: 'column', maxWidth: 320, margin: '60px auto', alignItems: 'stretch' }}>
    <h2>Tasdiqlash</h2>
    {holat?.qr && <><p>Google Authenticator ilovasida <b>+</b> ni bosib, QR kodni skanerlang.</p>
      <img src={holat.qr} alt="QR kod" width="200" height="200" style={{ alignSelf: 'center', background: '#fff' }} />
      <small style={{ wordBreak: 'break-all' }}>Skanerlanmasa, kalitni qo'lda kiriting: {holat.secret}</small></>}
    {holat && <><label>6 xonali kod<input name="kod" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required autoFocus /></label><button>Tasdiqlash</button></>}
    {!holat && !xato && <p>Yuklanmoqda…</p>}
    <span className="xato">{xato}</span>
    <button type="button" onClick={() => db.auth.signOut()}>Chiqish</button>
  </form>
}

function App({ uid }) {
  const [d, setD] = useState(null)
  const [tab, setTab] = useState(null)
  const [menyu, setMenyu] = useState(false) // telefonda ochiladigan menyu
  const [soz, setSoz] = useState('')
  const [yangiForma, setYangiForma] = useState(false)
  const [tungi, setTungi] = useState(false)
  useEffect(() => { try { setTungi(localStorage.getItem('mavzu') === 'tungi') } catch {} }, [])
  useEffect(() => { document.documentElement.dataset.mavzu = tungi ? 'tungi' : '' }, [tungi])
  const mavzu = () => { setTungi(!tungi); try { localStorage.setItem('mavzu', tungi ? 'kun' : 'tungi') } catch {} }
  const [xato, setXato] = useState('')

  const yukla = useCallback(async () => {
    const jadvallar = ['profiles', 'ruxsatlar', 'guruh_ruxsati', 'xaridorlar', 'buyurtmachilar', 'stavkalar', 'bhm', 'tiketlar', 'bajaruvchi', 'tiket_tarixi', 'tiket_haqi', 'tolovlar', 'xarajatlar', 'ulushlar', 'maosh_tolovlari']
    const javob = await Promise.all(jadvallar.map(j => db.from(j).select('*')))
    const bad = javob.find(r => r.error)
    if (bad) return setXato(bad.error.message)
    setD(Object.fromEntries(jadvallar.map((j, i) => [j, javob[i].data])))
  }, [])
  useEffect(() => { yukla(); const t = setInterval(yukla, 30000); return () => clearInterval(t) }, [yukla])

  // Har bir amal: xato bo'lsa ko'rsatadi, muvaffaqiyatli bo'lsa ma'lumotni yangilaydi
  async function bajar(sorov) {
    const { error } = await sorov
    if (error) { setXato(error.code === '23505' ? "Bunday nom yoki STIR ro'yxatda bor" : error.message); return false }
    setXato(''); await yukla(); return true
  }

  const chiqish = <button onClick={() => db.auth.signOut()}>Chiqish</button>
  if (!d) return <p>Yuklanmoqda… <span className="xato">{xato}</span> {chiqish}</p>
  const men = d.profiles.find(p => p.id === uid)
  if (!men?.faol) return <p>Hisobingiz hali faollashtirilmagan. Adminga murojaat qiling. {chiqish}</p>
  const admin = men.rol === 'admin'
  const ruxsat = (b, amal) => admin || (d.ruxsatlar.find(r => r.user_id === uid && r.bolim === b)?.[amal] ?? ['xaridorlar', 'buyurtmachilar'].includes(b))
  const bolimlar = ['tiketlar', ...(admin ? ['umumiy'] : []), ...(admin || (d.ruxsatlar.find(r => r.user_id === uid && r.bolim === 'hisobot')?.korish ?? true) ? ['hisobot'] : []), ...Object.keys(JADVAL).filter(k => k !== 'stavkalar').filter(k => ['bhm', 'ulushlar', 'maosh_tolovlari'].includes(k) ? admin : ruxsat(k, 'korish')), ...(admin ? ['foydalanuvchilar'] : [])]
  const yangi = d.tiketlar.filter(t => t.holat === 'yangi').length
  const ctx = { d, uid, admin, ruxsat, bajar, setXato }

  const joriy = tab ?? (admin ? 'bosh' : 'tiketlar')
  const eslatmalar = d.tiketlar.filter(t => eslatma(t) || narxsiz(t)).length
  const nom = b => ({ bosh: 'Bosh sahifa', tiketlar: 'Tiketlar', umumiy: 'Umumiy hisob', hisobot: 'Mijoz hisoboti', foydalanuvchilar: 'Foydalanuvchilar' })[b] ?? JADVAL[b].nom
  const tanla = b => { setTab(b); setXato(''); setMenyu(false); window.scrollTo(0, 0) }
  const hamma = ['bosh', ...bolimlar]
  const guruhlar = [
    ['Asosiy', ['bosh', 'tiketlar']],
    ['Mijozlar', ['xaridorlar', 'buyurtmachilar', 'hisobot']],
    ['Moliya', ['umumiy', 'tolovlar', 'xarajatlar', 'maosh_tolovlari', 'ulushlar']],
    ['Sozlamalar', ['bhm', 'foydalanuvchilar']],
  ].map(([g, l]) => [g, l.filter(b => hamma.includes(b) && (b !== 'bosh' || admin))]).filter(([, l]) => l.length)
  const ochForma = () => { setYangiForma(true); tanla('tiketlar') }

  return <div className="ilova">
    {menyu && <div className="parda" onClick={() => setMenyu(false)} />}
    <aside className={menyu ? 'ochiq' : ''}>
      <div className="brend"><span className="logo"><Ikon n="bosh" /></span><div><b>Hisob-kitob</b><small>Brokerlik boshqaruvi</small></div></div>
      <nav>{guruhlar.map(([g, l]) => <Fragment key={g}>
        <h6>{g}</h6>
        {l.map(b => <button key={b} className={b === joriy ? 'on' : ''} onClick={() => tanla(b)}>
          <Ikon n={b} /><span>{nom(b)}</span>{b === 'tiketlar' && yangi > 0 && <em>{yangi}</em>}
        </button>)}
      </Fragment>)}</nav>
      <button className="chiqish" onClick={() => db.auth.signOut()}><Ikon n="chiqish" /><span>Chiqish</span></button>
    </aside>
    <main>
      <header>
        <button className="tugma-ikon menyu-tugma" aria-label="Menyu" onClick={() => setMenyu(true)}><Ikon n="menyu" /></button>
        <div className="qidiruv"><Ikon n="qidiruv" /><input placeholder="Tiket qidirish: korxona, №, lot…" value={soz} onChange={e => { setSoz(e.target.value); if (joriy !== 'tiketlar') setTab('tiketlar') }} /></div>
        <button className="tugma-ikon" aria-label="Kunduzgi yoki tungi rejim" onClick={mavzu}><Ikon n={tungi ? 'quyosh' : 'oy'} /></button>
        <button className="tugma-ikon" aria-label="Yangi tiketlar va eslatmalar" onClick={() => { setSoz(''); tanla('tiketlar') }}><Ikon n="qongiroq" />{yangi + eslatmalar > 0 && <em>{yangi + eslatmalar}</em>}</button>
        <div className="men"><span>{(men.ism || '?')[0].toUpperCase()}</span><div><b>{men.ism}</b><small>{admin ? 'Admin' : 'Ishchi'}</small></div></div>
      </header>
      {joriy !== 'bosh' && <h1>{nom(joriy)}</h1>}
      <Ogohlantirish d={d} och={() => { setSoz(''); tanla('tiketlar') }} />
      {xato && <p className="xato ogoh">{xato}</p>}
      {joriy === 'bosh' ? <Bosh {...ctx} tanla={tanla} ochForma={ochForma} /> : joriy === 'tiketlar' ? <Tiketlar {...ctx} soz={soz} forma={yangiForma} setForma={setYangiForma} />
        : joriy === 'foydalanuvchilar' ? <Odamlar {...ctx} /> : joriy === 'umumiy' ? <Umumiy {...ctx} /> : joriy === 'hisobot' ? <Hisobot {...ctx} /> : <Royxat key={joriy} jadval={joriy} {...ctx} />}
    </main>
  </div>
}

// Ikonlar (o'zimiz chizgan sodda chiziqlar)
const IKON = {
  bosh: 'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z', tiketlar: 'M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 7v10',
  xaridorlar: 'M9 11a3.5 3.5 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-3.500 2.700-6 6-6s6 2.500 6 6M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6',
  buyurtmachilar: 'M4 20V5h10v15M14 10h6v10M3 20h18M7 9h4M7 13h4', hisobot: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7',
  umumiy: 'M4 20V10M10 20V4M16 20v-7M22 20H2', tolovlar: 'M3 6h18v12H3zM3 10h18M7 15h4', xarajatlar: 'M12 4v12M7 11l5 5 5-5M4 20h16',
  maosh_tolovlari: 'M3 7h15a3 3 0 0 1 3 3v9H3zM3 7l12-3v3M16 14h2', ulushlar: 'M6 18 18 6M7 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  bhm: 'M6 3h12v18H6zM9 7h6M9 11h1M14 11h1M9 15h1M14 15h1', foydalanuvchilar: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6',
  chiqish: 'M10 4H4v16h6M15 8l4 4-4 4M19 12H9', menyu: 'M4 6h16M4 12h16M4 18h16', qidiruv: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5',
  oy: 'M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z', quyosh: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  qongiroq: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
}
function Ikon({ n }) { return <svg className="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d={IKON[n]} /></svg> }

function Bosh({ d, tanla, ochForma }) {
  const bugun = kuni(Date.now())
  const [yil, setYil] = useState(bugun.slice(0, 4))
  const I = ishlar(d)
  const yillar = [...new Set([bugun.slice(0, 4), ...[...I, ...d.tolovlar].map(x => x.sana.slice(0, 4))])].sort()
  const oyda = (a, k) => yig(a.filter(x => x.sana.startsWith(k)), x => x.summa)
  const oy = bugun.slice(0, 7)
  const [y, m] = oy.split('-').map(Number)
  const otgan = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`
  const tushum = oyda(d.tolovlar, oy), oldingi = oyda(d.tolovlar, otgan)
  const foyda = tushum - oyda(d.xarajatlar, oy)
  const qarz = yig(d.xaridorlar, c => c.boshlangich_qoldiq) + yig(I, x => x.haq) - yig(d.tolovlar, x => x.summa)
  const ochiq = d.tiketlar.filter(t => !YOPIQ.includes(t.holat)).sort((a, b) => b.id - a.id)
  const oylar = OY.map((nom, i) => {
    const k = `${yil}-${String(i + 1).padStart(2, '0')}`
    return { nom: nom === 'Iyun' || nom === 'Iyul' ? nom : nom.slice(0, 3), h: yig(I.filter(x => x.sana.startsWith(k)), x => x.haq), t: oyda(d.tolovlar, k) }
  })
  const excel = () => yuklabOl(`Oylik hisob ${yil}`, [['Oy', 'Hisoblangan', 'Olingan'], ...oylar.map(o => [o.nom, o.h, o.t])])
  const karta = (sarlavha, qiymat, izoh, ikon, rang, bolim) => <div className="karta">
    <div className="karta-tepa"><span>{sarlavha}</span><i className={rang}><Ikon n={ikon} /></i></div>
    <strong>{qiymat}</strong>
    <div className="karta-past"><small>{izoh}</small><button className="havola" onClick={() => tanla(bolim)}>Batafsil →</button></div>
  </div>
  return <>
    <section className="sarlavha">
      <div><h1>Bosh sahifa</h1><p>Tiketlar, tushum va qarzlar bir joyda.</p></div>
      <div className="amallar">
        <select aria-label="Yil" value={yil} onChange={e => setYil(e.target.value)}>{yillar.map(v => <option key={v}>{v}</option>)}</select>
        <button onClick={excel}>Excel'ga yuklash</button>
        <button className="asosiy" onClick={ochForma}>+ Yangi tiket</button>
      </div>
    </section>
    <div className="kartalar">
      {karta('Ochiq tiketlar', ochiq.length, `${ochiq.filter(t => t.holat === 'yangi').length} tasi yangi`, 'tiketlar', 'binafsha', 'tiketlar')}
      {karta('Shu oy tushum', pul(tushum), oldingi ? `O'tgan oyga nisbatan ${tushum >= oldingi ? '+' : ''}${Math.round((tushum - oldingi) / oldingi * 100)}%` : "O'tgan oyda tushum yo'q", 'tolovlar', 'yashil', 'tolovlar')}
      {karta('Shu oy sof foyda', pul(foyda), 'Tushum − xarajat', 'umumiy', 'kok', 'umumiy')}
      {karta(qarz >= 0 ? 'Mijozlar qarzi' : "Oldindan to'langan", pul(Math.abs(qarz)), 'Barcha yillar bo\'yicha', 'xaridorlar', 'sariq', 'hisobot')}
    </div>
    <div className="grafiklar">
      <div className="karta"><h3>Hisoblangan va olingan, {yil}</h3><Grafik oylar={oylar} /></div>
      <div className="karta"><h3>Tiketlar guruh bo'yicha</h3><Halqa d={d} /></div>
    </div>
    <h3>So'nggi ochiq tiketlar</h3>
    <Chiz bosh={['№', 'Guruh', 'Korxona', 'Xizmat nomi', 'Bitim summasi', 'Holat']} qatorlar={ochiq.slice(0, 5).map(t => [t.id, GURUH[t.guruh], d.xaridorlar.find(x => x.id === t.xaridor_id)?.nomi, xizmatNomi(t), pul(bitim(t)), <span key="h" className={`holat h-${t.holat}`}>{HOLAT[t.holat]}</span>])} />
  </>
}

function Grafik({ oylar }) {
  const max = Math.max(1, ...oylar.flatMap(o => [o.h, o.t]))
  const x = i => 20 + i * 660 / 11, y = v => 200 - v / max * 180
  const chiziq = k => oylar.map((o, i) => `${x(i)},${y(o[k])}`).join(' ')
  return <>
    <div className="izohlar"><span><i style={{ background: 'var(--asos)' }} />Hisoblangan</span><span><i style={{ background: 'var(--yashil)' }} />Olingan</span><small>Eng yuqori: {pul(max === 1 ? 0 : max)}</small></div>
    <svg viewBox="0 0 700 225" className="grafik" role="img" aria-label="Oylar bo'yicha hisoblangan va olingan summa">
      {[20, 80, 140, 200].map(v => <line key={v} x1="20" x2="680" y1={v} y2={v} className="tor" />)}
      <polygon points={`20,200 ${chiziq('h')} 680,200`} fill="var(--asos)" opacity=".1" />
      <polyline points={chiziq('h')} fill="none" stroke="var(--asos)" strokeWidth="3" />
      <polyline points={chiziq('t')} fill="none" stroke="var(--yashil)" strokeWidth="2.500" strokeDasharray="6 5" />
      {oylar.map((o, i) => <g key={o.nom}><circle cx={x(i)} cy={y(o.h)} r="3.500" fill="var(--asos)"><title>{o.nom}: hisoblangan {pul(o.h)}, olingan {pul(o.t)}</title></circle><text x={x(i)} y="220">{o.nom}</text></g>)}
    </svg>
  </>
}

function Halqa({ d }) {
  const ranglar = ['#4f46e5', '#8b5cf6', '#10b981', '#f59e0b']
  const soni = Object.entries(GURUH).map(([g, nom], i) => ({ nom, n: d.tiketlar.filter(t => t.guruh === g).length, rang: ranglar[i] }))
  const jami = yig(soni, s => s.n)
  let bosh = 0
  const bolak = soni.map(s => { const a = bosh; bosh += jami ? s.n / jami * 100 : 0; return `${s.rang} ${a}% ${bosh}%` })
  return <>
    <div className="halqa" style={{ background: jami ? `conic-gradient(${bolak.join(',')})` : 'var(--chiziq)' }}><div><small>Jami</small><b>{jami}</b></div></div>
    <ul>{soni.map(s => <li key={s.nom}><i style={{ background: s.rang }} />{s.nom}<b>{s.n}</b></li>)}</ul>
  </>
}

function Royxat({ jadval, d, admin, ruxsat, bajar }) {
  const { f, key = 'id' } = JADVAL[jadval]
  const [edit, setEdit] = useState(null)
  const maydonlar = f.filter(x => admin || x[4] !== 'admin')
  const moslik = r => Object.fromEntries([key].flat().map(k => [k, r[k]]))
  const kalit = r => Object.values(moslik(r)).join()
  const qoshadi = admin || ruxsat(jadval, 'qoshish')
  const stavkali = jadval === 'xaridorlar' && admin
  const bugun = kuni(Date.now())
  const joriy = (id, g) => d.stavkalar.filter(s => s.xaridor_id === id && s.guruh === g && s.sanadan <= bugun).sort((a, b) => a.sanadan.localeCompare(b.sanadan)).at(-1)
  const yozuv = s => !s ? '—' : s.tur === 'foiz' ? `${Number(s.qiymat)}%` : `${Number(s.qiymat)} ${s.tur === 'bhm' ? 'BHM' : 'spreed'}`
  const korsat = (r, [k, , tur]) => tur === 'xodim' ? d.profiles.find(x => x.id === r[k])?.ism : tur === 'xaridor' ? d.xaridorlar.find(x => x.id === r[k])?.nomi : typeof tur === 'object' ? tur[r[k]] : tur === 'number' ? pul(r[k]) : r[k]
  async function saqla(e) {
    e.preventDefault()
    const form = e.target
    const o = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim() === '' ? null : v.trim()]))
    if (o.stir) o.stir = o.stir.replace(/\s/g, '')
    const stavka = []
    if (stavkali) for (const g of Object.keys(GURUH)) {
      const tur = o[`tur_${g}`], q = o[`q_${g}`]
      delete o[`tur_${g}`]; delete o[`q_${g}`]
      const eski = edit && joriy(edit.id, g)
      if (q !== null && !(eski && eski.tur === tur && Number(eski.qiymat) === Number(q))) stavka.push({ guruh: g, tur, qiymat: q, sanadan: bugun })
    }
    if (o.boshlangich_qoldiq === null) delete o.boshlangich_qoldiq
    const sorov = async () => {
      const javob = await (edit ? db.from(jadval).update(o).match(moslik(edit)) : db.from(jadval).insert(o)).select()
      if (javob.error || !stavka.length) return javob
      const xaridor_id = javob.data[0].id
      const { error } = await db.from('stavkalar').upsert(stavka.map(s => ({ ...s, xaridor_id })), { onConflict: 'xaridor_id,guruh,sanadan' })
      return { error: error && { message: 'Xaridor saqlandi, stavka saqlanmadi: ' + error.message } }
    }
    if (await bajar(sorov())) { setEdit(null); form.reset() }
  }
  return <>
    {qoshadi && <form onSubmit={saqla} key={edit ? kalit(edit) : 'yangi'}>
      {maydonlar.map(([k, l, tur = 'text', majburiy]) => <label key={k}>{l}
        {tur === 'xaridor' || tur === 'xodim' || typeof tur === 'object'
          ? <select name={k} required={!!majburiy} defaultValue={edit?.[k] ?? ''}>
              <option value="">Tanlang…</option>
              {(tur === 'xaridor' ? d.xaridorlar.map(x => [x.id, x.nomi]) : tur === 'xodim' ? d.profiles.map(x => [x.id, x.ism]) : Object.entries(tur)).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
            </select>
          : <input name={k} type={tur} step="any" required={!!majburiy} defaultValue={edit?.[k] ?? ''} />}
      </label>)}
      {stavkali && Object.entries(GURUH).map(([g, n]) => {
        const s = edit && joriy(edit.id, g)
        return <label key={g}>{n}<span className="juft">
          <input name={`q_${g}`} type="number" step="any" min="0" placeholder="Qiymat" defaultValue={s ? Number(s.qiymat) : ''} />
          <select name={`tur_${g}`} defaultValue={s?.tur ?? (g === 'eauksion' ? 'bhm' : 'foiz')}><option value="foiz">%</option><option value="bhm">BHM</option><option value="spreed">Spreed</option></select>
        </span></label>
      })}
      <button>{edit ? 'Saqlash' : "Qo'shish"}</button>
      {edit && <button type="button" onClick={() => setEdit(null)}>Bekor</button>}
    </form>}
    <div className="w"><table>
      <thead><tr>{maydonlar.map(x => <th key={x[0]}>{x[1]}</th>)}{stavkali && Object.values(GURUH).map(n => <th key={n}>{n}</th>)}<th /></tr></thead>
      <tbody>{d[jadval].map(r => <tr key={kalit(r)}>
        {maydonlar.map(x => <td key={x[0]}>{korsat(r, x)}</td>)}
        {stavkali && Object.keys(GURUH).map(g => <td key={g}>{yozuv(joriy(r.id, g))}</td>)}
        <td>{admin && <><button onClick={() => setEdit(r)}>✎</button> <button onClick={() => confirm("O'chirilsinmi?") && bajar(db.from(jadval).delete().match(moslik(r)))}>✕</button></>}</td>
      </tr>)}</tbody>
    </table></div>
  </>
}

function Tiketlar(ctx) {
  const { d, soz, forma, setForma } = ctx
  const q = soz.trim().toLowerCase()
  const mos = t => !q || [t.id, d.xaridorlar.find(x => x.id === t.xaridor_id)?.nomi, t.lot_raqami, t.kontrakt, t.xizmat_turi, GURUH[t.guruh]].some(v => String(v ?? '').toLowerCase().includes(q))
  const [ochiq, setOchiq] = useState(null)
  const oyinda = d.tiketlar.filter(t => t.holat === 'oyinda' && mos(t)).sort((a, b) => tugashi(a) - tugashi(b) || b.id - a.id)
  const ochiqlar = d.tiketlar.filter(t => t.holat !== 'oyinda' && !YOPIQ.includes(t.holat) && mos(t)).sort((a, b) => b.id - a.id)
  const yopilgan = d.tiketlar.filter(t => YOPIQ.includes(t.holat) && mos(t)).sort((a, b) => b.yopilgan.localeCompare(a.yopilgan))
  const jadval = (nom, qatorlar) => <>
    <h3>{nom} ({qatorlar.length})</h3>
    <div className="w"><table>
      <thead><tr><th /><th>№</th><th>Sana</th><th>Guruh</th><th>Korxona</th><th>Xizmat nomi</th><th>Bitim summasi</th><th>Holat</th></tr></thead>
      <tbody>{qatorlar.map(t => <Fragment key={t.id}>
        <tr onClick={() => setOchiq(ochiq === t.id ? null : t.id)} style={{ cursor: 'pointer' }}>
          <td>{ochiq === t.id ? '▾' : '▸'}</td><td>{t.id}</td><td>{vaqt(t.yaratilgan)}</td><td>{GURUH[t.guruh]}</td>
          <td>{d.xaridorlar.find(x => x.id === t.xaridor_id)?.nomi}</td><td className="nom">{xizmatNomi(t)}</td><td>{pul(bitim(t))}</td><td><span className={`holat h-${t.holat}`}>{HOLAT[t.holat]}</span> <span className="xato">{holatIzohi(t)}</span></td>
        </tr>
        {ochiq === t.id && <tr><td colSpan="8" className="batafsil"><Batafsil t={t} {...ctx} /></td></tr>}
      </Fragment>)}</tbody>
    </table></div>
  </>
  return <>
    <div className="qator"><button className="asosiy" onClick={() => setForma(!forma)}>{forma ? 'Yopish' : '+ Yangi tiket'}</button></div>
    {forma && <YangiTiket {...ctx} tayyor={() => setForma(false)} />}
    {jadval('Yangi va jarayondagi tiketlar', ochiqlar)}
    {jadval("O'yindagi tiketlar", oyinda)}
    {jadval('Bajarilgan ishlar', yopilgan)}
  </>
}

// Davlat xaridi: o'yin tugashiga 30 daqiqa yoki kam qolgan (yoki natija kiritilmagan)
const shoshilinch = t => t.guruh === 'davlat' && t.holat === 'oyinda' && t.tugash_vaqti && new Date(t.tugash_vaqti) - Date.now() <= 30 * 6e4
const sanaUz = v => v.split('-').reverse().join('.')
const narxsiz = t => t.holat === 'oyinda' && t.guruh !== 'eauksion' && !bitim(t)
// Tepadagi qizil ogohlantirish: vaqti oz qolgan yoki o'yin kuni kelgan, lekin narxi yo'q
const signalmi = t => shoshilinch(t) || (narxsiz(t) && t.guruh !== 'davlat' && tugashi(t) - Date.now() <= 864e5)
// Kiritilgan vaqt har doim Toshkent vaqti
const toshkent = v => v ? `${v}:00+05:00` : null

function Ogohlantirish({ d, och }) {
  const [, setHozir] = useState(0)
  useEffect(() => { const i = setInterval(() => setHozir(Date.now()), 15000); return () => clearInterval(i) }, [])
  const royxat = d.tiketlar.filter(signalmi).sort((a, b) => tugashi(a) - tugashi(b))
  const kalit = royxat.map(t => `${t.id}:${tugashi(t)}`).join()
  useEffect(() => {
    document.title = royxat.length ? `⚠ (${royxat.length}) O'yin eslatmasi` : 'Hisob-kitob'
    if (!kalit) return
    try { // qisqa signal; brauzer ruxsat bermasa jim qoladi
      const a = new AudioContext(), o = a.createOscillator()
      o.frequency.value = 880; o.connect(a.destination); o.start(); o.stop(a.currentTime + 0.4); o.onended = () => a.close()
    } catch {}
  }, [kalit])
  if (!royxat.length) return null
  return <div className="signal" role="alert">
    {royxat.map(t => <button key={t.id} onClick={och}>
      <b>{d.xaridorlar.find(x => x.id === t.xaridor_id)?.nomi}</b>
      <span>№{t.id}, {[t.xarid_turi, t.xizmat_turi, bitim(t) && `${pul(bitim(t))} so'm`].filter(Boolean).join(', ')}. {t.guruh === 'davlat' ? `Tugash: ${vaqt(t.tugash_vaqti)}` : ''}</span>
      <strong>{[eslatma(t), narxsiz(t) && "⚠ Narx kiritilmagan"].filter(Boolean).join(' · ')}</strong>
    </button>)}
  </div>
}

// Jadvalda holatdan keyin: davlat xaridida tugash vaqti doim ko'rinadi
function holatIzohi(t) {
  return [vaqtIzohi(t), narxsiz(t) && '⚠ Narx kiritilmagan'].filter(Boolean).join(' · ')
}
function vaqtIzohi(t) {
  if (t.guruh === 'eauksion' && t.holat === 'oyinda' && t.oyin_sanasi) return `⚠ O'yin: ${sanaUz(t.oyin_sanasi)}`
  if (t.guruh !== 'davlat' || t.holat !== 'oyinda' || !t.tugash_vaqti) return eslatma(t)
  const qoldi = shoshilinch(t) ? ` (${eslatma(t).replace('⚠ ', '')})` : ''
  return `⚠ Tugash: ${vaqt(t.tugash_vaqti)}${qoldi}`
}

// O'yin qachon tugaydi (saralash uchun): davlat - kiritilgan soat; e-auksion va spot - o'sha kun oxiri; vaqtsizlari pastda
function tugashi(t) {
  if (t.guruh === 'davlat') return t.tugash_vaqti ? Date.parse(t.tugash_vaqti) : Infinity
  const kun = t.guruh === 'eauksion' ? t.oyin_sanasi : new Date(t.yaratilgan).toLocaleDateString('sv', { timeZone: 'Asia/Tashkent' })
  return kun ? Date.parse(`${kun}T23:59:59+05:00`) : Infinity
}

function eslatma(t) {
  if (YOPIQ.includes(t.holat)) return ''
  const kun = v => new Date(v).toLocaleDateString('sv', { timeZone: 'Asia/Tashkent' })
  if (shoshilinch(t)) {
    const daq = Math.ceil((new Date(t.tugash_vaqti) - Date.now()) / 6e4)
    return daq > 0 ? `⚠ ${daq} daqiqa qoldi` : '⚠ Vaqt tugadi, natijani kiriting'
  }
  if (t.guruh === 'eauksion' && t.oyin_sanasi && t.oyin_sanasi <= kun(Date.now() + 864e5)) return `⚠ O'yin: ${sanaUz(t.oyin_sanasi)}`
  if (t.guruh === 'spot' && kun(t.yaratilgan) < kun(Date.now())) return '⚠ Kechikkan'
  return ''
}

// Spot: faqat yutilgan bitim kiritiladi (yangi va o'zgartirish uchun bir xil maydonlar)
function SpotMaydonlar({ d, t = {} }) {
  const royxat = (name, nom, list, qiymat) => <label>{nom}<select name={name} required defaultValue={qiymat ?? ''}>
    <option value="">Tanlang…</option>{list.map(x => <option key={x.id} value={x.id}>{x.nomi}</option>)}</select></label>
  return <>
    {royxat('p_xaridor', 'Korxona (xaridor)', d.xaridorlar, t.xaridor_id)}
    <label>Xarid turi<select name="p_xarid_turi" defaultValue={t.xarid_turi}>{XARID.spot.map(x => <option key={x}>{x}</option>)}</select></label>
    <label>O'yin sanasi<input name="p_oyin" type="date" required max={kuni(Date.now())} defaultValue={t.oyin_sanasi ?? kuni(Date.now())} /></label>
    <label>Xizmat nomi<input name="p_xizmat" required defaultValue={t.xizmat_turi ?? ''} /></label>
    {royxat('p_buyurtmachi', 'Buyurtmachi', d.buyurtmachilar, t.buyurtmachi_id)}
    <label>Bitim summasi<input name="p_summa" type="number" min="1" step="any" required defaultValue={t.yakuniy_summa ?? ''} /></label>
    <label>Xizmat haqi, so'm (ixtiyoriy)<input name="p_usluga" type="number" min="1" step="any" defaultValue={t.usluga ?? ''} placeholder="Bo'sh bo'lsa mijoz stavkasi" /></label>
  </>
}
const shaklQiymatlari = shakl => Object.fromEntries([...new FormData(shakl)].filter(([, v]) => v !== ''))

function YangiTiket({ d, uid, admin, bajar, tayyor }) {
  const guruhlar = Object.keys(GURUH).filter(g => admin || d.guruh_ruxsati.some(r => r.user_id === uid && r.guruh === g))
  const [g, setG] = useState(guruhlar[0])
  if (!g) return <p>Sizga hali tiket guruhi biriktirilmagan.</p>
  async function och(e) {
    e.preventDefault()
    const o = shaklQiymatlari(e.target), tugma = e.nativeEvent.submitter
    tugma.disabled = true // ikki marta bosib, ikkita yozuv ochilmasin
    if (await bajar(g === 'spot' ? db.rpc('spot_yoz', o) : db.rpc('tiket_och', { p_guruh: g, ...o }))) tayyor()
    else tugma.disabled = false
  }
  const korxona = (name, nom, list, majburiy) => <label>{nom}<select name={name} required={majburiy} defaultValue="">
    <option value="">Tanlang…</option>{list.map(x => <option key={x.id} value={x.id}>{x.nomi}</option>)}</select></label>
  const matn = (name, nom, majburiy = true, type = 'text') => <label>{nom}<input name={name} type={type} required={majburiy} /></label>
  return <form onSubmit={och} key={g}>
    <label>Guruh<select value={g} onChange={e => setG(e.target.value)}>{guruhlar.map(x => <option key={x} value={x}>{GURUH[x]}</option>)}</select></label>
    {g === 'spot' ? <SpotMaydonlar d={d} /> : <>
    {korxona('p_xaridor', 'Korxona (xaridor)', d.xaridorlar, true)}
    <label>Xarid turi<select name="p_xarid_turi">{XARID[g].map(x => <option key={x}>{x}</option>)}</select></label>
    {g === 'davlat' && <>{korxona('p_buyurtmachi', 'Buyurtmachi (ixtiyoriy)', d.buyurtmachilar, false)}{matn('p_xizmat', 'Xizmat nomi')}{matn('p_izoh', 'Izoh', false)}</>}
    {g === 'eauksion' && <>{matn('p_xizmat', 'Xizmat nomi')}{matn('p_lot', 'Lot raqami')}{matn('p_oyin', "O'yin sanasi", true, 'date')}
      <label>O'yin uslugasi, so'm (ixtiyoriy)<input name="p_usluga" type="number" min="1" step="any" placeholder="Bo'sh bo'lsa mijoz stavkasi" /></label></>}
    {g === 'boshqa' && <>{matn('p_xizmat', 'Xizmat nomi')}{matn('p_izoh', 'Izoh', false)}
      <label>Xizmat haqi, so'm (ixtiyoriy)<input name="p_usluga" type="number" min="1" step="any" placeholder="Bo'sh bo'lsa mijoz stavkasi" /></label></>}
    </>}
    <button>{g === 'spot' ? 'Yutilgan bitimni saqlash' : 'Tiket ochish'}</button>
  </form>
}

function Batafsil({ t, d, uid, admin, ruxsat, bajar }) {
  const [kiritilgan, setSumma] = useState(null)
  const summa = kiritilgan ?? t.lot_summa ?? ''
  const [nom, setNom] = useState(t.xizmat_turi ?? '')
  const [bitimSumma, setBitimSumma] = useState(t.lot_summa ?? '')
  const [sabab, setSabab] = useState('')
  const [tugash, setTugash] = useState('')
  const ism = id => d.profiles.find(p => p.id === id)?.ism
  const meniki = d.bajaruvchi.some(b => b.tiket_id === t.id && b.user_id === uid)
  const haq = d.tiket_haqi.find(h => h.tiket_id === t.id)
  const yol = YOL[t.guruh], i = yol.indexOf(t.holat), oxirgi = i === yol.length - 1
  const otkaz = p_holat => bajar(db.rpc('tiket_otkaz', { p_id: t.id, p_holat, p_summa: summa || null, p_sabab: sabab || null, ...(p_holat === 'oyinda' && t.guruh === 'davlat' ? { p_tugash: toshkent(tugash) } : {}) }))
  const malumot = () => bajar(db.rpc('tiket_malumot', { p_id: t.id, p_xizmat: nom, p_summa: bitimSumma || null }))
  // natija faqat o'yin tugagach kiritiladi (davlat - tugash vaqti, e-auksion - o'yin kuni)
  const tugamagan = (t.guruh === 'davlat' && t.tugash_vaqti && Date.parse(t.tugash_vaqti) > Date.now())
    || (t.guruh === 'eauksion' && t.oyin_sanasi > kuni(Date.now()))
  const nomBor = nom.trim() !== ''
  const nomMaydoni = <label>Xizmat nomi<input value={nom} onChange={e => setNom(e.target.value)} /></label>
  const malumotli = t.guruh !== 'eauksion' // e-auksionda xizmat nomi va summa so'ralmaydi
  const oxirgigaOtish = malumotli && i === yol.length - 2
  const [amal, setAmal] = useState(null) // tasdiqlanayotgan natija
  const [tahrir, setTahrir] = useState(false)
  const toliq = Boolean(t.xizmat_turi && bitim(t) && (t.guruh !== 'davlat' || t.tugash_vaqti))
  const yutqazish = t.guruh === 'boshqa' ? 'bajarilmadi' : 'yutqizgan'
  const vaqtKerak = t.guruh === 'davlat' && yol[i + 1] === 'oyinda'
  const vaqtMaydoni = <label>O'yin tugash vaqti (sana va soat)<input type="datetime-local" value={tugash} onChange={e => setTugash(e.target.value)} /></label>
  const maydon = [['Xarid turi', t.xarid_turi], [t.guruh === 'spot' ? 'Tashkilot' : 'Buyurtmachi', d.buyurtmachilar.find(x => x.id === t.buyurtmachi_id)?.nomi],
    ['Xizmat nomi', t.xizmat_turi], ['Kontrakt', t.kontrakt], ['Hajmi', t.hajm], ['Lot raqami', t.lot_raqami], ["O'yin sanasi", t.oyin_sanasi && sanaUz(t.oyin_sanasi)], ['Izoh', t.izoh],
    ["O'yin tugash vaqti", t.tugash_vaqti && vaqt(t.tugash_vaqti)], [t.guruh === 'eauksion' ? "O'yin uslugasi" : "Xizmat haqi (qo'lda)", t.usluga && pul(t.usluga)],
    ['Bitim summasi', bitim(t) && pul(bitim(t))], ['Sabab', t.sabab]]
  return <>
    {maydon.filter(m => m[1]).map(([n, v]) => <div key={n}><b>{n}:</b> {v}</div>)}
    {t.holat === 'yutgan' && ruxsat('stavkalar', 'korish') && <div><b>Xizmat haqi:</b> {haq?.summa != null ? pul(haq.summa) : <span className="xato">stavka kiritilmagan</span>}</div>}
    {admin && <>
      <div><b>Bajaruvchi:</b> {ism(d.bajaruvchi.find(b => b.tiket_id === t.id)?.user_id) ?? '—'}</div>
      <div><b>Tarix:</b> {d.tiket_tarixi.filter(h => h.tiket_id === t.id).sort((a, b) => a.id - b.id).map(h => `${vaqt(h.vaqt)} ${HOLAT[h.holat]} (${ism(h.kim)})`).join(' → ')}</div>
    </>}
    {admin && t.holat === 'yutgan' && haq?.summa == null && <form onSubmit={e => { e.preventDefault(); bajar(db.from('tiket_haqi').upsert({ tiket_id: t.id, summa: new FormData(e.target).get('haq') })) }}>
      <input name="haq" type="number" step="any" required placeholder="Xizmat haqi summasi" /><button>Haqni saqlash</button></form>}
    {t.guruh === 'spot' && t.holat === 'yutgan' && (admin || meniki) && (!tahrir
      ? <div className="qator" style={{ marginTop: 8 }}><button onClick={() => setTahrir(true)}>O'zgartirish</button></div>
      : <>
        <form style={{ marginTop: 8 }} onSubmit={async e => { e.preventDefault(); if (await bajar(db.rpc('spot_yoz', { ...shaklQiymatlari(e.target), p_id: t.id }))) setTahrir(false) }}>
          <SpotMaydonlar d={d} t={t} /><button>Saqlash</button><button type="button" onClick={() => setTahrir(false)}>Yopish</button>
        </form>
        <div className="qator">
          <label>Bekor bo'lish sababi<input value={sabab} onChange={e => setSabab(e.target.value)} /></label>
          <button disabled={!sabab.trim()} onClick={() => bajar(db.rpc('spot_bekor', { p_id: t.id, p_sabab: sabab }))}>Bekor bo'ldi</button>
        </div>
      </>)}
    {!YOPIQ.includes(t.holat) && <div style={{ marginTop: 8 }}>
      {t.holat !== 'yangi' && (admin || meniki) && oxirgi && malumotli && (!toliq || tahrir) && <div className="qator">
        {nomMaydoni}
        <label>Bitim summasi<input type="number" min="1" step="any" value={bitimSumma} onChange={e => setBitimSumma(e.target.value)} /></label>
        <button disabled={!nomBor} onClick={async () => { if (await malumot()) setTahrir(false) }}>Saqlash</button>
        {t.guruh === 'davlat' && <>{vaqtMaydoni}<button disabled={!tugash} onClick={async () => { if (await bajar(db.rpc('tiket_vaqt', { p_id: t.id, p_tugash: toshkent(tugash) }))) setTahrir(false) }}>Vaqtni saqlash</button></>}
        {tahrir && <button onClick={() => setTahrir(false)}>Yopish</button>}
      </div>}
      {amal ? <div className="qator">
        {amal === 'yutgan'
          ? <label>Yakuniy bitim summasi<input type="number" min="1" step="any" value={summa} onChange={e => setSumma(e.target.value)} /></label>
          : <label>Sababi<input value={sabab} onChange={e => setSabab(e.target.value)} autoFocus /></label>}
        <button className="asosiy" disabled={amal === 'yutgan' ? !(Number(summa) > 0) : !sabab.trim()} onClick={() => otkaz(amal)}>"{HOLAT[amal]}" ni tasdiqlash</button>
        <button onClick={() => setAmal(null)}>Ortga</button>
      </div> : <div className="qator">
        {t.holat === 'yangi' ? <button onClick={() => bajar(db.rpc('tiket_qabul', { p_id: t.id }))}>Qabul qilish</button>
          : !(admin || meniki) ? <span>Boshqa ishchida (band)</span>
          : !oxirgi ? <>{oxirgigaOtish && nomMaydoni}{vaqtKerak && vaqtMaydoni}<button disabled={(vaqtKerak && !tugash) || (oxirgigaOtish && !nomBor)} onClick={async () => { if (!oxirgigaOtish || await malumot()) otkaz(yol[i + 1]) }}>{HOLAT[yol[i + 1]]} →</button></>
          : <>
            <button disabled={tugamagan} onClick={() => setAmal('yutgan')}>Yutgan</button>
            <button disabled={tugamagan} onClick={() => setAmal(yutqazish)}>{HOLAT[yutqazish]}</button>
          </>}
        {admin && <button onClick={() => setAmal('bekor')}>Bekor bo'ldi</button>}
        {oxirgi && (admin || meniki) && malumotli && toliq && !tahrir && <button className="havola" onClick={() => setTahrir(true)}>O'zgartirish</button>}
        {oxirgi && (admin || meniki) && tugamagan && <small>Yutgan/{HOLAT[yutqazish]} o'yin tugagandan keyin faollashadi.</small>}
      </div>}
    </div>}
  </>
}

function Odamlar({ d, uid, bajar }) {
  const guruh = (p, g, bor) => bajar(bor ? db.from('guruh_ruxsati').insert({ user_id: p.id, guruh: g }) : db.from('guruh_ruxsati').delete().match({ user_id: p.id, guruh: g }))
  function ruxsatQoy(p, b, v) {
    if (v === '') return bajar(db.from('ruxsatlar').delete().match({ user_id: p.id, bolim: b }))
    bajar(db.from('ruxsatlar').upsert({ user_id: p.id, bolim: b, korish: v !== 'yoq', qoshish: v === 'qoshish' }))
  }
  return <>
    <p>Yangi login Supabase → Authentication → Users bo'limida yaratiladi, keyin shu yerda faollashtiriladi.</p>
    {d.profiles.map(p => <div className="w" key={p.id} style={{ padding: 12 }}>
      <div className="qator">
        <label>Ism<input defaultValue={p.ism} onBlur={e => e.target.value !== p.ism && bajar(db.from('profiles').update({ ism: e.target.value }).eq('id', p.id))} /></label>
        <label>Rol<select value={p.rol} disabled={p.id === uid} onChange={e => bajar(db.from('profiles').update({ rol: e.target.value }).eq('id', p.id))}><option value="ishchi">Ishchi</option><option value="admin">Admin</option></select></label>
        <span><input type="checkbox" checked={p.faol} disabled={p.id === uid} onChange={e => bajar(db.from('profiles').update({ faol: e.target.checked }).eq('id', p.id))} /> Faol</span>
      </div>
      {p.rol === 'ishchi' && <>
        <div className="qator">Tiket guruhlari: {Object.entries(GURUH).map(([g, n]) => <span key={g}><input type="checkbox" checked={d.guruh_ruxsati.some(r => r.user_id === p.id && r.guruh === g)} onChange={e => guruh(p, g, e.target.checked)} /> {n}</span>)}</div>
        <div className="qator">{BOLIM.filter(b => !['maosh'].includes(b)).map(b => {
          const r = d.ruxsatlar.find(x => x.user_id === p.id && x.bolim === b)
          if (b === 'hisobot') return <label key={b}>Mijoz hisoboti<select value={r && !r.korish ? 'yoq' : ''} onChange={e => ruxsatQoy(p, b, e.target.value)}>
            <option value="">Ko'radi</option><option value="yoq">Ko'rmaydi</option></select></label>
          return <label key={b}>{JADVAL[b].nom}<select value={!r ? '' : r.qoshish ? 'qoshish' : r.korish ? 'korish' : 'yoq'} onChange={e => ruxsatQoy(p, b, e.target.value)}>
            <option value="">Standart</option><option value="yoq">Ko'rmaydi</option><option value="korish">Faqat ko'radi</option><option value="qoshish">Ko'radi va qo'shadi</option></select></label>
        })}</div>
      </>}
    </div>)}
  </>
}

const OY = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr']
const yig = (a, f) => a.reduce((s, x) => s + Number(f(x) || 0), 0)
const kuni = v => v ? new Date(v).toLocaleDateString('sv', { timeZone: 'Asia/Tashkent' }) : ''
const xizmatNomi = t => t.xizmat_turi || [t.xarid_turi, t.lot_raqami && `lot ${t.lot_raqami}`, t.kontrakt && `kontrakt ${t.kontrakt}`, t.hajm].filter(Boolean).join(', ')
const bitim = t => t.yakuniy_summa ?? t.lot_summa
// Yutilgan tiketlar: sana, xaridor, haq
const ishlar = d => d.tiketlar.filter(t => t.holat === 'yutgan').map(t => ({ ...t, sana: kuni(t.yopilgan), haq: d.tiket_haqi.find(h => h.tiket_id === t.id)?.summa }))

function Chiz({ bosh, qatorlar }) {
  return <div className="w"><table><thead><tr>{bosh.map(x => <th key={x}>{x}</th>)}</tr></thead>
    <tbody>{qatorlar.map((q, i) => <tr key={i}>{q.map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody></table></div>
}

function Umumiy({ d }) {
  const [yil, setYil] = useState(kuni(Date.now()).slice(0, 4))
  const I = ishlar(d)
  const yillar = [...new Set([yil, ...[...I, ...d.tolovlar, ...d.xarajatlar].map(x => x.sana.slice(0, 4))])].sort()
  const oylar = OY.map((nom, i) => {
    const k = `${yil}-${String(i + 1).padStart(2, '0')}`, ichida = x => x.sana.startsWith(k)
    const h = yig(I.filter(ichida), x => x.haq), t = yig(d.tolovlar.filter(ichida), x => x.summa), x = yig(d.xarajatlar.filter(ichida), v => v.summa)
    return { nom, k, h, t, x, f: t - x }
  })
  const jami = n => pul(yig(oylar, o => o[n]))
  const qarz = c => Number(c.boshlangich_qoldiq || 0) + yig(I.filter(x => x.xaridor_id === c.id), x => x.haq) - yig(d.tolovlar.filter(x => x.xaridor_id === c.id), x => x.summa)
  const stavkasiz = I.filter(x => x.haq == null).length
  const xodimlar = d.profiles.filter(p => d.ulushlar.some(u => u.user_id === p.id))
  return <>
    <div className="qator"><label>Yil<select value={yil} onChange={e => setYil(e.target.value)}>{yillar.map(y => <option key={y}>{y}</option>)}</select></label></div>
    {stavkasiz > 0 && <p className="xato">{stavkasiz} ta yutilgan tiketda xizmat haqi kiritilmagan. Tiketni ochib summani yozing.</p>}
    <h3>Oylar bo'yicha</h3>
    <Chiz bosh={['Oy', 'Hisoblangan', 'Olingan', 'Xarajat', 'Sof foyda', 'Qoldiq']} qatorlar={[...oylar.map(o => [o.nom, pul(o.h), pul(o.t), pul(o.x), pul(o.f), pul(o.h - o.t)]), [<b key="j">Jami</b>, jami('h'), jami('t'), jami('x'), jami('f'), pul(yig(oylar, o => o.h - o.t))]]} />
    <h3>Xaridorlar qoldig'i (barcha yillar)</h3>
    <Chiz bosh={['Korxona', 'Qoldiq']} qatorlar={d.xaridorlar.map(c => [c.nomi, pul(qarz(c))])} />
    <h3>Xodimlar ulushi</h3>
    {!xodimlar.length && <p>"Ulush foizlari" bo'limida xodimlarning foizini kiriting.</p>}
    {xodimlar.map(p => <Fragment key={p.id}><h4>{p.ism}</h4><Chiz bosh={['Oy', 'Foiz', 'Ulush', 'Berildi', 'Qoldi']} qatorlar={oylar.map(o => {
      const foiz = Number(d.ulushlar.filter(u => u.user_id === p.id && u.sanadan <= `${o.k}-31`).sort((a, b) => a.sanadan.localeCompare(b.sanadan)).at(-1)?.foiz || 0)
      const u = o.f * foiz / 100, b = yig(d.maosh_tolovlari.filter(m => m.user_id === p.id && m.oy.startsWith(o.k)), m => m.summa)
      return [o.nom, `${foiz}%`, pul(u), pul(b), pul(u - b)]
    })} /></Fragment>)}
  </>
}

// Excel ochadigan CSV fayl (";" ajratgich, o'nlik belgisi vergul)
function yuklabOl(nom, qatorlar) {
  const katak = v => {
    if (typeof v === 'number') return String(v).replace('.', ',')
    let m = String(v ?? '')
    if (/^[=+\-@]/.test(m)) m = "'" + m
    return `"${m.replace(/"/g, '""')}"`
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff' + qatorlar.map(q => q.map(katak).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }))
  a.download = `${nom.replace(/[\\/:*?"<>|]/g, ' ')}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

function Hisobot({ d, admin, setXato }) {
  const bosh0 = { soz: '', id: '', dan: '', gacha: '', tartib: 'yangi' }
  const [q, setQ] = useState(bosh0) // formadagi qiymatlar
  const [f, setF] = useState(bosh0) // "Qidirish" bosilgandagi qiymatlar
  const c = d.xaridorlar.find(x => String(x.id) === f.id)
  // Ishchi boshqa guruh tiketlari va to'lovlarni to'g'ridan-to'g'ri o'qiy olmaydi: hisob bazadagi funksiyadan olinadi
  const [server, setServer] = useState(null)
  useEffect(() => {
    if (admin || !c) return
    let bekor = false
    db.rpc('mijoz_hisobi', { p_xaridor: c.id }).then(({ data, error }) => {
      if (bekor) return
      if (error) setXato(error.message)
      else setServer({ ...data, xaridor: c.id })
    })
    return () => { bekor = true }
  }, [c?.id, d])
  const m = admin ? d : server?.xaridor === c?.id ? server : null // hisob manbai
  const ozi = a => a.filter(x => x.xaridor_id === c.id)
  const davr = a => ozi(a).filter(x => (!f.dan || x.sana >= f.dan) && (!f.gacha || x.sana <= f.gacha)).sort((a, b) => a.sana.localeCompare(b.sana) * (f.tartib === 'yangi' ? -1 : 1))
  const oldin = a => f.dan ? ozi(a).filter(x => x.sana < f.dan) : []
  const set = k => e => setQ({ ...q, [k]: e.target.value })
  const mos = d.xaridorlar.filter(x => `${x.nomi} ${x.stir}`.toLowerCase().includes(q.soz.trim().toLowerCase()))
  function qidir(e) {
    e.preventDefault()
    const id = mos.some(x => String(x.id) === q.id) ? q.id : mos.length === 1 ? String(mos[0].id) : ''
    setQ({ ...q, id }); setF({ ...q, id })
  }
  let ichi = <p>Mijozni tanlang yoki nomi/STIR bo'yicha yozib, "Qidirish"ni bosing.</p>
  if (c && !m) ichi = <p>Yuklanmoqda…</p>
  else if (c) {
    const I = davr(ishlar(m)), P = davr(m.tolovlar)
    const bosh = Number(c.boshlangich_qoldiq || 0) + yig(oldin(ishlar(m)), x => x.haq) - yig(oldin(m.tolovlar), x => x.summa)
    const h = yig(I, x => x.haq), t = yig(P, x => x.summa)
    const son = v => v == null || v === '' ? '' : Number(v)
    const excel = () => yuklabOl(`Hisobot ${c.nomi} ${kuni(Date.now())}`, [
      ['Mijoz', c.nomi], ['STIR', c.stir], ['Davr', f.dan || 'boshidan', f.gacha || 'bugungacha'], [],
      ['Yutilgan ishlar'], ['Sana', 'Guruh', 'Xarid turi', 'Xizmat nomi', 'Bitim summasi', 'Xizmat haqi'],
      ...I.map(x => [x.sana, GURUH[x.guruh], x.xarid_turi, xizmatNomi(x), son(x.yakuniy_summa), son(x.haq)]), [],
      ['Olingan pullar'], ['Sana', 'Summa', "To'lov usuli", 'Izoh'],
      ...P.map(x => [x.sana, son(x.summa), x.usul, x.izoh]), [],
      ['Davr boshidagi qoldiq', bosh], ['Hisoblangan', h], ['Olingan', t], ['Davr oxiridagi qoldiq', bosh + h - t],
    ])
    ichi = <>
      <div className="qator"><button onClick={excel}>Excel'ga yuklash</button></div>
      <h3>Yutilgan ishlar</h3><Chiz bosh={['Sana', 'Guruh', 'Xarid turi', 'Xizmat nomi', 'Bitim summasi', 'Xizmat haqi']} qatorlar={I.map(x => [x.sana, GURUH[x.guruh], x.xarid_turi, xizmatNomi(x), pul(x.yakuniy_summa), pul(x.haq)])} />
      <h3>Olingan pullar</h3><Chiz bosh={['Sana', 'Summa', "To'lov usuli", 'Izoh']} qatorlar={P.map(x => [x.sana, pul(x.summa), x.usul, x.izoh])} />
      <h3>Umumiy hisob-kitob</h3><Chiz bosh={['Davr boshidagi qoldiq', 'Hisoblangan', 'Olingan', 'Davr oxiridagi qoldiq']} qatorlar={[[pul(bosh), pul(h), pul(t), pul(bosh + h - t)]]} />
    </>
  }
  return <>
    <form onSubmit={qidir}>
      <label>Nomi yoki STIR<input value={q.soz} onChange={set('soz')} placeholder="Qidirish…" /></label>
      <label>Mijoz ({mos.length})<select value={q.id} onChange={set('id')}><option value="">Tanlang…</option>{mos.map(x => <option key={x.id} value={x.id}>{x.nomi}</option>)}</select></label>
      <label>Sanadan<input type="date" value={q.dan} onChange={set('dan')} /></label>
      <label>Sanagacha<input type="date" value={q.gacha} onChange={set('gacha')} /></label>
      <label>Saralash<select value={q.tartib} onChange={set('tartib')}><option value="yangi">Yangisidan</option><option value="eski">Eskisidan</option></select></label>
      <button>Qidirish</button>
    </form>
    {ichi}
  </>
}
