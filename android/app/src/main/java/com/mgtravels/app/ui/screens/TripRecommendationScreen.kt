package com.mgtravels.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavController
import com.mgtravels.app.ui.theme.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TripRecommendationScreen(
    navController: NavController,
    onSelectDestination: (String) -> Unit
) {
    var budget by remember { mutableStateOf(35000f) }
    var days by remember { mutableStateOf(4) }
    var selectedClimate by remember { mutableStateOf("Cool") }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("AI Trip Recommendation") },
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
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(20.dp),
                    colors = CardDefaults.cardColors(containerColor = DarkSurface)
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("Total Budget", color = TextSecondary, fontSize = 12.sp)
                            Text("₹${budget.toInt().toLong()}", color = Cyan80, fontWeight = FontWeight.Bold)
                        }

                        Slider(
                            value = budget,
                            onValueChange = { budget = it },
                            valueRange = 5000f..100000f,
                            steps = 19
                        )

                        Spacer(modifier = Modifier.height(12.dp))

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("Duration", color = TextSecondary, fontSize = 12.sp)
                            Text("$days Days", color = Amber80, fontWeight = FontWeight.Bold)
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            listOf(2, 3, 4, 5, 7).forEach { d ->
                                FilterChip(
                                    selected = days == d,
                                    onClick = { days = d },
                                    label = { Text("$d Days") }
                                )
                            }
                        }
                    }
                }
            }

            item {
                Text(
                    text = "BEST MATCHED DESTINATIONS (COSINE SIMILARITY)",
                    color = TextSecondary,
                    fontWeight = FontWeight.Bold,
                    fontSize = 11.sp
                )
            }

            items(3) { index ->
                val names = listOf("Coorg (Kodagu)", "Munnar", "Ooty (Nilgiris)")
                val scores = listOf(98, 94, 91)
                val destId = listOf("coorg", "munnar", "ooty")[index]

                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onSelectDestination(destId) },
                    shape = RoundedCornerShape(20.dp),
                    colors = CardDefaults.cardColors(containerColor = DarkSurface)
                ) {
                    Row(
                        modifier = Modifier.padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Default.AutoAwesome, contentDescription = null, tint = Cyan80, modifier = Modifier.size(16.dp))
                                Spacer(modifier = Modifier.width(4.dp))
                                Text("${scores[index]}% Match", color = Cyan80, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            }
                            Text(names[index], style = MaterialTheme.typography.titleMedium, color = Color.White)
                            Text("Estimated Cost: ₹${(budget * 0.8f).toInt()}", color = TextSecondary, fontSize = 12.sp)
                        }

                        Button(
                            onClick = { onSelectDestination(destId) },
                            colors = ButtonDefaults.buttonColors(containerColor = Cyan80),
                            shape = RoundedCornerShape(12.dp)
                        ) {
                            Text("Explore", color = DarkBackground, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                        }
                    }
                }
            }
        }
    }
}
