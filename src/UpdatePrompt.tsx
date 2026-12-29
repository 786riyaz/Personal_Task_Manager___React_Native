import { useEffect, useRef, useState } from 'react'
import { Alert, AppState, View } from 'react-native'
import { Btn, Bar, Sheet, Txt } from './ui'
import { findUpdate, install, Release, supported, version } from './update'

let manual = () => {}
/** "Check for updates" in Settings */
export const checkForUpdates = () => manual()

const EVERY = 4 * 3600000

export function UpdatePrompt() {
  const [release, setRelease] = useState<Release | null>(null)
  const [percent, setPercent] = useState<number | null>(null)
  const last = useRef(0)

  const check = async (asked: boolean) => {
    if (!supported) { if (asked) Alert.alert('Updates', 'Updates work in the installed Android app.'); return }
    last.current = Date.now()
    try {
      const found = await findUpdate()
      setRelease(found)
      if (asked && !found) Alert.alert('Updates', `You have the latest version (${version}).`)
    } catch (e) {
      // silent at start: being offline is normal
      if (asked) Alert.alert('Could not check for updates', (e as Error).message)
    }
  }
  manual = () => { check(true) }

  useEffect(() => {
    check(false)
    const app = AppState.addEventListener('change', s => { if (s === 'active' && Date.now() - last.current > EVERY) check(false) })
    return () => app.remove()
  }, [])

  const update = async () => {
    setPercent(0)
    try { await install(release!, setPercent) }
    catch (e) { Alert.alert('Update failed', (e as Error).message) }
    finally { setPercent(null) }
  }

  if (!release) return null
  return (
    <Sheet title="Update available" close={() => setRelease(null)}>
      <Txt>Version {release.version} is ready. You have {version}.</Txt>
      {percent === null ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn title="Later" onPress={() => setRelease(null)} style={{ flex: 1 }} />
          <Btn kind="primary" title="Update now" onPress={update} style={{ flex: 1 }} />
        </View>
      ) : <View style={{ gap: 8 }}><Bar value={percent} /><Txt mut>Downloading… {percent}%</Txt></View>}
    </Sheet>
  )
}
