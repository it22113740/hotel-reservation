'use client'

import { useState, useMemo } from 'react'
import { Calendar, MapPin, Users, Clock, CheckCircle, XCircle, AlertCircle, FileText, Search, Filter, Eye, Check, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ConfirmationModal } from '@/components/ui/confirmation-modal'
import { confirmBooking, rejectBooking, getBookingById } from '@/lib/actions/booking.actions'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import Image from 'next/image'

interface Booking {
  _id: string
  referenceNumber: string
  userId: {
    _id: string
    name: string
    email: string
  }
  hotelId: {
    _id: string
    name: string
    location: string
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
  guestName: string
  guestEmail: string
  guestPhone: string
  specialRequests?: string
  status: 'pending' | 'confirmed' | 'rejected' | 'cancelled_by_user' | 'completed'
  totalAmount: number
  currency: string
  createdAt: string
  rejectionReason?: string
}

interface ManagerBookingsListProps {
  initialBookings: Booking[]
}

export default function ManagerBookingsList({ initialBookings }: ManagerBookingsListProps) {
  const router = useRouter()
  const [bookings, setBookings] = useState<Booking[]>(initialBookings)
  const [statusFilter, setStatusFilter] = useState<'all' | Booking['status']>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [bookingToConfirm, setBookingToConfirm] = useState<string | null>(null)

  const filteredBookings = useMemo(() => {
    return bookings.filter(booking => {
      const matchesStatus = statusFilter === 'all' || booking.status === statusFilter
      const matchesSearch = 
        booking.referenceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        booking.guestName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        booking.guestEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
        booking.hotelId?.name.toLowerCase().includes(searchQuery.toLowerCase())
      
      const matchesDateFrom = !dateFrom || new Date(booking.checkIn) >= new Date(dateFrom)
      const matchesDateTo = !dateTo || new Date(booking.checkOut) <= new Date(dateTo)

      return matchesStatus && matchesSearch && matchesDateFrom && matchesDateTo
    })
  }, [bookings, statusFilter, searchQuery, dateFrom, dateTo])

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

  const handleConfirmClick = (bookingId: string) => {
    setBookingToConfirm(bookingId)
    setShowConfirmModal(true)
  }

  const handleConfirm = async () => {
    if (!bookingToConfirm) return

    try {
      setProcessingId(bookingToConfirm)
      await confirmBooking(bookingToConfirm)
      setShowConfirmModal(false)
      setBookingToConfirm(null)
      toast.success('Booking confirmed successfully!')
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || 'Failed to confirm booking')
    } finally {
      setProcessingId(null)
    }
  }

  const handleReject = async () => {
    if (!selectedBooking || !rejectionReason.trim()) {
      toast.error('Please provide a rejection reason')
      return
    }

    try {
      setProcessingId(selectedBooking._id)
      await rejectBooking(selectedBooking._id, rejectionReason)
      setShowRejectModal(false)
      setRejectionReason('')
      setSelectedBooking(null)
      toast.success('Booking rejected successfully')
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || 'Failed to reject booking')
    } finally {
      setProcessingId(null)
    }
  }

  const handleViewDetails = async (bookingId: string) => {
    try {
      const booking = await getBookingById(bookingId)
      setSelectedBooking(booking)
    } catch (error: any) {
      toast.error(error.message || 'Failed to load booking details')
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
          <h1 className="text-2xl font-bold text-gray-900">Bookings</h1>
          <p className="text-gray-600 mt-1">Manage hotel reservations</p>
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
      <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                type="text"
                placeholder="Search by reference, guest name, email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Date Filters */}
          <div className="flex gap-2">
            <Input
              type="date"
              placeholder="From"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <Input
              type="date"
              placeholder="To"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
        </div>

        {/* Status Filter */}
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
          <p className="text-gray-600">
            {searchQuery || statusFilter !== 'all' || dateFrom || dateTo
              ? 'Try adjusting your filters'
              : 'No bookings to display'
            }
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => (
            <div key={booking._id} className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow">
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
                  <Users className="w-4 h-4" />
                  <span className="font-medium">Guest:</span>
                  <span>{booking.guestName}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar className="w-4 h-4" />
                  <span>{formatDate(booking.checkIn)} - {formatDate(booking.checkOut)}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Clock className="w-4 h-4" />
                  <span>{booking.nights} {booking.nights === 1 ? 'night' : 'nights'}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span className="font-medium">Email:</span>
                  <span>{booking.guestEmail}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span className="font-medium">Phone:</span>
                  <span>{booking.guestPhone}</span>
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

              {booking.specialRequests && (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm font-medium text-blue-900 mb-1">Special Requests:</p>
                  <p className="text-sm text-blue-700">{booking.specialRequests}</p>
                </div>
              )}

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
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleViewDetails(booking._id)}
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    View Details
                  </Button>
                  {booking.status === 'pending' && (
                    <>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => handleConfirmClick(booking._id)}
                        disabled={processingId === booking._id}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        {processingId === booking._id ? (
                          'Processing...'
                        ) : (
                          <>
                            <Check className="w-4 h-4 mr-2" />
                            Confirm
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedBooking(booking)
                          setShowRejectModal(true)
                        }}
                        disabled={processingId === booking._id}
                        className="border-red-300 text-red-700 hover:bg-red-50"
                      >
                        <X className="w-4 h-4 mr-2" />
                        Reject
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Confirm Modal */}
      <ConfirmationModal
        isOpen={showConfirmModal}
        onClose={() => {
          setShowConfirmModal(false)
          setBookingToConfirm(null)
        }}
        onConfirm={handleConfirm}
        title="Confirm Booking"
        message="Are you sure you want to confirm this booking? This will block the rooms and send a confirmation email to the guest."
        confirmText="Confirm Booking"
        cancelText="Cancel"
        isLoading={processingId === bookingToConfirm}
      />

      {/* View Details Modal */}
      {selectedBooking && !showRejectModal && !showConfirmModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[90] p-4">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Booking Details</h3>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setSelectedBooking(null)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-700">Booking Reference</p>
                  <p className="text-sm text-gray-900">{selectedBooking.referenceNumber}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-700">Status</p>
                  <div className="mt-1">{getStatusBadge(selectedBooking.status)}</div>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Hotel</p>
                <p className="text-sm text-gray-900">{selectedBooking.hotelId?.name || 'N/A'}</p>
                <p className="text-xs text-gray-600">{selectedBooking.hotelId?.location || ''}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-700">Check-in</p>
                  <p className="text-sm text-gray-900">{formatDate(selectedBooking.checkIn)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-700">Check-out</p>
                  <p className="text-sm text-gray-900">{formatDate(selectedBooking.checkOut)}</p>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Guest Information</p>
                <div className="space-y-1 text-sm">
                  <p><span className="font-medium">Name:</span> {selectedBooking.guestName}</p>
                  <p><span className="font-medium">Email:</span> {selectedBooking.guestEmail}</p>
                  <p><span className="font-medium">Phone:</span> {selectedBooking.guestPhone}</p>
                  <p><span className="font-medium">Guests:</span> {selectedBooking.numberOfGuests}</p>
                  <p><span className="font-medium">Nights:</span> {selectedBooking.nights}</p>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Rooms</p>
                <div className="space-y-2">
                  {selectedBooking.rooms?.map((room: any, idx: number) => (
                    <div key={idx} className="p-3 bg-gray-50 rounded-lg">
                      <p className="text-sm font-medium text-gray-900">
                        {room.quantity}x {room.roomName}
                      </p>
                      <p className="text-xs text-gray-600">
                        LKR {room.pricePerNight.toLocaleString()} per night
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {selectedBooking.specialRequests && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">Special Requests</p>
                  <p className="text-sm text-gray-900 bg-blue-50 p-3 rounded-lg">
                    {selectedBooking.specialRequests}
                  </p>
                </div>
              )}

              {selectedBooking.rejectionReason && (
                <div>
                  <p className="text-sm font-medium text-red-700 mb-2">Rejection Reason</p>
                  <p className="text-sm text-red-900 bg-red-50 p-3 rounded-lg">
                    {selectedBooking.rejectionReason}
                  </p>
                </div>
              )}

              <div className="border-t pt-4">
                <div className="flex justify-between items-center">
                  <p className="text-sm font-medium text-gray-700">Total Amount</p>
                  <p className="text-xl font-bold text-gray-900">
                    {selectedBooking.currency} {selectedBooking.totalAmount.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <Button
                variant="outline"
                onClick={() => setSelectedBooking(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && selectedBooking && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100]">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Reject Booking</h3>
            <p className="text-sm text-gray-600 mb-4">
              Please provide a reason for rejecting booking <strong>{selectedBooking.referenceNumber}</strong>
            </p>
            <textarea
              className="w-full border border-gray-300 rounded-lg p-3 mb-4"
              rows={4}
              placeholder="Enter rejection reason..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
            />
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setShowRejectModal(false)
                  setRejectionReason('')
                  setSelectedBooking(null)
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleReject}
                disabled={!rejectionReason.trim() || processingId === selectedBooking._id}
                className="bg-red-600 hover:bg-red-700"
              >
                {processingId === selectedBooking._id ? 'Processing...' : 'Reject Booking'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
