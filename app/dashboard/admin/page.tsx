import { getAllHotels } from '@/lib/actions/hotel.actions'
import { getAllUsers } from '@/lib/actions/user.actions'
import { getAllPendingChangeRequests } from '@/lib/actions/change-request.actions'
import Booking from '@/databases/booking.model'
import dbConnect from '@/lib/db'
import Link from 'next/link'

export const dynamic = 'force-dynamic'
import {
  Building2,
  Users,
  Calendar,
  Clock,
  FileText,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  XCircle
} from 'lucide-react'

async function getBookingStats() {
  try {
    await dbConnect()
    const totalBookings = await Booking.countDocuments()
    const pendingBookings = await Booking.countDocuments({ status: 'pending' })
    const confirmedBookings = await Booking.countDocuments({ status: 'confirmed' })
    return { totalBookings, pendingBookings, confirmedBookings }
  } catch (error) {
    console.error('Error fetching booking stats:', error)
    return { totalBookings: 0, pendingBookings: 0, confirmedBookings: 0 }
  }
}

export default async function AdminPage() {
  const [hotels, users, changeRequests, bookingStats] = await Promise.all([
    getAllHotels(),
    getAllUsers(),
    getAllPendingChangeRequests(),
    getBookingStats()
  ])

  // Calculate stats
  const totalHotels = hotels.length
  const pendingRegistrations = hotels.filter((h: any) => h.status === 'pending').length
  const approvedHotels = hotels.filter((h: any) => h.status === 'approved').length
  const rejectedHotels = hotels.filter((h: any) => h.status === 'rejected').length
  const totalUsers = users.length
  const managerUsers = users.filter((u: any) => u.role === 'manager').length
  const regularUsers = users.filter((u: any) => u.role === 'user').length
  const pendingChangeRequests = changeRequests.length

  // Get recent hotels (last 5)
  const recentHotels = hotels.slice(0, 5)
  
  // Get recent bookings (last 5)
  let recentBookings: any[] = []
  try {
    await dbConnect()
    recentBookings = await Booking.find()
      .populate('userId', 'name email')
      .populate('hotelId', 'name')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean()
    recentBookings = JSON.parse(JSON.stringify(recentBookings))
  } catch (error) {
    console.error('Error fetching recent bookings:', error)
  }

  const stats = [
    {
      title: 'Total Hotels',
      value: totalHotels,
      icon: Building2,
      color: 'blue',
      href: '/dashboard/admin/hotels'
    },
    {
      title: 'Pending Registrations',
      value: pendingRegistrations,
      icon: Clock,
      color: 'yellow',
      href: '/dashboard/admin/hotels/registrations'
    },
    {
      title: 'Total Users',
      value: totalUsers,
      icon: Users,
      color: 'green',
      href: '/dashboard/admin/users'
    },
    {
      title: 'Total Bookings',
      value: bookingStats.totalBookings,
      icon: Calendar,
      color: 'purple',
      href: '/dashboard/admin/bookings'
    },
    {
      title: 'Change Requests',
      value: pendingChangeRequests,
      icon: FileText,
      color: 'orange',
      href: '/dashboard/admin/change-requests'
    }
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600 mt-1">Overview of your hotel reservation system</p>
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
            orange: 'bg-orange-100 text-orange-600'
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
            <h3 className="text-lg font-semibold text-gray-900">Hotel Status</h3>
            <Building2 className="w-5 h-5 text-gray-400" />
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span className="text-sm text-gray-600">Approved</span>
              </div>
              <span className="text-lg font-semibold text-gray-900">{approvedHotels}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-yellow-600" />
                <span className="text-sm text-gray-600">Pending</span>
              </div>
              <span className="text-lg font-semibold text-gray-900">{pendingRegistrations}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4 text-red-600" />
                <span className="text-sm text-gray-600">Rejected</span>
              </div>
              <span className="text-lg font-semibold text-gray-900">{rejectedHotels}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">User Breakdown</h3>
            <Users className="w-5 h-5 text-gray-400" />
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Regular Users</span>
              <span className="text-lg font-semibold text-gray-900">{regularUsers}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Managers</span>
              <span className="text-lg font-semibold text-gray-900">{managerUsers}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Admins</span>
              <span className="text-lg font-semibold text-gray-900">
                {users.filter((u: any) => u.role === 'admin').length}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Booking Status</h3>
            <Calendar className="w-5 h-5 text-gray-400" />
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Total</span>
              <span className="text-lg font-semibold text-gray-900">{bookingStats.totalBookings}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-yellow-600" />
                <span className="text-sm text-gray-600">Pending</span>
              </div>
              <span className="text-lg font-semibold text-gray-900">{bookingStats.pendingBookings}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span className="text-sm text-gray-600">Confirmed</span>
              </div>
              <span className="text-lg font-semibold text-gray-900">{bookingStats.confirmedBookings}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Hotels */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Recent Hotel Registrations</h3>
            <Link
              href="/dashboard/admin/hotels"
              className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              View all
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="space-y-3">
            {recentHotels.length > 0 ? (
              recentHotels.map((hotel: any) => (
                <Link
                  key={hotel._id}
                  href={`/dashboard/admin/hotels`}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{hotel.name}</p>
                    <p className="text-sm text-gray-500">{hotel.city}, {hotel.country}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {hotel.status === 'pending' && (
                      <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">
                        Pending
                      </span>
                    )}
                    {hotel.status === 'approved' && (
                      <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                        Approved
                      </span>
                    )}
                    {hotel.status === 'rejected' && (
                      <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">
                        Rejected
                      </span>
                    )}
                  </div>
                </Link>
              ))
            ) : (
              <p className="text-sm text-gray-500 text-center py-4">No hotels yet</p>
            )}
          </div>
        </div>

        {/* Recent Bookings */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Recent Bookings</h3>
            <Link
              href="/dashboard/admin/bookings"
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
                  href={`/dashboard/admin/bookings`}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">
                      {booking.hotelId?.name || 'Unknown Hotel'}
                    </p>
                    <p className="text-sm text-gray-500">
                      {booking.userId?.name || 'Guest'} • {booking.referenceNumber}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {booking.status === 'pending' && (
                      <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">
                        Pending
                      </span>
                    )}
                    {booking.status === 'confirmed' && (
                      <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                        Confirmed
                      </span>
                    )}
                    {booking.status === 'rejected' && (
                      <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">
                        Rejected
                      </span>
                    )}
                  </div>
                </Link>
              ))
            ) : (
              <p className="text-sm text-gray-500 text-center py-4">No bookings yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      {pendingRegistrations > 0 || pendingChangeRequests > 0 ? (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 mb-2">Action Required</h3>
              <div className="space-y-2">
                {pendingRegistrations > 0 && (
                  <Link
                    href="/dashboard/admin/hotels/registrations"
                    className="flex items-center justify-between text-sm text-gray-700 hover:text-blue-600"
                  >
                    <span>{pendingRegistrations} hotel registration{pendingRegistrations !== 1 ? 's' : ''} pending approval</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
                {pendingChangeRequests > 0 && (
                  <Link
                    href="/dashboard/admin/change-requests"
                    className="flex items-center justify-between text-sm text-gray-700 hover:text-blue-600"
                  >
                    <span>{pendingChangeRequests} change request{pendingChangeRequests !== 1 ? 's' : ''} pending review</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
