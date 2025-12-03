'use client'

import { useState, useEffect } from "react"
import ImageGallery from "@/components/client/hotel-detail/ImageGallery"
import BookingWidget from "@/components/client/hotel-detail/BookingWidget"
import AmenitiesGrid from "@/components/client/hotel-detail/AmenitiesGrid"
import ReviewsSection from "@/components/client/hotel-detail/ReviewsSection"
import RoomCard from "@/components/client/hotel-detail/RoomCard"
import HotelCard from "@/components/client/HotelCard"
import { MapPin, Star, Award, Shield, Clock, Share2, Heart, ChevronRight, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { getHotelBySlug, getPublishedHotels } from "@/lib/actions/hotel.actions"
import { getPublishedHotelRooms } from "@/lib/actions/room.actions"
import { useParams } from "next/navigation"

const HotelDetailPage = () => {
  const params = useParams()
  const slug = params.slug as string
  
  const [isFavorite, setIsFavorite] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [hotel, setHotel] = useState<any>(null)
  const [rooms, setRooms] = useState<any[]>([])
  const [similarHotels, setSimilarHotels] = useState<any[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchHotelData = async () => {
      try {
        setIsLoading(true)
        setError(null)

        // Fetch hotel by slug
        const hotelData = await getHotelBySlug(slug)
        
        if (!hotelData) {
          setError('Hotel not found')
          setIsLoading(false)
          return
        }

        setHotel(hotelData)

        // Fetch rooms for the hotel
        const hotelRooms = await getPublishedHotelRooms(hotelData._id)
        setRooms(hotelRooms)

        // Fetch similar hotels (other published hotels, excluding current)
        const allHotels = await getPublishedHotels()
        const similar = allHotels
          .filter((h: any) => h._id !== hotelData._id)
          .slice(0, 3)
          .map((h: any) => ({
            id: h.slug || h._id,
            name: h.name,
            location: h.location || `${h.city}, ${h.country}`,
            image: h.images && h.images.length > 0 ? h.images[0] : "/images/hotel1.png",
            price: h.price || 0,
            rating: h.rating || 0,
            reviews: h.reviewsCount || 0,
            amenities: h.amenities || [],
            description: h.description || "",
          }))
        
        setSimilarHotels(similar)
      } catch (err: any) {
        console.error('Error fetching hotel data:', err)
        setError(err.message || 'Failed to load hotel details')
      } finally {
        setIsLoading(false)
      }
    }

    if (slug) {
      fetchHotelData()
    }
  }, [slug])

  const handleRoomBooking = (roomId: string) => {
    // Navigate to booking page with selected room
    console.log("Booking room:", roomId)
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 pt-16 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-gray-600">Loading hotel details...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (error || !hotel) {
    return (
      <div className="min-h-screen bg-gray-50 pt-16 flex items-center justify-center">
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Hotel Not Found</h1>
          <p className="text-gray-600 mb-6">{error || 'The hotel you are looking for does not exist or is not published.'}</p>
          <Button asChild>
            <Link href="/hotels">Browse All Hotels</Link>
          </Button>
        </div>
      </div>
    )
  }

  // Map rooms to RoomCard format
  const mappedRooms = rooms.map((room: any) => ({
    id: room._id,
    name: room.name,
    image: room.image || "/images/hotel1.png",
    capacity: room.capacity,
    beds: room.beds,
    size: room.size,
    amenities: room.amenities || [],
    price: room.price,
    available: room.available || 0,
  }))

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-gray-600 mb-6">
          <Link href="/" className="hover:text-primary">Home</Link>
          <ChevronRight className="w-4 h-4" />
          <Link href="/hotels" className="hover:text-primary">Hotels</Link>
          <ChevronRight className="w-4 h-4" />
          <span className="text-gray-900">{hotel.name}</span>
        </nav>

        {/* Hotel Header */}
        <div className="mb-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
                {hotel.name}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-gray-600">
                <div className="flex items-center gap-1">
                  <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                  <span className="font-semibold text-gray-900">{hotel.rating || 0}</span>
                  <span>({hotel.reviewsCount || 0} reviews)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" />
                  <span>{hotel.location || `${hotel.city}, ${hotel.country}`}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setIsFavorite(!isFavorite)}
              >
                <Heart className={`w-5 h-5 ${isFavorite ? 'fill-red-500 text-red-500' : ''}`} />
              </Button>
              <Button variant="outline" size="icon">
                <Share2 className="w-5 h-5" />
              </Button>
            </div>
          </div>

          {/* Trust Badges */}
          <div className="flex flex-wrap gap-4">
            {hotel.rating >= 4.5 && (
              <div className="flex items-center gap-2 text-sm">
                <Award className="w-4 h-4 text-blue-600" />
                <span className="text-gray-700">Top Rated</span>
              </div>
            )}
            {hotel.verified && (
              <div className="flex items-center gap-2 text-sm">
                <Shield className="w-4 h-4 text-green-600" />
                <span className="text-gray-700">Verified Property</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-sm">
              <Clock className="w-4 h-4 text-orange-600" />
              <span className="text-gray-700">Instant Confirmation</span>
            </div>
          </div>
        </div>

        {/* Image Gallery */}
        {hotel.images && hotel.images.length > 0 && (
          <div className="mb-8">
            <ImageGallery images={hotel.images} hotelName={hotel.name} />
          </div>
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* About Section */}
            {hotel.description && (
              <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">About This Hotel</h2>
                <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                  {hotel.description}
                </p>
              </div>
            )}

            {/* Check-in/out Info */}
            <div className="bg-white border border-gray-200 rounded-xl p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Check-in & Check-out</h2>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-gray-600 mb-1">Check-in</p>
                  <p className="text-lg font-semibold text-gray-900">{hotel.checkIn || "2:00 PM"}</p>
                </div>
                <div>
                  <p className="text-gray-600 mb-1">Check-out</p>
                  <p className="text-lg font-semibold text-gray-900">{hotel.checkOut || "12:00 PM"}</p>
                </div>
              </div>
            </div>

            {/* Amenities */}
            {hotel.amenities && hotel.amenities.length > 0 && (
              <AmenitiesGrid amenities={hotel.amenities} />
            )}

            {/* Available Rooms */}
            {mappedRooms.length > 0 ? (
              <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Available Rooms</h2>
                <div className="space-y-6">
                  {mappedRooms.map((room) => (
                    <RoomCard key={room.id} room={room} onBook={handleRoomBooking} />
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Available Rooms</h2>
                <p className="text-gray-600">No rooms available at the moment.</p>
              </div>
            )}

            {/* Reviews */}
            <ReviewsSection
              reviews={[]}
              averageRating={hotel.rating || 0}
              totalReviews={hotel.reviewsCount || 0}
            />

            {/* Hotel Policies */}
            {hotel.policies && hotel.policies.length > 0 && (
              <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">Hotel Policies</h2>
                <ul className="space-y-2">
                  {hotel.policies.map((policy: string, index: number) => (
                    <li key={index} className="flex items-start gap-2 text-gray-700">
                      <span className="text-primary mt-1">•</span>
                      <span>{policy}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Location */}
            <div className="bg-white border border-gray-200 rounded-xl p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Location</h2>
              <p className="text-gray-700 mb-4">{hotel.fullAddress || hotel.location || `${hotel.city}, ${hotel.country}`}</p>
              {hotel.coordinates && (
                <div className="w-full h-64 bg-gray-200 rounded-lg flex items-center justify-center">
                  <p className="text-gray-500">Map View (Integrate Google Maps API)</p>
                  {/* TODO: Add Google Maps integration with coordinates */}
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Booking Widget */}
          <div className="lg:col-span-1">
            <BookingWidget
              hotelId={hotel._id || hotel.slug}
              price={hotel.price || 0}
              rating={hotel.rating || 0}
              reviews={hotel.reviewsCount || 0}
            />
          </div>
        </div>

        {/* Similar Hotels */}
        {similarHotels.length > 0 && (
          <div className="mt-16">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Similar Hotels You Might Like</h2>
              <Link href="/hotels">
                <Button variant="outline">View All</Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {similarHotels.map((similarHotel) => (
                <HotelCard key={similarHotel.id} {...similarHotel} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default HotelDetailPage