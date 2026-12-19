package com.mgtravels.app.data.repository

import com.mgtravels.app.data.model.*
import com.mgtravels.app.data.network.TravelApiService

class TravelRepository(private val apiService: TravelApiService) {

    suspend fun login(identifier: String, pass: String): AuthResponse? {
        val res = apiService.login(LoginRequest(identifier, pass))
        return if (res.isSuccessful) res.body() else null
    }

    suspend fun register(fullName: String, email: String, pass: String, climates: List<String>, types: List<String>): AuthResponse? {
        val res = apiService.register(RegisterRequest(fullName, email, pass, climates, types))
        return if (res.isSuccessful) res.body() else null
    }

    suspend fun getRecommendations(budget: Int, days: Int, climate: String, type: String): List<DestinationDto> {
        val res = apiService.getRecommendations(RecommendationRequestDto(budget, days, climate, type))
        return if (res.isSuccessful) res.body()?.recommendations ?: emptyList() else emptyList()
    }

    suspend fun getHotels(): List<HotelDto> {
        val res = apiService.getHotels()
        return if (res.isSuccessful) res.body()?.hotels ?: emptyList() else emptyList()
    }

    suspend fun getAttractions(): List<AttractionDto> {
        val res = apiService.getAttractions()
        return if (res.isSuccessful) res.body()?.attractions ?: emptyList() else emptyList()
    }

    suspend fun getTransitPricing(origin: String, destination: String, mode: String): TransitPricingResponse? {
        val res = apiService.getTransitPricing(TransitPricingRequest(origin, destination, mode))
        return if (res.isSuccessful) res.body() else null
    }

    suspend fun searchPlace(query: String, origin: String = "Bengaluru"): SearchPlaceResponse? {
        val res = apiService.searchPlace(SearchPlaceRequest(query, origin))
        return if (res.isSuccessful) res.body() else null
    }
}
