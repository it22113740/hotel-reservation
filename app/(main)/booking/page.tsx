'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useUser } from '@clerk/nextjs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Loader2, Calendar, Users, Hotel, CheckCircle, XCircle, Plus, Minus } from 'lucide-react'
import { createBooking } from '@/lib/actions/booking.actions'
import { getHotelBySlug, getHotelById } from '@/lib/actions/hotel.actions'
import { getPublishedHotelRooms } from '@/lib/actions/room.actions'
import Image from 'next/image'
import Link from 'next/link'

interface SelectedRoom {
  roomId: string
  roomName: string
  price: number
  quantity: number
  available: number
}

function BookingPageContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { user, isLoaded: userLoaded } = useUser()
  
  const hotelId = searchParams.get('hotel')
  const checkInParam = searchParams.get('checkIn')
  const checkOutParam = searchParams.get('checkOut')
  const guestsParam = searchParams.get('guests')
  
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [hotel, setHotel] = useState<any>(null)
  const [rooms, setRooms] = useState<any[]>([])
  const [selectedRooms, setSelectedRooms] = useState<Map<string, SelectedRoom>>(new Map())
  const [checkIn, setCheckIn] = useState(checkInParam || '')
  const [checkOut, setCheckOut] = useState(checkOutParam || '')
  const [numberOfGuests, setNumberOfGuests] = useState(guestsParam ? parseInt(guestsParam) : 2)
  const [guestName, setGuestName] = useState('')
  const [guestEmail, setGuestEmail] = useState('')
  const [guestPhone, setGuestPhone] = useState('')
  const [specialRequests, setSpecialRequests] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!userLoaded) return
    
    if (user) {
      setGuestName(user.fullName || user.firstName || '')
      setGuestEmail(user.primaryEmailAddress?.emailAddress || '')
    }
  }, [user, userLoaded])

  useEffect(() => {
    const fetchData = async () => {
      if (!hotelId) {
        setError('Hotel ID is required')
        setIsLoading(false)
        return
      }

      try {
        setIsLoading(true)
        setError(null)

        // Get hotel - try by ID first (most common), then by slug
        let hotelData = null
        try {
          hotelData = await getHotelById(hotelId)
        } catch (err) {
          console.error('Error fetching hotel by ID:', err)
        }

        if (!hotelData) {
          try {
            hotelData = await getHotelBySlug(hotelId)
          } catch (err) {
            console.error('Error fetching hotel by slug:', err)
          }
        }

        if (!hotelData) {
          setError('Hotel not found')
          setIsLoading(false)
          return
        }

        setHotel(hotelData)

        // Fetch rooms
        const hotelRooms = await getPublishedHotelRooms(hotelData._id)
        setRooms(hotelRooms)
      } catch (err: any) {
        console.error('Error fetching data:', err)
        setError(err.message || 'Failed to load hotel data')
      } finally {
        setIsLoading(false)
      }
    }

    if (hotelId) {
      fetchData()
    }
  }, [hotelId])

  const calculateNights = () => {
    if (!checkIn || !checkOut) return 0
    const start = new Date(checkIn)
    const end = new Date(checkOut)
    const diffTime = end.getTime() - start.getTime()
    if (diffTime <= 0) return 0
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  }

  const nights = calculateNights()

  const handleRoomQuantityChange = (roomId: string, change: number) => {
    const room = rooms.find(r => r._id === roomId)
    if (!room) return

    const current = selectedRooms.get(roomId)
    const newQuantity = (current?.quantity || 0) + change

    if (newQuantity < 0) return
    if (newQuantity > room.available) return

    const newSelectedRooms = new Map(selectedRooms)
    if (newQuantity === 0) {
      newSelectedRooms.delete(roomId)
    } else {
      newSelectedRooms.set(roomId, {
        roomId,
        roomName: room.name,
        price: room.price,
        quantity: newQuantity,
        available: room.available
      })
    }
    setSelectedRooms(newSelectedRooms)
  }

  const calculateTotal = () => {
    let subtotal = 0
    selectedRooms.forEach((room) => {
      subtotal += room.price * nights * room.quantity
    })
    const serviceFee = subtotal * 0.1
    const taxes = subtotal * 0.12
    return {
      subtotal,
      serviceFee,
      taxes,
      total: subtotal + serviceFee + taxes
    }
  }

  const totals = calculateTotal()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!user) {
      router.push('/login?redirect_url=' + encodeURIComponent(window.location.href))
      return
    }

    if (selectedRooms.size === 0) {
      setError('Please select at least one room')
      return
    }

    if (!checkIn || !checkOut || nights === 0) {
      setError('Please select valid check-in and check-out dates')
      return
    }

    if (!guestName || !guestEmail || !guestPhone) {
      setError('Please fill in all required guest information')
      return
    }

    if (!hotel || !hotel._id) {
      setError('Hotel information is missing. Please try again.')
      return
    }

    try {
      setIsSubmitting(true)
      setError(null)

      const bookingData = {
        hotelId: hotel._id,
        rooms: Array.from(selectedRooms.values()).map(room => ({
          roomId: room.roomId,
          quantity: room.quantity
        })),
        checkIn,
        checkOut,
        numberOfGuests,
        guestName,
        guestEmail,
        guestPhone,
        specialRequests: specialRequests || undefined
      }

      const booking = await createBooking(bookingData)
      
      // Redirect to profile bookings tab
      router.push(`/me?tab=bookings&success=${booking._id}`)
    } catch (err: any) {
      console.error('Error creating booking:', err)
      setError(err.message || 'Failed to create booking. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 pt-16 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-gray-600">Loading booking information...</p>
        </div>
      </div>
    )
  }

  if (error && !hotel) {
    return (
      <div className="min-h-screen bg-gray-50 pt-16 flex items-center justify-center">
        <div className="text-center max-w-md">
          <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Error</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <Button asChild>
            <Link href="/hotels">Browse Hotels</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Complete Your Booking</h1>
          <p className="text-gray-600">{hotel?.name}</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Hotel Info */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center gap-4">
                {hotel?.images?.[0] && (
                  <div className="relative w-24 h-24 rounded-lg overflow-hidden">
                    <Image
                      src={hotel.images[0]}
                      alt={hotel.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                )}
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{hotel?.name}</h2>
                  <p className="text-gray-600">{hotel?.location}</p>
                </div>
              </div>
            </div>

            {/* Dates & Guests */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Travel Dates & Guests</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="checkIn" className="flex items-center gap-2 mb-2">
                    <Calendar className="w-4 h-4" />
                    Check-in
                  </Label>
                  <Input
                    id="checkIn"
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="checkOut" className="flex items-center gap-2 mb-2">
                    <Calendar className="w-4 h-4" />
                    Check-out
                  </Label>
                  <Input
                    id="checkOut"
                    type="date"
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    min={checkIn || new Date().toISOString().split('T')[0]}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="guests" className="flex items-center gap-2 mb-2">
                    <Users className="w-4 h-4" />
                    Guests
                  </Label>
                  <Input
                    id="guests"
                    type="number"
                    min={1}
                    value={numberOfGuests}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                      const value = parseInt(e.target.value) || 1
                      setNumberOfGuests(value)
                    }}
                    required
                  />
                </div>
              </div>
              {nights > 0 && (
                <p className="mt-4 text-sm text-gray-600">
                  {nights} {nights === 1 ? 'night' : 'nights'}
                </p>
              )}
            </div>

            {/* Room Selection */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Select Rooms</h3>
              {rooms.length === 0 ? (
                <p className="text-gray-600">No rooms available</p>
              ) : (
                <div className="space-y-4">
                  {rooms.map((room) => {
                    const selected = selectedRooms.get(room._id)
                    const quantity = selected?.quantity || 0
                    
                    return (
                      <div
                        key={room._id}
                        className={`border rounded-lg p-4 ${
                          quantity > 0 ? 'border-primary bg-primary/5' : 'border-gray-200'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900">{room.name}</h4>
                            <p className="text-sm text-gray-600 mt-1">
                              {room.capacity} guests · {room.beds} · {room.size}
                            </p>
                            <div className="mt-2 flex items-center gap-4">
                              <span className="text-lg font-bold text-gray-900">
                                LKR {room.price.toLocaleString()}
                              </span>
                              <span className="text-sm text-gray-600">/ night</span>
                              {room.available > 0 && (
                                <span className="text-sm text-green-600">
                                  {room.available} available
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            {room.available === 0 ? (
                              <span className="text-sm text-red-600 font-medium">Sold Out</span>
                            ) : (
                              <>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  onClick={() => handleRoomQuantityChange(room._id, -1)}
                                  disabled={quantity === 0}
                                >
                                  <Minus className="w-4 h-4" />
                                </Button>
                                <span className="w-8 text-center font-semibold">{quantity}</span>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  onClick={() => handleRoomQuantityChange(room._id, 1)}
                                  disabled={quantity >= room.available}
                                >
                                  <Plus className="w-4 h-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Guest Information */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Guest Information</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="guestName">Full Name *</Label>
                  <Input
                    id="guestName"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="guestEmail">Email *</Label>
                    <Input
                      id="guestEmail"
                      type="email"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="guestPhone">Phone Number *</Label>
                    <Input
                      id="guestPhone"
                      type="tel"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="specialRequests">Special Requests (Optional)</Label>
                  <Textarea
                    id="specialRequests"
                    value={specialRequests}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setSpecialRequests(e.target.value)}
                    rows={3}
                    placeholder="Any special requests or notes..."
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar - Price Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg border border-gray-200 p-6 sticky top-24">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Price Summary</h3>
              
              {selectedRooms.size === 0 ? (
                <p className="text-gray-600 text-sm">Select rooms to see pricing</p>
              ) : (
                <>
                  <div className="space-y-3 mb-4">
                    {Array.from(selectedRooms.values()).map((room) => (
                      <div key={room.roomId} className="flex justify-between text-sm">
                        <span className="text-gray-600">
                          {room.roomName} × {room.quantity} × {nights} {nights === 1 ? 'night' : 'nights'}
                        </span>
                        <span className="font-medium">
                          LKR {(room.price * nights * room.quantity).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                  
                  <div className="border-t border-gray-200 pt-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Subtotal</span>
                      <span className="font-medium">LKR {totals.subtotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Service Fee (10%)</span>
                      <span className="font-medium">LKR {totals.serviceFee.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Taxes (12%)</span>
                      <span className="font-medium">LKR {totals.taxes.toLocaleString()}</span>
                    </div>
                    <div className="border-t border-gray-200 pt-2 flex justify-between">
                      <span className="font-semibold text-gray-900">Total</span>
                      <span className="font-bold text-lg text-gray-900">
                        LKR {totals.total.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <p className="mt-4 text-xs text-gray-500">
                    Payment will be made physically at the hotel upon check-in.
                  </p>

                  <Button
                    type="submit"
                    className="w-full mt-6"
                    disabled={isSubmitting || selectedRooms.size === 0}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      'Complete Booking'
                    )}
                  </Button>
                </>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

const BookingPage = () => {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 pt-16 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
            <p className="text-gray-600">Loading booking page...</p>
          </div>
        </div>
      </div>
    }>
      <BookingPageContent />
    </Suspense>
  )
}

export default BookingPage
