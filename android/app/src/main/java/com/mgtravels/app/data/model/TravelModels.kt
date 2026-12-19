package com.mgtravels.app.data.model

import com.google.gson.annotations.SerializedName

data class UserDto(
    @SerializedName("id") val id: String,
    @SerializedName("username") val username: String,
    @SerializedName("fullName") val fullName: String,
    @SerializedName("email") val email: String,
    @SerializedName("phone") val phone: String? = null,
    @SerializedName("avatarUrl") val avatarUrl: String? = null,
    @SerializedName("loyaltyPoints") val loyaltyPoints: Int = 500,
    @SerializedName("walletBalance") val walletBalance: Int = 1000,
    @SerializedName("savedDestinationIds") val savedDestinationIds: List<String> = emptyList()
)

data class AuthResponse(
    @SerializedName("success") val success: Boolean,
    @SerializedName("message") val message: String?,
    @SerializedName("user") val user: UserDto?
)

data class LoginRequest(
    @SerializedName("identifier") val identifier: String,
    @SerializedName("password") val password: String
)

data class RegisterRequest(
    @SerializedName("fullName") val fullName: String,
    @SerializedName("email") val email: String,
    @SerializedName("password") val password: String,
    @SerializedName("preferredClimates") val preferredClimates: List<String> = emptyList(),
    @SerializedName("preferredTripTypes") val preferredTripTypes: List<String> = emptyList()
)

data class DestinationDto(
    @SerializedName("id") val id: String,
    @SerializedName("name") val name: String,
    @SerializedName("state") val state: String,
    @SerializedName("country") val country: String,
    @SerializedName("tagline") val tagline: String,
    @SerializedName("description") val description: String,
    @SerializedName("type") val type: String,
    @SerializedName("climate") val climate: String,
    @SerializedName("rating") val rating: Double,
    @SerializedName("idealDays") val idealDays: Int,
    @SerializedName("heroImage") val heroImage: String,
    @SerializedName("galleryImages") val galleryImages: List<String> = emptyList(),
    @SerializedName("estimatedBudgetPerDay") val estimatedBudgetPerDay: BudgetTierDto,
    @SerializedName("bestTimeToVisitMonths") val bestTimeToVisitMonths: String
)

data class BudgetTierDto(
    @SerializedName("budget") val budget: Int,
    @SerializedName("standard") val standard: Int,
    @SerializedName("luxury") val luxury: Int
)

data class RecommendationRequestDto(
    @SerializedName("budget") val budget: Int,
    @SerializedName("days") val days: Int,
    @SerializedName("climate") val climate: String,
    @SerializedName("tripType") val tripType: String
)

data class RecommendationResponseDto(
    @SerializedName("success") val success: Boolean,
    @SerializedName("recommendations") val recommendations: List<DestinationDto>
)

data class HotelDto(
    @SerializedName("id") val id: String,
    @SerializedName("destinationId") val destinationId: String,
    @SerializedName("name") val name: String,
    @SerializedName("rating") val rating: Double,
    @SerializedName("pricePerNight") val pricePerNight: Int,
    @SerializedName("imageUrl") val imageUrl: String,
    @SerializedName("tier") val tier: String,
    @SerializedName("amenities") val amenities: List<String> = emptyList()
)

data class HotelsResponseDto(
    @SerializedName("success") val success: Boolean,
    @SerializedName("hotels") val hotels: List<HotelDto>
)

data class AttractionDto(
    @SerializedName("id") val id: String,
    @SerializedName("destinationId") val destinationId: String,
    @SerializedName("name") val name: String,
    @SerializedName("category") val category: String,
    @SerializedName("rating") val rating: Double,
    @SerializedName("imageUrl") val imageUrl: String,
    @SerializedName("entryFeeInr") val entryFeeInr: Int,
    @SerializedName("timings") val timings: String
)

data class AttractionsResponseDto(
    @SerializedName("success") val success: Boolean,
    @SerializedName("attractions") val attractions: List<AttractionDto>
)

data class TransitPricingRequest(
    @SerializedName("origin") val origin: String,
    @SerializedName("destination") val destination: String,
    @SerializedName("preferredMode") val preferredMode: String
)

data class TransitModeDto(
    @SerializedName("id") val id: String,
    @SerializedName("label") val label: String,
    @SerializedName("estTime") val estTime: String,
    @SerializedName("estCost") val estCost: Int
)

data class TransitPricingResponse(
    @SerializedName("success") val success: Boolean,
    @SerializedName("distanceKm") val distanceKm: Int,
    @SerializedName("modes") val modes: List<TransitModeDto>
)

data class SearchPlaceRequest(
    @SerializedName("query") val query: String,
    @SerializedName("origin") val origin: String = "Bengaluru"
)

data class SearchPlacePricingDto(
    @SerializedName("dailyBudget") val dailyBudget: BudgetTierDto,
    @SerializedName("minHotelPrice") val minHotelPrice: Int,
    @SerializedName("maxHotelPrice") val maxHotelPrice: Int,
    @SerializedName("foodAveragePerDay") val foodAveragePerDay: Int,
    @SerializedName("localTransportPerDay") val localTransportPerDay: Int,
    @SerializedName("currency") val currency: String,
    @SerializedName("symbol") val symbol: String
)

data class SearchPlaceResponse(
    @SerializedName("success") val success: Boolean,
    @SerializedName("destination") val destination: DestinationDto?,
    @SerializedName("attractions") val attractions: List<AttractionDto>?,
    @SerializedName("hotels") val hotels: List<HotelDto>?,
    @SerializedName("pricing") val pricing: SearchPlacePricingDto?
)
