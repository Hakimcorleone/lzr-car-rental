import { useId } from 'react'
import { cn } from '@/lib/utils'

// Side-view car drawings by body type, coloured per car. No external images to break.
// door: x positions of door seams; belt: y of the window line; mirror: x of the front window corner.
const SHAPES = {
  hatch: { body: 'M26 100 L26 82 Q28 72 46 68 L96 61 Q122 36 152 33 L226 33 Q248 35 262 56 L280 70 Q290 75 290 88 L290 100 Z',
    glass: 'M106 61 Q128 42 150 40 L222 40 Q240 42 252 61 Z', pillar: 178, wheels: [80, 238], doors: [114, 178, 236], belt: 61, mirror: 104 },
  sedan: { body: 'M16 100 L16 82 Q18 72 38 68 L94 62 Q120 38 152 36 L202 36 Q228 38 248 60 L292 65 Q306 69 306 84 L306 100 Z',
    glass: 'M106 62 Q128 44 150 42 L198 42 Q218 44 236 62 Z', pillar: 172, wheels: [76, 246], doors: [110, 172, 228], belt: 62, mirror: 104 },
  mpv: { body: 'M16 100 L16 80 Q18 70 36 66 L80 60 Q104 30 140 28 L262 28 Q284 30 292 50 L300 72 Q304 78 304 90 L304 100 Z',
    glass: 'M92 60 Q112 36 140 34 L258 34 Q276 36 282 56 L284 62 Z', pillar: 196, wheels: [74, 246], doors: [104, 160, 222], belt: 61, mirror: 90 },
  suv: { body: 'M16 98 L16 76 Q18 66 38 62 L86 56 Q110 30 140 28 L250 28 Q272 30 284 52 L298 62 Q306 66 306 82 L306 98 Z',
    glass: 'M98 56 Q118 36 142 34 L246 34 Q264 36 274 56 Z', pillar: 192, wheels: [76, 248], doors: [108, 192, 262], belt: 56, mirror: 96 },
  van: { body: 'M14 100 L14 72 Q16 60 30 56 L56 50 Q72 24 100 22 L288 22 Q304 22 306 38 L306 100 Z',
    glass: 'M66 52 Q80 30 102 28 L290 28 L292 54 Z', pillar: 150, wheels: [70, 252], doors: [104, 150, 214], belt: 54, mirror: 64 },
}

export function CarArt({ body = 'sedan', color = '#cbd5e1', className, title }) {
  const s = SHAPES[body] || SHAPES.sedan
  const uid = useId().replace(/:/g, '')
  const light = ['#f8fafc', '#cbd5e1', '#e2e8f0'].includes(color)
  const id = (n) => `${n}${uid}`
  const front = body === 'hatch' ? 25 : 14, rear = body === 'hatch' ? 282 : body === 'van' ? 298 : 296
  return (
    <svg viewBox="0 0 320 132" className={className} role="img" aria-label={title || 'Kereta'}>
      <defs>
        <clipPath id={id('glass')}><path d={s.glass} /></clipPath>
        <clipPath id={id('body')}><path d={s.body} /></clipPath>
        <linearGradient id={id('shade')} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".38" /><stop offset=".42" stopColor="#fff" stopOpacity=".06" />
          <stop offset=".6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".26" />
        </linearGradient>
        <linearGradient id={id('shine')} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <radialGradient id={id('rim')}><stop offset="0" stopColor="#f1f5f9" /><stop offset=".7" stopColor="#cbd5e1" /><stop offset="1" stopColor="#64748b" /></radialGradient>
        <radialGradient id={id('floor')}><stop offset="0" stopColor="#0f172a" stopOpacity=".32" /><stop offset="1" stopColor="#0f172a" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="160" cy="120" rx="150" ry="9" fill={`url(#${id('floor')})`} />
      <path d={s.body} fill={color} />
      <g clipPath={`url(#${id('body')})`}>
        <rect width="320" height="110" fill={`url(#${id('shade')})`} />
        {/* shoulder crease and rocker panel */}
        <path d={`M20 ${s.belt + 10} L300 ${s.belt + 6}`} stroke="#fff" strokeOpacity=".35" strokeWidth="1.5" fill="none" />
        <rect x="0" y="90" width="320" height="12" fill="#0f172a" opacity=".22" />
        {/* door seams and handles */}
        {s.doors.map((x) => <line key={x} x1={x} x2={x + 2} y1={s.belt} y2="92" stroke="#0f172a" strokeOpacity=".28" strokeWidth="1.2" />)}
        {s.doors.slice(0, 2).map((x) => <rect key={x} x={x + 30} y={s.belt + 13} width="13" height="3" rx="1.5" fill="#0f172a" opacity=".35" />)}
        {/* wheel arches */}
        {s.wheels.map((x) => <circle key={x} cx={x} cy="100" r="25" fill="#0b1220" />)}
      </g>
      {light && <path d={s.body} fill="none" stroke="#94a3b8" strokeWidth="1.2" strokeLinejoin="round" />}
      <path d={s.glass} fill="#1e293b" />
      <path d={s.glass} fill={`url(#${id('shine')})`} />
      <line x1={s.pillar} x2={s.pillar} y1="0" y2="100" stroke={color} strokeWidth="6" clipPath={`url(#${id('glass')})`} />
      <path d={`M${s.mirror - 6} ${s.belt - 1} q2 -8 10 -8 l2 8 z`} fill={color} />
      <path d={`M${s.mirror - 6} ${s.belt - 1} q2 -8 10 -8 l2 8 z`} fill="#000" opacity=".18" />
      <rect x={front} y="74" width="14" height="7" rx="3.5" fill="#fef3c7" />
      <rect x={front} y="74" width="6" height="7" rx="3" fill="#fde68a" />
      <rect x={rear} y="70" width="9" height="11" rx="2" fill="#dc2626" />
      {s.wheels.map((x) => (
        <g key={x}>
          <circle cx={x} cy="100" r="21" fill="#111827" />
          <circle cx={x} cy="100" r="20" fill="none" stroke="#374151" strokeWidth="1" />
          <circle cx={x} cy="100" r="13" fill={`url(#${id('rim')})`} />
          {[0, 72, 144, 216, 288].map((a) => <rect key={a} x={x - 1.6} y={88.5} width="3.2" height="10" rx="1.4" fill="#475569" opacity=".55" transform={`rotate(${a} ${x} 100)`} />)}
          <circle cx={x} cy="100" r="3.5" fill="#334155" />
        </g>
      ))}
    </svg>
  )
}

// The car's own photo when the owner has uploaded one, otherwise the drawing.
export function CarPic({ car, className, photoClass }) {
  if (car.photo) return <img src={car.photo} alt={car.name} loading="lazy" className={cn('rounded-lg bg-muted object-cover', photoClass)} />
  return <CarArt body={car.body} color={car.color} title={car.name} className={className} />
}
