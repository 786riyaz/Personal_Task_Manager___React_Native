// Native-style building blocks: ripple touch, app bar, grouped rows, action sheet, FAB
import { ReactNode } from 'react'
import { Platform, Pressable, PressableProps, ScrollView, StyleProp, Switch, View, ViewStyle } from 'react-native'
import { useTheme } from './theme'
import { Icon, Sheet, Txt } from './ui'

export function Touch({ style, children, ...p }: PressableProps & { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const { c } = useTheme()
  return (
    <Pressable accessibilityRole="button" android_ripple={{ color: c.brand + '30' }} {...p} style={({ pressed }) => [style, pressed && Platform.OS !== 'android' && { opacity: 0.6 }]}>
      {children}
    </Pressable>
  )
}

export function IconBtn({ icon, label, onPress, color }: { icon: string; label: string; onPress: () => void; color?: string }) {
  return (
    <View style={{ borderRadius: 22, overflow: 'hidden' }}>
      <Touch accessibilityLabel={label} onPress={onPress} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={23} color={color} /></Touch>
    </View>
  )
}

export function AppBar({ title, subtitle, back, children }: { title: string; subtitle?: string; back?: () => void; children?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: back ? 6 : 20, paddingRight: 8, paddingTop: 6, paddingBottom: 8, minHeight: 64, gap: 4 }}>
      {back && <IconBtn icon="back" label="Back" onPress={back} />}
      <View style={{ flex: 1 }}>
        <Txt w={800} size={back ? 22 : 28} numberOfLines={1} accessibilityRole="header">{title}</Txt>
        {!!subtitle && <Txt mut size={13}>{subtitle}</Txt>}
      </View>
      {children}
    </View>
  )
}

/** Rounded card holding list rows */
export function Group({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  const { c } = useTheme()
  return (
    <View style={{ gap: 6 }}>
      {(title || action) && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6 }}>
          <Txt w={700} size={13} style={{ color: c.brand }}>{title}</Txt>{action}
        </View>
      )}
      <View style={{ backgroundColor: c.card, borderRadius: 18, overflow: 'hidden' }}>{children}</View>
    </View>
  )
}

export function Item({ icon, color, title, value, detail, onPress, danger, last }: { icon?: string; color?: string; title: string; value?: string | number; detail?: string; onPress?: () => void; danger?: boolean; last?: boolean }) {
  const { c } = useTheme()
  return (
    <Touch onPress={onPress} disabled={!onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54, paddingHorizontal: 16, borderBottomWidth: last ? 0 : 0.5, borderColor: c.line }}>
      {icon && <Icon name={icon} size={22} color={color ?? (danger ? c.bad : c.mut)} />}
      <View style={{ flex: 1, paddingVertical: 8 }}>
        <Txt w={500} size={16} style={danger && { color: c.bad }}>{title}</Txt>
        {!!detail && <Txt mut size={12}>{detail}</Txt>}
      </View>
      {value !== undefined && <Txt mut size={14}>{value}</Txt>}
    </Touch>
  )
}

export function Toggle({ title, value, onChange }: { title: string; value: boolean; onChange: (v: boolean) => void }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 54, paddingHorizontal: 16, borderBottomWidth: 0.5, borderColor: c.line }}>
      <Txt w={500} size={16} style={{ flex: 1 }}>{title}</Txt>
      <Switch accessibilityLabel={title} value={value} onValueChange={onChange} trackColor={{ false: c.line, true: c.brand + '99' }} thumbColor={value ? c.brand : c.mut} />
    </View>
  )
}

export function Chip({ title, icon, on, small, onPress }: { title: string; icon?: string; on?: boolean; small?: boolean; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <View style={{ borderRadius: 20, overflow: 'hidden' }}>
      <Touch accessibilityState={{ selected: on }} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: small ? 32 : 38, paddingHorizontal: small ? 10 : 14, borderRadius: 20, borderWidth: 1, borderColor: on ? c.brand : c.line, backgroundColor: on ? c.brand + '26' : 'transparent' }}>
        {icon && <Icon name={icon} size={16} color={on ? c.brand : c.mut} />}
        <Txt w={700} size={small ? 12 : 13} style={{ color: on ? c.brand : c.ink }}>{title}</Txt>
      </Touch>
    </View>
  )
}

export const ChipRow = ({ children }: { children: ReactNode }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, alignItems: 'center' }}>{children}</ScrollView>
)

export type Action = { title: string; icon: string; onPress: () => void; danger?: boolean } | false | null | undefined
export function ActionSheet({ title, actions, close, children }: { title: string; actions: Action[]; close: () => void; children?: ReactNode }) {
  return (
    <Sheet title={title} close={close}>
      <ScrollView>
        {actions.map(a => a && <Item key={a.title} title={a.title} icon={a.icon} danger={a.danger} last onPress={() => { close(); a.onPress() }} />)}
        {children}
      </ScrollView>
    </Sheet>
  )
}

export function Fab({ onPress }: { onPress: () => void }) {
  const { c } = useTheme()
  return (
    <View style={{ position: 'absolute', right: 18, bottom: 18, borderRadius: 20, overflow: 'hidden', elevation: 6, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } }}>
      <Touch accessibilityLabel="New task" onPress={onPress} style={{ width: 60, height: 60, borderRadius: 20, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={30} color={c.on} /></Touch>
    </View>
  )
}
