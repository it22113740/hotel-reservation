'use server'

import User from '@/databases/user.model'
import { auth } from '@clerk/nextjs/server'
import dbConnect from '../db'

/**
 * Get all users (for admin)
 */
export async function getAllUsers(filters?: {
  role?: 'user' | 'manager' | 'admin'
  search?: string
}) {
  try {
    const { sessionClaims } = await auth()

    const userRole = (sessionClaims?.unsafeMetadata as { role?: string })?.role
    if (userRole !== 'admin') {
      throw new Error('Unauthorized')
    }

    await dbConnect()

    const query: any = {}
    
    if (filters?.role) {
      query.role = filters.role
    }
    
    if (filters?.search) {
      query.$or = [
        { name: { $regex: filters.search, $options: 'i' } },
        { email: { $regex: filters.search, $options: 'i' } }
      ]
    }

    const users = await User.find(query)
      .sort({ createdAt: -1 })
      .lean()

    const usersData = JSON.parse(JSON.stringify(users))
    
    return usersData
  } catch (error) {
    console.error('Error fetching users:', error)
    throw new Error('Failed to fetch users')
  }
}
