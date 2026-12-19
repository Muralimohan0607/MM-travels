package com.mgtravels.app.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mgtravels.app.data.model.*
import com.mgtravels.app.data.repository.TravelRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class TravelViewModel(private val repository: TravelRepository) : ViewModel() {

    private val _currentUser = MutableStateFlow<UserDto?>(null)
    val currentUser: StateFlow<UserDto?> = _currentUser.asStateFlow()

    private val _recommendations = MutableStateFlow<List<DestinationDto>>(emptyList())
    val recommendations: StateFlow<List<DestinationDto>> = _recommendations.asStateFlow()

    private val _hotels = MutableStateFlow<List<HotelDto>>(emptyList())
    val hotels: StateFlow<List<HotelDto>> = _hotels.asStateFlow()

    private val _attractions = MutableStateFlow<List<AttractionDto>>(emptyList())
    val attractions: StateFlow<List<AttractionDto>> = _attractions.asStateFlow()

    private val _isLoading = MutableStateFlow(false)
    val isLoading: StateFlow<Boolean> = _isLoading.asStateFlow()

    fun login(email: String, pass: String, onResult: (Boolean) -> Unit) {
        viewModelScope.launch {
            _isLoading.value = true
            val res = repository.login(email, pass)
            if (res != null && res.success && res.user != null) {
                _currentUser.value = res.user
                onResult(true)
            } else {
                onResult(false)
            }
            _isLoading.value = false
        }
    }

    fun fetchRecommendations(budget: Int = 30000, days: Int = 4, climate: String = "cool", type: String = "All") {
        viewModelScope.launch {
            _isLoading.value = true
            _recommendations.value = repository.getRecommendations(budget, days, climate, type)
            _isLoading.value = false
        }
    }

    fun fetchHotels() {
        viewModelScope.launch {
            _hotels.value = repository.getHotels()
        }
    }

    fun fetchAttractions() {
        viewModelScope.launch {
            _attractions.value = repository.getAttractions()
        }
    }

    private val _searchedPlaceResult = MutableStateFlow<SearchPlaceResponse?>(null)
    val searchedPlaceResult: StateFlow<SearchPlaceResponse?> = _searchedPlaceResult.asStateFlow()

    fun searchPlace(query: String, origin: String = "Bengaluru", onComplete: (SearchPlaceResponse?) -> Unit = {}) {
        viewModelScope.launch {
            _isLoading.value = true
            val res = repository.searchPlace(query, origin)
            _searchedPlaceResult.value = res
            _isLoading.value = false
            onComplete(res)
        }
    }
}
