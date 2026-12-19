package com.mgtravels.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Navigation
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

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AttractionsScreen(
    navController: NavController,
    onPlanRoute: (String) -> Unit
) {
    val demoAttractions = listOf(
        Pair("Abbey Falls & Hanging Bridge", "Cascading waterfall enveloped by dense spice bushes"),
        Pair("Raja's Seat Sunset Viewpoint", "Historic garden viewpoint once frequented by Kodava kings"),
        Pair("Dubare Elephant Camp", "Riverfront interaction & eco-tourism sanctuary")
    )

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Attractions & Sights") },
                navigationIcon = {
                    IconButton(onClick = { navController.popBackStack() }) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = DarkSurface)
            )
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .background(DarkBackground)
                .padding(padding)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            items(demoAttractions.size) { index ->
                val (name, desc) = demoAttractions[index]
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(20.dp),
                    colors = CardDefaults.cardColors(containerColor = DarkSurface)
                ) {
                    Column {
                        AsyncImage(
                            model = "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=800&q=80",
                            contentDescription = name,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(140.dp)
                                .clip(RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp)),
                            contentScale = ContentScale.Crop
                        )
                        Column(modifier = Modifier.padding(16.dp)) {
                            Text(name, style = MaterialTheme.typography.titleMedium, color = Color.White)
                            Text(desc, color = TextSecondary, fontSize = 12.sp, modifier = Modifier.padding(vertical = 4.dp))
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("Entry: ₹50 / person", color = Cyan80, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                OutlinedButton(
                                    onClick = { onPlanRoute(name) },
                                    shape = RoundedCornerShape(12.dp)
                                ) {
                                    Icon(Icons.Default.Navigation, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text("Map Route", fontSize = 12.sp)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
