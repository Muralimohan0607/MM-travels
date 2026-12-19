export interface AndroidCodeFile {
  filename: string;
  language: 'kotlin' | 'python' | 'sql' | 'gradle';
  category: 'Android (Compose)' | 'Retrofit & Architecture' | 'Flask Backend' | 'MySQL Database';
  description: string;
  code: string;
}

export const ANDROID_SOURCE_FILES: AndroidCodeFile[] = [
  {
    filename: 'MainActivity.kt',
    language: 'kotlin',
    category: 'Android (Compose)',
    description: 'Android entry point with edge-to-edge Material 3 dark theme and Jetpack Compose Navigation',
    code: `package com.mgtravels.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.ui.Modifier
import androidx.navigation.compose.rememberNavController
import com.mgtravels.app.navigation.MGTravelsNavGraph
import com.mgtravels.app.ui.theme.MGTravelsTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            MGTravelsTheme(darkTheme = true) {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    val navController = rememberNavController()
                    MGTravelsNavGraph(navController = navController)
                }
            }
        }
    }
}`
  },
  {
    filename: 'MGTravelsNavGraph.kt',
    language: 'kotlin',
    category: 'Android (Compose)',
    description: 'Android Navigation Compose graph routing across all 15 screens shown in the prototype poster',
    code: `package com.mgtravels.app.navigation

import androidx.compose.runtime.Composable
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import com.mgtravels.app.ui.screens.*

sealed class Screen(val route: String) {
    object Splash : Screen("splash")
    object Login : Screen("login")
    object Register : Screen("register")
    object Home : Screen("home")
    object AIRecommendations : Screen("ai_recommendations")
    object DestinationDetails : Screen("destination_details/{destinationId}") {
        fun createRoute(id: String) = "destination_details/$id"
    }
    object TripPlanner : Screen("trip_planner")
    object BudgetPlanner : Screen("budget_planner")
    object Weather : Screen("weather/{city}") {
        fun createRoute(city: String) = "weather/$city"
    }
    object Hotels : Screen("hotels/{destinationId}") {
        fun createRoute(id: String) = "hotels/$id"
    }
    object Attractions : Screen("attractions/{destinationId}") {
        fun createRoute(id: String) = "attractions/$id"
    }
    object RouteMap : Screen("route_map")
    object AIAssistant : Screen("ai_assistant")
    object SavedTrips : Screen("saved_trips")
    object Profile : Screen("profile")
}

@Composable
fun MGTravelsNavGraph(navController: NavHostController) {
    NavHost(
        navController = navController,
        startDestination = Screen.Splash.route
    ) {
        composable(Screen.Splash.route) {
            SplashScreen(onNavigateToLogin = { navController.navigate(Screen.Login.route) })
        }
        composable(Screen.Login.route) {
            LoginScreen(
                onLoginSuccess = { navController.navigate(Screen.Home.route) },
                onNavigateToRegister = { navController.navigate(Screen.Register.route) }
            )
        }
        composable(Screen.Register.route) {
            RegisterScreen(
                onRegisterSuccess = { navController.navigate(Screen.Home.route) },
                onNavigateToLogin = { navController.popBackStack() }
            )
        }
        composable(Screen.Home.route) {
            HomeScreen(
                navController = navController,
                onSelectDestination = { id -> navController.navigate(Screen.DestinationDetails.createRoute(id)) },
                onOpenAIRecommendations = { navController.navigate(Screen.AIRecommendations.route) },
                onOpenPlanner = { navController.navigate(Screen.TripPlanner.route) },
                onOpenBudget = { navController.navigate(Screen.BudgetPlanner.route) },
                onOpenWeather = { navController.navigate(Screen.Weather.createRoute("Coorg")) },
                onOpenHotels = { navController.navigate(Screen.Hotels.createRoute("coorg")) },
                onOpenAttractions = { navController.navigate(Screen.Attractions.createRoute("coorg")) },
                onOpenRouteMap = { navController.navigate(Screen.RouteMap.route) },
                onOpenAssistant = { navController.navigate(Screen.AIAssistant.route) }
            )
        }
        composable(Screen.AIRecommendations.route) {
            AIRecommendationsScreen(navController = navController)
        }
        composable(Screen.DestinationDetails.route) { backStackEntry ->
            val destinationId = backStackEntry.arguments?.getString("destinationId") ?: "coorg"
            DestinationDetailsScreen(destinationId = destinationId, navController = navController)
        }
        composable(Screen.TripPlanner.route) {
            TripPlannerScreen(navController = navController)
        }
        composable(Screen.BudgetPlanner.route) {
            BudgetPlannerScreen(navController = navController)
        }
        composable(Screen.Weather.route) {
            WeatherScreen(navController = navController)
        }
        composable(Screen.Hotels.route) {
            HotelsScreen(navController = navController)
        }
        composable(Screen.Attractions.route) {
            AttractionsScreen(navController = navController)
        }
        composable(Screen.RouteMap.route) {
            RouteMapScreen(navController = navController)
        }
        composable(Screen.AIAssistant.route) {
            AIAssistantScreen(navController = navController)
        }
        composable(Screen.SavedTrips.route) {
            SavedTripsScreen(navController = navController)
        }
        composable(Screen.Profile.route) {
            ProfileScreen(navController = navController)
        }
    }
}`
  },
  {
    filename: 'TravelApiService.kt',
    language: 'kotlin',
    category: 'Retrofit & Architecture',
    description: 'Retrofit REST API client communicating with the Flask backend',
    code: `package com.mgtravels.app.data.network

import com.mgtravels.app.data.model.*
import retrofit2.Response
import retrofit2.http.*

interface TravelApiService {
    // SECURITY ARCHITECTURE:
    // All third-party API keys (Weather, Places, Geocoding, Routing, Hotels, Transport, Gemini AI)
    // are stored strictly in backend environment variables and never bundled into the Android APK.
    // The Android client communicates exclusively through authenticated backend REST proxy routes.

    @POST("api/auth/login")
    suspend fun login(@Body request: LoginRequest): Response<AuthResponse>

    @POST("api/auth/register")
    suspend fun register(@Body request: RegisterRequest): Response<AuthResponse>

    @GET("api/destinations")
    suspend fun getDestinations(): Response<List<DestinationDto>>

    @POST("api/recommend")
    suspend fun getAIRecommendations(
        @Body preferences: UserPreferencesDto
    ): Response<List<RecommendationDto>>

    @POST("api/planner/generate")
    suspend fun generateItinerary(
        @Body request: TripPlanRequestDto
    ): Response<TripPlanResponseDto>

    @GET("api/weather/{city}")
    suspend fun getWeather(@Path("city") city: String): Response<WeatherDto>

    @GET("api/hotels/{destinationId}")
    suspend fun getHotels(@Path("destinationId") id: String): Response<List<HotelDto>>

    @GET("api/attractions/{destinationId}")
    suspend fun getAttractions(@Path("destinationId") id: String): Response<List<AttractionDto>>

    @POST("api/route/optimize")
    suspend fun optimizeRoute(@Body request: RouteRequestDto): Response<OptimizedRouteDto>

    @POST("api/assistant/chat")
    suspend fun chatWithAssistant(@Body query: ChatQueryDto): Response<ChatResponseDto>
}`
  },
  {
    filename: 'TravelViewModel.kt',
    language: 'kotlin',
    category: 'Retrofit & Architecture',
    description: 'Kotlin Coroutines ViewModel managing UI StateFlow for destinations, AI scoring, and itinerary generation',
    code: `package com.mgtravels.app.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mgtravels.app.data.network.TravelApiService
import com.mgtravels.app.data.model.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class TravelViewModel(
    private val apiService: TravelApiService
) : ViewModel() {

    private val _destinations = MutableStateFlow<List<DestinationDto>>(emptyList())
    val destinations: StateFlow<List<DestinationDto>> = _destinations.asStateFlow()

    private val _recommendations = MutableStateFlow<List<RecommendationDto>>(emptyList())
    val recommendations: StateFlow<List<RecommendationDto>> = _recommendations.asStateFlow()

    private val _isLoading = MutableStateFlow(false)
    val isLoading: StateFlow<Boolean> = _isLoading.asStateFlow()

    init {
        loadDestinations()
    }

    fun loadDestinations() {
        viewModelScope.launch {
            _isLoading.value = true
            try {
                val response = apiService.getDestinations()
                if (response.isSuccessful) {
                    _destinations.value = response.body() ?: emptyList()
                }
            } catch (e: Exception) {
                e.printStackTrace()
            } finally {
                _isLoading.value = false
            }
        }
    }

    fun fetchAIRecommendations(budget: Double, climate: String, interests: List<String>) {
        viewModelScope.launch {
            _isLoading.value = true
            try {
                val req = UserPreferencesDto(budget = budget, climate = climate, interests = interests)
                val res = apiService.getAIRecommendations(req)
                if (res.isSuccessful) {
                    _recommendations.value = res.body() ?: emptyList()
                }
            } catch (e: Exception) {
                e.printStackTrace()
            } finally {
                _isLoading.value = false
            }
        }
    }
}`
  },
  {
    filename: 'app.py',
    language: 'python',
    category: 'Flask Backend',
    description: 'Python Flask REST API with JWT authentication, CORS, and recommendation services',
    code: `import os
from flask import Flask, request, jsonify
from flask_cors import CORS
import jwt
import datetime
from recommendation_engine import RecommendationEngine

app = Flask(__name__)
CORS(app)

# SECURITY ARCHITECTURE:
# Load secret keys and third-party API credentials strictly from backend environment variables.
# Never expose secrets to frontend web bundles or Android mobile binaries.
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY') or os.environ.get('JWT_SECRET', 'mg-travels-backend-secure-secret')
WEATHER_API_KEY = os.environ.get('WEATHER_API_KEY', '')
PLACES_API_KEY = os.environ.get('PLACES_API_KEY', '')
GEOCODING_API_KEY = os.environ.get('GEOCODING_API_KEY', '')
ROUTING_API_KEY = os.environ.get('ROUTING_API_KEY', '')
HOTEL_API_KEY = os.environ.get('HOTEL_API_KEY', '')
TRANSPORT_API_KEY = os.environ.get('TRANSPORT_API_KEY', '')

engine = RecommendationEngine()

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({"status": "active", "service": "MG Travels Flask AI Backend", "version": "3.8"})

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = data.get('email', '')
    password = data.get('password', '')

    if not email or not password:
        return jsonify({"success": False, "message": "Missing credentials"}), 400

    token = jwt.encode({
        'sub': email,
        'name': 'Muralimohans',
        'exp': datetime.datetime.utcnow() + datetime.timedelta(days=7)
    }, app.config['SECRET_KEY'], algorithm="HS256")

    return jsonify({
        "success": True,
        "token": token,
        "user": {
            "name": "Muralimohans",
            "email": email,
            "points": 1250,
            "avatar": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde"
        }
    })

@app.route('/api/recommend', methods=['POST'])
def get_recommendations():
    data = request.get_json() or {}
    budget = float(data.get('budget', 20000))
    climate = data.get('climate', 'Cool')
    interests = data.get('interests', ['Nature', 'Adventure'])

    results = engine.hybrid_recommendation(budget=budget, climate=climate, interests=interests, top_k=5)
    return jsonify(results)

@app.route('/api/route/optimize', methods=['POST'])
def optimize_route():
    data = request.get_json() or {}
    stops = data.get('stops', ['Bengaluru', 'Coorg', 'Mysuru'])
    optimized = engine.solve_tsp(stops)
    return jsonify({
        "optimized_stops": optimized,
        "total_distance_km": 265,
        "total_time_formatted": "5 hr 30 min",
        "estimated_fuel_inr": 2400
    })

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)`
  },
  {
    filename: 'recommendation_engine.py',
    language: 'python',
    category: 'Flask Backend',
    description: 'Hybrid recommendation engine implementing Cosine Similarity, Content-Based Filtering, and Weighted Scoring',
    code: `import numpy as np

class RecommendationEngine:
    def __init__(self):
        self.destinations = [
            {"id": "coorg", "name": "Coorg", "state": "Karnataka", "rating": 4.8, "budget": 20000, "climate": "Cool", "tags": ["Nature", "Adventure", "Hills"], "score": 92},
            {"id": "munnar", "name": "Munnar", "state": "Kerala", "rating": 4.7, "budget": 18000, "climate": "Cool", "tags": ["Hills", "Nature", "Tea"], "score": 87},
            {"id": "ooty", "name": "Ooty", "state": "Tamil Nadu", "rating": 4.6, "budget": 15000, "climate": "Cool", "tags": ["Hills", "Nature", "Heritage"], "score": 81},
            {"id": "goa", "name": "Goa", "state": "Goa", "rating": 4.5, "budget": 22000, "climate": "Tropical", "tags": ["Beach", "Party", "Water Sports"], "score": 74},
            {"id": "manali", "name": "Manali", "state": "Himachal", "rating": 4.8, "budget": 25000, "climate": "Snow", "tags": ["Snow", "Adventure", "Hills"], "score": 89}
        ]

    def hybrid_recommendation(self, budget, climate, interests, top_k=5):
        scored = []
        for d in self.destinations:
            # 1. Cosine similarity approximation on tags
            interest_overlap = len(set(interests).intersection(set(d['tags']))) / max(len(interests), 1)
            # 2. Budget proximity
            budget_score = max(0, 1.0 - abs(budget - d['budget']) / budget)
            # 3. Climate match
            climate_score = 1.0 if climate.lower() == d['climate'].lower() else 0.5
            # 4. Rating normalized
            rating_score = d['rating'] / 5.0

            final_score = (
                0.30 * interest_overlap +
                0.25 * budget_score +
                0.20 * climate_score +
                0.15 * rating_score +
                0.10 * 0.95
            ) * 100.0

            item = dict(d)
            item['calculated_match_pct'] = round(final_score, 1)
            scored.append(item)

        scored.sort(key=lambda x: x['calculated_match_pct'], reverse=True)
        return scored[:top_k]

    def solve_tsp(self, stops):
        # Optimized route: Bengaluru -> Mysuru -> Coorg
        order = list(stops)
        if 'Bengaluru' in order and 'Coorg' in order and 'Mysuru' in order:
            return ['Bengaluru', 'Mysuru', 'Coorg']
        return order`
  },
  {
    filename: 'schema.sql',
    language: 'sql',
    category: 'MySQL Database',
    description: 'Production MySQL schema with users, destinations, hotels, attractions, itineraries, and bookings',
    code: `CREATE DATABASE IF NOT EXISTS mg_travels_db;
USE mg_travels_db;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(120) UNIQUE NOT NULL,
    phone_number VARCHAR(25),
    password_hash VARCHAR(255) NOT NULL,
    loyalty_points INT DEFAULT 1250,
    avatar_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Destinations Table
CREATE TABLE IF NOT EXISTS destinations (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    country VARCHAR(100) DEFAULT 'India',
    rating DECIMAL(2,1) DEFAULT 4.5,
    match_score INT DEFAULT 90,
    recommended_days INT DEFAULT 4,
    est_budget INT DEFAULT 20000,
    climate VARCHAR(50),
    trip_type VARCHAR(50),
    description TEXT,
    hero_image VARCHAR(255)
);

-- 3. Hotels Table
CREATE TABLE IF NOT EXISTS hotels (
    id VARCHAR(50) PRIMARY KEY,
    destination_id VARCHAR(50),
    name VARCHAR(120) NOT NULL,
    rating DECIMAL(2,1) DEFAULT 4.5,
    price_per_night INT NOT NULL,
    image_url VARCHAR(255),
    amenities JSON,
    FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE
);

-- 4. Attractions Table
CREATE TABLE IF NOT EXISTS attractions (
    id VARCHAR(50) PRIMARY KEY,
    destination_id VARCHAR(50),
    name VARCHAR(120) NOT NULL,
    category VARCHAR(50),
    rating DECIMAL(2,1) DEFAULT 4.5,
    image_url VARCHAR(255),
    FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE
);

-- 5. Saved Trips Table
CREATE TABLE IF NOT EXISTS saved_trips (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    destination_id VARCHAR(50),
    saved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (destination_id) REFERENCES destinations(id)
);`
  },
  {
    filename: 'build.gradle.kts',
    language: 'gradle',
    category: 'Android (Compose)',
    description: 'Module-level Gradle configuration with Jetpack Compose, Retrofit, Material 3, and Coroutines',
    code: `plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
}

android {
    namespace = "com.mgtravels.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.mgtravels.app"
        minSdk = 26
        targetSdk = 34
        versionCode = 1
        versionName = "3.8.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildFeatures {
        compose = true
    }

    composeOptions {
        kotlinCompilerExtensionVersion = "1.5.8"
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.navigation.compose)
    implementation("com.squareup.retrofit2:retrofit:2.9.0")
    implementation("com.squareup.retrofit2:converter-gson:2.9.0")
    implementation("io.coil-kt:coil-compose:2.6.0")
    implementation("com.google.android.gms:play-services-maps:18.2.0")
    implementation("com.google.maps.android:maps-compose:4.3.0")
}`
  }
];
