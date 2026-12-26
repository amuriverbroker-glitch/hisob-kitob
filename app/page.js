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
  xaridorlar: { nom: 'Xaridorlar', f: [['nomi', 'Korxona nomi', 'text', 1], ['stir', 'STIR', 'text', 1], ['egasi', 'Egasi'], ['telefon', 'Telefon']] },
  buyurtmachilar: { nom: 'Buyurtmachilar', f: [['nomi', 'Korxona nomi', 'text', 1], ['stir', 'STIR', 'text', 1], ['telefon', 'Telefon']] },
  stavkalar: { nom: 'Stavkalar', f: [['xaridor_id', 'Xaridor', 'xaridor', 1], ['guruh', 'Guruh', GURUH, 1], ['tur', 'Stavka turi', { foiz: 'Foiz', bhm: 'BHM', spreed: 'Spreed' }, 1], ['qiymat', 'Foiz / BHM soni / Spreed soni', 'number', 1], ['sanadan', 'Qaysi sanadan', 'date', 1]] },
  tolovlar: { nom: "Olingan pullar", f: [['xaridor_id', 'Xaridor', 'xaridor', 1], ['sana', 'Sana', 'date', 1], ['summa', 'Summa', 'number', 1], ['usul', "To'lov usuli"], ['izoh', 'Izoh']] },
  xarajatlar: { nom: 'Xarajatlar', f: [['sana', 'Sana', 'date', 1], ['summa', 'Summa', 'number', 1], ['izoh', 'Izoh']] },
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
  return session ? <App key={session.user.id} uid={session.user.id} /> : <Login />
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

function App({ uid }) {
  const [d, setD] = useState(null)
  const [tab, setTab] = useState('tiketlar')
  const [xato, setXato] = useState('')

  const yukla = useCallback(async () => {
    const jadvallar = ['profiles', 'ruxsatlar', 'guruh_ruxsati', 'xaridorlar', 'buyurtmachilar', 'stavkalar', 'bhm', 'tiketlar', 'bajaruvchi', 'tiket_tarixi', 'tiket_haqi', 'tolovlar', 'xarajatlar']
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
  const bolimlar = ['tiketlar', ...Object.keys(JADVAL).filter(k => k === 'bhm' ? admin : ruxsat(k, 'korish')), ...(admin ? ['foydalanuvchilar'] : [])]
  const yangi = d.tiketlar.filter(t => t.holat === 'yangi').length
  const ctx = { d, uid, admin, ruxsat, bajar, setXato }

  return <>
    <nav>
      {bolimlar.map(b => <button key={b} className={b === tab ? 'on' : ''} onClick={() => { setTab(b); setXato('') }}>
        {b === 'tiketlar' ? `Tiketlar${yangi ? ` (${yangi})` : ''}` : b === 'foydalanuvchilar' ? 'Foydalanuvchilar' : JADVAL[b].nom}
      </button>)}
      {chiqish}
    </nav>
    {xato && <p className="xato">{xato}</p>}
    {tab === 'tiketlar' ? <Tiketlar {...ctx} /> : tab === 'foydalanuvchilar' ? <Odamlar {...ctx} /> : <Royxat key={tab} jadval={tab} {...ctx} />}
  </>
}

function Royxat({ jadval, d, admin, ruxsat, bajar }) {
  const { f, key = 'id' } = JADVAL[jadval]
  const [edit, setEdit] = useState(null)
  const qoshadi = admin || ruxsat(jadval, 'qoshish')
  const korsat = (r, [k, , tur]) => tur === 'xaridor' ? d.xaridorlar.find(x => x.id === r[k])?.nomi : typeof tur === 'object' ? tur[r[k]] : tur === 'number' ? pul(r[k]) : r[k]
  async function saqla(e) {
    e.preventDefault()
    const form = e.target
    const o = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim() === '' ? null : v.trim()]))
    if (o.stir) o.stir = o.stir.replace(/\s/g, '')
    if (await bajar(edit ? db.from(jadval).update(o).eq(key, edit[key]) : db.from(jadval).insert(o))) { setEdit(null); form.reset() }
  }
  return <>
    {qoshadi && <form onSubmit={saqla} key={edit?.[key] ?? 'yangi'}>
      {f.map(([k, l, tur = 'text', majburiy]) => <label key={k}>{l}
        {tur === 'xaridor' || typeof tur === 'object'
          ? <select name={k} required={!!majburiy} defaultValue={edit?.[k] ?? ''}>
              <option value="">Tanlang…</option>
              {(tur === 'xaridor' ? d.xaridorlar.map(x => [x.id, x.nomi]) : Object.entries(tur)).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
            </select>
          : <input name={k} type={tur} step="any" required={!!majburiy} defaultValue={edit?.[k] ?? ''} />}
      </label>)}
      <button>{edit ? 'Saqlash' : "Qo'shish"}</button>
      {edit && <button type="button" onClick={() => setEdit(null)}>Bekor</button>}
    </form>}
    <div className="w"><table>
      <thead><tr>{f.map(x => <th key={x[0]}>{x[1]}</th>)}<th /></tr></thead>
      <tbody>{d[jadval].map(r => <tr key={r[key]}>
        {f.map(x => <td key={x[0]}>{korsat(r, x)}</td>)}
        <td>{admin && <><button onClick={() => setEdit(r)}>✎</button> <button onClick={() => confirm("O'chirilsinmi?") && bajar(db.from(jadval).delete().eq(key, r[key]))}>✕</button></>}</td>
      </tr>)}</tbody>
    </table></div>
  </>
}

function Tiketlar(ctx) {
  const { d, bajar } = ctx
  const [forma, setForma] = useState(false)
  const [ochiq, setOchiq] = useState(null)
  const ochiqlar = d.tiketlar.filter(t => !YOPIQ.includes(t.holat)).sort((a, b) => b.id - a.id)
  const yopilgan = d.tiketlar.filter(t => YOPIQ.includes(t.holat)).sort((a, b) => b.yopilgan.localeCompare(a.yopilgan))
  const jadval = (nom, qatorlar) => <>
    <h3>{nom} ({qatorlar.length})</h3>
    <div className="w"><table>
      <thead><tr><th /><th>№</th><th>Sana</th><th>Guruh</th><th>Korxona</th><th>Holat</th></tr></thead>
      <tbody>{qatorlar.map(t => <Fragment key={t.id}>
        <tr onClick={() => setOchiq(ochiq === t.id ? null : t.id)} style={{ cursor: 'pointer' }}>
          <td>{ochiq === t.id ? '▾' : '▸'}</td><td>{t.id}</td><td>{vaqt(t.yaratilgan)}</td><td>{GURUH[t.guruh]}</td>
          <td>{d.xaridorlar.find(x => x.id === t.xaridor_id)?.nomi}</td><td>{HOLAT[t.holat]} {eslatma(t)}</td>
        </tr>
        {ochiq === t.id && <tr><td colSpan="6" className="batafsil"><Batafsil t={t} {...ctx} /></td></tr>}
      </Fragment>)}</tbody>
    </table></div>
  </>
  return <>
    <div className="qator"><button onClick={() => setForma(!forma)}>{forma ? 'Yopish' : '+ Yangi tiket'}</button></div>
    {forma && <YangiTiket {...ctx} tayyor={() => setForma(false)} />}
    {jadval('Ochiq tiketlar', ochiqlar)}
    {jadval('Bajarilgan ishlar', yopilgan)}
  </>
}

function eslatma(t) {
  if (YOPIQ.includes(t.holat)) return ''
  const kun = v => new Date(v).toLocaleDateString('sv', { timeZone: 'Asia/Tashkent' })
  if (t.guruh === 'eauksion' && t.oyin_sanasi && t.oyin_sanasi <= kun(Date.now() + 864e5)) return `⚠ O'yin: ${t.oyin_sanasi}`
  if (t.guruh === 'spot' && kun(t.yaratilgan) < kun(Date.now())) return '⚠ Kechikkan'
  return ''
}

function YangiTiket({ d, uid, admin, bajar, tayyor }) {
  const guruhlar = Object.keys(GURUH).filter(g => admin || d.guruh_ruxsati.some(r => r.user_id === uid && r.guruh === g))
  const [g, setG] = useState(guruhlar[0])
  if (!g) return <p>Sizga hali tiket guruhi biriktirilmagan.</p>
  async function och(e) {
    e.preventDefault()
    const o = Object.fromEntries([...new FormData(e.target)].filter(([, v]) => v !== ''))
    if (await bajar(db.rpc('tiket_och', { p_guruh: g, ...o }))) tayyor()
  }
  const korxona = (name, nom, list, majburiy) => <label>{nom}<select name={name} required={majburiy} defaultValue="">
    <option value="">Tanlang…</option>{list.map(x => <option key={x.id} value={x.id}>{x.nomi}</option>)}</select></label>
  const matn = (name, nom, majburiy = true, type = 'text') => <label>{nom}<input name={name} type={type} required={majburiy} /></label>
  return <form onSubmit={och} key={g}>
    <label>Guruh<select value={g} onChange={e => setG(e.target.value)}>{guruhlar.map(x => <option key={x} value={x}>{GURUH[x]}</option>)}</select></label>
    {korxona('p_xaridor', 'Korxona (xaridor)', d.xaridorlar, true)}
    <label>Xarid turi<select name="p_xarid_turi">{XARID[g].map(x => <option key={x}>{x}</option>)}</select></label>
    {g === 'davlat' && <>{korxona('p_buyurtmachi', 'Buyurtmachi (ixtiyoriy)', d.buyurtmachilar, false)}{matn('p_xizmat', 'Xizmat turi')}{matn('p_izoh', 'Izoh', false)}</>}
    {g === 'spot' && <>{korxona('p_buyurtmachi', "Qaysi tashkilotdan o'ynaladi", d.buyurtmachilar, true)}{matn('p_kontrakt', 'Kontrakt raqami')}{matn('p_hajm', 'Hajmi')}</>}
    {g === 'eauksion' && <>{matn('p_lot', 'Lot raqami')}{matn('p_oyin', "O'yin sanasi", true, 'date')}</>}
    {g === 'boshqa' && <>{matn('p_xizmat', 'Xizmat turi')}{matn('p_izoh', 'Izoh', false)}</>}
    <button>Tiket ochish</button>
  </form>
}

function Batafsil({ t, d, uid, admin, ruxsat, bajar }) {
  const [summa, setSumma] = useState('')
  const [sabab, setSabab] = useState('')
  const ism = id => d.profiles.find(p => p.id === id)?.ism
  const meniki = d.bajaruvchi.some(b => b.tiket_id === t.id && b.user_id === uid)
  const haq = d.tiket_haqi.find(h => h.tiket_id === t.id)
  const yol = YOL[t.guruh], i = yol.indexOf(t.holat), oxirgi = i === yol.length - 1
  const otkaz = p_holat => bajar(db.rpc('tiket_otkaz', { p_id: t.id, p_holat, p_summa: summa || null, p_sabab: sabab || null }))
  const maydon = [['Xarid turi', t.xarid_turi], [t.guruh === 'spot' ? 'Tashkilot' : 'Buyurtmachi', d.buyurtmachilar.find(x => x.id === t.buyurtmachi_id)?.nomi],
    ['Xizmat turi', t.xizmat_turi], ['Kontrakt', t.kontrakt], ['Hajmi', t.hajm], ['Lot raqami', t.lot_raqami], ["O'yin sanasi", t.oyin_sanasi], ['Izoh', t.izoh],
    ['Yakuniy summa', t.yakuniy_summa && pul(t.yakuniy_summa)], ['Sabab', t.sabab]]
  return <>
    {maydon.filter(m => m[1]).map(([n, v]) => <div key={n}><b>{n}:</b> {v}</div>)}
    {t.holat === 'yutgan' && ruxsat('stavkalar', 'korish') && <div><b>Xizmat haqi:</b> {haq?.summa != null ? pul(haq.summa) : <span className="xato">stavka kiritilmagan</span>}</div>}
    {admin && <>
      <div><b>Bajaruvchi:</b> {ism(d.bajaruvchi.find(b => b.tiket_id === t.id)?.user_id) ?? '—'}</div>
      <div><b>Tarix:</b> {d.tiket_tarixi.filter(h => h.tiket_id === t.id).sort((a, b) => a.id - b.id).map(h => `${vaqt(h.vaqt)} ${HOLAT[h.holat]} (${ism(h.kim)})`).join(' → ')}</div>
    </>}
    {!YOPIQ.includes(t.holat) && <div className="qator" style={{ marginTop: 8 }}>
      {t.holat === 'yangi' ? <button onClick={() => bajar(db.rpc('tiket_qabul', { p_id: t.id }))}>Qabul qilish</button>
        : !(admin || meniki) ? <span>Boshqa ishchida (band)</span>
        : !oxirgi ? <button onClick={() => otkaz(yol[i + 1])}>{HOLAT[yol[i + 1]]} →</button>
        : <>
          <input type="number" placeholder="Yakuniy summa" value={summa} onChange={e => setSumma(e.target.value)} />
          <button onClick={() => otkaz('yutgan')}>Yutgan</button>
          <input placeholder="Sabab" value={sabab} onChange={e => setSabab(e.target.value)} />
          <button onClick={() => otkaz(t.guruh === 'boshqa' ? 'bajarilmadi' : 'yutqizgan')}>{t.guruh === 'boshqa' ? 'Bajarilmadi' : 'Yutqizgan'}</button>
        </>}
      {admin && <><input placeholder="Bekor qilish sababi" value={sabab} onChange={e => setSabab(e.target.value)} /><button onClick={() => otkaz('bekor')}>Bekor bo'ldi</button></>}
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
        <div className="qator">{BOLIM.filter(b => !['maosh', 'hisobot'].includes(b)).map(b => {
          const r = d.ruxsatlar.find(x => x.user_id === p.id && x.bolim === b)
          return <label key={b}>{JADVAL[b].nom}<select value={!r ? '' : r.qoshish ? 'qoshish' : r.korish ? 'korish' : 'yoq'} onChange={e => ruxsatQoy(p, b, e.target.value)}>
            <option value="">Standart</option><option value="yoq">Ko'rmaydi</option><option value="korish">Faqat ko'radi</option><option value="qoshish">Ko'radi va qo'shadi</option></select></label>
        })}</div>
      </>}
    </div>)}
  </>
}
