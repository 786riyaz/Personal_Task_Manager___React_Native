// Streaks, focus timer, task actions and settings
import { useEffect, useState } from 'react'
import { Linking, Platform, Pressable, View } from 'react-native'
import { autoBackup, backupFolder, chooseFolder, exportBackup, importBackup, stopBackup } from '../backup'
import { Store } from '../data'
import { history } from '../history'
import { formatDate, iso, isRegular, isSkipped, onToday, Task, weekday } from '../lib'
import { read, write } from '../kv'
import { notifyPrefs, saveNotifyPrefs } from '../prefs'
import { savePrefs, signOut } from '../push'
import { notify, permission, requestPermission } from '../reminders'
import { useTheme } from '../theme'
import { version } from '../update'
import { checkForUpdates } from '../UpdatePrompt'
import { ask, Btn, TimeField, Txt } from '../ui'
import { ActionSheet, Chip, ChipRow, Group, Item, Toggle } from '../kit'
import { cap, Wrap } from './Fields'

const SHOWN = { daily: 30, weekly: 12, monthly: 12 }
export const repColor = (rule?: string | null) => rule === 'daily' ? '#2f9be8' : rule === 'weekly' ? '#9b6cf0' : rule === 'monthly' ? '#ee7f35' : undefined

export function Streaks({ tasks, all, open }: { tasks: Task[]; all: Task[]; open: (id: string) => void }) {
  const { c } = useTheme()
  const regular = tasks.filter(isRegular).sort((a, b) => a.position - b.position)
  if (!regular.length) return <Txt mut>Add a daily, weekly or monthly task under Regular Task to start a streak.</Txt>
  return (
    <View style={{ gap: 10 }}>
      <Txt mut>Counted from the first time each task was completed. Filled squares are done, empty ones were missed.</Txt>
      {(['daily', 'weekly', 'monthly'] as const).map(rule => {
        const items = regular.filter(t => t.repeat_rule === rule)
        return items.length > 0 && (
          <View key={rule} style={{ gap: 8 }}>
            <Txt w={700}>{cap(rule)}</Txt>
            {items.map(t => {
              const h = history(t, all)
              const recent = h.counted.slice(-SHOWN[rule])
              const done = recent.filter(o => o.done).length
              const unit = (n: number) => rule === 'daily' ? `${n} ${n === 1 ? 'day' : 'days'}` : `${n} in a row`
              return (
                <Pressable key={t.id} onPress={() => open(t.id)} style={{ backgroundColor: c.side, borderWidth: 1, borderColor: c.line, borderRadius: 14, padding: 12, gap: 6 }}>
                  <Txt w={700}>{t.title}</Txt>
                  {!h.list.length ? <Txt mut size={13}>No completions yet.</Txt> : <>
                    <Txt mut size={13}>Current streak: {unit(h.current)}. Best: {unit(h.best)}.{recent.length > 0 && ` Done ${done} of the last ${recent.length} (${Math.round(done * 100 / recent.length)}%).`}</Txt>
                    <Wrap>{h.list.slice(-SHOWN[rule]).map(o => <View key={o.date} accessibilityLabel={`${weekday(o.date)} ${formatDate(o.date)}: ${o.done ? 'done' : 'not done'}`} style={{ width: 14, height: 14, borderRadius: 4, borderWidth: 1, borderColor: o.done ? repColor(rule) : c.line, backgroundColor: o.done ? repColor(rule) : 'transparent' }} />)}</Wrap>
                  </>}
                </Pressable>
              )
            })}
          </View>
        )
      })}
    </View>
  )
}

const MINUTE = 60000
const LENGTH = { focus: 25 * MINUTE, short: 5 * MINUTE, long: 15 * MINUTE }
type Timer = { id: string; phase: keyof typeof LENGTH; left: number; endsAt: number | null; rounds: number }
const fresh = (id: string): Timer => ({ id, phase: 'focus', left: LENGTH.focus, endsAt: null, rounds: 0 })

/** Pomodoro for the task marked "Work on this now" */
export function FocusTimer({ task, store, open }: { task?: Task; store: Store; open: (id: string) => void }) {
  const { c } = useTheme()
  const [saved, setSaved] = useState<Timer | null>(() => read('focus', null))
  const [now, setNow] = useState(Date.now())
  const timer = task ? (saved?.id === task.id ? saved : fresh(task.id)) : null
  const set = (t: Timer | null) => { write('focus', t); setSaved(t) }

  useEffect(() => {
    if (timer && saved && saved.id !== timer.id) set(timer)
    else if (!timer && saved && !store.loading) set(null)
  }, [timer?.id])
  useEffect(() => {
    if (!timer?.endsAt) return
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [timer?.endsAt])
  useEffect(() => {
    if (!task || !timer?.endsAt || Date.now() < timer.endsAt) return
    const rounds = timer.phase === 'focus' ? timer.rounds + 1 : timer.rounds
    const phase = timer.phase !== 'focus' ? 'focus' : rounds % 4 ? 'short' : 'long'
    const start = phase !== 'focus' && Date.now() - timer.endsAt < MINUTE
    set({ ...timer, phase, rounds, left: LENGTH[phase], endsAt: start ? Date.now() + LENGTH[phase] : null })
    notify(phase === 'focus' ? 'Break over' : 'Focus session done', phase === 'focus' ? `Back to: ${task.title}` : `Take a ${LENGTH[phase] / MINUTE} minute break.`).catch(e => console.warn(e))
  }, [now, timer?.endsAt])

  if (!task || !timer) return null
  const left = timer.endsAt ? Math.max(0, timer.endsAt - now) : timer.left
  const seconds = Math.ceil(left / 1000)
  const running = !!timer.endsAt
  return (
    <View style={{ marginHorizontal: 8, marginBottom: 6, backgroundColor: c.card, borderWidth: 1, borderColor: c.now, borderRadius: 14, padding: 10, gap: 4 }}>
      <Txt w={700} numberOfLines={1} onPress={() => open(task.id)}>{task.title}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Txt w={800} size={22} style={{ color: c.now }}>{`${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`}</Txt>
        <Txt mut size={12} style={{ flex: 1 }}>{timer.phase === 'focus' ? `Focus ${timer.rounds + 1}` : 'Break'}</Txt>
        <Btn small kind="primary" title={running ? 'Pause' : 'Start'} onPress={() => { setNow(Date.now()); set({ ...timer, left, endsAt: running ? null : Date.now() + left }) }} />
        <Btn small title={timer.phase === 'focus' ? 'Reset' : 'Skip break'} onPress={() => set(timer.phase === 'focus' ? fresh(task.id) : { ...timer, phase: 'focus', left: LENGTH.focus, endsAt: null })} />
        <Btn small title="×" onPress={() => store.edit('tasks', task.id, { is_current: false })} />
      </View>
    </View>
  )
}

/** Long-press (or ⋮) menu, like right-click on the desktop */
export function TaskMenu({ task, store, close, edit, remove }: { task: Task; store: Store; close: () => void; edit: () => void; remove: (t: Task) => void }) {
  const run = (fn: () => void) => () => { close(); fn() }
  const set = (p: Partial<Task>) => store.edit('tasks', task.id, p)
  const work = () => {
    store.data.tasks.filter(t => t.is_current && t.id !== task.id).forEach(t => store.edit('tasks', t.id, { is_current: false }))
    set({ is_current: !task.is_current, my_day_date: iso() })
  }
  const skip = () => set({ is_current: false, skip_dates: isSkipped(task) ? task.skip_dates!.filter(d => d !== iso()) : [...(task.skip_dates ?? []), iso()] })
  return (
    <ActionSheet title={task.title.split('\n')[0]} close={close} actions={[
      { title: 'Edit', icon: 'edit', onPress: edit },
      !task.is_completed && { title: task.is_current ? 'Stop working on this' : 'Work on this', icon: 'clock', onPress: work },
      'skip_dates' in task && !!task.repeat_rule && !task.is_completed && onToday(task, iso()) && { title: isSkipped(task) ? 'Undo skip' : 'Skip today', icon: 'skip', onPress: skip },
      { title: 'Delete', icon: 'trash', danger: true, onPress: () => remove(task) },
    ]}>
      <View style={{ gap: 10, paddingTop: 10 }}>
        <Txt mut size={13}>Move to</Txt>
        <ChipRow>{store.data.lists.map(l => <Chip key={l.id} title={l.name} on={l.id === task.list_id} onPress={() => { close(); if (l.id !== task.list_id) set({ list_id: l.id, group_id: null }) }} />)}</ChipRow>
        {store.upgraded && <>
          <Txt mut size={13}>Priority</Txt>
          <ChipRow>{([null, 'high', 'medium', 'low'] as const).map(p => <Chip key={p ?? 'none'} title={p ? cap(p) : 'None'} on={(task.priority ?? null) === p} onPress={() => { close(); set({ priority: p }) }} />)}</ChipRow>
        </>}
      </View>
    </ActionSheet>
  )
}

export function Settings({ store, uid, home }: { store: Store; uid: string; home: () => void }) {
  const { mode, toggle, c } = useTheme()
  const [state, setState] = useState('default')
  const [p, setP] = useState(notifyPrefs)
  const [folder, setFolder] = useState(backupFolder())
  const [error, setError] = useState('')
  useEffect(() => { permission().then(setState) }, [])
  const prefs = (change: Partial<typeof p>) => { const next = { ...p, ...change }; setP(next); saveNotifyPrefs(next); savePrefs() }
  const enable = async () => {
    const r = await requestPermission()
    setState(r)
    if (r === 'granted') notify('Notifications are on', 'You will be alerted for reminders and due times.').catch(e => setError(e.message))
  }
  const wipeAfter = async (question: string, run: () => void) => { if ((await ask(question))?.trim() === 'DELETE') { run(); home() } }
  const time = (label: string, key: 'at' | 'from' | 'to') => <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56, paddingHorizontal: 16 }}><Txt w={500} size={16}>{label}</Txt><TimeField label={label} value={p[key]} onChange={v => { if (v) prefs({ [key]: v }) }} /></View>
  return (
    <View style={{ gap: 18 }}>
      <Group title="Notifications">
        {state === 'denied' ? <Item icon="clock" title="Notifications are blocked" detail="Allow them in your system settings" onPress={() => Linking.openSettings()} />
          : <Item icon="clock" title={state === 'granted' ? 'Send test notification' : 'Enable notifications'} onPress={enable} />}
        <Toggle title="Daily summary notification" value={p.summary} onChange={v => prefs({ summary: v })} />
        {p.summary && time('Send at', 'at')}
        <Toggle title="Quiet hours" value={p.quiet} onChange={v => prefs({ quiet: v })} />
        {p.quiet && <>{time('From', 'from')}{time('Until', 'to')}</>}
      </Group>
      <Group title="Appearance"><Toggle title="Dark mode" value={mode === 'dark'} onChange={toggle} /></Group>
      <Group title="Backup">
        {Platform.OS === 'android' && <Item icon="daily" title={folder ? 'Change backup folder' : 'Choose backup folder'} detail={folder ? 'Daily automatic backup is on (while you use the app)' : 'Daily automatic backup is off'} onPress={() => chooseFolder().then(f => { setFolder(f); autoBackup(store.data).then(setError) })} />}
        {Platform.OS === 'android' && !!folder && <Item icon="skip" title="Turn off automatic backup" onPress={() => { stopBackup(); setFolder('') }} />}
        <Item icon="send" title="Export backup" onPress={() => exportBackup(store)} />
        <Item icon="plus" title="Import backup" onPress={() => importBackup(store, uid)} last />
      </Group>
      {!!error && <Txt style={{ color: c.bad }}>{error}</Txt>}
      <Group title="Cleanup">
        <Item danger icon="trash" title="Delete completed" onPress={async () => { if (await ask('Delete completed tasks from all lists?', '', true)) store.wipeDone() }} />
        <Item danger icon="trash" title="Delete all tasks" onPress={() => wipeAfter('Type DELETE to remove every task in all lists', store.wipe)} />
        <Item danger icon="trash" title="Delete all data" onPress={() => wipeAfter('Type DELETE to remove all tasks, groups and lists', store.wipeData)} last />
      </Group>
      <Group title="About"><Item icon="daily" title="Check for updates" detail={`Version ${version}`} onPress={checkForUpdates} last /></Group>
      <Group title="Account"><Item icon="back" title="Log out" onPress={() => { signOut() }} last /></Group>
    </View>
  )
}
