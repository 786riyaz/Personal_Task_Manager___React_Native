// Local notifications. Upcoming alerts are handed to the phone, so they fire even when the app is closed.
import * as Notifications from 'expo-notifications'
import { useEffect } from 'react'
import { Alert, AppState, Platform } from 'react-native'
import { read, write } from './kv'
import { serverPush } from './push'
import { Data, iso, hhmm, sb, toDate } from './lib'
import { notifyPrefs } from './prefs'
import { addDays, alertsBetween, Clock, inQuiet, summaryFor } from './schedule'

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
})
const DAY = 864e5
const CHANNEL = 'reminders'
let signature = ''
let recheck = () => {}
let queue: Promise<unknown> = Promise.resolve()
const inOrder = (fn: () => Promise<unknown>) => (queue = queue.then(fn).catch(e => console.warn('Notification failed', e)))

async function channel() {
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Reminders', importance: Notifications.AndroidImportance.HIGH })
}
export async function permission() {
  const p = await Notifications.getPermissionsAsync()
  return p.granted ? 'granted' : p.canAskAgain ? 'default' : 'denied'
}
export async function requestPermission() {
  await channel()
  await Notifications.requestPermissionsAsync()
  const result = await permission()
  if (result === 'granted') recheck() // schedule right away
  return result
}
export async function notify(title: string, body: string, taskId?: string) {
  await channel()
  await Notifications.scheduleNotificationAsync({ content: { title, body, ...(taskId && { categoryIdentifier: 'task', data: { taskId } }) }, trigger: Platform.OS === 'android' ? { channelId: CHANNEL } : null })
}

const clock: Clock = { toMs: (d, t) => toDate(d, t).getTime(), dayOf: ms => iso(new Date(ms)) }
type Item = { key: string; at: number; title: string; body: string; due: boolean; taskId?: string }

/** Notification buttons: Done, Snooze 10 min, Snooze 1 hour */
export async function snooze(taskId: string, minutes: number) {
  const until = Date.now() + minutes * 60000
  write('snoozes', { ...read<Record<string, number>>('snoozes', {}), [taskId]: until })
  recheck()
  const { error } = await sb.from('snoozes').upsert({ task_id: taskId, until: new Date(until).toISOString() })
  if (error) console.warn('Snooze stays on this phone', error.message)
}

function alerts(data: Data, now: number): Item[] {
  const items: Item[] = alertsBetween(data.tasks, now - DAY, now + 14 * DAY, clock, 0).map(a => ({ ...a, due: a.key.startsWith('due:') }))
  for (const [id, until] of Object.entries(read<Record<string, number>>('snoozes', {}))) {
    const t = data.tasks.find(t => t.id === id && !t.is_completed)
    if (t && until > now - DAY) items.push({ key: `snoozed:${id}:${until}`, at: until, title: 'Snoozed reminder', body: t.title, due: false, taskId: id })
  }
  const p = notifyPrefs()
  if (p.summary) for (let n = 0; n < 7; n++) {
    const day = addDays(iso(), n), s = summaryFor(data.tasks, day)
    if (s) items.push({ key: `summary-${day}`, at: clock.toMs(day, p.at), ...s, due: true })
  }
  // held back during quiet hours, then delivered when they end
  return items.map(a => {
    if (!inQuiet(p, hhmm(new Date(a.at)))) return a
    let end = clock.toMs(iso(new Date(a.at)), p.to)
    if (end <= a.at) end += DAY
    return { ...a, at: end }
  })
}

async function sync(data: Data) {
  const now = Date.now(), all = alerts(data, now)
  const fired = read<Record<string, 1>>('fired', {}), scheduled = read<Record<string, 1>>('scheduled', {})
  const granted = (await permission()) === 'granted'

  // the server delivers reminders when push is working, so nothing is scheduled on the phone
  if (granted) {
    await channel()
    if (await serverPush()) {
      await Notifications.cancelAllScheduledNotificationsAsync()
      all.filter(a => a.at <= now).forEach(a => { fired[a.key] = 1 })
      write('fired', fired)
      write('scheduled', {})
      signature = ''
      return
    }
  }

  // anything missed while the app was closed (and not already delivered by the phone) shows now
  for (const a of all.filter(a => a.at <= now && !fired[a.key])) {
    if (!scheduled[a.key]) {
      if (a.due && now - a.at >= DAY) continue
      if (granted) await notify(a.title, a.body, a.taskId)
      else if (!a.due) Alert.alert(a.title, a.body)
      else continue
    }
    fired[a.key] = 1
    write('fired', fired)
  }

  if (!granted) return
  // iOS keeps at most 64 pending notifications
  const next = all.filter(a => a.at > now).sort((a, b) => a.at - b.at).slice(0, 60)
  const sig = JSON.stringify(next)
  if (sig === signature) return
  await channel()
  // leave alerts whose time has just passed: the phone may still be about to deliver them
  const passed = new Set(all.filter(a => a.at <= now).map(a => a.key))
  for (const p of await Notifications.getAllScheduledNotificationsAsync()) {
    if (!passed.has(p.identifier)) await Notifications.cancelScheduledNotificationAsync(p.identifier)
  }
  for (const a of next) {
    await Notifications.scheduleNotificationAsync({
      identifier: a.key, content: { title: a.title, body: a.body, ...(a.taskId && { categoryIdentifier: 'task', data: { taskId: a.taskId } }) },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: a.at, channelId: CHANNEL },
    })
  }
  write('scheduled', Object.fromEntries(next.map(a => [a.key, 1])))
  signature = sig
}

export function useNotificationActions(run: (action: string, taskId: string) => void, ready: boolean) {
  const last = Notifications.useLastNotificationResponse()
  useEffect(() => {
    Notifications.setNotificationCategoryAsync('task', [['done', 'Mark complete'], ['snooze10', 'Snooze 10 min'], ['snooze60', 'Snooze 1 hour']]
      .map(([identifier, buttonTitle]) => ({ identifier, buttonTitle, options: { opensAppToForeground: true } })))?.catch(e => console.warn(e))
  }, [])
  useEffect(() => {
    const taskId = last?.notification.request.content.data?.taskId as string | undefined
    if (!ready || !last || !taskId) return
    const id = last.notification.request.identifier + ':' + last.actionIdentifier + ':' + last.notification.date
    if (read('handled', '') === id) return
    write('handled', id)
    run(last.actionIdentifier, taskId)
  }, [last, ready])
}

export function useReminders(data: Data, ready: boolean) {
  // on by default: ask on every start until the phone has an answer
  useEffect(() => {
    permission().then(p => { if (p === 'default') return requestPermission() }).catch(e => console.warn('Notification permission', e))
  }, [])
  useEffect(() => {
    if (!ready) return
    const check = () => { inOrder(() => sync(data)) }
    recheck = check
    check()
    const timer = setInterval(check, 15000)
    const app = AppState.addEventListener('change', s => { if (s === 'active') check() })
    return () => { recheck = () => {}; clearInterval(timer); app.remove() }
  }, [data, ready])
}

export const clearReminders = () => inOrder(async () => {
  signature = ''
  write('scheduled', {})
  write('snoozes', {})
  await Notifications.cancelAllScheduledNotificationsAsync()
})
