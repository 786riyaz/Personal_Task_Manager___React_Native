import * as DocumentPicker from 'expo-document-picker'
import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import { StorageAccessFramework as SAF, writeAsStringAsync } from 'expo-file-system/legacy'
import { useEffect } from 'react'
import { Alert, Platform } from 'react-native'
import { read, write } from './kv'
import { Store } from './data'
import { Data, formatDate, iso } from './lib'

export async function exportBackup(store: Store) {
  try {
    const file = new File(Paths.cache, `personal-task-manager-backup-${formatDate(iso())}.json`)
    file.create({ overwrite: true })
    file.write(JSON.stringify(store.data, null, 2))
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Export backup', UTI: 'public.json' })
  } catch (e) { Alert.alert('Export failed', (e as Error).message) }
}

// adds what is missing and brings back trashed items; never overwrites live ones
export async function importBackup(store: Store, uid: string) {
  try {
    const picked = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true })
    if (picked.canceled) return
    const d: Data = JSON.parse(await new File(picked.assets[0].uri).text())
    const names = ['lists', 'task_groups', 'tasks', 'subtasks'] as const
    if (!names.every(n => Array.isArray(d[n]))) throw new Error('This is not a task backup.')
    if (d.lists.some(l => l.user_id && l.user_id !== uid)) throw new Error('This backup belongs to another account.')
    let n = 0
    names.forEach(t => {
      const have = new Set<string>(store.data[t].map(r => r.id))
      d[t].filter(r => !have.has(r.id)).forEach(r => { store.add(t, { ...r, ...(t !== 'subtasks' && { deleted_at: null }) }); n++ })
    })
    Alert.alert('Personal Task Manager', `Imported ${n} item(s).`)
  } catch (e) { Alert.alert('Import failed', (e as Error).message) }
}

// Android: one dated copy per day into a folder you choose (written while the app is open)
export const backupFolder = () => read('backup-folder', '')
export async function chooseFolder() {
  if (Platform.OS !== 'android') return ''
  const r = await SAF.requestDirectoryPermissionsAsync()
  if (r.granted) write('backup-folder', r.directoryUri)
  return backupFolder()
}
export const stopBackup = () => write('backup-folder', '')

export async function autoBackup(data: Data) {
  const dir = backupFolder()
  if (!dir || !data.lists.length) return ''
  try {
    const name = `personal-task-manager-backup-${formatDate(iso())}`
    const files = await SAF.readDirectoryAsync(dir)
    const file = files.find(f => decodeURIComponent(f).endsWith(name + '.json')) ?? await SAF.createFileAsync(dir, name, 'application/json')
    await writeAsStringAsync(file, JSON.stringify(data, null, 2))
    return ''
  } catch (e) { return (e as Error).message }
}

export function useAutoBackup(data: Data, ready: boolean) {
  useEffect(() => {
    if (!ready) return
    autoBackup(data)
    const t = setInterval(() => autoBackup(data), 600000)
    return () => clearInterval(t)
  }, [data, ready])
}
