package com.mgtravels.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavController
import coil.compose.AsyncImage
import com.mgtravels.app.ui.theme.*

@Composable
fun HomeScreen(
    navController: NavController,
    onSelectDestination: (String) -> Unit,
    onNavigateToRecommend: () -> Unit,
    onNavigateToHotels: () -> Unit,
    onNavigateToAttractions: () -> Unit,
    onNavigateToRoutes: (String) -> Unit,
    onNavigateToTrips: () -> Unit,
    onNavigateToProfile: () -> Unit
) {
    var searchQuery by remember { mutableStateOf("") }
    var selectedCategory by remember { mutableStateOf("All") }

    val categories = listOf("All", "Hill Stations", "Beaches", "Heritage", "Wildlife")

    val demoDestinations = listOf(
        Triple("coorg", "Coorg (Kodagu)", "The Scotland of India with misty hills & coffee plantations"),
        Triple("munnar", "Munnar", "Endless rolling tea estates, cool mountain mists and spice trails"),
        Triple("goa", "Goa (Panaji)", "Sun-kissed Arabian Sea beaches, vibrant shacks & Portuguese forts"),
        Triple("hampi", "Hampi", "UNESCO World Heritage boulder city and majestic Vijayanagara ruins")
    )

    Scaffold(
        bottomBar = {
            NavigationBar(
                containerColor = DarkSurface,
                contentColor = Cyan80
            ) {
                NavigationBarItem(
                    selected = true,
                    onClick = { },
                    icon = { Icon(Icons.Default.Explore, contentDescription = "Explore") },
                    label = { Text("Explore") }
                )
                NavigationBarItem(
                    selected = false,
                    onClick = onNavigateToRecommend,
                    icon = { Icon(Icons.Default.AutoAwesome, contentDescription = "AI Match") },
                    label = { Text("AI Match") }
                )
                NavigationBarItem(
                    selected = false,
                    onClick = onNavigateToHotels,
                    icon = { Icon(Icons.Default.Hotel, contentDescription = "Hotels") },
                    label = { Text("Hotels") }
                )
                NavigationBarItem(
                    selected = false,
                    onClick = onNavigateToTrips,
                    icon = { Icon(Icons.Default.ConfirmationNumber, contentDescription = "Passes") },
                    label = { Text("Passes") }
                )
                NavigationBarItem(
                    selected = false,
                    onClick = onNavigateToProfile,
                    icon = { Icon(Icons.Default.Person, contentDescription = "Profile") },
                    label = { Text("Profile") }
                )
            }
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .background(DarkBackground)
                .padding(padding)
                .padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            item {
                Spacer(modifier = Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            text = "MG TRAVELS AI",
                            color = Cyan80,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = "Hi, Traveler 👋",
                            style = MaterialTheme.typography.titleLarge,
                            color = Color.White
                        )
                    }

                    AssistChip(
                        onClick = onNavigateToProfile,
                        label = { Text("1,250 Miles", color = Amber80, fontWeight = FontWeight.Bold) }
                    )
                }
            }

            // Search Bar
            item {
                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    placeholder = { Text("Search any place (e.g. Ooty, Jaipur, Paris, Coorg...)") },
                    leadingIcon = { Icon(Icons.Default.Search, contentDescription = null, tint = TextSecondary) },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(16.dp),
                    singleLine = true
                )
            }

            if (searchQuery.isNotBlank()) {
                item {
                    Card(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable {
                                onSelectDestination(searchQuery.trim().lowercase())
                            },
                        shape = RoundedCornerShape(16.dp),
                        colors = CardDefaults.cardColors(containerColor = Cyan80.copy(alpha = 0.15f))
                    ) {
                        Row(
                            modifier = Modifier.padding(14.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "Search \"$searchQuery\" in Real-Time",
                                    color = Color.White,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 13.sp
                                )
                                Text(
                                    text = "Get place details, travel modes, famous sights, hotels & real prices",
                                    color = TextSecondary,
                                    fontSize = 11.sp
                                )
                            }
                            Icon(
                                Icons.Default.ArrowForward,
                                contentDescription = null,
                                tint = Cyan80,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    }
                }
            }

            // AI Recommendation Prompt Card
            item {
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onNavigateToRecommend() },
                    shape = RoundedCornerShape(20.dp),
                    colors = CardDefaults.cardColors(containerColor = DarkSurfaceVariant)
                ) {
                    Row(
                        modifier = Modifier.padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "✨ AI Trip Matcher",
                                color = Cyan80,
                                fontWeight = FontWeight.Bold,
                                fontSize = 12.sp
                            )
                            Text(
                                text = "Find Ideal Trips Under Your Budget",
                                color = Color.White,
                                fontWeight = FontWeight.Bold,
                                fontSize = 15.sp
                            )
                            Text(
                                text = "12-factor vector scoring matching your budget & season",
                                color = TextSecondary,
                                fontSize = 12.sp
                            )
                        }
                        Icon(
                            imageVector = Icons.Default.ArrowForward,
                            contentDescription = null,
                            tint = Cyan80,
                            modifier = Modifier.size(24.dp)
                        )
                    }
                }
            }

            // Category Chips
            item {
                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    items(categories) { cat ->
                        FilterChip(
                            selected = selectedCategory == cat,
                            onClick = { selectedCategory = cat },
                            label = { Text(cat) }
                        )
                    }
                }
            }

            // Curated Destinations
            item {
                Text(
                    text = "CURATED DESTINATIONS",
                    color = TextSecondary,
                    fontWeight = FontWeight.Bold,
                    fontSize = 12.sp
                )
            }

            items(demoDestinations) { (id, name, tagline) ->
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onSelectDestination(id) },
                    shape = RoundedCornerShape(20.dp),
                    colors = CardDefaults.cardColors(containerColor = DarkSurface)
                ) {
                    Column {
                        AsyncImage(
                            model = "https://images.unsplash.com/photo-1596178065887-1198b6148b2b?auto=format&fit=crop&w=800&q=80",
                            contentDescription = name,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(160.dp)
                                .clip(RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp)),
                            contentScale = ContentScale.Crop
                        )
                        Column(modifier = Modifier.padding(16.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text(
                                    text = name,
                                    style = MaterialTheme.typography.titleMedium,
                                    color = Color.White
                                )
                                Text(
                                    text = "★ 4.8",
                                    color = Amber80,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                            Text(
                                text = tagline,
                                style = MaterialTheme.typography.bodyMedium,
                                color = TextSecondary,
                                modifier = Modifier.padding(vertical = 4.dp)
                            )
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = "From ₹800 /day",
                                    color = Cyan80,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 13.sp
                                )
                                TextButton(onClick = { onNavigateToRoutes(name) }) {
                                    Text("View Route →", color = Teal80, fontSize = 12.sp)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
