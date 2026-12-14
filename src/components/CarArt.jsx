import { useId } from 'react'

// Side-view car drawings by body type, coloured per car. No external images to break.
const SHAPES = {
  hatch: { body: 'M26 100 L26 82 Q28 72 46 68 L96 61 Q122 36 152 33 L226 33 Q248 35 262 56 L280 70 Q290 75 290 88 L290 100 Z',
    glass: 'M106 61 Q128 42 150 40 L222 40 Q240 42 252 61 Z', pillar: 178, wheels: [80, 238] },
  sedan: { body: 'M16 100 L16 82 Q18 72 38 68 L94 62 Q120 38 152 36 L202 36 Q228 38 248 60 L292 65 Q306 69 306 84 L306 100 Z',
    glass: 'M106 62 Q128 44 150 42 L198 42 Q218 44 236 62 Z', pillar: 172, wheels: [76, 246] },
  mpv: { body: 'M16 100 L16 80 Q18 70 36 66 L80 60 Q104 30 140 28 L262 28 Q284 30 292 50 L300 72 Q304 78 304 90 L304 100 Z',
    glass: 'M92 60 Q112 36 140 34 L258 34 Q276 36 282 56 L284 62 Z', pillar: 196, wheels: [74, 246] },
  suv: { body: 'M16 98 L16 76 Q18 66 38 62 L86 56 Q110 30 140 28 L250 28 Q272 30 284 52 L298 62 Q306 66 306 82 L306 98 Z',
    glass: 'M98 56 Q118 36 142 34 L246 34 Q264 36 274 56 Z', pillar: 192, wheels: [76, 248] },
  van: { body: 'M14 100 L14 72 Q16 60 30 56 L56 50 Q72 24 100 22 L288 22 Q304 22 306 38 L306 100 Z',
    glass: 'M66 52 Q80 30 102 28 L290 28 L292 54 Z', pillar: 150, wheels: [70, 252] },
}

export function CarArt({ body = 'sedan', color = '#cbd5e1', className, title }) {
  const s = SHAPES[body] || SHAPES.sedan
  const uid = useId().replace(/:/g, '')
  const light = ['#f8fafc', '#cbd5e1', '#e2e8f0'].includes(color)
  return (
    <svg viewBox="0 0 320 130" className={className} role="img" aria-label={title || 'Kereta'}>
      <ellipse cx="160" cy="118" rx="140" ry="7" fill="#0f172a" opacity=".12" />
      <path d={s.body} fill={color} stroke={light ? '#94a3b8' : 'none'} strokeWidth="1.5" strokeLinejoin="round" />
      <path d={s.glass} fill="#1e293b" opacity=".85" />
      <path d={s.glass} fill={`url(#shine${uid})`} opacity=".35" />
      <line x1={s.pillar} x2={s.pillar} y1="0" y2="100" stroke={color} strokeWidth="5" clipPath={`url(#glass${uid})`} />
      <rect x={s.wheels[0] - 30} y="86" width={s.wheels[1] - s.wheels[0] + 60} height="6" rx="3" fill="#0f172a" opacity=".18" />
      <rect x={body === 'hatch' ? 25 : 14} y="76" width="12" height="7" rx="3" fill="#fde68a" />
      <rect x={body === 'hatch' ? 282 : 296} y="72" width="9" height="9" rx="2" fill="#ef4444" />
      {s.wheels.map((x) => (
        <g key={x}>
          <circle cx={x} cy="100" r="21" fill="#111827" />
          <circle cx={x} cy="100" r="11" fill="#d1d5db" />
          <circle cx={x} cy="100" r="4" fill="#6b7280" />
        </g>
      ))}
      <defs><clipPath id={`glass${uid}`}><path d={s.glass} /></clipPath><linearGradient id={`shine${uid}`} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /></linearGradient></defs>
    </svg>
  )
}
