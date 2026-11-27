import { ArrowLeft } from 'lucide-react'
import { goBack } from '../router'

export function TopBar({
  title,
  badge,
  action,
  onBack = goBack,
}: {
  title: string
  badge?: React.ReactNode
  action?: React.ReactNode
  onBack?: () => void
}) {
  return (
    <header className="topbar">
      <button className="icon-btn glass" aria-label="Volver" onClick={onBack}>
        <ArrowLeft size={20} />
      </button>
      <div className="topbar-title">
        {badge && <span className="badge">{badge}</span>}
        <h1>{title}</h1>
      </div>
      {action ?? <span className="icon-btn" aria-hidden />}
    </header>
  )
}
