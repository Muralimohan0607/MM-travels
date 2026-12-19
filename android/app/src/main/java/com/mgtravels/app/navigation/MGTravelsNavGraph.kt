package com.mgtravels.app.navigation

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
    object Recommendation : Screen("recommendation")
    object DestinationDetails : Screen("destination_details/{destinationId}") {
        fun createRoute(id: String) = "destination_details/$id"
    }
    object Hotels : Screen("hotels")
    object Attractions : Screen("attractions")
    object RouteMap : Screen("route_map/{destination}") {
        fun createRoute(dest: String) = "route_map/$dest"
    }
    object Profile : Screen("profile")
    object TripHistory : Screen("trip_history")
}

@Composable
fun MGTravelsNavGraph(navController: NavHostController) {
    NavHost(
        navController = navController,
        startDestination = Screen.Splash.route
    ) {
        composable(Screen.Splash.route) {
            SplashScreen(
                onExplore = { navController.navigate(Screen.Home.route) },
                onSignIn = { navController.navigate(Screen.Login.route) }
            )
        }
        composable(Screen.Login.route) {
            LoginScreen(
                onLoginSuccess = { navController.navigate(Screen.Home.route) },
                onNavigateToRegister = { navController.navigate(Screen.Register.route) },
                onSkipToHome = { navController.navigate(Screen.Home.route) }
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
                onSelectDestination = { destId -> navController.navigate(Screen.DestinationDetails.createRoute(destId)) },
                onNavigateToRecommend = { navController.navigate(Screen.Recommendation.route) },
                onNavigateToHotels = { navController.navigate(Screen.Hotels.route) },
                onNavigateToAttractions = { navController.navigate(Screen.Attractions.route) },
                onNavigateToRoutes = { destName -> navController.navigate(Screen.RouteMap.createRoute(destName)) },
                onNavigateToTrips = { navController.navigate(Screen.TripHistory.route) },
                onNavigateToProfile = { navController.navigate(Screen.Profile.route) }
            )
        }
        composable(Screen.Recommendation.route) {
            TripRecommendationScreen(
                navController = navController,
                onSelectDestination = { id -> navController.navigate(Screen.DestinationDetails.createRoute(id)) }
            )
        }
        composable(Screen.DestinationDetails.route) { backStackEntry ->
            val destinationId = backStackEntry.arguments?.getString("destinationId") ?: "coorg"
            DestinationDetailsScreen(
                destinationId = destinationId,
                navController = navController,
                onPlanRoute = { name -> navController.navigate(Screen.RouteMap.createRoute(name)) }
            )
        }
        composable(Screen.Hotels.route) {
            HotelsScreen(navController = navController)
        }
        composable(Screen.Attractions.route) {
            AttractionsScreen(
                navController = navController,
                onPlanRoute = { name -> navController.navigate(Screen.RouteMap.createRoute(name)) }
            )
        }
        composable(Screen.RouteMap.route) { backStackEntry ->
            val destination = backStackEntry.arguments?.getString("destination") ?: "Coorg (Kodagu)"
            RouteMapScreen(
                destination = destination,
                navController = navController
            )
        }
        composable(Screen.Profile.route) {
            ProfileScreen(
                navController = navController,
                onNavigateToTrips = { navController.navigate(Screen.TripHistory.route) },
                onLogout = { navController.navigate(Screen.Login.route) }
            )
        }
        composable(Screen.TripHistory.route) {
            TripHistoryScreen(navController = navController)
        }
    }
}
