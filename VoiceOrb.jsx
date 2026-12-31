import { motion } from 'framer-motion'
import { AlertCircle, Loader, Mic, Square, Volume2 } from 'lucide-react'
import { useTr } from '../context/AppContext'

const STATES = {
  idle: { icon: Mic, ring: 'border-line', label: ['Tap to speak', 'बोलने के लिए दबाएँ'], scale: [1, 1.03, 1], speed: 4 },
  listening: { icon: Square, ring: 'border-cyan shadow-[0_0_48px] shadow-cyan/40', label: ['Listening… tap to stop', 'सुन रहा हूँ… रोकने के लिए दबाएँ'], scale: [1, 1.12, 1], speed: 1 },
  processing: { icon: Loader, ring: 'border-accent', label: ['Processing speech…', 'आवाज़ समझी जा रही है…'], scale: [1, 1.04, 1], speed: 0.8 },
  thinking: { icon: Loader, ring: 'border-accent shadow-[0_0_32px] shadow-accent/40', label: ['Thinking…', 'सोच रहा हूँ…'], scale: [1, 0.95, 1], speed: 1.2 },
  speaking: { icon: Volume2, ring: 'border-cyan', label: ['Speaking… tap to stop', 'बोल रहा हूँ… रोकने के लिए दबाएँ'], scale: [1, 1.08, 0.98, 1.06, 1], speed: 1.4 },
  error: { icon: AlertCircle, ring: 'border-warn', label: ['Something went wrong. Tap to try again', 'कुछ गड़बड़ हुई। फिर से दबाएँ'], scale: [1, 1], speed: 1 },
}

export default function VoiceOrb({ state, onClick, disabled }) {
  const tr = useTr()
  const { icon: Icon, ring, label, scale, speed } = STATES[state]
  return (
    <div className="flex flex-col items-center gap-3">
      {/* The halo animates; the button itself stays still so it is easy to press. */}
      <div className="relative">
        <motion.span aria-hidden="true" animate={{ scale }} transition={{ duration: speed, repeat: Infinity }} className={`absolute -inset-2 rounded-full border-2 ${ring}`} />
        <button type="button" onClick={onClick} disabled={disabled} aria-label={tr(...label)} className="relative grid size-28 place-items-center rounded-full bg-surface disabled:opacity-40">
          <Icon size={34} className={state === 'error' ? 'text-warn' : 'text-cyan'} />
        </button>
      </div>
      <div aria-hidden="true" className="flex h-6 items-center gap-1">
        {state === 'listening' && [0, 1, 2, 3, 4, 5, 6].map((i) => (
          <motion.span key={i} className="h-6 w-1 rounded-full bg-cyan" animate={{ scaleY: [0.2, 1, 0.3] }} transition={{ duration: 0.6, delay: i * 0.08, repeat: Infinity }} />
        ))}
      </div>
      <p role="status" className="text-sm text-muted">{tr(...label)}</p>
    </div>
  )
}
