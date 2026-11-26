import { getSettings as gs, setSettings as ss } from './store'
export function getSettings(): any { return gs() }
export function setSettings(s: any) { return ss(s) }