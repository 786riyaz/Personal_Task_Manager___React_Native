import { read, write } from './kv'
import { Prefs } from './schedule'

// per device, both off until switched on
const defaults: Prefs = { summary: false, at: '08:00', quiet: false, from: '22:00', to: '07:00' }
export const notifyPrefs = () => ({ ...defaults, ...read<Partial<Prefs>>('notify-prefs', {}) })
export const saveNotifyPrefs = (p: Prefs) => write('notify-prefs', p)
