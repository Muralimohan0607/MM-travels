# MG TRAVELS - Native Android Application

Welcome to the **MG TRAVELS** native Android application project. Built with **Jetpack Compose**, **Material 3**, **Retrofit**, **Kotlin Coroutines**, and **Coil**.

---

## 📱 Quick Start: Opening in Android Studio

1. **Launch Android Studio** (Jellyfish 2023.3.1, Koala 2024.1.1, Ladybug 2024.2.1, or newer).
2. Click **File → Open...** (or "Open" from the Welcome dialog).
3. Navigate to and select the **`android`** folder inside this repository.
4. Click **OK**. Android Studio will automatically configure the project and run a Gradle Sync using the included Gradle 8.7 wrapper.
5. Once sync completes, connect an Android physical device via USB or start an Android Virtual Device (AVD) emulator (API 26+; API 34 recommended).
6. Click the green **Run** icon (or press `Shift + F10`).

---

## 🛠️ System Requirements & SDK Specifications

- **Java Development Kit**: JDK 17 (bundled with modern Android Studio).
- **Compile SDK**: 34 (Android 14).
- **Target SDK**: 34.
- **Min SDK**: 26 (Android 8.0 Oreo - covering >95% of active Android devices).
- **Build System**: Gradle 8.7 with Android Gradle Plugin (AGP) 8.4.1.
- **Language**: Kotlin 2.0.0 with Compose Compiler plugin.

---

## 💻 Building from the Command Line (Gradle)

If you have JDK 17 installed in your terminal environment:

```bash
# Navigate to the Android project folder
cd android

# Build the Debug APK
./gradlew assembleDebug

# Output APK path:
# android/app/build/outputs/apk/debug/app-debug.apk

# Install directly to connected device / emulator:
./gradlew installDebug

# Build Release APK / App Bundle (AAB for Google Play):
./gradlew assembleRelease
./gradlew bundleRelease
```

---

## 🌐 Backend & API Architecture

The native Android app connects to the live MG Travels backend service:

- **Configured Endpoint**: `TravelApiService.kt`
  - Base URL: `https://ais-dev-vy4ravm6ml342v7m42za2l-885860704623.asia-southeast1.run.app/`
- **Supported Live Features**:
  - Search & Discovery for destinations across India (Goa, Chikmagalur, Coorg, Munnar, Manali, etc.)
  - Real-time weather, temperature, humidity, and rainfall conditions
  - Handpicked attractions with verified GPS coordinates and high-resolution photography
  - Verified luxury, boutique, and heritage hotels with live pricing
  - Multi-modal transit and road routing calculation
  - AI Itinerary generator and interactive budget tracker
  - User authentication and booking vouchers

### Testing on Localhost:
If running the Express backend locally on your computer:
- Set `BASE_URL = "http://10.0.2.2:3000/"` in `android/app/src/main/java/com/mgtravels/app/data/network/TravelApiService.kt` (Android emulator routes `10.0.2.2` to your host computer's `localhost`).

---

## 📂 Project Structure

```
android/
├── app/
│   ├── build.gradle.kts          # Dependencies & SDK configs
│   ├── proguard-rules.pro        # ProGuard / R8 rules
│   └── src/main/
│       ├── AndroidManifest.xml   # Permissions (Internet, Network state)
│       ├── java/com/mgtravels/app/
│       │   ├── MainActivity.kt   # Entry activity with Compose theme
│       │   ├── data/
│       │   │   ├── model/        # Kotlin data models (Destination, Weather, Hotel, Route)
│       │   │   ├── network/      # Retrofit API Service & HTTP Client
│       │   │   └── repository/   # Travel Repository with cache & network fallback
│       │   ├── navigation/       # Navigation graph & routes (Bottom nav & details)
│       │   └── ui/screens/       # Compose UI Screens:
│       │       ├── DestinationDetailsScreen.kt
│       │       ├── AttractionsScreen.kt
│       │       ├── HotelsScreen.kt
│       │       ├── RouteMapScreen.kt
│       │       ├── ItineraryScreen.kt
│       │       └── BudgetScreen.kt
│       └── res/                  # App launcher icons, strings, theme XMLs
├── gradle/
│   ├── libs.versions.toml        # Version Catalog for dependencies
│   └── wrapper/                  # Gradle 8.7 Wrapper binaries & properties
├── build.gradle.kts              # Root project build file
├── settings.gradle.kts           # Repositories (Google & Maven Central)
└── gradlew                       # Gradle wrapper script (executable)
```

---

## 🚀 Publishing to Google Play

1. Generate a keystore in Android Studio: **Build → Generate Signed Bundle / APK...**
2. Choose **Android App Bundle (.aab)**.
3. Configure your release signing key.
4. Upload the generated `.aab` to Google Play Console.
