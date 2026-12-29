// Browser speech recognition and synthesis. Support varies by browser.
import { useCallback, useEffect, useRef, useState } from 'react'

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
const synth = window.speechSynthesis

const ERRORS = {
  'not-allowed': ['Microphone permission was denied. You can type instead.', 'माइक्रोफ़ोन की अनुमति नहीं मिली। आप लिख सकते हैं।'],
  'service-not-allowed': ['Speech recognition is blocked in this browser. You can type instead.', 'इस ब्राउज़र में आवाज़ पहचान बंद है। आप लिख सकते हैं।'],
  'no-speech': ['I did not hear anything. Try again.', 'कुछ सुनाई नहीं दिया। फिर से बोलें।'],
  'audio-capture': ['No microphone was found.', 'कोई माइक्रोफ़ोन नहीं मिला।'],
  network: ['Speech recognition needs an internet connection.', 'आवाज़ पहचान के लिए इंटरनेट चाहिए।'],
  other: ['Speech recognition failed. You can type instead.', 'आवाज़ पहचान नहीं हो पाई। आप लिख सकते हैं।'],
}

export function useSpeech() {
  const [mic, setMic] = useState('idle') // idle | listening | processing
  const [speaking, setSpeaking] = useState(false)
  const [error, setError] = useState(null)
  const active = useRef(null)

  const listen = useCallback((lang, onText) => {
    if (!Recognition || active.current) return
    synth?.cancel()
    setSpeaking(false)
    setError(null)
    const r = new Recognition()
    r.lang = lang
    r.interimResults = true
    r.onresult = (e) => onText(Array.from(e.results, (x) => x[0].transcript).join(' ').trim())
    r.onspeechend = () => setMic('processing')
    r.onerror = (e) => { if (e.error !== 'aborted') setError(ERRORS[e.error] ?? ERRORS.other) }
    r.onend = () => { active.current = null; setMic('idle') }
    try {
      r.start()
      active.current = r
      setMic('listening')
    } catch {
      setError(ERRORS.other)
    }
  }, [])

  const stopListening = useCallback(() => active.current?.stop(), [])

  const speak = useCallback((text, lang) => {
    if (!synth) return
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = lang
    u.onstart = () => setSpeaking(true)
    u.onend = u.onerror = () => setSpeaking(false)
    synth.speak(u)
  }, [])

  const stopSpeaking = useCallback(() => { synth?.cancel(); setSpeaking(false) }, [])

  useEffect(() => () => { active.current?.abort(); synth?.cancel() }, [])

  return { canListen: Boolean(Recognition), canSpeak: Boolean(synth), mic, speaking, error, listen, stopListening, speak, stopSpeaking }
}
