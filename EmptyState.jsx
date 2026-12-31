import { useTr } from '../context/AppContext'

// Honest placeholder: says what is not built yet, with no inert controls.
export default function EmptyState({ icon: Icon, title, children, phase }) {
  const tr = useTr()
  return (
    <section className="panel flex flex-col items-center py-12 text-center">
      <Icon className="text-cyan" size={32} aria-hidden="true" />
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      <p className="mt-2 max-w-md text-sm text-muted">{children}</p>
      <p className="mt-4 rounded-full border border-line px-3 py-1 text-xs text-muted">{tr('Not built yet: planned for Phase', 'अभी नहीं बना: चरण')} {phase}</p>
    </section>
  )
}
