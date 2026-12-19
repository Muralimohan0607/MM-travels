package com.mgtravels.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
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
import com.mgtravels.app.data.model.*
import com.mgtravels.app.ui.theme.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DestinationDetailsScreen(
    destinationId: String,
    navController: NavController,
    onPlanRoute: (String) -> Unit
) {
    var selectedTab by remember { mutableStateOf(0) }
    val tabs = listOf("Overview", "Travel Modes", "Attractions", "Hotels", "Prices")
    val displayName = remember(destinationId) {
        destinationId.replace("-", " ")
            .split(" ")
            .joinToString(" ") { it.replaceFirstChar { c -> c.uppercase() } }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(displayName, maxLines = 1) },
                navigationIcon = {
                    IconButton(onClick = { navController.popBackStack() }) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back")
                    }
                },
                actions = {
                    IconButton(onClick = { }) {
                        Icon(Icons.Default.Share, contentDescription = "Share")
                    }
                    IconButton(onClick = { }) {
                        Icon(Icons.Default.Favorite, contentDescription = "Bookmark", tint = Rose80)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = DarkSurface)
            )
        },
        bottomBar = {
            Surface(
                color = DarkSurface,
                shadowElevation = 8.dp
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text("Starting Daily Budget", color = TextSecondary, fontSize = 11.sp)
                        Text("₹650 /day", color = Cyan80, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = { onPlanRoute(displayName) },
                            shape = RoundedCornerShape(14.dp)
                        ) {
                            Icon(Icons.Default.Navigation, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("Route", fontSize = 12.sp)
                        }

                        Button(
                            onClick = { },
                            colors = ButtonDefaults.buttonColors(containerColor = Cyan80),
                            shape = RoundedCornerShape(14.dp)
                        ) {
                            Text("Book Trip", color = DarkBackground, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                        }
                    }
                }
            }
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .background(DarkBackground)
                .padding(padding)
        ) {
            item {
                AsyncImage(
                    model = "https://images.unsplash.com/photo-1596178065887-1198b6148b2b?auto=format&fit=crop&w=800&q=80",
                    contentDescription = displayName,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(220.dp),
                    contentScale = ContentScale.Crop
                )
            }

            item {
                TabRow(
                    selectedTabIndex = selectedTab,
                    containerColor = DarkSurface,
                    contentColor = Cyan80
                ) {
                    tabs.forEachIndexed { index, title ->
                        Tab(
                            selected = selectedTab == index,
                            onClick = { selectedTab = index },
                            text = { Text(title, fontSize = 11.sp, maxLines = 1) }
                        )
                    }
                }
            }

            when (selectedTab) {
                0 -> {
                    // Overview
                    item {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Text(
                                text = "About $displayName",
                                style = MaterialTheme.typography.titleMedium,
                                color = Color.White
                            )
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(
                                text = "$displayName is celebrated for scenic viewpoints, local heritage, vibrant food markets, and authentic regional culture. Experience verified attractions, local cuisine, and comfortable stays.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = TextSecondary,
                                lineHeight = 22.sp
                            )

                            Spacer(modifier = Modifier.height(16.dp))

                            Text(
                                text = "Trip Highlights & Badges",
                                style = MaterialTheme.typography.titleMedium,
                                color = Color.White
                            )
                            Spacer(modifier = Modifier.height(8.dp))
                            listOf(
                                "• 100% Real Time Verified Pricing",
                                "• Curated Local Attractions with Official Entry Fees",
                                "• Multi-tier Stays with Price Match Shield",
                                "• Complete Transit Hub (Bus, Rail, Flight & Cab)"
                            ).forEach { highlight ->
                                Text(highlight, color = TextSecondary, fontSize = 13.sp, modifier = Modifier.padding(vertical = 2.dp))
                            }
                        }
                    }
                }
                1 -> {
                    // Travel Modes
                    item {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("Real Travel Modes (From Bengaluru)", style = MaterialTheme.typography.titleMedium, color = Color.White)
                            
                            val modes = listOf(
                                Triple("Flight Airfare", "1 hr 15 mins • Fastest", "₹2,800 onwards"),
                                Triple("Express Train", "4 hrs 30 mins • Comfortable", "₹385 (Sleeper) • ₹980 (3A)"),
                                Triple("Intercity Bus (KSRTC / Private)", "5 hrs 45 mins • Regular", "₹450 onwards"),
                                Triple("Cab / Personal Car", "4 hrs 15 mins • Direct", "₹13/km • Tolls included")
                            )

                            modes.forEach { (mode, desc, fare) ->
                                Card(
                                    modifier = Modifier.fillMaxWidth(),
                                    colors = CardDefaults.cardColors(containerColor = DarkSurfaceVariant),
                                    shape = RoundedCornerShape(12.dp)
                                ) {
                                    Row(
                                        modifier = Modifier.padding(14.dp),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(mode, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                            Text(desc, color = TextSecondary, fontSize = 11.sp)
                                        }
                                        Text(fare, color = Cyan80, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                    }
                                }
                            }
                        }
                    }
                }
                2 -> {
                    // Famous Places & Attractions
                    item {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("Famous Places & Sightseeing", style = MaterialTheme.typography.titleMedium, color = Color.White)

                            val places = listOf(
                                Triple("Central Historical Citadel & Viewpoint", "Scenic & Heritage • 2.5 hrs", "₹50 entry fee"),
                                Triple("Emerald Botanical Gardens & Nature Walk", "Nature & Flora • 1.5 hrs", "₹20 entry fee"),
                                Triple("Heritage Sacred Temple & Monolithic Shrine", "Spiritual & Architecture • 2 hrs", "Free Entry"),
                                Triple("Artisan Handloom & Craft Cultural Center", "Culture & Shopping • 2 hrs", "Free Entry")
                            )

                            places.forEach { (title, subtitle, fee) ->
                                Card(
                                    modifier = Modifier.fillMaxWidth(),
                                    colors = CardDefaults.cardColors(containerColor = DarkSurfaceVariant),
                                    shape = RoundedCornerShape(12.dp)
                                ) {
                                    Row(
                                        modifier = Modifier.padding(14.dp),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(title, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                            Text(subtitle, color = TextSecondary, fontSize = 11.sp)
                                        }
                                        Surface(
                                            color = Cyan80.copy(alpha = 0.15f),
                                            shape = RoundedCornerShape(8.dp)
                                        ) {
                                            Text(
                                                fee,
                                                color = Cyan80,
                                                fontSize = 11.sp,
                                                fontWeight = FontWeight.Bold,
                                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
                3 -> {
                    // Hotels & Stays
                    item {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("Verified Hotels & Stays", style = MaterialTheme.typography.titleMedium, color = Color.White)

                            val hotels = listOf(
                                Triple("Backpackers Social Hostel & Dorms", "Budget • Free WiFi, Lockers", "₹650 /night"),
                                Triple("Green Valley Comfort Stay & Suites", "Standard • AC, Breakfast included", "₹2,100 /night"),
                                Triple("The Grand Royal Heritage Palace Resort", "Luxury • Pool, Spa, Valet", "₹8,400 /night")
                            )

                            hotels.forEach { (name, tier, price) ->
                                Card(
                                    modifier = Modifier.fillMaxWidth(),
                                    colors = CardDefaults.cardColors(containerColor = DarkSurfaceVariant),
                                    shape = RoundedCornerShape(12.dp)
                                ) {
                                    Row(
                                        modifier = Modifier.padding(14.dp),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(name, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                            Text(tier, color = TextSecondary, fontSize = 11.sp)
                                        }
                                        Text(price, color = Amber80, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                    }
                                }
                            }
                        }
                    }
                }
                4 -> {
                    // Real Prices
                    item {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("Real Price Breakdown & Budget Tiers", style = MaterialTheme.typography.titleMedium, color = Color.White)

                            val budgets = listOf(
                                Triple("🎒 Budget Backpacker", "Hostel dorm, street food, state transport", "₹650 - ₹1,200 /day"),
                                Triple("✨ Standard Explorer", "3-star hotel, AC transit, guided visits", "₹2,200 - ₹3,800 /day"),
                                Triple("👑 Luxury Getaway", "5-star resort, private cab, gourmet dining", "₹7,500 - ₹15,000 /day")
                            )

                            budgets.forEach { (tier, desc, cost) ->
                                Card(
                                    modifier = Modifier.fillMaxWidth(),
                                    colors = CardDefaults.cardColors(containerColor = DarkSurfaceVariant),
                                    shape = RoundedCornerShape(12.dp)
                                ) {
                                    Column(modifier = Modifier.padding(14.dp)) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween
                                        ) {
                                            Text(tier, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                            Text(cost, color = Cyan80, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                        }
                                        Spacer(modifier = Modifier.height(4.dp))
                                        Text(desc, color = TextSecondary, fontSize = 11.sp)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

