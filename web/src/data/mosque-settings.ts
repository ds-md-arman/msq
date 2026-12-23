import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { DEFAULT_PRAYER_CONFIG } from '../lib/prayer-times'
import type { MosqueSettings, MosqueSettingsInput } from '../types/entities'

const settingsRef = doc(db, 'mosqueSettings', 'default')

export const DEFAULT_MOSQUE_SETTINGS: MosqueSettingsInput = {
  mosqueName: '',
  address: '',
  contactNumber: '',
  currency: 'BDT',
  defaultLanguage: 'bn',
  city: 'dhaka',
  latitude: DEFAULT_PRAYER_CONFIG.latitude,
  longitude: DEFAULT_PRAYER_CONFIG.longitude,
  calcMethod: DEFAULT_PRAYER_CONFIG.method,
  asrMadhab: DEFAULT_PRAYER_CONFIG.asr,
  jamat: {},
}

export async function getMosqueSettings(): Promise<MosqueSettings> {
  const snapshot = await getDoc(settingsRef)
  if (!snapshot.exists()) {
    return { ...DEFAULT_MOSQUE_SETTINGS }
  }
  return {
    ...DEFAULT_MOSQUE_SETTINGS,
    ...(snapshot.data() as Partial<MosqueSettings>),
  }
}

export async function saveMosqueSettings(input: MosqueSettingsInput): Promise<void> {
  await setDoc(settingsRef, {
    ...input,
    updatedAt: serverTimestamp(),
  })
}
