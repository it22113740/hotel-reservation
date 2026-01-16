'use client'

import { useState, useEffect, Suspense } from 'react'
import { useUser } from '@clerk/nextjs'
import { useSearchParams } from 'next/navigation'
import { User, FileText, Settings } from 'lucide-react'
import { getUserBookings } from '@/lib/actions/booking.actions'
import UserBookingsList from '@/components/client/profile/UserBookingsList'

type Tab = 'profile' | 'bookings'

function MePageContent() {
  const { user, isLoaded } = useUser()
  const searchParams = useSearchParams()
  const tabParam = searchParams.get('tab') as Tab | null
  const [activeTab, setActiveTab] = useState<Tab>(tabParam || 'bookings')
  const [bookings, setBookings] = useState<any[]>([])
  const [bookingsLoaded, setBookingsLoaded] = useState(false)

  // Load bookings on mount or when user is loaded
  useEffect(() => {
    const loadBookings = async () => {
      if (user && isLoaded && !bookingsLoaded) {
        try {
          const data = await getUserBookings()
          setBookings(data)
          setBookingsLoaded(true)
        } catch (error) {
          console.error('Failed to load bookings:', error)
        }
      }
    }
    loadBookings()
  }, [user, isLoaded, bookingsLoaded])
  
  // Handle tab from URL parameter
  useEffect(() => {
    if (tabParam && (tabParam === 'bookings' || tabParam === 'profile')) {
      setActiveTab(tabParam)
    }
  }, [tabParam])

  // Handle tab change
  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab)
  }

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-gray-50 pt-16 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 pt-16 flex items-center justify-center">
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Please Sign In</h1>
          <p className="text-gray-600 mb-6">You need to be signed in to view your profile.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">My Profile</h1>
          <p className="text-gray-600">Manage your account and bookings</p>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg border border-gray-200 mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex -mb-px">
              <button
                onClick={() => handleTabChange('bookings')}
                className={`
                  flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors
                  ${activeTab === 'bookings'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }
                `}
              >
                <FileText className="w-4 h-4" />
                My Bookings
              </button>
              <button
                onClick={() => handleTabChange('profile')}
                className={`
                  flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors
                  ${activeTab === 'profile'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }
                `}
              >
                <User className="w-4 h-4" />
                Profile
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'bookings' && (
              <>
                {searchParams.get('success') && (
                  <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-green-800">
                      ✅ Booking created successfully! Your booking is pending confirmation.
                    </p>
                  </div>
                )}
                <UserBookingsList initialBookings={bookings} />
              </>
            )}
            
            {activeTab === 'profile' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">Profile Information</h2>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Full Name
                      </label>
                      <p className="text-gray-900">{user.fullName || user.firstName || 'Not set'}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email
                      </label>
                      <p className="text-gray-900">{user.primaryEmailAddress?.emailAddress || 'Not set'}</p>
                    </div>
                    {user.imageUrl && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Profile Picture
                        </label>
                        <img
                          src={user.imageUrl}
                          alt="Profile"
                          className="w-24 h-24 rounded-full"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function MePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 pt-16 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">My Profile</h1>
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      </div>
    }>
      <MePageContent />
    </Suspense>
  )
}
