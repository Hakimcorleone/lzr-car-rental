import { useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2 } from 'lucide-react'

let push = () => {}
export const toast = (m) => push(m, 'ok')
toast.error = (m) => push(m, 'error')
export function Toaster() {
  const [msg, setMsg] = useState(null)
  useEffect(() => { push = (text, tone) => { setMsg({ text, tone }); clearTimeout(push._t); push._t = setTimeout(() => setMsg(null), tone === 'error' ? 3200 : 2400) } }, [])
  if (!msg) return null
  const Icon = msg.tone === 'error' ? AlertCircle : CheckCircle2
  return <div role={msg.tone === 'error' ? 'alert' : 'status'} className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 flex items-center gap-2 rounded-lg border bg-navy px-4 py-3 text-sm font-medium text-white shadow-lg"><Icon className={`size-4 ${msg.tone === 'error' ? 'text-amber-300' : 'text-emerald-300'}`} />{msg.text}</div>
}
