import { getManagerBookings } from '@/lib/actions/booking.actions'
import ManagerBookingsList from '@/components/dashboard/manager/ManagerBookingsList'

export default async function ManagerBookingsPage() {
  const bookings = await getManagerBookings()

  return <ManagerBookingsList initialBookings={bookings} />
}
