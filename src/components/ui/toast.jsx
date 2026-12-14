import { useEffect, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'

let push = () => {}
export const toast = (m) => push(m)
export function Toaster() {
  const [msg, setMsg] = useState(null)
  useEffect(() => { push = (m) => { setMsg(m); clearTimeout(push._t); push._t = setTimeout(() => setMsg(null), 2400) } }, [])
  if (!msg) return null
  return <div className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 flex items-center gap-2 rounded-lg border bg-navy px-4 py-3 text-sm font-medium text-white shadow-lg"><CheckCircle2 className="size-4 text-emerald-300" />{msg}</div>
}
