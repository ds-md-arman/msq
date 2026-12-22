# Go-live checklist

## A. Website on Netlify
1. Your repo is already on GitHub (ds-md-arman/msq). Commit and push the new files.
2. Netlify: Add new site, Import an existing project, GitHub, pick the repo. Settings come from the root `netlify.toml` (base folder `web`).
3. Netlify, Site configuration, Environment variables: add `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MEASUREMENT_ID` (values from `.env.local`). Deploy.
4. Firebase Console, Authentication, Settings, Authorized domains: add `your-site.netlify.app` (no https://).
5. Check: open the site, sign in, go to Collections, refresh. It must still load.

## B. Android APK
1. Create the signing key once (needs Java):
   `keytool -genkeypair -v -keystore release.keystore -alias mosque -keyalg RSA -keysize 2048 -validity 10000`
   Back up `release.keystore` and its password outside GitHub. Losing it means phones refuse updates.
2. Make it text: Mac/Linux `base64 -i release.keystore`; Windows PowerShell
   `[Convert]::ToBase64String([IO.File]::ReadAllBytes("release.keystore"))`
3. GitHub repo, Settings, Secrets and variables, Actions: add the seven `VITE_FIREBASE_*` secrets plus
   `ANDROID_KEYSTORE_BASE64` (the text from step 2), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`mosque`), `ANDROID_KEY_PASSWORD`.
4. GitHub, Actions tab, android-apk, Run workflow. Download `mosque-collection-apk` from the finished run (a zip containing `app-release.apk`).
5. On the phone: allow "install unknown apps" for the app used to open the file, then install.
6. Check: sign in, record a collection in airplane mode, reconnect, confirm it syncs.

Each new run installs over the previous APK because its version number goes up automatically.
