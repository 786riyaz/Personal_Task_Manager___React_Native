import { KeyboardSpace, useKeyboard } from '../keyboard'
// One "New task" screen, used on every page, with every task setting
import { useRef, useState } from 'react'
import { Alert, Keyboard, Modal, ScrollView, ScrollViewInstance, TextInputInstance, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Store } from '../data'
import { AppBar, Chip, ChipRow, Group, IconBtn, Toggle } from '../kit'
import { hhmm, iso, nextOn, Priority, shift, Task, toDate } from '../lib'
import { quickAdd } from '../quickadd'
import { requestPermission } from '../reminders'
import { useTheme } from '../theme'
import { Btn, DateField, Input, RangeBar, TimeField, Txt } from '../ui'
import { allTags, cap, Plan, Schedule, TagInput, Wrap } from './Fields'

type Props = { store: Store; view: string; listId?: string; homeId?: string; day?: string; today: string; close: () => void; added: (extra: Partial<Task>, repeats: boolean) => void }

export const Pad = ({ children }: { children: React.ReactNode }) => <View style={{ padding: 14, gap: 12 }}>{children}</View>
export function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><Txt w={500}>{label}</Txt>{children}</View>
}

export function Composer({ store, view, listId, homeId, day, today, close, added }: Props) {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const { lists, task_groups, tasks } = store.data
  const [title, setTitle] = useState(''), [notes, setNotes] = useState('')
  const [target, setTarget] = useState(listId ?? homeId ?? ''), [group, setGroup] = useState('')
  // each page fills in what makes sense there; everything can still be changed
  // date and time start as "now"; the reminder follows them until it is changed by hand
  const [now] = useState(() => hhmm())
  const [date, setDate] = useState(day ?? today), [time, setTime] = useState(now)
  const [own, setOwn] = useState<{ date: string; time: string } | null>(null)
  const rDate = own ? own.date : date && time ? date : '', rTime = own ? own.time : date ? time : ''
  const [plan, setPlan] = useState<Plan>({ repeat_rule: null, repeat_days: null, due_time: now, remind_days: null, remind_time: now })
  const ownRemind = useRef(false)
  const change = (p: Partial<Plan>) => {
    if ('remind_time' in p || 'remind_days' in p) ownRemind.current = true
    setPlan(v => ({ ...v, ...p, ...('due_time' in p && !ownRemind.current && { remind_time: p.due_time }) }))
  }
  // bring the box being typed in above the keyboard
  const scroller = useRef<ScrollViewInstance>(null), places = useRef<Record<string, number>>({})
  const subBox = useRef<TextInputInstance>(null)
  const show = (key: string) => () => { setTimeout(() => scroller.current?.scrollTo({ y: Math.max(0, (places.current[key] ?? 0) - 8), animated: true }), 250) }
  const place = (key: string) => (e: { nativeEvent: { layout: { y: number } } }) => { places.current[key] = e.nativeEvent.layout.y }
  const typing = useKeyboard() > 0
  const [priority, setPriority] = useState<Priority | null>(null), [tagList, setTags] = useState<string[]>([])
  const [important, setImportant] = useState(view === 'important'), [myDay, setMyDay] = useState(view === 'myday'), [working, setWorking] = useState(false)
  const [progress, setProgress] = useState(0)
  const [subs, setSubs] = useState<string[]>([]), [sub, setSub] = useState('')

  const tags = allTags(tasks)
  const groups = task_groups.filter(g => g.list_id === target)
  const rule = plan.repeat_rule

  const repeat = (r: Plan['repeat_rule']) => {
    const from = date ? toDate(date) : new Date()
    setPlan({ ...plan, repeat_rule: r, repeat_days: r === 'weekly' ? [from.getDay()] : r === 'monthly' ? [from.getDate()] : null, remind_days: null })
  }
  const addSub = () => { if (sub.trim()) { setSubs([...subs, sub.trim()]); setSub(''); show('subs')() } subBox.current?.focus() }

  const save = () => {
    if (!title.trim()) return Alert.alert('Personal Task Manager', 'Type a task name first.')
    const list_id = lists.some(l => l.id === target) ? target : homeId
    if (!list_id) return Alert.alert('Personal Task Manager', 'Create a list first.')
    const q = quickAdd(title.trim(), !rule, store.upgraded)
    const known = (x: string) => tags.find(k => k.toLowerCase() === x) ?? x
    const p = q.priority ?? priority, all = [...new Set([...tagList, ...q.tags.map(known)])]
    const extra: Partial<Task> = { ...(p && { priority: p }), ...(all.length && { tags: all }) }
    const row: Partial<Task> = { ...extra, title: q.title, list_id, group_id: groups.some(g => g.id === group) ? group : null,
      is_important: important, my_day_date: myDay || working ? today : null, ...(working && { is_current: true }),
      ...(store.upgraded && notes.trim() && { notes: notes.trim() }), ...(progress > 0 && !subs.length && !sub.trim() && { progress_done: progress, progress_total: 100 }) }
    if (rule) {
      const planned = Object.fromEntries(Object.entries(plan).filter(([, v]) => v !== null)) as Partial<Task>
      Object.assign(row, planned, q.time && { due_time: q.time, ...(!ownRemind.current && { remind_time: q.time }) }, { due_date: nextOn(rule, plan.repeat_days ?? [], date || today) })
    } else {
      const due = q.date || date, at = q.time || (due ? time : '')
      // a time or date typed in the title also moves the automatic reminder
      const day_ = own ? own.date : at ? due || today : '', clock = own ? own.time : at
      Object.assign(row, { due_date: due || (at ? today : null), due_time: at || null, // (the automatic one is kept only if it is still ahead, so saving does not ring at once)
        reminder_at: day_ && (own || toDate(day_, clock).getTime() > Date.now()) ? toDate(day_, clock || '09:00').toISOString() : null })
    }
    if (row.reminder_at || row.remind_time) requestPermission().catch(() => {})
    if (working) tasks.filter(t => t.is_current).forEach(t => store.edit('tasks', t.id, { is_current: false }))
    const id = store.newTask(row)
    const all_subs = sub.trim() ? [...subs, sub.trim()] : subs
    all_subs.forEach((t, i) => store.add('subtasks', { task_id: id, title: t, is_completed: false, position: Date.now() + i }))
    added(extra, !!rule)
    close()
  }

  const dayChip = (name: string, d: string) => <Chip small title={name} on={date === d} onPress={() => { Keyboard.dismiss(); setDate(date === d ? '' : d); if (date !== d && !time) setTime(now) }} />

  return (
    <Modal statusBarTranslucent navigationBarTranslucent animationType="slide" onRequestClose={close}>
      <KeyboardSpace style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
        <AppBar title={rule ? 'New regular task' : 'New task'} back={close}>
          <Btn small kind="primary" title="Save" onPress={save} />
        </AppBar>
        <ScrollView ref={scroller} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 14, gap: 18, paddingBottom: 24 }}>
          <Input autoFocus onFocus={show('title')} multiline placeholder="What do you want to do?" value={title} onChangeText={setTitle} style={{ fontSize: 20, minHeight: 64, backgroundColor: c.card, borderColor: c.card, borderRadius: 18, textAlignVertical: 'top' }} />

          <Group title="Schedule">
            <Pad>
              <Wrap>
                <Txt mut>Repeat</Txt>
                {(['daily', 'weekly', 'monthly'] as const).map(r => <Chip key={r} small title={cap(r)} on={rule === r} onPress={() => { Keyboard.dismiss(); repeat(r) }} />)}
                {rule && <Chip small title="Clear" onPress={() => repeat(null)} />}
              </Wrap>
              {rule ? <Schedule plan={plan} set={change} /> : <>
                <Wrap>{dayChip('Today', today)}{dayChip('Tomorrow', shift(1))}{dayChip('Next week', shift(7))}</Wrap>
                <Line label="Due date"><DateField label="Due date" value={date} onChange={v => { setDate(v); if (!v) setTime(''); else if (!time) setTime(now) }} /></Line>
                <Line label="Time"><TimeField label="Due time" value={time} onChange={setTime} /></Line>
                <Line label="Reminder date"><DateField label="Reminder date" value={rDate} onChange={v => setOwn({ date: v, time: v ? rTime || now : '' })} /></Line>
                <Line label="Reminder time"><TimeField label="Reminder time" value={rTime} onChange={v => setOwn({ date: v ? rDate || date || today : '', time: v })} /></Line>
              </>}
            </Pad>
          </Group>

          <Group title="List">
            <Pad>
              <ChipRow>{lists.map(l => <Chip key={l.id} title={l.name} on={l.id === target} onPress={() => { setTarget(l.id); setGroup('') }} />)}</ChipRow>
              {groups.length > 0 && <ChipRow>{[{ id: '', name: 'No group' }, ...groups].map(g => <Chip key={g.id} small title={g.name} on={g.id === group} onPress={() => setGroup(g.id)} />)}</ChipRow>}
            </Pad>
          </Group>

          <Group title="Options">
            <Toggle title="Important" value={important} onChange={setImportant} />
            <Toggle title="Add to My Day" value={myDay || working} onChange={v => { setMyDay(v); if (!v) setWorking(false) }} />
            <Toggle title="Work on this now" value={working} onChange={setWorking} />
          </Group>

          {store.upgraded && <View onLayout={place('tags')}><Group title="Priority and tags">
            <Pad>
              <ChipRow>{([null, 'high', 'medium', 'low'] as const).map(p => <Chip key={p ?? 'none'} title={p ? cap(p) : 'None'} on={priority === p} onPress={() => setPriority(p)} />)}</ChipRow>
              <TagInput value={tagList} onChange={setTags} known={tags} onFocus={show('tags')} />
            </Pad>
          </Group></View>}

          <View onLayout={place('subs')}><Group title="Subtasks">
            <Pad>
              {subs.map((t, i) => <View key={i} style={{ flexDirection: 'row', alignItems: 'center' }}><Txt style={{ flex: 1 }}>• {t}</Txt><IconBtn icon="trash" label={`Remove subtask ${t}`} color={c.mut} onPress={() => setSubs(subs.filter((_, n) => n !== i))} /></View>)}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Input ref={subBox} onFocus={show('subs')} style={{ flex: 1 }} value={sub} placeholder="Add a subtask" onChangeText={setSub} submitBehavior="submit" onSubmitEditing={addSub} />
                <Btn icon="plus" title="Add" onPress={addSub} />
              </View>
              {!subs.length && <RangeBar label="Progress" value={progress} onCommit={v => setProgress(Math.min(v, 90))} />}
            </Pad>
          </Group></View>

          {store.upgraded && <View onLayout={place('notes')}><Group title="Notes">
            <Pad><Input multiline onFocus={show('notes')} value={notes} onChangeText={setNotes} placeholder="Details and links" style={{ minHeight: 100, textAlignVertical: 'top' }} /></Pad>
          </Group></View>}
        </ScrollView>
        {!typing && <View style={{ padding: 14, paddingBottom: insets.bottom + 14 }}><Btn kind="primary" title="Add task" onPress={save} /></View>}
      </KeyboardSpace>
    </Modal>
  )
}
