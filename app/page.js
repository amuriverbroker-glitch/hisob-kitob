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
  const bolimlar = ['tiketlar', ...(admin ? ['umumiy', 'hisobot'] : []), ...Object.keys(JADVAL).filter(k => k !== 'stavkalar').filter(k => ['bhm', 'ulushlar', 'maosh_tolovlari'].includes(k) ? admin : ruxsat(k, 'korish')), ...(admin ? ['foydalanuvchilar'] : [])]
  const yangi = d.tiketlar.filter(t => t.holat === 'yangi').length
  const ctx = { d, uid, admin, ruxsat, bajar, setXato }

  return <>
    <nav>
      {bolimlar.map(b => <button key={b} className={b === tab ? 'on' : ''} onClick={() => { setTab(b); setXato('') }}>
        {b === 'tiketlar' ? `Tiketlar${yangi ? ` (${yangi})` : ''}` : b === 'foydalanuvchilar' ? 'Foydalanuvchilar' : b === 'umumiy' ? 'Umumiy' : b === 'hisobot' ? 'Mijoz hisoboti' : JADVAL[b].nom}
      </button>)}
      {chiqish}
    </nav>
    {xato && <p className="xato">{xato}</p>}
    {tab === 'tiketlar' ? <Tiketlar {...ctx} /> : tab === 'foydalanuvchilar' ? <Odamlar {...ctx} /> : tab === 'umumiy' ? <Umumiy {...ctx} /> : tab === 'hisobot' ? <Hisobot {...ctx} /> : <Royxat key={tab} jadval={tab} {...ctx} />}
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
          <td>{d.xaridorlar.find(x => x.id === t.xaridor_id)?.nomi}</td><td><span className={`holat h-${t.holat}`}>{HOLAT[t.holat]}</span> <span className="xato">{eslatma(t)}</span></td>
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
    {admin && t.holat === 'yutgan' && haq?.summa == null && <form onSubmit={e => { e.preventDefault(); bajar(db.from('tiket_haqi').upsert({ tiket_id: t.id, summa: new FormData(e.target).get('haq') })) }}>
      <input name="haq" type="number" step="any" required placeholder="Xizmat haqi summasi" /><button>Haqni saqlash</button></form>}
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

const OY = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr']
const yig = (a, f) => a.reduce((s, x) => s + Number(f(x) || 0), 0)
const kuni = v => v ? new Date(v).toLocaleDateString('sv', { timeZone: 'Asia/Tashkent' }) : ''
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

function Hisobot({ d }) {
  const bosh0 = { soz: '', id: '', dan: '', gacha: '', tartib: 'yangi' }
  const [q, setQ] = useState(bosh0) // formadagi qiymatlar
  const [f, setF] = useState(bosh0) // "Qidirish" bosilgandagi qiymatlar
  const c = d.xaridorlar.find(x => String(x.id) === f.id)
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
  if (c) {
    const I = davr(ishlar(d)), P = davr(d.tolovlar)
    const bosh = Number(c.boshlangich_qoldiq || 0) + yig(oldin(ishlar(d)), x => x.haq) - yig(oldin(d.tolovlar), x => x.summa)
    const h = yig(I, x => x.haq), t = yig(P, x => x.summa)
    const son = v => v == null || v === '' ? '' : Number(v)
    const excel = () => yuklabOl(`Hisobot ${c.nomi} ${kuni(Date.now())}`, [
      ['Mijoz', c.nomi], ['STIR', c.stir], ['Davr', f.dan || 'boshidan', f.gacha || 'bugungacha'], [],
      ['Yutilgan ishlar'], ['Sana', 'Guruh', 'Xarid turi', 'Bitim summasi', 'Xizmat haqi'],
      ...I.map(x => [x.sana, GURUH[x.guruh], x.xarid_turi, son(x.yakuniy_summa), son(x.haq)]), [],
      ['Olingan pullar'], ['Sana', 'Summa', "To'lov usuli", 'Izoh'],
      ...P.map(x => [x.sana, son(x.summa), x.usul, x.izoh]), [],
      ['Davr boshidagi qoldiq', bosh], ['Hisoblangan', h], ['Olingan', t], ['Davr oxiridagi qoldiq', bosh + h - t],
    ])
    ichi = <>
      <div className="qator"><button onClick={excel}>Excel'ga yuklash</button></div>
      <h3>Yutilgan ishlar</h3><Chiz bosh={['Sana', 'Guruh', 'Xarid turi', 'Bitim summasi', 'Xizmat haqi']} qatorlar={I.map(x => [x.sana, GURUH[x.guruh], x.xarid_turi, pul(x.yakuniy_summa), pul(x.haq)])} />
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
