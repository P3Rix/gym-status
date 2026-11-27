import { formatWeight, type WorkoutSet } from '../db'

const W = 320
const H = 140
const PAD = { top: 16, right: 12, bottom: 22, left: 36 }
const MAX_POINTS = 20

export function ProgressChart({ groups }: { groups: [string, WorkoutSet[]][] }) {
  const points = groups
    .slice(0, MAX_POINTS)
    .reverse()
    .map(([date, sets]) => ({ date, max: Math.max(...sets.map((s) => s.weight)) }))

  const values = points.map((p) => p.max)
  let lo = Math.min(...values)
  let hi = Math.max(...values)
  if (lo === hi) {
    lo -= 5
    hi += 5
  }
  const span = hi - lo
  lo = Math.max(0, lo - span * 0.1)
  hi = hi + span * 0.1

  const x = (i: number) => PAD.left + (i * (W - PAD.left - PAD.right)) / Math.max(1, points.length - 1)
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * (H - PAD.top - PAD.bottom)

  const area =
    points.length > 1
      ? `M${x(0)},${H - PAD.bottom} ` +
        points.map((p, i) => `L${x(i).toFixed(1)},${y(p.max).toFixed(1)}`).join(' ') +
        ` L${x(points.length - 1)},${H - PAD.bottom} Z`
      : ''
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.max).toFixed(1)}`).join(' ')
  const short = (d: string) => {
    const [, m, day] = d.split('-')
    return `${Number(day)}/${Number(m)}`
  }
  const ticks = [hi, (hi + lo) / 2, lo]

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Evolución del peso máximo">
      <defs>
        <linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.35" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="grid" />
          <text x={PAD.left - 6} y={y(t) + 4} textAnchor="end" className="axis">
            {Math.round(t)}
          </text>
        </g>
      ))}
      <path d={area} fill="url(#chart-fill)" />
      <path d={path} className="line" />
      {points.map((p, i) => (
        <circle
          key={p.date}
          cx={x(i)}
          cy={y(p.max)}
          r={i === points.length - 1 ? 5 : 3}
          className={i === points.length - 1 ? 'dot last' : 'dot'}
        >
          <title>
            {p.date}: {formatWeight(p.max)}
          </title>
        </circle>
      ))}
      <text x={x(0)} y={H - 6} textAnchor="start" className="axis">
        {short(points[0].date)}
      </text>
      <text x={x(points.length - 1)} y={H - 6} textAnchor="end" className="axis">
        {short(points[points.length - 1].date)}
      </text>
    </svg>
  )
}
