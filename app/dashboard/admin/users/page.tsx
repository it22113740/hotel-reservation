import { getAllUsers } from '@/lib/actions/user.actions'
import UsersList from '../../../../components/dashboard/admin/UsersList'

export const dynamic = 'force-dynamic'

export default async function AdminUsersPage() {
  const users = await getAllUsers()

  return <UsersList initialUsers={users} />
}