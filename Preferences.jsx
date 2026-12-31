import { useApp } from '../context/AppContext'
import { LANGUAGES, MODES } from '../lib/i18n'

export default function Preferences() {
  const { prefs, setPrefs } = useApp()
  const hi = prefs.language === 'hi'
  const choice = (selected) => `btn ${selected ? '!border-cyan' : ''}`

  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Language · भाषा</legend>
        <div className="flex gap-2">
          {LANGUAGES.map((l) => (
            <button type="button" key={l.code} className={choice(prefs.language === l.code)} aria-pressed={prefs.language === l.code} onClick={() => setPrefs({ language: l.code })}>{l.label}</button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{hi ? 'उपयोग का तरीका' : 'Workspace mode'}</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {MODES.map((m) => (
            <button type="button" key={m.id} className={`${choice(prefs.mode === m.id)} flex-col !items-start py-3 text-left`} aria-pressed={prefs.mode === m.id} onClick={() => setPrefs({ mode: m.id })}>
              <span>{hi ? m.hi : m.en}</span>
              <span className="text-xs font-normal text-muted">{hi ? m.hintHi : m.hintEn}</span>
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  )
}
