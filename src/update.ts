// Updates the installed APK from GitHub releases
import Constants from 'expo-constants'
import { cacheDirectory, createDownloadResumable, getContentUriAsync } from 'expo-file-system/legacy'
import * as IntentLauncher from 'expo-intent-launcher'
import { Platform } from 'react-native'

const LATEST = 'https://api.github.com/repos/786riyaz/Personal_Task_Manager___React_Native/releases/latest'

export const version = Constants.expoConfig?.version ?? '0.0.0'
// Expo Go cannot replace itself, and iPhones cannot install APK files
export const supported = Platform.OS === 'android' && Constants.executionEnvironment !== 'storeClient'
export type Release = { version: string; url: string }

/** True when a is a later version than b, e.g. 1.10.0 > 1.9.2 */
export function isNewer(a: string, b: string) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number)
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0)
  return false
}

/** The newer release, or null when this app is up to date */
export async function findUpdate(): Promise<Release | null> {
  const res = await fetch(LATEST, { headers: { Accept: 'application/vnd.github+json' } })
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`)
  const release = await res.json()
  const latest = String(release.tag_name ?? '').replace(/^v/i, '')
  const apk = release.assets?.find((a: { name: string }) => a.name.toLowerCase().endsWith('.apk'))
  return apk && isNewer(latest, version) ? { version: latest, url: apk.browser_download_url } : null
}

/** Downloads the APK and hands it to Android's installer, which asks the user to confirm */
export async function install(release: Release, progress: (percent: number) => void) {
  const task = createDownloadResumable(release.url, `${cacheDirectory}update-${release.version}.apk`, {},
    p => { if (p.totalBytesExpectedToWrite > 0) progress(Math.round(p.totalBytesWritten * 100 / p.totalBytesExpectedToWrite)) })
  const file = await task.downloadAsync()
  if (!file || file.status !== 200) throw new Error('The download did not finish.')
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: await getContentUriAsync(file.uri), type: 'application/vnd.android.package-archive', flags: 1, // allow the installer to read it
  })
}
