import { KeyboardSpace, useKeyboard } from '../keyboard'
import { useRef, useState } from 'react'
import { Modal, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Store } from '../data'
import { friendlyDate, hhmm, iso, isRegular, isSkipped, nextOn, onToday, percentOf, shift, Task, toDate } from '../lib'
import { DragArea, Drop, Handle } from '../drag'
import { allTags, cap, Notes, Schedule, TagInput, Wrap } from './Fields'
import { Line, Pad } from './Composer'
import { requestPermission } from '../reminders'
import { useTheme } from '../theme'
import { AppBar, Chip, ChipRow, Group, IconBtn, Toggle } from '../kit'
import { Btn, Check, DateField, Input, RangeBar, TimeField, Txt } from '../ui'

export function Detail({ task, store, close, onDelete }: { task: Task; store: Store; close: () => void; onDelete: () => void }) {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const [title, setTitle] = useState(task.title)
  const [sub, setSub] = useState('')
  const toEnd = useRef<(y?: number) => void>(() => {})
  const set = (p: Partial<Task>) => store.edit('tasks', task.id, p)
  const saveTitle = () => { if (title.trim() && title !== task.title) set({ title: title.trim() }) }
  const inDay = task.my_day_date === iso()
  const home = store.data.lists.find(l => l.is_my_day)?.id === task.list_id
  const rDate = task.reminder_at ? iso(new Date(task.reminder_at)) : ''
  const rTime = task.reminder_at ? hhmm(new Date(task.reminder_at)) : ''
  const remind = (d: string, t: string) => {
    if (d) requestPermission().catch(() => {})
    set({ reminder_at: d ? toDate(d, t || '09:00').toISOString() : null })
  }
  const addSub = () => { if (sub.trim()) { store.add('subtasks', { task_id: task.id, title: sub.trim(), is_completed: false }); setSub(''); show('subs')() } }
  const done = () => { saveTitle(); close() }
  const subs = store.data.subtasks.filter(s => s.task_id === task.id).sort((a, b) => a.position - b.position)
  const progress = subs.length ? Math.round(subs.filter(s => s.is_completed).length * 100 / subs.length) : percentOf(task)
  const plan = (p: Partial<Task>) => set({ ...p, ...(p.repeat_days && { due_date: nextOn(task.repeat_rule!, p.repeat_days, iso()) }) })
  const repeat = (value: string) => {
    const rule = (value || null) as Task['repeat_rule'], now = new Date()
    const days = rule === 'weekly' ? [now.getDay()] : rule === 'monthly' ? [now.getDate()] : null
    set({ repeat_rule: rule, ...((days || 'repeat_days' in task) && { repeat_days: days, remind_days: null }), ...(!rule && 'remind_time' in task && { remind_time: null }), ...(rule && { due_date: iso(), reminder_at: null }) })
  }
  const reorder = (from: string, _d: any, to: string) => {
    const i = subs.findIndex(s => 'sub:' + s.id === from), j = subs.findIndex(s => 'sub:' + s.id === to)
    if (i < 0 || j < 0) return
    const next = [...subs]
    next.splice(j, 0, ...next.splice(i, 1))
    next.forEach((s, n) => { if (s.position !== n) store.edit('subtasks', s.id, { position: n }) })
  }
  const setProgress = (v: number) => {
  if (v === 100) { if (!task.is_completed) store.toggle(task); return }
  set({ progress_done: v || null, progress_total: v ? 100 : null, ...(task.is_completed && { is_completed: false, completed_at: null }) })
  }
  // bring the box being typed in above the keyboard
  const places = useRef<Record<string, number>>({})
  const show = (key: string) => () => { setTimeout(() => toEnd.current(Math.max(0, (places.current[key] ?? 0) - 8)), 250) }
  const place = (key: string) => (e: { nativeEvent: { layout: { y: number } } }) => { places.current[key] = e.nativeEvent.layout.y }
  const typing = useKeyboard() > 0
  const today = iso(), regular = isRegular(task), rule = task.repeat_rule
  const groups = store.data.task_groups.filter(g => g.list_id === task.list_id)
  const setRule = (r: string) => { if (r !== (rule ?? '')) repeat(r) }
  const work = (on: boolean) => {
    if (on) store.data.tasks.filter(t => t.is_current && t.id !== task.id).forEach(t => store.edit('tasks', t.id, { is_current: false }))
    set({ is_current: on, ...(on && { my_day_date: today }) })
  }
  const skipped = isSkipped(task)
  const canSkip = 'skip_dates' in task && regular && !task.is_completed && onToday(task, today)
  return (
    <Modal statusBarTranslucent navigationBarTranslucent animationType="slide" onRequestClose={done}>
      <KeyboardSpace style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
        <AppBar title={regular ? 'Edit regular task' : 'Edit task'} back={done}>
          <IconBtn icon="star" label="Important" color={task.is_important ? c.now : c.mut} onPress={() => set({ is_important: !task.is_important })} />
          <Btn small kind="primary" title="Done" onPress={done} />
        </AppBar>
        <DragArea onDrop={reorder} toEnd={toEnd}>
          <Input multiline value={title} onChangeText={setTitle} onBlur={saveTitle} style={{ fontSize: 20, minHeight: 64, backgroundColor: c.card, borderColor: c.card, borderRadius: 18, textAlignVertical: 'top' }} />
          <Txt mut size={13}>{task.is_completed ? 'Completed. ' : skipped ? 'Skipped today. ' : !regular && task.due_date ? `Due ${friendlyDate(task.due_date)}. ` : ''}Changes are saved automatically.</Txt>

          <Group title="Schedule">
            <Pad>
              <Wrap>
                <Txt mut>Repeat</Txt>
                {(['daily', 'weekly', 'monthly'] as const).map(r => <Chip key={r} small title={cap(r)} on={rule === r} onPress={() => setRule(r)} />)}
                {!!rule && <Chip small title="Clear" onPress={() => setRule('')} />}
              </Wrap>
              {regular ? <Schedule plan={task} set={plan} /> : <>
                <Wrap>{([['Today', today], ['Tomorrow', shift(1)], ['Next week', shift(7)]] as const).map(([name, d]) => <Chip key={name} small title={name} on={task.due_date === d} onPress={() => set(task.due_date === d ? { due_date: null, due_time: null } : { due_date: d })} />)}</Wrap>
                <Line label="Due date"><DateField label="Due date" value={task.due_date ?? ''} onChange={v => set({ due_date: v || null, ...(!v && { due_time: null }) })} /></Line>
                <Line label="Time"><TimeField label="Due time" value={task.due_time?.slice(0, 5) ?? ''} onChange={v => set({ due_time: v || null, due_date: task.due_date ?? today })} /></Line>
                <Line label="Reminder date"><DateField label="Reminder date" value={rDate} onChange={v => remind(v, rTime)} /></Line>
                <Line label="Reminder time"><TimeField label="Reminder time" value={rTime} onChange={v => remind(v ? rDate || task.due_date || today : '', v)} /></Line>
              </>}
            </Pad>
          </Group>

          <Group title="List">
            <Pad>
              <ChipRow>{store.data.lists.map(l => <Chip key={l.id} title={l.name} on={l.id === task.list_id} onPress={() => { if (l.id !== task.list_id) set({ list_id: l.id, group_id: null }) }} />)}</ChipRow>
              {groups.length > 0 && <ChipRow>{[{ id: '', name: 'No group' }, ...groups].map(g => <Chip key={g.id} small title={g.name} on={g.id === (task.group_id ?? '')} onPress={() => set({ group_id: g.id || null })} />)}</ChipRow>}
            </Pad>
          </Group>

          <Group title="Options">
            <Toggle title="Important" value={task.is_important} onChange={v => set({ is_important: v })} />
            {!home && !regular && <Toggle title="Add to My Day" value={inDay} onChange={v => set(v ? { my_day_date: today } : { my_day_date: null, is_current: false })} />}
            {!task.is_completed && <Toggle title="Work on this now" value={task.is_current} onChange={work} />}
          </Group>

          {store.upgraded && <View onLayout={place('tags')}><Group title="Priority and tags">
            <Pad>
              <ChipRow>{([null, 'high', 'medium', 'low'] as const).map(p => <Chip key={p ?? 'none'} title={p ? cap(p) : 'None'} on={(task.priority ?? null) === p} onPress={() => set({ priority: p })} />)}</ChipRow>
              <TagInput value={task.tags ?? []} onFocus={show('tags')} onChange={tags => set({ tags: tags.length ? tags : null })} known={allTags(store.data.tasks)} />
            </Pad>
          </Group></View>}

          <View onLayout={place('subs')}><Group title="Subtasks">
            <Pad>
              {subs.map(s => (
                <Drop key={s.id} id={'sub:' + s.id} data={{}}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Handle id={'sub:' + s.id} data={{}} label={s.title} />
                    <Check on={s.is_completed} label={s.title} onPress={() => store.edit('subtasks', s.id, { is_completed: !s.is_completed })} />
                    <Txt mut={s.is_completed} style={[{ flex: 1 }, s.is_completed && { textDecorationLine: 'line-through' }]}>{s.title}</Txt>
                    <IconBtn icon="trash" label={`Remove subtask ${s.title}`} color={c.mut} onPress={() => store.remove('subtasks', s.id)} />
                  </View>
                </Drop>
              ))}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Input style={{ flex: 1 }} value={sub} placeholder="Add a subtask" onFocus={show('subs')} onChangeText={setSub} onSubmitEditing={addSub} submitBehavior="submit" />
                <Btn icon="plus" title="Add" onPress={addSub} />
              </View>
              {!task.is_completed && (subs.length ? <Txt mut size={13}>Progress {progress}%, counted from subtasks.</Txt> : <RangeBar key={progress} label="Progress" value={progress} onCommit={setProgress} />)}
            </Pad>
          </Group></View>

          {store.upgraded && <View onLayout={place('notes')}><Group title="Notes">
            <Pad><Notes value={task.notes ?? ''} onFocus={show('notes')} save={notes => set({ notes: notes.trim() ? notes : null })} /></Pad>
          </Group></View>}
        </DragArea>
        {!typing && (
          <View style={{ flexDirection: 'row', gap: 10, padding: 14, paddingBottom: insets.bottom + 14 }}>
            <Btn kind="danger" icon="trash" title="Delete" onPress={onDelete} />
            {canSkip && <Btn title={skipped ? 'Undo skip' : 'Skip today'} onPress={() => set({ is_current: false, skip_dates: skipped ? task.skip_dates!.filter(d => d !== today) : [...(task.skip_dates ?? []), today] })} />}
            <Btn kind="primary" title={task.is_completed ? 'Reopen task' : 'Mark complete'} style={{ flex: 1 }} onPress={() => { saveTitle(); store.toggle({ ...task, title: title.trim() || task.title }); close() }} />
          </View>
        )}
      </KeyboardSpace>
    </Modal>
  )
}
