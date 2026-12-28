// Keeps content above the keyboard. Adds only the part the keyboard really covers,
// so it is right whether or not Android has already resized the window.
import { ReactNode, useEffect, useRef, useState } from 'react'
import { Keyboard, StyleProp, View, ViewInstance, ViewStyle } from 'react-native'

export function useKeyboard() {
  const [top, setTop] = useState(0) // where the keyboard starts; 0 = closed
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', e => setTop(e.endCoordinates.screenY))
    const hide = Keyboard.addListener('keyboardDidHide', () => setTop(0))
    return () => { show.remove(); hide.remove() }
  }, [])
  return top
}

export function KeyboardSpace({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const top = useKeyboard()
  const ref = useRef<ViewInstance>(null)
  const [pad, setPad] = useState(0)
  const measure = () => {
    if (!top) return setPad(0)
    ref.current?.measureInWindow((_x, y, _w, h) => setPad(Math.max(0, y + h - top)))
  }
  useEffect(() => { measure(); const t = setTimeout(measure, 150); return () => clearTimeout(t) }, [top])
  return <View ref={ref} collapsable={false} onLayout={measure} style={[style, { paddingBottom: pad }]}>{children}</View>
}
