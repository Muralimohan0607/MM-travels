package com.mgtravels.app.data.network

import com.mgtravels.app.data.model.*
import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST

interface TravelApiService {
    @POST("api/login")
    suspend fun login(@Body request: LoginRequest): Response<AuthResponse>

    @POST("api/register")
    suspend fun register(@Body request: RegisterRequest): Response<AuthResponse>

    @GET("api/destinations")
    suspend fun getDestinations(): Response<Map<String, Any>>

    @POST("api/recommend")
    suspend fun getRecommendations(@Body request: RecommendationRequestDto): Response<RecommendationResponseDto>

    @GET("api/hotels")
    suspend fun getHotels(): Response<HotelsResponseDto>

    @GET("api/attractions")
    suspend fun getAttractions(): Response<AttractionsResponseDto>

    @POST("api/transit-pricing")
    suspend fun getTransitPricing(@Body request: TransitPricingRequest): Response<TransitPricingResponse>

    @POST("api/search-place")
    suspend fun searchPlace(@Body request: SearchPlaceRequest): Response<SearchPlaceResponse>

    companion object {
        private const val BASE_URL = "https://ais-dev-vy4ravm6ml342v7m42za2l-885860704623.asia-southeast1.run.app/"

        fun create(): TravelApiService {
            return Retrofit.Builder()
                .baseUrl(BASE_URL)
                .addConverterFactory(GsonConverterFactory.create())
                .build()
                .create(TravelApiService::class.java)
        }
    }
}
