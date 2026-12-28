import { View } from 'react-native'
import { Store } from '../data'
import { Data, formatDate, formatTime, hhmm, iso, percentOf, scheduleLabel, shift } from '../lib'
import { useTheme } from '../theme'
import { ask, Btn, Txt } from '../ui'

export function Report({ data, color }: { data: Data; color: string }) {
  const days = [-6, -5, -4, -3, -2, -1, 0].map(shift)
  const done = data.tasks.filter(t => t.completed_at && days.includes(iso(new Date(t.completed_at))))
  const count = (day: string) => done.filter(t => iso(new Date(t.completed_at!)) === day).length
  const max = Math.max(1, ...days.map(count))
  return (
    <View style={{ gap: 10 }}>
      <Txt>{done.length} tasks completed in the last 7 days.</Txt>
      {days.map(d => (
        <View key={d} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Txt mut size={13} style={{ width: 92 }}>{formatDate(d)}</Txt>
          <View style={{ flex: 1 }}><View style={{ height: 16, borderRadius: 4, width: `${count(d) / max * 100}%`, backgroundColor: color }} /></View>
          <Txt style={{ minWidth: 24 }}>{count(d)}</Txt>
        </View>
      ))}
      <Txt w={700} style={{ marginTop: 14 }}>By list</Txt>
      {data.lists.map(l => [l, done.filter(t => t.list_id === l.id).length] as const).filter(x => x[1]).map(([l, n]) => <Txt key={l.id}>{l.name}: {n}</Txt>)}
    </View>
  )
}

export function Trash({ store }: { store: Store }) {
  const { c } = useTheme()
  const { lists, task_groups, tasks } = store.all
  const live = new Set(store.data.lists.map(l => l.id))
  const items = [
    ...lists.filter(x => x.deleted_at).map(x => ({ t: 'lists' as const, kind: 'List', name: x.name, x })),
    ...task_groups.filter(x => x.deleted_at && live.has(x.list_id)).map(x => ({ t: 'task_groups' as const, kind: 'Group', name: x.name, x })),
    ...tasks.filter(x => x.deleted_at && live.has(x.list_id)).map(x => ({ t: 'tasks' as const, kind: 'Task', name: x.title, x })),
  ].sort((a, b) => b.x.deleted_at!.localeCompare(a.x.deleted_at!))
  const destroy = (t: 'lists' | 'task_groups' | 'tasks', id: string, kind: string) =>
    ask(`Permanently delete this ${kind.toLowerCase()}?${t === 'lists' ? ' Its tasks and groups are deleted too.' : ''} This cannot be undone.`, '', true).then(v => { if (v) store.purge(t, [id]) })
  const empty = () => ask('Permanently delete everything in Trash? This cannot be undone.', '', true).then(v => {
    if (v) for (const t of ['tasks', 'task_groups', 'lists'] as const) store.purge(t, (store.all[t] as { id: string; deleted_at?: string | null }[]).filter(x => x.deleted_at).map(x => x.id))
  })
  const info = (t: string, x: any) => {
    const list = lists.find(l => l.id === x.list_id)?.name
    if (t !== 'tasks') return [t === 'task_groups' && list, `${tasks.filter(k => (t === 'lists' ? k.list_id : k.group_id) === x.id).length} task(s)`]
    const reminder = x.reminder_at ? new Date(x.reminder_at) : null
    return [list, task_groups.find(g => g.id === x.group_id)?.name && `Group: ${task_groups.find(g => g.id === x.group_id)!.name}`, x.is_completed ? 'Completed' : 'Not completed', x.is_important && 'Important',
      x.priority && `Priority: ${x.priority}`, ...(x.tags ?? []).map((g: string) => '#' + g), percentOf(x) > 0 && !x.is_completed && `Progress: ${percentOf(x)}%`,
      x.repeat_rule && `Repeats ${x.repeat_rule} ${scheduleLabel(x)}`, !x.repeat_rule && x.due_date && `Due: ${formatDate(x.due_date)}`, x.due_time && `Time: ${formatTime(x.due_time)}`,
      reminder && `Reminder: ${formatDate(iso(reminder))}, ${formatTime(hhmm(reminder))}`, x.remind_time && `Reminder time: ${formatTime(x.remind_time)}`, x.notes,
      ...store.all.subtasks.filter(s => s.task_id === x.id).map(s => `• ${s.title}${s.is_completed ? ' ✓' : ''}`)]
  }
  return (
    <View style={{ gap: 10 }}>
      <Txt mut>Items are removed for good after 7 days. Restore a list to get back what was in it.</Txt>
      {items.length > 0 && <Btn kind="danger" title="Empty Trash" onPress={empty} />}
      {!items.length && <Txt>Trash is empty.</Txt>}
      {items.map(({ t, kind, name, x }) => (
        <View key={x.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: c.side, borderWidth: 1, borderColor: c.line, borderRadius: 14, padding: 12 }}>
          <View style={{ flex: 1 }}>
            <Txt>{name}</Txt>
            {info(t, x).filter(Boolean).map((line, i) => <Txt key={i} size={13}>{line as string}</Txt>)}
            <Txt mut size={12}>{kind}, deleted {formatDate(iso(new Date(x.deleted_at!)))}</Txt>
          </View>
          <View style={{ gap: 6 }}>
            <Btn small kind="primary" title="Restore" onPress={() => store.edit(t, x.id, { deleted_at: null })} />
            <Btn small kind="danger" title="Delete" onPress={() => destroy(t, x.id, kind)} />
          </View>
        </View>
      ))}
    </View>
  )
}
