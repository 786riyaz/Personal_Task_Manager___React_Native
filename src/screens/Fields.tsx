// Repeat schedule, priority, tags and filters
import { useEffect, useRef, useState } from 'react'
import { Linking, Pressable, View } from 'react-native'
import { ordinal, Priority, Task, weekDays } from '../lib'
import { useTheme } from '../theme'
import { Btn, Input, Select, TimeField, Txt } from '../ui'

export type Plan = Pick<Task, 'repeat_rule' | 'repeat_days' | 'due_time' | 'remind_days' | 'remind_time'>
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
export const Wrap = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>{children}</View>

function Days({ rule, value, onChange }: { rule: string; value: number[]; onChange: (v: number[]) => void }) {
  const { c } = useTheme()
  const all = rule === 'weekly' ? [1, 2, 3, 4, 5, 6, 0] : Array.from({ length: 31 }, (_, i) => i + 1)
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {all.map(d => {
        const on = value.includes(d)
        return (
          <View key={d} style={{ width: '14.28%', padding: 2 }}>
            <Pressable accessibilityState={{ selected: on }} onPress={() => onChange(on ? value.filter(x => x !== d) : [...value, d].sort((a, b) => a - b))} style={{ height: 40, borderRadius: 9, borderWidth: 1, borderColor: on ? c.brand : c.line, backgroundColor: on ? c.brand : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              <Txt w={700} size={12} style={{ color: on ? c.on : c.ink }}>{rule === 'weekly' ? weekDays[d] : d}</Txt>
            </Pressable>
          </View>
        )
      })}
    </View>
  )
}

export function Schedule({ plan, set }: { plan: Plan; set: (p: Partial<Plan>) => void }) {
  const rule = plan.repeat_rule!
  return (
    <View style={{ gap: 10 }}>
      {rule !== 'daily' && <>
        <Txt mut>{rule === 'weekly' ? 'On these days' : 'On these dates every month'}</Txt>
        <Days rule={rule} value={plan.repeat_days ?? []} onChange={v => { if (v.length) set({ repeat_days: v }) }} />
        {rule === 'weekly' ? <Btn small title="Weekdays only" onPress={() => set({ repeat_days: [1, 2, 3, 4, 5] })} /> : <Btn small title={`Last day of month (${ordinal(31)})`} onPress={() => set({ repeat_days: [31] })} />}
      </>}
      <Wrap><Txt mut>Time</Txt><TimeField label="Due time" value={plan.due_time?.slice(0, 5) ?? ''} onChange={v => set({ due_time: v || null })} /></Wrap>
      <Wrap><Txt mut>Remind me</Txt><TimeField label="Reminder time" value={plan.remind_time?.slice(0, 5) ?? ''} onChange={v => set({ remind_time: v || null })} /></Wrap>
      {rule !== 'daily' && <>
        <Txt mut>{rule === 'weekly' ? 'Reminder days' : 'Reminder dates'} (none = same as above)</Txt>
        <Days rule={rule} value={plan.remind_days ?? []} onChange={v => set({ remind_days: v.length ? v : null })} />
      </>}
      {!!(plan.remind_time || plan.remind_days?.length) && <Btn small title="Clear reminder" onPress={() => set({ remind_time: null, remind_days: null })} />}
    </View>
  )
}

export const PRIORITIES: [string, string][] = [['', 'None'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']]
export const PrioritySelect = ({ value, onChange }: { value?: Priority | null; onChange: (v: Priority | null) => void }) =>
  <Select label="Priority" value={value ?? ''} options={PRIORITIES} onChange={v => onChange((v || null) as Priority | null)} />

export const allTags = (tasks: Task[]) => [...new Set(tasks.flatMap(t => t.tags ?? []))].sort((a, b) => a.localeCompare(b))

export function TagInput({ value, onChange, known, onFocus }: { value: string[]; onChange: (v: string[]) => void; known: string[]; onFocus?: () => void }) {
  const [text, setText] = useState('')
  const commit = () => {
    const next = [...value]
    for (const part of text.split(',')) {
      const tag = part.trim().replace(/^#+/, '').slice(0, 30)
      if (tag && !next.some(t => t.toLowerCase() === tag.toLowerCase())) next.push(known.find(t => t.toLowerCase() === tag.toLowerCase()) ?? tag)
    }
    setText('')
    if (next.length !== value.length) onChange(next)
  }
  const suggestions = [...new Set(known)].filter(t => !value.includes(t) && !!text && t.toLowerCase().startsWith(text.toLowerCase())).slice(0, 4)
  return (
    <View style={{ gap: 6 }}>
      {value.length > 0 && <Wrap>{value.map(t => <Btn key={t} small title={`#${t} ×`} onPress={() => onChange(value.filter(x => x !== t))} />)}</Wrap>}
      <Input value={text} onFocus={onFocus} placeholder="Add a tag" autoCapitalize="none" onChangeText={setText} onSubmitEditing={commit} onBlur={commit} submitBehavior="submit" />
      {suggestions.length > 0 && <Wrap>{suggestions.map(t => <Btn key={t} small title={'#' + t} onPress={() => { setText(''); onChange([...value, t]) }} />)}</Wrap>}
    </View>
  )
}

export type Filter = { priority: Priority | ''; tag: string }
export const noFilter: Filter = { priority: '', tag: '' }
export const matches = (t: Partial<Task>, f: Filter) => (!f.priority || t.priority === f.priority) && (!f.tag || !!t.tags?.includes(f.tag))

export function FilterBar({ filter, set, tags }: { filter: Filter; set: (f: Filter) => void; tags: string[] }) {
  return (
    <Wrap>
      <Txt mut>Filter</Txt>
      {(['high', 'medium', 'low'] as const).map(l => <Btn key={l} small kind={filter.priority === l ? 'primary' : 'ghost'} title={cap(l)} onPress={() => set({ ...filter, priority: filter.priority === l ? '' : l })} />)}
      {tags.length > 0 && <Select label="Filter by tag" value={filter.tag} options={[['', 'All tags'], ...tags.map(t => [t, '#' + t] as [string, string])]} onChange={tag => set({ ...filter, tag })} />}
      {!!(filter.priority || filter.tag) && <Btn small title="Clear filter" onPress={() => set(noFilter)} />}
    </Wrap>
  )
}

const LINK = /\b(?:https?:\/\/|www\.)[^\s<>"]+/gi
/** Saves a second after typing stops, and when the panel closes */
export function Notes({ value, save, onFocus }: { value: string; save: (v: string) => void; onFocus?: () => void }) {
  const { c } = useTheme()
  const [text, setText] = useState(value)
  const typed = useRef(value), saved = useRef(value), saver = useRef(save)
  saver.current = save
  const flush = () => { if (typed.current !== saved.current) { saved.current = typed.current; saver.current(typed.current) } }
  useEffect(() => { if (typed.current === saved.current) { typed.current = saved.current = value; setText(value) } }, [value])
  useEffect(() => { if (typed.current === saved.current) return; const t = setTimeout(flush, 1000); return () => clearTimeout(t) }, [text])
  useEffect(() => flush, [])
  const links = [...new Set((text.match(LINK) ?? []).map(l => l.replace(/[.,;:!?)\]}']+$/, '')))]
  return (
    <View style={{ gap: 6 }}>
      <Input onFocus={onFocus} multiline value={text} placeholder="Details and links" onChangeText={v => { typed.current = v; setText(v) }} onBlur={flush} style={{ minHeight: 96, textAlignVertical: 'top' }} />
      {links.map(l => <Txt key={l} style={{ color: c.brand, textDecorationLine: 'underline' }} onPress={() => Linking.openURL(/^www\./i.test(l) ? 'https://' + l : l)}>{l}</Txt>)}
    </View>
  )
}
