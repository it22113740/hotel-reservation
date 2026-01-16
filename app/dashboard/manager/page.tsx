import { getManagerHotel } from '@/lib/actions/hotel.actions'
import { getManagerBookings } from '@/lib/actions/booking.actions'
import { getManagerRooms } from '@/lib/actions/room.actions'
import Link from 'next/link'

export const dynamic = 'force-dynamic'
import {
  Hotel,
  Calendar,
  Bed,
  DollarSign,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Clock,
  XCircle,
  FileText,
  Users,
  MapPin
} from 'lucide-react'

export default async function ManagerPage() {
  const [hotel, bookings, rooms] = await Promise.all([
    getManagerHotel(),
    getManagerBookings(),
    getManagerRooms()
  ])

  // If no hotel, show empty state
  if (!hotel) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Manager Dashboard</h1>
          <p className="text-gray-600 mt-1">Manage your hotel and bookings</p>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-8 text-center">
          <AlertCircle className="w-12 h-12 text-yellow-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Hotel Registered</h3>
          <p className="text-gray-600 mb-4">You need to register a hotel to start managing bookings.</p>
          <Link
            href="/dashboard/manager/hotels"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Register Hotel
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    )
  }

  // Calculate booking stats
  const totalBookings = bookings.length
  const pendingBookings = bookings.filter((b: any) => b.status === 'pending').length
  const confirmedBookings = bookings.filter((b: any) => b.status === 'confirmed').length
  const rejectedBookings = bookings.filter((b: any) => b.status === 'rejected').length
  const completedBookings = bookings.filter((b: any) => b.status === 'completed').length
  const cancelledBookings = bookings.filter((b: any) => b.status === 'cancelled_by_user').length

  // Calculate revenue (sum of totalPrice for confirmed/completed bookings)
  const revenue = bookings
    .filter((b: any) => b.status === 'confirmed' || b.status === 'completed')
    .reduce((sum: number, b: any) => sum + (b.totalPrice || 0), 0)

  // Calculate room stats
  const totalRooms = rooms.length
  const availableRooms = rooms.filter((r: any) => r.available !== false).length

  // Get recent bookings (last 5)
  const recentBookings = bookings.slice(0, 5)

  // Hotel status
  const hotelStatus = hotel.status
  const publishStatus = hotel.publishStatus || 'draft'
  const isPublished = hotel.isPublished || false

  const stats = [
    {
      title: 'Total Bookings',
      value: totalBookings,
      icon: Calendar,
      color: 'blue',
      href: '/dashboard/manager/bookings'
    },
    {
      title: 'Pending Bookings',
      value: pendingBookings,
      icon: Clock,
      color: 'yellow',
      href: '/dashboard/manager/bookings?status=pending'
    },
    {
      title: 'Confirmed Bookings',
      value: confirmedBookings,
      icon: CheckCircle2,
      color: 'green',
      href: '/dashboard/manager/bookings?status=confirmed'
    },
    {
      title: 'Total Revenue',
      value: `LKR ${revenue.toLocaleString()}`,
      icon: DollarSign,
      color: 'purple',
      href: '/dashboard/manager/bookings'
    },
    {
      title: 'Total Rooms',
      value: totalRooms,
      icon: Bed,
      color: 'indigo',
      href: '/dashboard/manager/hotels'
    }
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Manager Dashboard</h1>
        <p className="text-gray-600 mt-1">Overview of your hotel and bookings</p>
      </div>

      {/* Hotel Info Banner */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg p-6 text-white">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Hotel className="w-5 h-5" />
              <h2 className="text-xl font-bold">{hotel.name}</h2>
            </div>
            <div className="flex items-center gap-4 text-blue-100 text-sm">
              <div className="flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                <span>{hotel.city}, {hotel.country}</span>
              </div>
              {hotel.category && (
                <span className="px-2 py-1 bg-white/20 rounded-full text-xs">
                  {hotel.category}
                </span>
              )}
            </div>
          </div>
          <Link
            href="/dashboard/manager/hotels"
            className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
          >
            Manage Hotel
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon
          const colorClasses = {
            blue: 'bg-blue-100 text-blue-600',
            yellow: 'bg-yellow-100 text-yellow-600',
            green: 'bg-green-100 text-green-600',
            purple: 'bg-purple-100 text-purple-600',
            indigo: 'bg-indigo-100 text-indigo-600'
          }
          
          return (
            <Link
              key={index}
              href={stat.href}
              className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm text-gray-600 mb-1">{stat.title}</p>
                  <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-lg ${colorClasses[stat.color as keyof typeof colorClasses]}`}>
                  <Icon className="w-6 h-6" />
                </div>
              </div>
            </Link>
          )
        })}
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Booking Status</h3>
            <Calendar className="w-5 h-5 text-gray-400" />
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-yellow-600" />
                <span className="text-sm text-gray-600">Pending</span>
              </div>
              <span className="text-lg font-semibold text-gray-900">{pendingBookings}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span className="text-sm text-gray-600">Confirmed</span>
              </div>
              <span className="text-lg font-semibold text-gray-900">{confirmedBookings}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-600" />
                <span className="text-sm text-gray-600">Completed</span>
              </div>
              <span className="text-lg font-semibold text-gray-900">{completedBookings}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4 text-red-600" />
                <span className="text-sm text-gray-600">Rejected/Cancelled</span>
              </div>
              <span className="text-lg font-semibold text-gray-900">{rejectedBookings + cancelledBookings}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Hotel Status</h3>
            <Hotel className="w-5 h-5 text-gray-400" />
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Registration Status</span>
              <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                hotelStatus === 'approved' 
                  ? 'bg-green-100 text-green-800' 
                  : hotelStatus === 'pending'
                  ? 'bg-yellow-100 text-yellow-800'
                  : 'bg-red-100 text-red-800'
              }`}>
                {hotelStatus === 'approved' ? 'Approved' : hotelStatus === 'pending' ? 'Pending' : 'Rejected'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Publish Status</span>
              <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                publishStatus === 'published' 
                  ? 'bg-green-100 text-green-800' 
                  : publishStatus === 'publish_requested'
                  ? 'bg-yellow-100 text-yellow-800'
                  : 'bg-gray-100 text-gray-800'
              }`}>
                {publishStatus === 'published' ? 'Published' : publishStatus === 'publish_requested' ? 'Requested' : 'Draft'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Available Rooms</span>
              <span className="text-lg font-semibold text-gray-900">{availableRooms} / {totalRooms}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Quick Actions</h3>
            <TrendingUp className="w-5 h-5 text-gray-400" />
          </div>
          <div className="space-y-2">
            <Link
              href="/dashboard/manager/bookings"
              className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors text-sm"
            >
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gray-600" />
                <span className="text-gray-700">View All Bookings</span>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400" />
            </Link>
            <Link
              href="/dashboard/manager/hotels"
              className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors text-sm"
            >
              <div className="flex items-center gap-2">
                <Hotel className="w-4 h-4 text-gray-600" />
                <span className="text-gray-700">Manage Hotel</span>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400" />
            </Link>
            {publishStatus !== 'published' && hotelStatus === 'approved' && (
              <Link
                href="/dashboard/manager/hotels"
                className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors text-sm"
              >
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-gray-600" />
                  <span className="text-gray-700">Request Publication</span>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400" />
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Recent Bookings</h3>
          <Link
            href="/dashboard/manager/bookings"
            className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
          >
            View all
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="space-y-3">
          {recentBookings.length > 0 ? (
            recentBookings.map((booking: any) => (
              <Link
                key={booking._id}
                href={`/dashboard/manager/bookings`}
                className="flex items-center justify-between p-4 rounded-lg hover:bg-gray-50 transition-colors border border-gray-100"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <p className="font-medium text-gray-900">{booking.referenceNumber}</p>
                    {booking.userId && (
                      <div className="flex items-center gap-1 text-sm text-gray-500">
                        <Users className="w-3 h-3" />
                        <span>{booking.userId.name || booking.guestName}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <span>Check-in: {new Date(booking.checkIn).toLocaleDateString()}</span>
                    <span>Check-out: {new Date(booking.checkOut).toLocaleDateString()}</span>
                    <span className="font-medium text-gray-900">LKR {booking.totalPrice?.toLocaleString() || '0'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">{booking.numberOfGuests} Guest{booking.numberOfGuests !== 1 ? 's' : ''}</p>
                    <p className="text-xs text-gray-500">{booking.numberOfNights} Night{booking.numberOfNights !== 1 ? 's' : ''}</p>
                  </div>
                  {booking.status === 'pending' && (
                    <span className="px-3 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">
                      Pending
                    </span>
                  )}
                  {booking.status === 'confirmed' && (
                    <span className="px-3 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                      Confirmed
                    </span>
                  )}
                  {booking.status === 'rejected' && (
                    <span className="px-3 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">
                      Rejected
                    </span>
                  )}
                  {booking.status === 'completed' && (
                    <span className="px-3 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                      Completed
                    </span>
                  )}
                  {booking.status === 'cancelled_by_user' && (
                    <span className="px-3 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full">
                      Cancelled
                    </span>
                  )}
                </div>
              </Link>
            ))
          ) : (
            <div className="text-center py-8">
              <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-500">No bookings yet</p>
              <p className="text-xs text-gray-400 mt-1">Bookings will appear here once customers make reservations</p>
            </div>
          )}
        </div>
      </div>

      {/* Alerts */}
      {hotelStatus === 'pending' && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 mb-1">Hotel Registration Pending</h3>
              <p className="text-sm text-gray-700">
                Your hotel registration is pending admin approval. You'll be able to manage bookings once approved.
              </p>
            </div>
          </div>
        </div>
      )}

      {hotelStatus === 'approved' && publishStatus !== 'published' && !isPublished && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-start gap-3">
            <FileText className="w-5 h-5 text-blue-600 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 mb-1">Hotel Not Published</h3>
              <p className="text-sm text-gray-700 mb-3">
                Your hotel is approved but not yet published. Request publication to make it visible to customers.
              </p>
              <Link
                href="/dashboard/manager/hotels"
                className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                Request Publication
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {pendingBookings > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-6">
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-orange-600 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 mb-1">Action Required</h3>
              <p className="text-sm text-gray-700 mb-3">
                You have {pendingBookings} pending booking{pendingBookings !== 1 ? 's' : ''} that need your attention.
              </p>
              <Link
                href="/dashboard/manager/bookings?status=pending"
                className="inline-flex items-center gap-2 text-sm text-orange-600 hover:text-orange-700 font-medium"
              >
                Review Bookings
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}