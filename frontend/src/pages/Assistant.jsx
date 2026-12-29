import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Copy, RotateCcw, Send, Volume2, VolumeX } from 'lucide-react'
import ConfirmCard from '../components/ConfirmCard'
import VoiceOrb from '../components/VoiceOrb'
import { useApp, useTr } from '../context/AppContext'
import { api } from '../lib/api'
import { LANGUAGES, SPEECH_LOCALE } from '../lib/i18n'
import { formatWhen, SAMPLE_TEXT, sampleProposal, saveRecord, zone } from '../lib/records'
import { useSpeech } from '../lib/useSpeech'

export default function Assistant() {
  const { demo, prefs, setPrefs, chat, setChat } = useApp()
  const tr = useTr()
  const speech = useSpeech()
  const { log, pending, proposal } = chat
  const [health, setHealth] = useState(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState(null) // { message, retry }
  const [copied, setCopied] = useState(null)
  const end = useRef(null)
  const lang = SPEECH_LOCALE[prefs.language]

  useEffect(() => { api('/health').then(setHealth).catch(() => setHealth(false)) }, [])
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [log, proposal])

  const modelReady = Boolean(health?.capabilities?.language_model?.configured)
  const live = modelReady && (!demo || health.guest_ai)
  const patch = (next) => setChat((c) => ({ ...c, ...next }))
  const add = (role, content, note) => setChat((c) => ({ ...c, log: [...c.log, { role, content, note, at: Date.now() }] }))
  const reply = (content, note) => { add('assistant', content, note); if (prefs.speakReplies) speech.speak(content, lang) }

  async function ask(message, isRetry) {
    const messages = [...pending, message].slice(-4)
    setFailure(null); setBusy(true); speech.stopSpeaking()
    patch({ proposal: null })
    if (!isRetry) add('user', message)
    try {
      const out = await api('/assistant/message', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages, language: prefs.language, timezone: zone() }),
      })
      patch({ pending: out.status === 'clarify' ? messages : [], proposal: out.proposal })
      reply(out.reply)
    } catch (err) {
      setFailure({ message: err instanceof TypeError ? tr('No connection to the server.', 'सर्वर से कनेक्शन नहीं है।') : err.message, retry: message })
    } finally {
      setBusy(false)
    }
  }

  function submit(e) {
    e.preventDefault()
    const message = text.trim()
    if (!message || busy || !live) return
    speech.stopListening()
    setText('')
    ask(message)
  }

  function orb() {
    if (speech.mic !== 'idle') return speech.stopListening()
    if (speech.speaking) return speech.stopSpeaking()
    setFailure(null)
    speech.listen(lang, (heard) => setText(heard.slice(0, 500)))
  }

  function runSample() {
    setFailure(null)
    add('user', SAMPLE_TEXT, tr('Sample', 'नमूना'))
    patch({ pending: [], proposal: sampleProposal() })
    reply(tr('Please check this sample reminder and confirm.', 'कृपया इस नमूना रिमाइंडर को जाँचकर पुष्टि करें।'), tr('Predefined sample output, not AI', 'पहले से तय नमूना, AI नहीं'))
  }

  async function confirm(draft) {
    setBusy(true); setFailure(null)
    try {
      const saved = await saveRecord(demo, 'reminders', draft)
      patch({ proposal: null })
      reply(`${tr('Reminder saved', 'रिमाइंडर सहेज लिया गया')}: ${saved.title}, ${formatWhen(saved.scheduledAt, prefs.language)}`)
    } catch (err) {
      setFailure({ message: err instanceof TypeError ? tr('No connection. Nothing was saved.', 'कनेक्शन नहीं है। कुछ भी सहेजा नहीं गया।') : err.message })
    } finally {
      setBusy(false)
    }
  }

  const cancel = () => { patch({ proposal: null, pending: [] }); setFailure(null); reply(tr('Cancelled. Nothing was saved.', 'रद्द कर दिया। कुछ भी सहेजा नहीं गया।')) }
  const clear = () => { speech.stopSpeaking(); patch({ log: [], pending: [], proposal: null }); setFailure(null); setText('') }
  const copy = async (content, i) => {
    try { await navigator.clipboard.writeText(content); setCopied(i) } catch { setFailure({ message: tr('Could not copy.', 'कॉपी नहीं हो सका।') }) }
  }

  const state = speech.mic !== 'idle' ? speech.mic : busy ? 'thinking' : speech.speaking ? 'speaking' : failure || speech.error ? 'error' : 'idle'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">{tr('Assistant', 'सहायक')}</h1>
        <div className="flex gap-2">
          <select className="field !w-auto" aria-label={tr('Language', 'भाषा')} value={prefs.language} onChange={(e) => setPrefs({ language: e.target.value })}>
            {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
          {speech.canSpeak && (
            <button className="btn" aria-pressed={prefs.speakReplies} aria-label={tr('Speak replies', 'जवाब बोलकर सुनाएँ')} onClick={() => { speech.stopSpeaking(); setPrefs({ speakReplies: !prefs.speakReplies }) }}>
              {prefs.speakReplies ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
          )}
          {log.length > 0 && <button className="btn" onClick={clear} disabled={busy}>{tr('New chat', 'नई बातचीत')}</button>}
        </div>
      </div>

      <VoiceOrb state={state} onClick={orb} disabled={!speech.canListen || busy} />

      <p className="text-center text-xs text-muted">
        {!speech.canListen && tr('Voice input is not supported in this browser. Type instead. ', 'इस ब्राउज़र में आवाज़ से लिखना उपलब्ध नहीं है। टाइप करें। ')}
        {speech.canListen && tr('Your browser turns speech into text and may send audio to its provider. ', 'आपका ब्राउज़र आवाज़ को लिखता है और ऑडियो अपनी सेवा को भेज सकता है। ')}
        {health === null ? tr('Checking the server…', 'सर्वर जाँचा जा रहा है…')
          : live ? tr('Sent text is processed by Google Gemini. Do not include sensitive information.', 'भेजा गया टेक्स्ट Google Gemini पढ़ता है। संवेदनशील जानकारी न लिखें।')
          : tr('Understanding is not available here, so Send is off. Try the labelled sample.', 'यहाँ समझने की सुविधा चालू नहीं है, इसलिए भेजना बंद है। नमूना आज़माएँ।')}
        {' '}<Link className="underline" to="/app/tasks">{tr('Saved reminders', 'सहेजे रिमाइंडर')}</Link>
      </p>

      <div role="log" className="space-y-2">
        {log.length === 0 && <p className="text-center text-sm text-muted">{tr('No messages yet.', 'अभी कोई संदेश नहीं।')}</p>}
        {log.map((m, i) => (
          <div key={m.at + m.role} className={`max-w-[85%] rounded-xl border border-line px-4 py-2 text-sm ${m.role === 'user' ? 'ml-auto bg-raised' : 'bg-surface'}`}>
            <p className="whitespace-pre-wrap break-words">{m.content}</p>
            <div className="mt-1 flex items-center gap-2 text-[11px] text-muted">
              <span>{new Date(m.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}{m.note && ` · ${m.note}`}</span>
              {m.role === 'assistant' && (
                <>
                  <button className="grid size-9 place-items-center" aria-label={tr('Copy', 'कॉपी करें')} onClick={() => copy(m.content, i)}><Copy size={14} /></button>
                  {speech.canSpeak && <button className="grid size-9 place-items-center" aria-label={tr('Play', 'सुनें')} onClick={() => speech.speak(m.content, lang)}><Volume2 size={14} /></button>}
                  {copied === i && <span role="status">{tr('Copied', 'कॉपी हुआ')}</span>}
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {proposal && <ConfirmCard key={proposal.id} proposal={proposal} demo={demo} busy={busy} error={failure?.message} onConfirm={confirm} onCancel={cancel} />}
      {speech.error && <p role="alert" className="text-sm text-warn">{tr(...speech.error)}</p>}
      {failure && !proposal && (
        <div role="alert" className="flex items-center gap-3 text-sm text-warn">
          {failure.message}
          {failure.retry && <button className="btn" onClick={() => ask(failure.retry, true)}><RotateCcw size={16} />{tr('Retry', 'फिर कोशिश करें')}</button>}
        </div>
      )}
      {demo && health !== null && !live && <button className="btn" onClick={runSample}>{tr('Try sample instruction', 'नमूना निर्देश आज़माएँ')}</button>}
      <form onSubmit={submit} className="flex gap-2">
        <input className="field" aria-label={tr('Your instruction', 'आपका निर्देश')} placeholder="Kal subah 9 baje bijli bill ki yaad dilana" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn btn-primary" disabled={busy || !live || !text.trim()} aria-label={tr('Send', 'भेजें')}><Send size={18} /></button>
      </form>
      <div ref={end} />
    </div>
  )
}
