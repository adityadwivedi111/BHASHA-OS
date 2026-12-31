import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Upload, X } from 'lucide-react'
import ConfirmCard from '../components/ConfirmCard'
import { useApp, useTr } from '../context/AppContext'
import { dayFromNow, formatDay, sampleProposal, saveRecord } from '../lib/records'

const MAX_BYTES = 10 * 1024 * 1024
const SIGNATURES = [
  ['application/pdf', [0x25, 0x50, 0x44, 0x46, 0x2d]],
  ['image/png', [0x89, 0x50, 0x4e, 0x47]],
  ['image/jpeg', [0xff, 0xd8, 0xff]],
]

async function detectType(file) {
  const head = new Uint8Array(await file.slice(0, 5).arrayBuffer())
  return SIGNATURES.find(([, bytes]) => bytes.every((b, i) => head[i] === b))?.[0]
}

export default function Documents() {
  const { demo, prefs } = useApp()
  const tr = useTr()
  const [doc, setDoc] = useState(null) // { sample } or { name, type, url }
  const [error, setError] = useState('')
  const [proposal, setProposal] = useState(null)
  const [saved, setSaved] = useState(false)
  const [answer, setAnswer] = useState(null)
  const due = dayFromNow(7)
  const dueText = formatDay(due, prefs.language)

  useEffect(() => () => { if (doc?.url) URL.revokeObjectURL(doc.url) }, [doc])

  const open = (next) => { setDoc(next); setProposal(null); setSaved(false); setAnswer(null); setError('') }

  async function choose(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    open(null)
    if (file.size === 0) return setError(tr('That file is empty.', 'यह फ़ाइल खाली है।'))
    if (file.size > MAX_BYTES) return setError(tr('The file is larger than 10 MB.', 'फ़ाइल 10 MB से बड़ी है।'))
    const type = await detectType(file).catch(() => null)
    if (!type) return setError(tr('Only real PDF, JPG or PNG files are accepted.', 'केवल असली PDF, JPG या PNG फ़ाइल चुनें।'))
    open({ name: file.name, type, url: URL.createObjectURL(new Blob([file], { type })) })
  }

  async function confirm(draft) {
    try {
      await saveRecord(demo, 'reminders', draft)
      setProposal(null); setSaved(true); setError('')
    } catch (e) {
      setError(e.message)
    }
  }

  const questions = [
    [tr('How much do I have to pay?', 'मुझे कितना भरना है?'), tr('₹1,240 is payable.', '₹1,240 भरने हैं।')],
    [tr('What is the last date?', 'अंतिम तारीख़ क्या है?'), dueText],
  ]

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{tr('Documents', 'दस्तावेज़')}</h1>
      <div className="flex flex-wrap gap-2">
        <label className="btn btn-primary cursor-pointer focus-within:outline-2 focus-within:outline-cyan">
          <Upload size={16} />{tr('Preview a file', 'फ़ाइल देखें')}
          <input className="sr-only" type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={choose} />
        </label>
        <button className="btn" onClick={() => open({ sample: true })}>{tr('Open sample bill', 'नमूना बिल खोलें')}</button>
        {doc && <button className="btn" onClick={() => open(null)}><X size={16} />{tr('Close', 'बंद करें')}</button>}
      </div>
      <p className="text-xs text-muted">{tr('PDF, JPG or PNG up to 10 MB. Your file is only previewed on this device; it is not uploaded or read yet.', 'PDF, JPG या PNG, अधिकतम 10 MB। फ़ाइल केवल इस डिवाइस पर दिखती है; अभी न अपलोड होती है, न पढ़ी जाती है।')}</p>
      {error && <p role="alert" className="text-sm text-warn">{error}</p>}
      {!doc && <p className="panel text-sm text-muted">{tr('No document open.', 'कोई दस्तावेज़ खुला नहीं है।')}</p>}

      {doc && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="panel min-w-0" aria-label={tr('Preview', 'पूर्वावलोकन')}>
            {doc.sample ? (
              <div className="rounded-lg bg-white p-5 text-sm text-slate-900">
                <p className="text-center text-xs font-bold tracking-widest text-red-700">SAMPLE · NOT A REAL BILL</p>
                <h2 className="mt-2 text-lg font-bold">Example Power Company</h2>
                <p>Electricity bill</p>
                <dl className="mt-4 grid grid-cols-2 gap-1">
                  <dt>Consumer</dt><dd>Demo User</dd>
                  <dt>Units used</dt><dd>180 kWh</dd>
                  <dt>Amount payable</dt><dd className="font-bold">₹1,240</dd>
                  <dt>Due date</dt><dd className="font-bold">{formatDay(due, 'en')}</dd>
                </dl>
              </div>
            ) : doc.type === 'application/pdf' ? (
              <>
                <iframe title={doc.name} src={doc.url} className="h-96 w-full rounded-lg bg-white" />
                <a className="btn mt-3" href={doc.url} target="_blank" rel="noreferrer">{tr('Open PDF', 'PDF खोलें')}</a>
              </>
            ) : (
              <img src={doc.url} alt={doc.name} className="max-h-[32rem] w-full object-contain" onError={() => { open(null); setError(tr('This image is damaged and cannot be shown.', 'यह तस्वीर ख़राब है और नहीं दिख सकती।')) }} />
            )}
          </section>

          {doc.sample ? (
            <section className="space-y-3">
              <p className="rounded-lg border border-warn px-3 py-2 text-xs text-warn">{tr('Predefined sample output. No AI or OCR was used.', 'पहले से तय नमूना परिणाम। AI या OCR का उपयोग नहीं हुआ।')}</p>
              <div className="panel">
                <h2 className="font-semibold">{tr('Summary', 'सारांश')}</h2>
                <p className="mt-2 text-sm">{tr(`This is an electricity bill. Pay ₹1,240 by ${dueText}.`, `यह बिजली का बिल है। ${dueText} तक ₹1,240 भरने हैं।`)}</p>
              </div>
              <div className="panel">
                <h2 className="font-semibold">{tr('Important information', 'ज़रूरी जानकारी')}</h2>
                <dl className="mt-2 grid grid-cols-2 gap-1 text-sm text-muted">
                  <dt>{tr('Type', 'प्रकार')}</dt><dd>{tr('Electricity bill', 'बिजली बिल')}</dd>
                  <dt>{tr('Amount', 'राशि')}</dt><dd>₹1,240</dd>
                  <dt>{tr('Due date', 'अंतिम तारीख़')}</dt><dd>{dueText}</dd>
                </dl>
              </div>
              <div className="panel space-y-2">
                <h2 className="font-semibold">{tr('Sample questions', 'नमूना सवाल')}</h2>
                {questions.map(([q, a]) => <button key={q} className="btn w-full" onClick={() => setAnswer(a)}>{q}</button>)}
                {answer && <p role="status" className="text-sm">{answer}</p>}
              </div>
              {demo && !proposal && !saved && <button className="btn btn-primary" onClick={() => setProposal(sampleProposal(tr('Pay electricity bill', 'बिजली बिल भरना'), due))}>{tr('Prepare a reminder', 'रिमाइंडर तैयार करें')}</button>}
              {proposal && <ConfirmCard key={proposal.id} proposal={proposal} demo={demo} error={error} onConfirm={confirm} onCancel={() => setProposal(null)} />}
              {saved && <p role="status" className="text-sm">{tr('Reminder saved in this browser.', 'रिमाइंडर इस ब्राउज़र में सहेज लिया गया।')} <Link className="underline" to="/app/tasks">{tr('View', 'देखें')}</Link></p>}
            </section>
          ) : (
            <section className="panel text-sm text-muted">
              <h2 className="font-semibold text-ink">{doc.name}</h2>
              <p className="mt-2">{tr('Text extraction, summary and questions for your own files are not built yet.', 'आपकी फ़ाइल से टेक्स्ट निकालना, सारांश और सवाल-जवाब अभी नहीं बने हैं।')}</p>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
