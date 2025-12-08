'use server'

import Booking from '@/databases/booking.model'
import Room from '@/databases/room.model'
import Hotel from '@/databases/hotel.model'
import User from '@/databases/user.model'
import { auth } from '@clerk/nextjs/server'
import dbConnect from '../db'
import { revalidatePath } from 'next/cache'
import {
  sendBookingCreatedEmail,
  sendBookingConfirmationEmail,
  sendBookingRejectionEmail,
  sendNewBookingNotificationToManager
} from '../services/email.service'

/**
 * Generate unique booking reference number
 * Format: BK-YYYY-XXXXXX (e.g., BK-2024-001234)
 */
function generateBookingReference(): string {
  const year = new Date().getFullYear()
  const random = Math.floor(Math.random() * 1000000).toString().padStart(6, '0')
  return `BK-${year}-${random}`
}

/**
 * Calculate number of nights between check-in and check-out
 */
function calculateNights(checkIn: Date, checkOut: Date): number {
  const diffTime = checkOut.getTime() - checkIn.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  return diffDays > 0 ? diffDays : 1
}

/**
 * Validate booking dates
 */
function validateBookingDates(checkIn: Date, checkOut: Date): { valid: boolean; error?: string } {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  const checkInDate = new Date(checkIn)
  checkInDate.setHours(0, 0, 0, 0)
  
  const checkOutDate = new Date(checkOut)
  checkOutDate.setHours(0, 0, 0, 0)
  
  // Check if check-in is in the past
  if (checkInDate < today) {
    return { valid: false, error: 'Check-in date cannot be in the past' }
  }
  
  // Check if check-out is before check-in
  if (checkOutDate <= checkInDate) {
    return { valid: false, error: 'Check-out date must be after check-in date' }
  }
  
  // Check maximum advance booking (1 year)
  const maxDate = new Date(today)
  maxDate.setFullYear(maxDate.getFullYear() + 1)
  if (checkInDate > maxDate) {
    return { valid: false, error: 'Booking cannot be more than 1 year in advance' }
  }
  
  // Check minimum stay (1 night)
  const nights = calculateNights(checkInDate, checkOutDate)
  if (nights < 1) {
    return { valid: false, error: 'Minimum stay is 1 night' }
  }
  
  return { valid: true }
}

/**
 * Create a new booking
 */
export async function createBooking(data: {
  hotelId: string
  rooms: Array<{
    roomId: string
    quantity: number
  }>
  checkIn: string
  checkOut: string
  numberOfGuests: number
  guestName: string
  guestEmail: string
  guestPhone: string
  specialRequests?: string
}) {
  try {
    const { userId } = await auth()
    if (!userId) {
      throw new Error('Unauthorized')
    }

    await dbConnect()

    // Get user
    const user = await User.findOne({ clerkId: userId })
    if (!user) {
      throw new Error('User not found')
    }

    // Validate dates
    const checkInDate = new Date(data.checkIn)
    const checkOutDate = new Date(data.checkOut)
    const validation = validateBookingDates(checkInDate, checkOutDate)
    if (!validation.valid) {
      throw new Error(validation.error)
    }

    const nights = calculateNights(checkInDate, checkOutDate)

    // Get hotel
    const hotel = await Hotel.findById(data.hotelId)
    if (!hotel) {
      throw new Error('Hotel not found')
    }

    // Validate and get room details
    const roomDetails = []
    let totalSubtotal = 0

    for (const roomBooking of data.rooms) {
      const room = await Room.findById(roomBooking.roomId)
      if (!room) {
        throw new Error(`Room ${roomBooking.roomId} not found`)
      }

      // Check if room belongs to hotel
      if (room.hotelId.toString() !== data.hotelId) {
        throw new Error(`Room does not belong to this hotel`)
      }

      // Check availability (only check, don't block yet - will block on confirmation)
      if (room.available < roomBooking.quantity) {
        throw new Error(`Not enough ${room.name} rooms available. Only ${room.available} available.`)
      }

      // Check minimum nights if specified
      if (room.minNights && nights < room.minNights) {
        throw new Error(`${room.name} requires minimum ${room.minNights} nights`)
      }

      // Check maximum nights if specified
      if (room.maxNights && nights > room.maxNights) {
        throw new Error(`${room.name} allows maximum ${room.maxNights} nights`)
      }

      const roomSubtotal = room.price * nights * roomBooking.quantity
      totalSubtotal += roomSubtotal

      roomDetails.push({
        roomId: room._id,
        roomName: room.name,
        quantity: roomBooking.quantity,
        pricePerNight: room.price
      })
    }

    // Calculate pricing
    const averagePricePerNight = totalSubtotal / (nights * data.rooms.reduce((sum, r) => sum + r.quantity, 0))
    const serviceFee = totalSubtotal * 0.1 // 10% service fee
    const taxes = totalSubtotal * 0.12 // 12% tax (VAT in Sri Lanka)
    const totalAmount = totalSubtotal + serviceFee + taxes

    // Generate unique reference number
    let referenceNumber = generateBookingReference()
    let exists = await Booking.findOne({ referenceNumber })
    while (exists) {
      referenceNumber = generateBookingReference()
      exists = await Booking.findOne({ referenceNumber })
    }

    // Create booking
    const booking = await Booking.create({
      referenceNumber,
      userId: user._id,
      guestName: data.guestName,
      guestEmail: data.guestEmail,
      guestPhone: data.guestPhone,
      specialRequests: data.specialRequests,
      hotelId: hotel._id,
      hotelName: hotel.name,
      rooms: roomDetails,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      nights,
      numberOfGuests: data.numberOfGuests,
      roomPricePerNight: averagePricePerNight,
      totalNights: nights,
      subtotal: totalSubtotal,
      taxes,
      fees: serviceFee,
      totalAmount,
      currency: 'LKR',
      status: 'pending'
    })

    revalidatePath('/dashboard/user/bookings')
    revalidatePath('/dashboard/manager/bookings')

    // Send emails (don't await to avoid blocking)
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    
    // Send email to user
    sendBookingCreatedEmail({
      to: data.guestEmail,
      guestName: data.guestName,
      bookingReference: referenceNumber,
      hotelName: hotel.name,
      checkIn: checkInDate.toISOString(),
      checkOut: checkOutDate.toISOString(),
      totalAmount,
      dashboardUrl: `${baseUrl}/dashboard/user/bookings`
    }).catch(err => console.error('Failed to send booking email to user:', err))

    // Send email to manager
    if (hotel.contactEmail) {
      sendNewBookingNotificationToManager({
        to: hotel.contactEmail,
        managerName: hotel.ownerName || 'Manager',
        bookingReference: referenceNumber,
        hotelName: hotel.name,
        guestName: data.guestName,
        guestEmail: data.guestEmail,
        guestPhone: data.guestPhone,
        checkIn: checkInDate.toISOString(),
        checkOut: checkOutDate.toISOString(),
        totalAmount,
        dashboardUrl: `${baseUrl}/dashboard/manager/bookings`
      }).catch(err => console.error('Failed to send booking email to manager:', err))
    }

    return JSON.parse(JSON.stringify(booking))
  } catch (error: any) {
    console.error('Error creating booking:', error)
    throw new Error(error.message || 'Failed to create booking')
  }
}

/**
 * Get user's bookings
 */
export async function getUserBookings() {
  try {
    const { userId } = await auth()
    if (!userId) {
      throw new Error('Unauthorized')
    }

    await dbConnect()

    const user = await User.findOne({ clerkId: userId })
    if (!user) {
      throw new Error('User not found')
    }

    const bookings = await Booking.find({ userId: user._id })
      .populate('hotelId', 'name location images')
      .sort({ createdAt: -1 })
      .lean()

    return JSON.parse(JSON.stringify(bookings))
  } catch (error) {
    console.error('Error fetching user bookings:', error)
    throw new Error('Failed to fetch bookings')
  }
}

/**
 * Get booking by ID (for user or manager)
 */
export async function getBookingById(bookingId: string) {
  try {
    const { userId, sessionClaims } = await auth()
    if (!userId) {
      throw new Error('Unauthorized')
    }

    await dbConnect()

    const user = await User.findOne({ clerkId: userId })
    if (!user) {
      throw new Error('User not found')
    }

    const booking = await Booking.findById(bookingId)
      .populate('hotelId', 'name location images fullAddress contactPhone contactEmail')
      .populate('userId', 'name email')
      .lean()

    if (!booking) {
      throw new Error('Booking not found')
    }

    // Check authorization
    const userRole = (sessionClaims?.unsafeMetadata as { role?: string })?.role
    
    // User can only see their own bookings
    if (userRole === 'user') {
      const bookingUserId = (booking.userId as any)?._id 
        ? (booking.userId as any)._id.toString() 
        : booking.userId.toString()
      
      if (bookingUserId !== user._id.toString()) {
        throw new Error('Unauthorized')
      }
    }

    // Manager can only see bookings for their hotels
    if (userRole === 'manager') {
      // Get all hotels owned by this manager
      const managerHotels = await Hotel.find({ ownerId: userId })
      if (managerHotels.length === 0) {
        throw new Error('Unauthorized - no hotels found for this manager')
      }
      
      const managerHotelIds = managerHotels.map(h => h._id.toString())
      
      // Check if booking belongs to any of manager's hotels
      // Handle both populated (object) and non-populated (ObjectId) hotelId
      if (!booking.hotelId) {
        throw new Error('Booking hotel information is missing')
      }
      
      let bookingHotelId: string
      const hotelIdValue = booking.hotelId as any
      if (typeof hotelIdValue === 'object' && hotelIdValue !== null && '_id' in hotelIdValue) {
        // Populated hotelId
        bookingHotelId = hotelIdValue._id.toString()
      } else {
        // Non-populated hotelId (ObjectId)
        bookingHotelId = hotelIdValue.toString()
      }
      
      if (!managerHotelIds.includes(bookingHotelId)) {
        throw new Error('Unauthorized - booking does not belong to your hotel')
      }
    }

    return JSON.parse(JSON.stringify(booking))
  } catch (error: any) {
    console.error('Error fetching booking:', error)
    throw new Error(error.message || 'Failed to fetch booking')
  }
}

/**
 * Get bookings for manager's hotels
 */
export async function getManagerBookings(filters?: {
  status?: 'pending' | 'confirmed' | 'rejected' | 'cancelled_by_user' | 'completed'
  hotelId?: string
  dateFrom?: string
  dateTo?: string
}) {
  try {
    const { userId } = await auth()
    if (!userId) {
      throw new Error('Unauthorized')
    }

    await dbConnect()

    // Get manager's hotels
    const hotels = await Hotel.find({ ownerId: userId })
    if (hotels.length === 0) {
      return []
    }

    const hotelIds = hotels.map(h => h._id)

    // Build query
    const query: any = { hotelId: { $in: hotelIds } }

    if (filters?.status) {
      query.status = filters.status
    }

    if (filters?.hotelId) {
      query.hotelId = filters.hotelId
    }

    if (filters?.dateFrom || filters?.dateTo) {
      query.$or = []
      if (filters.dateFrom) {
        query.$or.push({ checkIn: { $gte: new Date(filters.dateFrom) } })
      }
      if (filters.dateTo) {
        query.$or.push({ checkOut: { $lte: new Date(filters.dateTo) } })
      }
    }

    const bookings = await Booking.find(query)
      .populate('userId', 'name email')
      .populate('hotelId', 'name location')
      .sort({ createdAt: -1 })
      .lean()

    return JSON.parse(JSON.stringify(bookings))
  } catch (error) {
    console.error('Error fetching manager bookings:', error)
    throw new Error('Failed to fetch bookings')
  }
}

/**
 * Confirm booking (manager only)
 */
export async function confirmBooking(bookingId: string) {
  try {
    const { userId } = await auth()
    if (!userId) {
      throw new Error('Unauthorized')
    }

    await dbConnect()

    const user = await User.findOne({ clerkId: userId })
    if (!user) {
      throw new Error('User not found')
    }

    // Check if user is manager
    if (user.role !== 'manager') {
      throw new Error('Only managers can confirm bookings')
    }

    const booking = await Booking.findById(bookingId)
    if (!booking) {
      throw new Error('Booking not found')
    }

    // Check if booking belongs to manager's hotel
    const hotel = await Hotel.findOne({ ownerId: userId })
    if (!hotel || booking.hotelId.toString() !== hotel._id.toString()) {
      throw new Error('Unauthorized - booking does not belong to your hotel')
    }

    // Check if booking is pending
    if (booking.status !== 'pending') {
      throw new Error(`Cannot confirm booking with status: ${booking.status}`)
    }

    // Check room availability and block rooms
    for (const roomBooking of booking.rooms) {
      const room = await Room.findById(roomBooking.roomId)
      if (!room) {
        throw new Error(`Room ${roomBooking.roomName} not found`)
      }

      // Check availability
      if (room.available < roomBooking.quantity) {
        throw new Error(`Not enough ${roomBooking.roomName} rooms available. Only ${room.available} available.`)
      }

      // Block rooms by reducing availability
      room.available -= roomBooking.quantity
      await room.save()
    }

    // Update booking status
    booking.status = 'confirmed'
    booking.confirmedAt = new Date()
    booking.confirmedBy = user._id
    await booking.save()

    revalidatePath('/dashboard/manager/bookings')
    revalidatePath('/dashboard/user/bookings')

    // Send confirmation email to user
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    sendBookingConfirmationEmail({
      to: booking.guestEmail,
      guestName: booking.guestName,
      bookingReference: booking.referenceNumber,
      hotelName: booking.hotelName,
      checkIn: booking.checkIn.toISOString(),
      checkOut: booking.checkOut.toISOString(),
      totalAmount: booking.totalAmount,
      dashboardUrl: `${baseUrl}/dashboard/user/bookings`
    }).catch(err => console.error('Failed to send confirmation email:', err))

    return JSON.parse(JSON.stringify(booking))
  } catch (error: any) {
    console.error('Error confirming booking:', error)
    throw new Error(error.message || 'Failed to confirm booking')
  }
}

/**
 * Reject booking (manager only)
 */
export async function rejectBooking(bookingId: string, rejectionReason: string) {
  try {
    const { userId } = await auth()
    if (!userId) {
      throw new Error('Unauthorized')
    }

    await dbConnect()

    const user = await User.findOne({ clerkId: userId })
    if (!user) {
      throw new Error('User not found')
    }

    // Check if user is manager
    if (user.role !== 'manager') {
      throw new Error('Only managers can reject bookings')
    }

    const booking = await Booking.findById(bookingId)
    if (!booking) {
      throw new Error('Booking not found')
    }

    // Check if booking belongs to manager's hotel
    const hotel = await Hotel.findOne({ ownerId: userId })
    if (!hotel || booking.hotelId.toString() !== hotel._id.toString()) {
      throw new Error('Unauthorized - booking does not belong to your hotel')
    }

    // Check if booking is pending
    if (booking.status !== 'pending') {
      throw new Error(`Cannot reject booking with status: ${booking.status}`)
    }

    // Update booking status
    booking.status = 'rejected'
    booking.rejectionReason = rejectionReason
    await booking.save()

    revalidatePath('/dashboard/manager/bookings')
    revalidatePath('/dashboard/user/bookings')

    // Send rejection email to user
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    sendBookingRejectionEmail({
      to: booking.guestEmail,
      guestName: booking.guestName,
      bookingReference: booking.referenceNumber,
      hotelName: booking.hotelName,
      rejectionReason,
      dashboardUrl: `${baseUrl}/hotels`
    }).catch(err => console.error('Failed to send rejection email:', err))

    return JSON.parse(JSON.stringify(booking))
  } catch (error: any) {
    console.error('Error rejecting booking:', error)
    throw new Error(error.message || 'Failed to reject booking')
  }
}

/**
 * Cancel booking (user only, within 12 hours)
 */
export async function cancelBooking(bookingId: string) {
  try {
    const { userId } = await auth()
    if (!userId) {
      throw new Error('Unauthorized')
    }

    await dbConnect()

    const user = await User.findOne({ clerkId: userId })
    if (!user) {
      throw new Error('User not found')
    }

    const booking = await Booking.findById(bookingId)
    if (!booking) {
      throw new Error('Booking not found')
    }

    // Check if booking belongs to user
    if (booking.userId.toString() !== user._id.toString()) {
      throw new Error('Unauthorized - booking does not belong to you')
    }

    // Check if booking can be cancelled (only pending or confirmed, and within 12 hours)
    if (booking.status === 'rejected' || booking.status === 'cancelled_by_user' || booking.status === 'completed') {
      throw new Error(`Cannot cancel booking with status: ${booking.status}`)
    }

    // Check 12-hour time limit
    const bookingTime = new Date(booking.createdAt)
    const now = new Date()
    const hoursSinceBooking = (now.getTime() - bookingTime.getTime()) / (1000 * 60 * 60)

    if (hoursSinceBooking > 12) {
      throw new Error('Booking can only be cancelled within 12 hours of creation')
    }

    // If booking was confirmed, release rooms
    if (booking.status === 'confirmed') {
      for (const roomBooking of booking.rooms) {
        const room = await Room.findById(roomBooking.roomId)
        if (room) {
          room.available += roomBooking.quantity
          await room.save()
        }
      }
    }

    // Update booking status
    booking.status = 'cancelled_by_user'
    booking.cancelledAt = new Date()
    booking.cancelledBy = 'user'
    await booking.save()

    revalidatePath('/dashboard/user/bookings')
    revalidatePath('/dashboard/manager/bookings')

    return JSON.parse(JSON.stringify(booking))
  } catch (error: any) {
    console.error('Error cancelling booking:', error)
    throw new Error(error.message || 'Failed to cancel booking')
  }
}

/**
 * Check if booking can be cancelled (within 12 hours)
 */
export async function canCancelBooking(bookingId: string): Promise<boolean> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return false
    }

    await dbConnect()

    const user = await User.findOne({ clerkId: userId })
    if (!user) {
      return false
    }

    const booking = await Booking.findById(bookingId)
    if (!booking) {
      return false
    }

    // Check if booking belongs to user
    if (booking.userId.toString() !== user._id.toString()) {
      return false
    }

    // Check status
    if (booking.status === 'rejected' || booking.status === 'cancelled_by_user' || booking.status === 'completed') {
      return false
    }

    // Check 12-hour time limit
    const bookingTime = new Date(booking.createdAt)
    const now = new Date()
    const hoursSinceBooking = (now.getTime() - bookingTime.getTime()) / (1000 * 60 * 60)

    return hoursSinceBooking <= 12
  } catch (error) {
    console.error('Error checking cancellation eligibility:', error)
    return false
  }
}
