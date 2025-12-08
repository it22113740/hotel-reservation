'use client'

import { useState, useMemo } from 'react'
import { Calendar, MapPin, Users, Clock, CheckCircle, XCircle, AlertCircle, FileText, Trash2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ConfirmationModal } from '@/components/ui/confirmation-modal'
import { cancelBooking, canCancelBooking } from '@/lib/actions/booking.actions'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import Link from 'next/link'
import Image from 'next/image'

interface Booking {
  _id: string
  referenceNumber: string
  hotelId: {
    _id: string
    name: string
    location: string
    images?: string[]
  }
  rooms: Array<{
    roomName: string
    quantity: number
    pricePerNight: number
  }>
  checkIn: string
  checkOut: string
  nights: number
  numberOfGuests: number
  status: 'pending' | 'confirmed' | 'rejected' | 'cancelled_by_user' | 'completed'
  totalAmount: number
  currency: string
  createdAt: string
  rejectionReason?: string
}

interface UserBookingsListProps {
  initialBookings: Booking[]
}

export default function UserBookingsList({ initialBookings }: UserBookingsListProps) {
  const router = useRouter()
  const [bookings, setBookings] = useState<Booking[]>(initialBookings)
  const [statusFilter, setStatusFilter] = useState<'all' | Booking['status']>('all')
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [bookingToCancel, setBookingToCancel] = useState<string | null>(null)

  const filteredBookings = useMemo(() => {
    return bookings.filter(booking => 
      statusFilter === 'all' || booking.status === statusFilter
    )
  }, [bookings, statusFilter])

  const getStatusBadge = (status: Booking['status']) => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-700 border-yellow-200',
      confirmed: 'bg-green-100 text-green-700 border-green-200',
      rejected: 'bg-red-100 text-red-700 border-red-200',
      cancelled_by_user: 'bg-gray-100 text-gray-700 border-gray-200',
      completed: 'bg-blue-100 text-blue-700 border-blue-200'
    }
    
    const icons = {
      pending: Clock,
      confirmed: CheckCircle,
      rejected: XCircle,
      cancelled_by_user: XCircle,
      completed: CheckCircle
    }
    
    const labels = {
      pending: 'Pending',
      confirmed: 'Confirmed',
      rejected: 'Rejected',
      cancelled_by_user: 'Cancelled',
      completed: 'Completed'
    }
    
    const Icon = icons[status]
    
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full border ${styles[status]}`}>
        <Icon className="w-3 h-3" />
        {labels[status]}
      </span>
    )
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const handleCancelClick = (bookingId: string) => {
    setBookingToCancel(bookingId)
    setShowCancelModal(true)
  }

  const handleCancel = async () => {
    if (!bookingToCancel) return

    try {
      setCancellingId(bookingToCancel)
      await cancelBooking(bookingToCancel)
      setShowCancelModal(false)
      setBookingToCancel(null)
      toast.success('Booking cancelled successfully')
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || 'Failed to cancel booking')
    } finally {
      setCancellingId(null)
    }
  }

  const statusCounts = {
    all: bookings.length,
    pending: bookings.filter(b => b.status === 'pending').length,
    confirmed: bookings.filter(b => b.status === 'confirmed').length,
    rejected: bookings.filter(b => b.status === 'rejected').length,
    cancelled_by_user: bookings.filter(b => b.status === 'cancelled_by_user').length,
    completed: bookings.filter(b => b.status === 'completed').length
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Bookings</h1>
          <p className="text-gray-600 mt-1">View and manage your hotel reservations</p>
        </div>
        <div className="px-4 py-2 bg-primary/10 text-primary rounded-lg text-sm font-medium">
          {bookings.length} Total Booking{bookings.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{statusCounts.all}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <FileText className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{statusCounts.pending}</p>
            </div>
            <div className="p-3 bg-yellow-100 rounded-lg">
              <Clock className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Confirmed</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{statusCounts.confirmed}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Rejected</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{statusCounts.rejected}</p>
            </div>
            <div className="p-3 bg-red-100 rounded-lg">
              <XCircle className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Completed</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{statusCounts.completed}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <CheckCircle className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex gap-2 flex-wrap">
          {[
            { value: 'all', label: 'All' },
            { value: 'pending', label: 'Pending' },
            { value: 'confirmed', label: 'Confirmed' },
            { value: 'rejected', label: 'Rejected' },
            { value: 'cancelled_by_user', label: 'Cancelled' },
            { value: 'completed', label: 'Completed' }
          ].map(({ value, label }) => (
            <button
              key={value}
              onClick={() => setStatusFilter(value as any)}
              className={`
                px-4 py-2 rounded-lg text-sm font-medium transition-colors
                ${statusFilter === value
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }
              `}
            >
              {label} ({statusCounts[value as keyof typeof statusCounts]})
            </button>
          ))}
        </div>
      </div>

      {/* Bookings List */}
      {filteredBookings.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No bookings found</h3>
          <p className="text-gray-600 mb-6">
            {statusFilter === 'all' 
              ? "You haven't made any bookings yet."
              : `No ${statusFilter} bookings found.`
            }
          </p>
          <Button asChild>
            <Link href="/hotels">Browse Hotels</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => (
            <div key={booking._id} className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow">
              <div className="flex flex-col md:flex-row gap-6">
                {/* Hotel Image */}
                {booking.hotelId?.images?.[0] && (
                  <div className="relative w-full md:w-48 h-48 rounded-lg overflow-hidden">
                    <Image
                      src={booking.hotelId.images[0]}
                      alt={booking.hotelId.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                )}

                {/* Booking Details */}
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-1">
                        {booking.hotelId?.name || 'Hotel'}
                      </h3>
                      <div className="flex items-center gap-2 text-gray-600 text-sm">
                        <MapPin className="w-4 h-4" />
                        <span>{booking.hotelId?.location || 'Location'}</span>
                      </div>
                    </div>
                    {getStatusBadge(booking.status)}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <FileText className="w-4 h-4" />
                      <span className="font-medium">Reference:</span>
                      <span>{booking.referenceNumber}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Calendar className="w-4 h-4" />
                      <span>{formatDate(booking.checkIn)} - {formatDate(booking.checkOut)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Users className="w-4 h-4" />
                      <span>{booking.numberOfGuests} {booking.numberOfGuests === 1 ? 'guest' : 'guests'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Clock className="w-4 h-4" />
                      <span>{booking.nights} {booking.nights === 1 ? 'night' : 'nights'}</span>
                    </div>
                  </div>

                  <div className="mb-4">
                    <p className="text-sm font-medium text-gray-700 mb-2">Rooms:</p>
                    <div className="space-y-1">
                      {booking.rooms.map((room, idx) => (
                        <div key={idx} className="text-sm text-gray-600">
                          {room.quantity}x {room.roomName} - LKR {room.pricePerNight.toLocaleString()}/night
                        </div>
                      ))}
                    </div>
                  </div>

                  {booking.rejectionReason && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <div>
                          <p className="text-sm font-medium text-red-900">Rejection Reason:</p>
                          <p className="text-sm text-red-700">{booking.rejectionReason}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                    <div>
                      <p className="text-sm text-gray-600">Total Amount</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {booking.currency} {booking.totalAmount.toLocaleString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {(booking.status === 'pending' || booking.status === 'confirmed') && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCancelClick(booking._id)}
                          disabled={cancellingId === booking._id}
                        >
                          {cancellingId === booking._id ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Cancelling...
                            </>
                          ) : (
                            <>
                              <Trash2 className="w-4 h-4 mr-2" />
                              Cancel
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      <ConfirmationModal
        isOpen={showCancelModal}
        onClose={() => {
          setShowCancelModal(false)
          setBookingToCancel(null)
        }}
        onConfirm={handleCancel}
        title="Cancel Booking"
        message="Are you sure you want to cancel this booking? This action cannot be undone. You can only cancel bookings within 12 hours of creation."
        confirmText="Cancel Booking"
        cancelText="Keep Booking"
        variant="danger"
        isLoading={cancellingId === bookingToCancel}
      />
    </div>
  )
}
