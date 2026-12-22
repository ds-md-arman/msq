import { fileURLToPath } from 'node:url'

export const REQUIRED = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
]

export function missingEnv(env) {
  return REQUIRED.filter((name) => !env[name] || env[name].trim() === '')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const missing = missingEnv(process.env)
  if (missing.length > 0) {
    console.error('Missing required environment variables:\n  ' + missing.join('\n  '))
    process.exit(1)
  }
  console.log('Firebase environment variables OK')
}
