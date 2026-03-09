# Moving to Android (Building the APK)

The Android project has been successfully generated in the `android/` folder.

## Prerequisites
- **Android Studio**: Install it from [developer.android.com/studio](https://developer.android.com/studio).
- **SDK Tools**: Open Android Studio → SDK Manager → Ensure "Android SDK Platform-Tools" is installed.

## Steps to Build & Run

1.  **Open in Android Studio:**
    Run this command in your terminal:
    ```bash
    npx cap open android
    ```
    OR manually open Android Studio -> Open -> Select the `android` folder inside your project.

2.  **Wait for Gradle Sync:**
    Android Studio will automatically sync the project. Wait until the progress bar at the bottom right finishes.

3.  **Run on Emulator or Device:**
    - Connect your Android phone via USB (enable USB Debugging).
    - Or create an Emulator (AVD Manager).
    - Click the **Green Play Button** (Run) in the top toolbar.

4.  **Build Signed APK for Release:**
    - Go to **Build -> Generate Signed Bundle / APK**.
    - Select **APK**.
    - Create a new keystore (remember the password!).
    - Select "Release" build type.
    - Click **Finish**. The APK will be generated in `android/app/release/`.

## Updating the App
If you make changes to your React code (e.g. `src/App.tsx`), run these commands to update the Android app:

```bash
npm run build
npx cap sync
```
Then run the app again from Android Studio.
