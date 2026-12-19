# 🌍 MM Travels – AI-Powered Personalized Travel Recommendation System

<p align="center">
  <strong>Explore More. Travel Smarter. Experience Better.</strong>
</p>

MM Travels is an AI-powered personalized travel recommendation and trip-planning platform designed to make travel easier, smarter, and more enjoyable. It helps users discover destinations, explore attractions, compare hotels, plan trips, optimize budgets, and generate personalized travel itineraries.

The platform combines Artificial Intelligence, real-time travel information, interactive maps, and personalized recommendations into a unified travel experience. It also includes a Progressive Web App (PWA) and a native Android application.

---

## ✨ Key Features

### 🤖 AI-Powered Travel Recommendations
- Personalized destination recommendations.
- AI-based travel planning and suggestions.
- Smart destination discovery.
- Personalized recommendations based on user preferences.
- AI Travel Copilot for travel assistance.
- AI-powered local tour guide.

### 🗺️ Destination Discovery & Exploration
- Explore popular travel destinations.
- Discover famous tourist attractions.
- Interactive destination maps.
- Location-based place search.
- Virtual 3D destination exploration.
- 360-degree destination viewing.

### 🏨 Hotels & Accommodation
- Explore hotels and accommodation options.
- Destination-based hotel discovery.
- Hotel details and booking interface.
- Compare available accommodation options.

### 🚆 Travel Planning & Transportation
- Multi-modal transportation information.
- Route planning and optimization.
- Real-time travel intelligence.
- Transit fare estimation.
- Interactive route maps.

### 💰 Smart Budget Management
- Travel budget calculator.
- AI-based budget optimization.
- Estimated travel expenses.
- Budget-based trip recommendations.
- Travel cost breakdown.

### 📅 Trip Management
- Create personalized travel itineraries.
- Day-wise trip planning.
- Save and manage trips.
- Edit and duplicate saved trips.
- Share travel itineraries.
- View trip history.

### 📱 Additional Features
- User registration and login.
- User profile management.
- Travel emergency assistance.
- Packing checklist.
- PDF itinerary generation.
- E-ticket and booking interfaces.
- Offline trip support.
- Progressive Web App installation.
- Native Android application.

---

## 🛠️ Technologies Used

### Frontend
- React 19
- TypeScript
- Vite
- Tailwind CSS
- Lucide React
- Motion

### Backend
- Node.js
- Express.js
- TypeScript
- REST API

### AI & Recommendation
- Google Gemini API
- AI-based recommendation engine
- Personalized travel recommendation algorithms
- AI itinerary generation

### Maps & Visualization
- Leaflet
- Three.js
- Interactive maps
- 3D destination visualization

### Android Application
- Kotlin
- Jetpack Compose
- Material 3
- Retrofit
- Kotlin Coroutines
- Coil

### Development Tools
- Git
- GitHub
- Antigravity
- Android Studio
- npm

---

## 📂 Project Structure

```text
MM-travels/
│
├── android/                 # Native Android application
│
├── assets/                  # Project assets
│
├── public/                  # Static files and PWA assets
│
├── scripts/                 # Project utility scripts
│
├── src/
│   ├── components/          # Reusable React components
│   ├── data/                # Travel datasets
│   ├── hooks/               # Custom React hooks
│   ├── screens/             # Application screens
│   ├── types/               # TypeScript interfaces
│   └── utils/               # Business logic and AI services
│
├── .env.example             # Example environment variables
├── .gitignore               # Git ignored files
├── index.html               # Application entry HTML
├── package.json             # Dependencies and scripts
├── server.ts                # Express backend server
├── tsconfig.json            # TypeScript configuration
├── vite.config.ts           # Vite configuration
├── README.md                # Project documentation
└── README-ANDROID.md        # Android documentation
```

---

## ⚙️ Installation & Setup

### Prerequisites

Install the following software:

- Node.js (LTS version)
- npm
- Git
- Antigravity or Visual Studio Code

### Step 1: Clone the Repository

```bash
git clone https://github.com/Muralimohan0607/MM-travels.git
```

### Step 2: Navigate to the Project

```bash
cd MM-travels
```

### Step 3: Install Dependencies

```bash
npm install
```

### Step 4: Configure Environment Variables

Create a `.env` file in the root project directory.

Use `.env.example` as a reference.

```env
GEMINI_API_KEY=your_gemini_api_key

WEATHER_API_KEY=your_weather_api_key

PLACES_API_KEY=your_places_api_key

GEOCODING_API_KEY=your_geocoding_api_key

ROUTING_API_KEY=your_routing_api_key

HOTEL_API_KEY=your_hotel_api_key

TRANSPORT_API_KEY=your_transport_api_key

SECRET_KEY=your_secret_key
```

Only configure the API keys required for the integrations you use. Never upload your actual `.env` file or API keys to GitHub.

### Step 5: Start the Development Server

```bash
npm run dev
```

Open your browser and visit:

```text
http://localhost:3000
```

### Step 6: Build for Production

```bash
npm run build
```

### Step 7: Start the Production Server

```bash
npm start
```

---

## 📱 Android Application

MM Travels also includes a native Android application developed using Kotlin and Jetpack Compose.

To open the Android project:

1. Install Android Studio.
2. Open Android Studio.
3. Select **Open Project**.
4. Choose the `android` folder inside the repository.
5. Allow Gradle Sync to complete.
6. Run the application using an Android emulator or physical device.

For detailed instructions, refer to [README-ANDROID.md](README-ANDROID.md).

---

## 🌐 Progressive Web Application (PWA)

MM Travels supports Progressive Web App functionality.

Features include:

- Installable web application.
- Mobile-friendly interface.
- Application manifest.
- Offline trip support.
- Cached static resources.
- Automatic service worker updates.

---

## 🚀 Deployment

The application source code is hosted on GitHub.

Repository:

https://github.com/Muralimohan0607/MM-travels

The application can be deployed using platforms such as Render.

Before deployment, configure the production server to use the hosting provider's assigned `PORT` environment variable instead of a fixed port. Also configure the required API keys and verify the production build.

---

## 🔐 Security & Configuration

- Keep API keys in environment variables.
- Never commit `.env` files.
- Use secure authentication and session handling.
- Configure production secrets before deployment.
- Use persistent database storage before relying on the application for real user accounts and bookings.

**Note:** The current backend includes in-memory application data. Data may reset when the server restarts. Persistent database integration is required for production data storage.

---

## 🎯 Project Objectives

1. To provide personalized travel recommendations using AI.
2. To simplify travel planning and destination discovery.
3. To optimize travel budgets and itineraries.
4. To provide interactive maps and transportation information.
5. To integrate web and Android travel experiences.
6. To improve the overall travel planning experience through intelligent technology.

---

## 🔮 Future Enhancements

- Persistent database integration.
- Advanced AI recommendation models.
- Secure production authentication.
- Live hotel and transportation booking integrations.
- Secure payment gateway integration.
- Enhanced offline functionality.
- Real-time notifications.
- Deployment and Android application publishing.

---

## 👨‍💻 Developer

**Project Name:** MM Travels

**Project Type:** AI-Powered Personalized Travel Recommendation System

**Developer:** Muralimohan A M

**GitHub:** [Muralimohan0607](https://github.com/Muralimohan0607)

**Repository:** [MM Travels](https://github.com/Muralimohan0607/MM-travels)

---

## 📄 License

This project is developed for educational and project development purposes. Add an appropriate open-source license before permitting external reuse.

---

<p align="center">
  <strong>MM Travels – Explore More. Travel Smarter! 🌍✈️</strong>
</p>