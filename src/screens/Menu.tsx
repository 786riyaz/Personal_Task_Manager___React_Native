// "Browse" tab
import { useState } from 'react'
import { Alert, Linking, View } from 'react-native'
import { APPS } from '../apps'
import { Store } from '../data'
import { DragArea, Drop, Handle } from '../drag'
import { AppBar, Chip, Group, Item, Touch } from '../kit'
import { isRegular, List } from '../lib'
import { Logo } from '../Logo'
import { hue, useTheme } from '../theme'
import { Btn, Icon, Sheet, Txt } from '../ui'

type Props = { store: Store; go: (v: string) => void; newList: () => void }
export function Menu({ store, go, newList }: Props) {
  const { c } = useTheme()
  const [editing, setEditing] = useState(false)
  const [getApp, setGetApp] = useState(false)
  const { lists, tasks } = store.data
  const others = lists.filter(l => !l.is_my_day)
  const open = tasks.filter(t => !t.is_completed)

  const reorder = (from: string, _d: any, over: string) => {
    const i = others.findIndex(l => 'list:' + l.id === from), j = others.findIndex(l => 'list:' + l.id === over)
    if (i < 0 || j < 0) return
    const next: List[] = [...others]
    next.splice(j, 0, ...next.splice(i, 1))
    next.forEach((l, n) => { if (l.position !== n) store.edit('lists', l.id, { position: n }) })
  }
  const tile = (id: string, name: string, icon: string, color: string, count?: number) => (
    <View style={{ width: '48.5%', borderRadius: 18, overflow: 'hidden', backgroundColor: c.card }}>
      <Touch onPress={() => go(id)} style={{ padding: 14, gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Icon name={icon} size={24} color={color} /><Txt w={800} size={20}>{count ?? ''}</Txt></View>
        <Txt w={700} size={14}>{name}</Txt>
      </Touch>
    </View>
  )

  return (
    <View style={{ flex: 1 }}>
      <AppBar title="Browse"><Logo size={40} /><View style={{ width: 8 }} /></AppBar>
      <DragArea onDrop={reorder}>
        <Touch accessibilityLabel="Search tasks" onPress={() => go('search')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, paddingHorizontal: 18, borderRadius: 25, backgroundColor: c.card }}>
          <Icon name="search" color={c.mut} /><Txt mut>Search tasks</Txt>
        </Touch>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
          {tile('important', 'Important', 'important', '#ff8fab', open.filter(t => t.is_important).length)}
          {tile('all', 'All tasks', 'all', '#a78bfa', open.length)}
          {tile('streaks', 'Streaks and history', 'streaks', '#ffa24c', tasks.filter(isRegular).length)}
          {tile('report', 'Weekly report', 'report', '#5eead4')}
        </View>
        <Group title="My lists" action={others.length > 1 ? <Chip title={editing ? 'Done' : 'Reorder'} onPress={() => setEditing(!editing)} /> : undefined}>
          {others.map(l => (
            <Drop key={l.id} id={'list:' + l.id} data={{}}>
              <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 0.5, borderColor: c.line }}>
                {editing && <Handle id={'list:' + l.id} data={{}} label={l.name} />}
                <Touch onPress={() => go(l.id)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54, paddingHorizontal: 16 }}>
                  <View style={{ width: 14, height: 14, borderRadius: 5, backgroundColor: hue(l.id) }} />
                  <Txt w={500} size={16} style={{ flex: 1 }}>{l.name}</Txt>
                  <Txt mut size={14}>{open.filter(t => t.list_id === l.id).length || ''}</Txt>
                </Touch>
              </View>
            </Drop>
          ))}
          <Item icon="plus" color={c.brand} title="New list" onPress={newList} last />
        </Group>
        {!others.length && <Btn kind="primary" title="Add default lists" onPress={() => ['Work', 'Personal', 'Grocery', 'Learning', 'Entertainment'].forEach((name, i) => store.add('lists', { name, position: i }))} />}
        <Group>
          <Item icon="trash" title="Trash" onPress={() => go('trash')} />
          <Item icon="settings" title="Settings" onPress={() => go('settings')} />
          <Item icon="phone" title="Get App" detail="Web, Windows and Android" onPress={() => setGetApp(true)} last />
        </Group>
      </DragArea>
      {getApp && (
        <Sheet title="Get App" close={() => setGetApp(false)}>
          <View>{APPS.map(a => <Item key={a.name} icon="external" color={c.brand} title={a.name} onPress={() => { setGetApp(false); Linking.openURL(a.url).catch(() => Alert.alert('Personal Task Manager', 'Could not open ' + a.url)) }} last />)}</View>
        </Sheet>
      )}
    </View>
  )
}
