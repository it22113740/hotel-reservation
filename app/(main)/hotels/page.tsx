'use client'

import { useState, useEffect } from "react"
import HotelCard from "@/components/client/HotelCard"
import HotelFilters, { FilterState } from "@/components/client/hotels/HotelFilters"
import HotelSkeleton from "@/components/client/hotels/HotelSkeleton"
import EmptyState from "@/components/client/hotels/EmptyState"
import MobileFilterDrawer from "@/components/client/hotels/MobileFilterDrawer"
import { Hotel, MapPin, Search } from "lucide-react"
import { getPublishedHotels } from "@/lib/actions/hotel.actions"

const HotelsPage = () => {
  const [hotels, setHotels] = useState<any[]>([])
  const [filteredHotels, setFilteredHotels] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [filters, setFilters] = useState<FilterState>({
    search: "",
    location: "",
    priceRange: [0, 100000], // Increased max to 100,000 to show all hotels by default
    rating: 0,
    amenities: [],
    sortBy: "recommended"
  })

  // Fetch published hotels on component mount
  useEffect(() => {
    const fetchHotels = async () => {
      try {
        setIsLoading(true)
        console.log('[HotelsPage] Fetching published hotels...')
        
        const publishedHotels = await getPublishedHotels()
        console.log('[HotelsPage] Received hotels:', publishedHotels.length)
        console.log('[HotelsPage] Sample hotel:', publishedHotels[0])
        
        if (!publishedHotels || publishedHotels.length === 0) {
          console.warn('[HotelsPage] No hotels received from getPublishedHotels')
          setHotels([])
          setFilteredHotels([])
          setIsLoading(false)
          return
        }
        
        // Map database hotel data to HotelCard format
        const mappedHotels = publishedHotels.map((hotel: any) => ({
          id: hotel.slug || hotel._id,
          name: hotel.name,
          location: hotel.location || `${hotel.city}, ${hotel.country}`,
          image: hotel.images && hotel.images.length > 0 ? hotel.images[0] : "/images/hotel1.png",
          price: hotel.price || 0,
          rating: hotel.rating || 0,
          reviews: hotel.reviewsCount || 0,
          amenities: hotel.amenities || [],
          description: hotel.description || "",
          category: hotel.category?.toLowerCase() || "all"
        }))
        
        console.log('[HotelsPage] Mapped hotels:', mappedHotels.length)
        console.log('[HotelsPage] Sample mapped hotel:', mappedHotels[0])
        
        setHotels(mappedHotels)
        setFilteredHotels(mappedHotels)
      } catch (error: any) {
        console.error('[HotelsPage] Error fetching hotels:', error)
        console.error('[HotelsPage] Error details:', {
          message: error?.message,
          stack: error?.stack,
          name: error?.name
        })
        setHotels([])
        setFilteredHotels([])
      } finally {
        setIsLoading(false)
      }
    }

    fetchHotels()
  }, [])

  // Apply filters
  useEffect(() => {
    console.log('[HotelsPage] Filter effect triggered', { hotelsCount: hotels.length, filters })
    
    if (hotels.length === 0) {
      console.log('[HotelsPage] No hotels to filter')
      setFilteredHotels([])
      return
    }

    let result = [...hotels]
    console.log('[HotelsPage] Starting with', result.length, 'hotels')

    // Search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase()
      const before = result.length
      result = result.filter(hotel =>
        hotel.name?.toLowerCase().includes(searchLower) ||
        hotel.description?.toLowerCase().includes(searchLower) ||
        hotel.location?.toLowerCase().includes(searchLower)
      )
      console.log('[HotelsPage] After search filter:', before, '->', result.length)
    }

    // Location filter
    if (filters.location) {
      const locationLower = filters.location.toLowerCase()
      const before = result.length
      result = result.filter(hotel =>
        hotel.location?.toLowerCase().includes(locationLower)
      )
      console.log('[HotelsPage] After location filter:', before, '->', result.length)
    }

    // Price range filter
    const beforePrice = result.length
    result = result.filter(hotel => {
      const price = hotel.price || 0
      // If price is 0, include it (might be a new hotel without rooms yet)
      if (price === 0) return true
      const inRange = price >= filters.priceRange[0] && price <= filters.priceRange[1]
      if (!inRange) {
        console.log('[HotelsPage] Hotel filtered out by price:', hotel.name, 'price:', price, 'range:', filters.priceRange)
      }
      return inRange
    })
    console.log('[HotelsPage] After price filter:', beforePrice, '->', result.length, 'priceRange:', filters.priceRange)

    // Rating filter
    if (filters.rating > 0) {
      const before = result.length
      result = result.filter(hotel => (hotel.rating || 0) >= filters.rating)
      console.log('[HotelsPage] After rating filter:', before, '->', result.length)
    }

    // Amenities filter
    if (filters.amenities.length > 0) {
      const before = result.length
      result = result.filter(hotel => {
        const hotelAmenities = hotel.amenities || []
        return filters.amenities.every(amenity => hotelAmenities.includes(amenity))
      })
      console.log('[HotelsPage] After amenities filter:', before, '->', result.length)
    }

    // Sorting
    switch (filters.sortBy) {
      case "price-low":
        result.sort((a, b) => (a.price || 0) - (b.price || 0))
        break
      case "price-high":
        result.sort((a, b) => (b.price || 0) - (a.price || 0))
        break
      case "rating":
        result.sort((a, b) => (b.rating || 0) - (a.rating || 0))
        break
      case "newest":
        // Keep original order for newest
        break
      default:
        // Recommended - sort by rating and reviews
        result.sort((a, b) => {
          const scoreA = (a.rating || 0) * (a.reviews || 0)
          const scoreB = (b.rating || 0) * (b.reviews || 0)
          return scoreB - scoreA
        })
    }

    console.log('[HotelsPage] Final filtered hotels:', result.length)
    if (result.length > 0) {
      console.log('[HotelsPage] Sample filtered hotel:', result[0])
    }
    setFilteredHotels(result)
  }, [filters, hotels])

  const handleFilterChange = (newFilters: FilterState) => {
    setFilters(newFilters)
  }

  const handleReset = () => {
    setFilters({
      search: "",
      location: "",
      priceRange: [0, 100000], // Increased max to 100,000
      rating: 0,
      amenities: [],
      sortBy: "recommended"
    })
  }

  const activeFiltersCount =
    (filters.search ? 1 : 0) +
    (filters.location ? 1 : 0) +
    (filters.rating > 0 ? 1 : 0) +
    filters.amenities.length

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-primary/10 via-blue-50 to-transparent border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-center gap-3 mb-4">
            <Hotel className="w-8 h-8 text-primary" />
            <h1 className="text-4xl font-bold text-gray-900">
              Discover Hotels in Sri Lanka
            </h1>
          </div>
          <p className="text-lg text-gray-600 max-w-2xl">
            Find and book the perfect accommodation for your stay. From luxury resorts to budget-friendly options.
          </p>
          
          {/* Results Summary */}
          <div className="mt-6 flex flex-wrap gap-4 text-sm">
            <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow-sm">
              <MapPin className="w-4 h-4 text-gray-500" />
              <span className="font-semibold text-gray-900">{filteredHotels.length}</span>
              <span className="text-gray-600">hotels found</span>
            </div>
            {activeFiltersCount > 0 && (
              <div className="flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-lg">
                <Search className="w-4 h-4" />
                <span className="font-semibold">{activeFiltersCount}</span>
                <span>active filters</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Desktop Filters Sidebar */}
          <aside className="hidden lg:block">
            <HotelFilters
              onFilterChange={handleFilterChange}
              onReset={handleReset}
              totalResults={filteredHotels.length}
            />
          </aside>

          {/* Hotels Grid */}
          <main className="lg:col-span-3">
            {/* Mobile Filter Button */}
            <div className="lg:hidden mb-6 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">
                {filteredHotels.length} Hotels
              </h2>
              <MobileFilterDrawer
                onFilterChange={handleFilterChange}
                onReset={handleReset}
                totalResults={filteredHotels.length}
                activeFiltersCount={activeFiltersCount}
              />
            </div>

            {/* Loading State */}
            {isLoading && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <HotelSkeleton key={i} />
                ))}
              </div>
            )}

            {/* Debug Info */}
            {/* {process.env.NODE_ENV === 'development' && (
              <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-sm">
                <p><strong>Debug Info:</strong></p>
                <p>isLoading: {isLoading ? 'true' : 'false'}</p>
                <p>hotels.length: {hotels.length}</p>
                <p>filteredHotels.length: {filteredHotels.length}</p>
                {filteredHotels.length > 0 && (
                  <p>First hotel: {JSON.stringify(filteredHotels[0], null, 2)}</p>
                )}
              </div>
            )} */}

            {/* Hotels Grid */}
            {!isLoading && filteredHotels.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredHotels.map((hotel) => {
                  console.log('[HotelsPage] Rendering hotel:', hotel.id, hotel.name)
                  return <HotelCard key={hotel.id} {...hotel} />
                })}
              </div>
            )}

            {/* Empty State */}
            {!isLoading && filteredHotels.length === 0 && hotels.length > 0 && (
              <div className="p-6 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-yellow-800 font-semibold">Hotels filtered out</p>
                <p className="text-yellow-700 text-sm mt-2">
                  {hotels.length} hotel(s) found but filtered out by current filters.
                  <button 
                    onClick={handleReset}
                    className="ml-2 text-primary hover:underline"
                  >
                    Reset filters
                  </button>
                </p>
              </div>
            )}

            {/* Empty State - No hotels at all */}
            {!isLoading && hotels.length === 0 && (
              <div className="grid grid-cols-1">
                <EmptyState type="no-results" onReset={handleReset} />
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}

export default HotelsPage