import { KeyboardSpace } from '../keyboard'
import { useEffect, useState } from 'react'
import { ActivityIndicator, BackHandler, Pressable, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useData } from '../data'
import { DragArea, Drop, Handle } from '../drag'
import { formatDate, isRegular, isSkipped, iso, onToday, shift, Task, weekday } from '../lib'
import { useAutoBackup } from '../backup'
import { read, write } from '../kv'
import { allTags, cap, Filter, FilterBar, matches, noFilter } from './Fields'
import { FocusTimer, Settings, Streaks, TaskMenu } from './Regular'
import { Logo } from '../Logo'
import { snooze, useNotificationActions, useReminders } from '../reminders'
import { hue, useTheme } from '../theme'
import { ask, Bar, Btn, Icon, Input, Sheet, Txt } from '../ui'
import { ActionSheet, AppBar, Chip, ChipRow, Fab, IconBtn, Touch } from '../kit'
import { Composer } from './Composer'
import { Calendar } from './Calendar'
import { Detail } from './Detail'
import { Menu } from './Menu'
import { TaskRow } from './TaskRow'
import { Report, Trash } from './Views'

const TITLES: Record<string, string> = { myday: 'My Day', report: 'Weekly report', calendar: 'Calendar', trash: 'Trash', daily: 'Regular Task', all: 'All tasks', streaks: 'Streaks and history', settings: 'Settings', important: 'Important', planned: 'Planned', search: 'Search' }

export default function Main({ uid }: { uid: string }) {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const store = useData(uid)
  useReminders(store.data, store.loaded)
  useAutoBackup(store.data, store.loaded)
  useNotificationActions((action, id) => {
    const task = store.data.tasks.find(t => t.id === id)
    if (action === 'done' && task && !task.is_completed) store.toggle(task)
    else if (action === 'snooze10' || action === 'snooze60') snooze(id, action === 'snooze10' ? 10 : 60)
    else if (task) setOpenId(id)
  }, store.loaded)
  const { width } = useWindowDimensions()
  const [cols, setCols] = useState(() => read('columns', 2))
  const [adding, setAdding] = useState<null | { day?: string }>(null), [reorder, setReorder] = useState(false), [sheet, setSheet] = useState<'' | 'view' | 'filter'>(''), [groupMenu, setGroupMenu] = useState('')
  const [chosen, setFilter] = useState<Filter>(noFilter)
  const [menuId, setMenuId] = useState<string | null>(null)
  const [menu, setMenu] = useState(false), [showDone, setShowDone] = useState(false)
  const { lists, task_groups, tasks } = store.data
  const [view, setView] = useState('myday')
  const [search, setSearch] = useState(''), [openId, setOpenId] = useState<string | null>(null)
  const [closed, setClosed] = useState<Record<string, boolean>>({})
  const [undo, setUndo] = useState<null | (() => void)>(null)
  const [today, setToday] = useState(iso())

  useEffect(() => { const t = setInterval(() => setToday(iso()), 30000); return () => clearInterval(t) }, [])
  useEffect(() => { if (!undo) return; const t = setTimeout(() => setUndo(null), 8000); return () => clearTimeout(t) }, [undo])
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (reorder) { setReorder(false); return true }
      if (menu) { setMenu(false); return true }
      if (!['myday', 'daily', 'planned', 'calendar'].includes(view)) { setMenu(true); return true }
      if (view !== 'myday') { setView('myday'); return true }
      return false
    })
    return () => back.remove()
  }, [menu, view, reorder])

  const go = (v: string) => { setView(v); setMenu(false); setShowDone(false); setReorder(false) }
  const home = lists.find(l => l.is_my_day)
  const list = view === 'myday' ? home : lists.find(l => l.id === view)
  const smart: Record<string, (t: Task) => boolean> = {
    myday: t => t.my_day_date === today, all: () => true, daily: isRegular, important: t => t.is_important, planned: t => !!t.due_date,
    search: t => !!search && [t.title, t.notes ?? '', ...(t.tags ?? [])].some(x => x.toLowerCase().includes(search.toLowerCase())),
  }
  const tags = allTags(tasks)
  // a tag that no longer exists must not keep hiding tasks
  const filter: Filter = { priority: chosen.priority, tag: tags.includes(chosen.tag) ? chosen.tag : '' }
  const filtering = !!(filter.priority || filter.tag)
  const inView = tasks.filter(view === 'myday' ? t => isRegular(t) ? onToday(t, today) && !isSkipped(t, today) : t.list_id === home?.id || t.my_day_date === today : list ? t => t.list_id === list.id : smart[view] ?? (() => false)).sort((a, b) =>
    view === 'myday' ? +b.is_current - +a.is_current || a.position - b.position
      : view === 'planned' ? (a.due_date! + (a.due_time ?? '')).localeCompare(b.due_date! + (b.due_time ?? '')) : a.position - b.position)
  const shown = filtering ? inView.filter(t => matches(t, filter)) : inView
  const active = shown.filter(t => !t.is_completed), completed = shown.filter(t => t.is_completed)
  // finished repeating tasks leave My Day until their next day
  const done = view === 'myday' ? completed.filter(t => !isRegular(t)) : completed
  const clearable = done.filter(t => !isRegular(t))
  const groups = task_groups.filter(g => g.list_id === list?.id).sort((a, b) => a.position - b.position)
  const suggestions = view === 'myday' ? tasks.filter(t => !t.is_completed && !isRegular(t) && t.my_day_date !== today && t.list_id !== home?.id && (t.my_day_date === shift(-1) || t.due_date === today)) : []
  const open = tasks.find(t => t.id === openId)
  const doneToday = inView.filter(t => t.is_completed).filter(t => t.completed_at && iso(new Date(t.completed_at)) === today).length
  const total = inView.filter(t => !t.is_completed).length + doneToday
  const accent = view === 'myday' ? '#ffc857' : view === 'important' ? '#ff8fab' : view === 'planned' ? '#5eead4' : lists.some(l => l.id === view) ? hue(view) : '#a78bfa'
  const plain = !['report', 'calendar', 'trash', 'streaks', 'settings'].includes(view)

  function drop(id: string, _data: any, overId: string, to: any) {
    if (id.startsWith('grp:')) {
      const i = groups.findIndex(g => 'grp:' + g.id === id), j = groups.findIndex(g => 'grp:' + g.id === overId)
      if (i < 0 || j < 0) return
      const next = [...groups]
      next.splice(j, 0, ...next.splice(i, 1))
      next.forEach((g, n) => { if (g.position !== n) store.edit('task_groups', g.id, { position: n }) })
      return
    }
    const task = tasks.find(t => t.id === id)
    if (!task || !to) return
    const other: Task | undefined = to.task
    // views that mix lists: reorder within the same section, without moving the task to another list
    if (other && (!list || (view === 'myday' && (task.list_id !== home?.id || other.list_id !== home?.id)))) {
      const section = (t: Task) => [t.is_completed, view === 'myday' ? [t.list_id === home?.id, t.is_current] : view === 'daily' ? t.repeat_rule : view === 'planned' ? [t.due_date, t.due_time] : ''].join()
      const rows = shown.filter(t => section(t) === section(task))
      const i = rows.findIndex(t => t.id === task.id), j = rows.findIndex(t => t.id === other.id)
      if (i < 0 || j < 0) return
      const moved = [...rows]
      moved.splice(j, 0, ...moved.splice(i, 1))
      const prev = moved[j - 1]?.position, next = moved[j + 1]?.position
      store.edit('tasks', task.id, { position: prev == null ? next - 1000 : next == null ? prev + 1000 : (prev + next) / 2 })
      return
    }
    if (view === 'myday' && overId === 'none' && task.list_id !== home?.id) return
    const list_id = other?.list_id ?? to.list_id, group_id = other ? other.group_id : to.group_id
    if (!list_id) return
    let position = Date.now()
    if (other) {
      const rows = tasks.filter(t => t.list_id === list_id && t.group_id === group_id && t.id !== task.id).sort((x, y) => x.position - y.position)
      let i = rows.findIndex(t => t.id === other.id)
      if (task.group_id === group_id && task.position < other.position) i++
      const prev = rows[i - 1]?.position, next = rows[i]?.position
      position = prev == null ? next - 1000 : next == null ? prev + 1000 : (prev + next) / 2
    } else if (task.list_id === list_id && task.group_id === group_id) return
    store.edit('tasks', task.id, { list_id, group_id, position })
  }

  const addOn = (day: string) => setAdding({ day })
  const remove = (t: Task) => { store.remove('tasks', t.id); setUndo(() => () => store.edit('tasks', t.id, { deleted_at: null })); setOpenId(null) }
  const rename = (t: 'lists' | 'task_groups', id: string, old: string) => ask('Rename', old).then(v => { if (v?.trim()) store.edit(t, id, { name: v.trim() }) })
  const newList = () => ask('New list').then(v => { if (v?.trim()) go(store.add('lists', { name: v.trim() })) })
  const two = cols === 2 && width >= 700
  const rows = (items: Task[]) => <View style={{ flexDirection: two ? 'row' : 'column', flexWrap: two ? 'wrap' : 'nowrap', gap: 8 }}>{items.map(t => <View key={t.id} style={two && { width: '49%' }}><TaskRow task={t} store={store} showList={t.list_id !== list?.id && !(view === 'daily' && t.list_id === home?.id)} open={() => setOpenId(t.id)} menu={() => setMenuId(t.id)} remove={() => remove(t)} reorder={reorder} /></View>)}</View>

  if (store.loading) return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 }}><Logo size={88} /><ActivityIndicator color={c.brand} /><Txt>Loading your tasks…</Txt></View>
  if (store.error) return <Txt style={{ padding: 24 }}>Could not load tasks: {store.error.message}. Check that supabase/schema.sql has been run.</Txt>

  const isTab = ['myday', 'daily', 'planned', 'calendar'].includes(view)
  const tab = (id: string, name: string, icon: string) => {
    const on = id === 'menu' ? menu || !isTab : !menu && view === id
    return (
      <Touch key={id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { if (id === 'menu') { setMenu(true); setReorder(false) } else go(id) }} style={{ flex: 1, height: 68, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
        <View style={{ width: 58, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.brand + '2e' : 'transparent' }}><Icon name={icon} size={22} color={on ? c.brand : c.mut} /></View>
        <Txt w={on ? 800 : 500} size={11} style={{ color: on ? c.ink : c.mut }}>{name}</Txt>
      </Touch>
    )
  }
  const canFilter = plain && store.upgraded && (filtering || tags.length > 0 || tasks.some(t => t.priority))
  const subtitle = view === 'myday' ? `${weekday(today, true)}, ${formatDate(today)}` : list || ['all', 'important', 'planned', 'daily'].includes(view) ? `${active.length} open` : undefined
  const newGroup = () => ask('New group').then(v => { if (v?.trim() && list) store.add('task_groups', { name: v.trim(), list_id: list.id }) })
  const clearDone = () => ask(`Delete ${clearable.length} completed task(s) shown here? You can restore them from Trash for 7 days.`, '', true).then(v => { if (v) { store.removeTasks(clearable.map(t => t.id)); setOpenId(null) } })
  const grouped = task_groups.find(g => g.id === groupMenu)

  return (
    <View style={{ flex: 1 }}>
      <KeyboardSpace style={{ flex: 1 }}>
        {menu ? <Menu store={store} go={go} newList={newList} /> : (
          <View style={{ flex: 1 }}>
          <AppBar title={list?.name ?? TITLES[view]} subtitle={subtitle} back={isTab ? undefined : () => setMenu(true)}>
            {reorder ? <Btn small kind="primary" title="Done" onPress={() => setReorder(false)} /> : <>
              {view === 'myday' && <IconBtn icon="search" label="Search" onPress={() => go('search')} />}
              {canFilter && <IconBtn icon="filter" label="Filter" color={filtering ? c.brand : undefined} onPress={() => setSheet('filter')} />}
              {plain && view !== 'search' && <IconBtn icon="more" label="More options" onPress={() => setSheet('view')} />}
            </>}
          </AppBar>
          <DragArea key={view} onDrop={drop} floating={() => home ? (
            <Drop fixed id="myday" data={{ list_id: home.id, group_id: null }} style={{ position: 'absolute', top: 8, left: 14, right: 14, height: 56, borderRadius: 14, borderWidth: 2, borderColor: c.line, backgroundColor: c.side, alignItems: 'center', justifyContent: 'center' }}>
              <Txt w={700}>Drop here to move to My Day</Txt>
            </Drop>
          ) : null}>
            {view === 'myday' && (
              <View style={{ gap: 6, paddingHorizontal: 4 }}>
                <Txt mut size={13}>{total ? `${doneToday} of ${total} done today` : 'Nothing planned yet.'}</Txt>
                <Bar value={total ? doneToday / total * 100 : 0} />
              </View>
            )}
            {store.needsUpgrade && <Txt mut>To turn on notes, priority and tags, run the desktop app's 006_features.sql once in Supabase.</Txt>}
            {filtering && <ChipRow>{!!filter.priority && <Chip title={cap(filter.priority) + ' ×'} on onPress={() => setFilter({ ...filter, priority: '' })} />}{!!filter.tag && <Chip title={'#' + filter.tag + ' ×'} on onPress={() => setFilter({ ...filter, tag: '' })} />}</ChipRow>}
            {reorder && <Txt mut size={13}>Drag the dots to move tasks and groups.</Txt>}
            {view === 'streaks' && <Streaks tasks={tasks} all={store.all.tasks} open={setOpenId} />}
            {view === 'settings' && <Settings store={store} uid={uid} home={() => go('myday')} />}
            {view === 'search' && <Input autoFocus placeholder="Search tasks" value={search} onChangeText={setSearch} returnKeyType="search" />}
            {view === 'report' && <Report data={store.data} color={accent} />}
            {view === 'calendar' && <Calendar tasks={tasks} open={setOpenId} add={addOn} />}
            {view === 'trash' && <Trash store={store} />}

            {list ? <>
              <Drop id="none" data={{ list_id: list.id, group_id: null }} style={{ minHeight: groups.length ? 12 : 0 }}>{rows(active.filter(t => !t.group_id && t.list_id === list.id))}</Drop>
              {groups.map(g => {
                const all = inView.filter(t => t.group_id === g.id), n = all.filter(t => t.is_completed).length
                return (
                  <Drop key={g.id} id={'grp:' + g.id} data={{}}>
                  <Drop id={'g:' + g.id} data={{ list_id: list.id, group_id: g.id }} style={{ gap: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      {reorder && <Handle id={'grp:' + g.id} data={{}} label={g.name} />}
                      <Touch onPress={() => setClosed({ ...closed, [g.id]: !closed[g.id] })} onLongPress={() => setGroupMenu(g.id)} style={{ flex: 1, minHeight: 44, justifyContent: 'center', paddingHorizontal: 6, gap: 4 }}>
                        <Txt w={800} size={16}>{closed[g.id] ? '▸' : '▾'} {g.name}  <Txt mut size={12}>{n}/{all.length} done</Txt></Txt>
                        <Bar value={all.length ? n / all.length * 100 : 0} />
                      </Touch>
                      <IconBtn icon="more" label={`Group ${g.name} options`} color={c.mut} onPress={() => setGroupMenu(g.id)} />
                    </View>
                    {!closed[g.id] && rows(shown.filter(t => t.group_id === g.id && !t.is_completed))}
                  </Drop>
                  </Drop>
                )
              })}
              {view === 'myday' && active.some(t => t.list_id !== home?.id) && <View style={{ gap: 8 }}><Txt w={700}>From your lists</Txt>{rows(active.filter(t => t.list_id !== home?.id))}</View>}
            </> : view === 'daily' ? (['daily', 'weekly', 'monthly'] as const).map(rule => {
              const items = shown.filter(t => t.repeat_rule === rule).sort((a, b) => +(a.is_completed || isSkipped(a, today)) - +(b.is_completed || isSkipped(b, today)))
              return items.length > 0 && <View key={rule} style={{ gap: 8 }}><Txt w={700}>{cap(rule)} ({items.length})</Txt>{rows(items)}</View>
            }) : plain && rows(active)}

            {plain && !shown.length && (
              <View style={{ alignItems: 'center', paddingVertical: 34, gap: 8 }}>
                <Icon name={view === 'search' ? 'search' : 'sun'} size={48} color={c.brand} />
                <Txt mut>{filtering && inView.length ? 'No tasks match these filters.' : view === 'search' ? 'Type to find a task.' : 'All clear. Add a task to get started.'}</Txt>
              </View>
            )}
            {plain && view !== 'daily' && done.length > 0 && (
              <View style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Pressable onPress={() => setShowDone(!showDone)} style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}><Txt mut w={700}>{showDone ? '▾' : '▸'}  Completed ({done.length})</Txt></Pressable>
                  {clearable.length > 0 && <Chip title="Clear completed" onPress={clearDone} />}
                </View>
                {showDone && rows(done)}
              </View>
            )}
            {suggestions.length > 0 && (
              <View style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Txt w={700}>Suggestions</Txt>
                  <Btn small title="Add all" onPress={() => suggestions.forEach(t => store.edit('tasks', t.id, { my_day_date: today }))} />
                </View>
                {suggestions.map(t => (
                  <Pressable key={t.id} onPress={() => store.edit('tasks', t.id, { my_day_date: today })} style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: c.line, borderRadius: 12, padding: 14 }}>
                    <Txt>+ {t.title}</Txt>
                  </Pressable>
                ))}
              </View>
            )}
            <View style={{ height: 70 }} />
          </DragArea>
          </View>
        )}
        {(menu || !['trash', 'settings'].includes(view)) && !reorder && <Fab onPress={() => setAdding({})} />}
      </KeyboardSpace>
      <FocusTimer task={tasks.find(t => t.is_current && !t.is_completed)} store={store} open={setOpenId} />
      <View style={{ flexDirection: 'row', backgroundColor: c.side, paddingBottom: insets.bottom }}>
        {tab('myday', 'My Day', 'sun')}{tab('daily', 'Regular', 'daily')}{tab('planned', 'Planned', 'planned')}{tab('calendar', 'Calendar', 'calendar')}{tab('menu', 'Browse', 'menu')}
      </View>
      {adding && <Composer store={store} view={menu ? 'browse' : view} listId={menu || view === 'myday' ? home?.id : list?.id} homeId={home?.id} day={adding.day} today={today} close={() => setAdding(null)} added={(extra, repeats) => {
        if (filtering && !matches(extra, filter)) setFilter(noFilter)
        // a one-time task would not show on the Regular Task page
        if (!menu && view === 'daily' && !repeats) go('myday')
      }} />}
      {sheet === 'view' && <ActionSheet title={list?.name ?? TITLES[view]} close={() => setSheet('')} actions={[
        { title: 'Reorder and move tasks', icon: 'grip', onPress: () => setReorder(true) },
        !!list && { title: 'New group', icon: 'plus', onPress: newGroup },
        width >= 700 && { title: cols === 2 ? 'Single column' : 'Two columns', icon: 'columns', onPress: () => { write('columns', cols === 2 ? 1 : 2); setCols(cols === 2 ? 1 : 2) } },
        clearable.length > 0 && view !== 'daily' && { title: 'Clear completed', icon: 'check', onPress: clearDone },
        !!list && !list.is_my_day && { title: 'Rename list', icon: 'edit', onPress: () => rename('lists', list.id, list.name) },
        !!list && !list.is_my_day && { title: 'Delete list', icon: 'trash', danger: true, onPress: () => ask('Move this list and its tasks to Trash?', '', true).then(v => { if (v) { store.remove('lists', list.id); go('myday') } }) },
      ]} />}
      {sheet === 'filter' && <Sheet title="Filter" close={() => setSheet('')}><FilterBar filter={filter} set={setFilter} tags={tags} /><Btn kind="primary" title="Show tasks" onPress={() => setSheet('')} /></Sheet>}
      {grouped && <ActionSheet title={grouped.name} close={() => setGroupMenu('')} actions={[
        { title: 'Rename group', icon: 'edit', onPress: () => rename('task_groups', grouped.id, grouped.name) },
        { title: 'Delete group', icon: 'trash', danger: true, onPress: () => ask('Delete group? Its tasks stay in the list.', '', true).then(v => { if (v) store.remove('task_groups', grouped.id) }) },
      ]} />}
      {tasks.filter(t => t.id === menuId).map(t => <TaskMenu key={t.id} task={t} store={store} close={() => setMenuId(null)} edit={() => setOpenId(t.id)} remove={remove} />)}
      {open && <Detail key={open.id} task={open} store={store} close={() => setOpenId(null)} onDelete={() => remove(open)} />}
      {undo && (
        <View accessibilityRole="alert" style={{ position: 'absolute', alignSelf: 'center', bottom: 80 + insets.bottom, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 14, padding: 10, paddingLeft: 16, elevation: 8 }}>
          <Txt>Task deleted</Txt>
          <Btn small kind="primary" title="Undo" onPress={() => { undo(); setUndo(null) }} />
        </View>
      )}
    </View>
  )
}
