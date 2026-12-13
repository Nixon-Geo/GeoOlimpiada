import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { ArrowRight, BookOpen, CloudSun, Droplets, Layers3, Mountain, MountainSnow, Sprout, X } from 'lucide-react'

const style = [
  { icon: Mountain, color: 'mint' }, { icon: Layers3, color: 'blue' }, { icon: MountainSnow, color: 'lilac' },
  { icon: Sprout, color: 'amber' }, { icon: Droplets, color: 'blue' }, { icon: CloudSun, color: 'lilac' },
]
export function TopicIcon({ department }: { department: string }) {
  const index = ['Geologia', 'Geomorfologia', 'Geografia regionalna', 'Gleboznawstwo', 'Hydrologia'].indexOf(department)
  const { icon: Icon, color } = style[index < 0 ? 5 : index]
  return <span className={'icon-chip ' + color}><Icon size={20} strokeWidth={1.8} /></span>
}
export function Heading({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1>{children && <p>{children}</p>}</div>{action}</div>
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="empty"><BookOpen size={24} /><strong>{title}</strong>{children && <p>{children}</p>}</div>
}
export function Jump({ to, children }: { to: string; children: ReactNode }) {
  return <a className="button primary" href={'#' + to}>{children}<ArrowRight size={17} /></a>
}
export function Meter({ value, label }: { value: number; label: string }) {
  return <div className="meter" role="progressbar" aria-label={label} aria-valuenow={Math.round(value * 100)}><span style={{ width: Math.min(100, Math.max(0, value * 100)) + '%' }} /></div>
}
export function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); close() }}><div className="dialog-head"><h2>{title}</h2><button className="icon-button" aria-label="Zamknij" onClick={close}><X size={20} /></button></div>{children}</dialog>
}
