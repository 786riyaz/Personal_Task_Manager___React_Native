import { useRef, useState } from 'react'
import { Animated, PanResponder, View } from 'react-native'
import { Store } from '../data'
import { Drop, Handle } from '../drag'
import { Chip, Touch } from '../kit'
import { formatTime, friendlyDate, hhmm, iso, isRegular, isSkipped, onToday, percentOf, scheduleLabel, shift, Task } from '../lib'
import { hue, useTheme } from '../theme'
import { Check, Icon, Txt } from '../ui'
import { cap, Wrap } from './Fields'
import { repColor } from './Regular'

type Props = { task: Task; store: Store; open: () => void; showList: boolean; menu: () => void; remove: () => void; reorder: boolean }
export function TaskRow({ task, store, open, showList, menu, remove, reorder }: Props) {
  const { c } = useTheme()
  const [expanded, setExpanded] = useState(false)
  const today = iso()
  const time = task.due_time?.slice(0, 5)
  const regular = isRegular(task), skipped = isSkipped(task)
  const late = regular ? !skipped && !task.is_completed && !!time && onToday(task, today) && time < hhmm()
    : !!task.due_date && !task.is_completed && (task.due_date < today || (task.due_date === today && !!time && time < hhmm()))
  const due = regular ? time && formatTime(time) : task.due_date && `${friendlyDate(task.due_date)}${time ? ', ' + formatTime(time) : ''}`
  const subs = store.data.subtasks.filter(s => s.task_id === task.id).sort((a, b) => a.position - b.position)
  const subsDone = subs.filter(s => s.is_completed).length
  const pct = task.is_completed ? 0 : subs.length ? Math.round(subsDone * 100 / subs.length) : percentOf(task)
  const showPie = !task.is_completed && (subs.length > 0 || pct > 0)
  const list = showList ? store.data.lists.find(l => l.id === task.list_id) : undefined
  const rep = repColor(task.repeat_rule)

  // swipe right completes, swipe left deletes (with Undo)
  const x = useRef(new Animated.Value(0)).current
  const [side, setSide] = useState(0)
  const act = useRef({ done: () => {}, remove, reorder })
  act.current = { done: () => store.toggle(task), remove, reorder }
  const back = () => Animated.spring(x, { toValue: 0, useNativeDriver: false }).start(() => setSide(0))
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_e, g) => !act.current.reorder && Math.abs(g.dx) > 16 && Math.abs(g.dx) > 2 * Math.abs(g.dy),
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_e, g) => { setSide(Math.sign(g.dx)); x.setValue(g.dx) },
    onPanResponderRelease: (_e, g) => { back(); if (g.dx > 96) act.current.done(); else if (g.dx < -96) act.current.remove() },
    onPanResponderTerminate: back,
  })).current

  const meta = (text: string, icon?: string, color: string = c.mut) => (
    <View key={text} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {icon && <Icon name={icon} size={13} color={color} />}
      <Txt size={12} w={500} style={{ color }}>{text}</Txt>
    </View>
  )
  const details = [
    list && <View key="list" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: hue(list.id) }} /><Txt mut size={12}>{list.name}</Txt></View>,
    due && meta(late ? 'Overdue: ' + due : due, 'clock', late ? c.bad : c.mut),
    rep && meta(cap(task.repeat_rule!) + (task.repeat_rule !== 'daily' ? ' · ' + scheduleLabel(task) : ''), 'daily', rep),
    skipped && meta('Skipped today', 'skip'),
    task.is_completed && meta(regular ? 'Done today' : 'Done', 'check', c.brand),
    showPie && meta(`${pct}%`),
    task.priority && meta(cap(task.priority), 'flag', task.priority === 'high' ? c.bad : task.priority === 'medium' ? c.now : c.mut),
    ...(task.tags ?? []).map(t => meta('#' + t, undefined, c.brand)),
    task.notes && meta('Notes', 'edit'),
  ].filter(Boolean)

  return (
    <Drop id={task.id} data={{ task }}>
      <View style={{ borderRadius: 16, overflow: 'hidden', backgroundColor: side > 0 ? c.brand : side < 0 ? c.bad : c.card }}>
        {side !== 0 && <View style={{ position: 'absolute', top: 0, bottom: 0, left: 20, right: 20, flexDirection: 'row', alignItems: 'center', justifyContent: side > 0 ? 'flex-start' : 'flex-end' }}><Icon name={side > 0 ? 'check' : 'trash'} color={c.on} size={26} /></View>}
        <Animated.View {...pan.panHandlers} style={{ flexDirection: 'row', alignItems: 'flex-start', backgroundColor: c.card, borderLeftWidth: 3, borderColor: task.is_current ? c.now : rep ?? 'transparent', paddingVertical: 6, paddingLeft: 6, paddingRight: 2, transform: [{ translateX: x }] }}>
          {reorder && <Handle id={task.id} data={{ task }} label={task.title} />}
          <Check on={task.is_completed} onPress={() => store.toggle(task)} label={showPie ? `Complete (${pct}%)` : 'Complete'} fraction={showPie ? pct / 100 : 0} />
          <View style={{ flex: 1, paddingLeft: 6 }}>
            <Touch onPress={open} onLongPress={menu} delayLongPress={300} style={{ minHeight: 44, justifyContent: 'center', paddingVertical: 2, gap: 4 }}>
              <Txt size={16} w={500} mut={task.is_completed}>{task.title}</Txt>
              {task.is_current && <Txt size={12} w={700} style={{ color: c.now }}>Working on now</Txt>}
              {details.length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 2 }}>{details}</View>}
            </Touch>
            {late && !regular && <View style={{ paddingVertical: 4 }}><Wrap>{([['Today', 0], ['Tomorrow', 1], ['Next week', 7]] as const).filter(([, n]) => n > 0 || task.due_date! < today).map(([label, n]) => <Chip key={label} small title={label} onPress={() => store.edit('tasks', task.id, { due_date: shift(n) })} />)}</Wrap></View>}
            {subs.length > 0 && <Txt mut w={700} size={12} style={{ paddingVertical: 6 }} onPress={() => setExpanded(!expanded)}>{expanded ? '▾' : '▸'} {subsDone}/{subs.length} subtasks</Txt>}
            {expanded && subs.map(s => (
              <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Check on={s.is_completed} label={s.title} onPress={() => store.edit('subtasks', s.id, { is_completed: !s.is_completed })} />
                <Txt mut={s.is_completed} style={[{ flex: 1 }, s.is_completed && { textDecorationLine: 'line-through' }]}>{s.title}</Txt>
              </View>
            ))}
          </View>
          <Touch accessibilityLabel="Important" accessibilityState={{ selected: task.is_important }} onPress={() => store.edit('tasks', task.id, { is_important: !task.is_important })} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="star" size={22} color={task.is_important ? c.now : c.line} fill={task.is_important ? c.now : 'none'} />
          </Touch>
        </Animated.View>
      </View>
    </Drop>
  )
}
