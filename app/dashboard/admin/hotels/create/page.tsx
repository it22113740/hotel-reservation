'use client'

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Upload, Building2, User, Mail, Phone, MapPin, X, Image as ImageIcon, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import Image from "next/image"
import Link from "next/link"

interface HotelFormData {
  hotelName: string
  description: string
  address: string
  city: string
  country: string
  ownerName: string
  contactEmail: string
  phone: string
  ownerId?: string
  images: File[]
}

export default function CreateHotelPage() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [imagePreviews, setImagePreviews] = useState<string[]>([])
  const [formData, setFormData] = useState<HotelFormData>({
    hotelName: "",
    description: "",
    address: "",
    city: "",
    country: "",
    ownerName: "",
    contactEmail: "",
    phone: "",
    ownerId: "",
    images: [],
  })

  // Generate image previews when images change
  useEffect(() => {
    const newPreviews = formData.images.map(file => URL.createObjectURL(file))
    setImagePreviews(newPreviews)

    // Cleanup preview URLs on unmount or when images change
    return () => {
      newPreviews.forEach(url => URL.revokeObjectURL(url))
    }
  }, [formData.images])

  const handleInputChange = (field: keyof HotelFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])

    if (files.length > 10) {
      toast.error('Maximum 10 images allowed')
      return
    }

    const invalidFiles = files.filter(file => {
      const isValidType = file.type.startsWith('image/')
      const isValidSize = file.size <= 10 * 1024 * 1024 // 10MB
      return !isValidType || !isValidSize
    })

    if (invalidFiles.length > 0) {
      toast.error('All files must be images under 10MB')
      return
    }

    setFormData(prev => ({ ...prev, images: [...prev.images, ...files].slice(0, 10) }))
    toast.success(`${files.length} image(s) added`)
  }

  const removeImage = (index: number) => {
    URL.revokeObjectURL(imagePreviews[index])
    const newImages = formData.images.filter((_, i) => i !== index)
    setFormData(prev => ({ ...prev, images: newImages }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validation
    if (!formData.hotelName.trim()) {
      toast.error('Hotel name is required')
      return
    }
    
    if (!formData.description.trim()) {
      toast.error('Description is required')
      return
    }
    
    if (!formData.city.trim() || !formData.country.trim()) {
      toast.error('City and country are required')
      return
    }
    
    if (!formData.address.trim()) {
      toast.error('Full address is required')
      return
    }
    
    if (!formData.ownerName.trim()) {
      toast.error('Owner name is required')
      return
    }
    
    if (!formData.contactEmail.trim()) {
      toast.error('Contact email is required')
      return
    }
    
    if (!formData.phone.trim()) {
      toast.error('Phone number is required')
      return
    }
    
    if (formData.images.length === 0) {
      toast.error('Please upload at least one image')
      return
    }

    setIsSubmitting(true)

    try {
      const submitFormData = new FormData()
      
      // Text fields
      submitFormData.append('hotelName', formData.hotelName.trim())
      submitFormData.append('description', formData.description.trim())
      submitFormData.append('city', formData.city.trim())
      submitFormData.append('country', formData.country.trim())
      submitFormData.append('address', formData.address.trim())
      submitFormData.append('ownerName', formData.ownerName.trim())
      submitFormData.append('contactEmail', formData.contactEmail.trim())
      submitFormData.append('phone', formData.phone.trim())
      
      if (formData.ownerId?.trim()) {
        submitFormData.append('ownerId', formData.ownerId.trim())
      }
      
      // Image files
      formData.images.forEach((image) => {
        submitFormData.append('images', image)
      })

      const response = await fetch('/api/hotels/create', {
        method: 'POST',
        body: submitFormData,
      })

      const data = await response.json()

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          toast.error('Unauthorized. Admin access required.')
          return
        }
        
        if (response.status === 409) {
          toast.error(data.error || 'This owner already has a hotel registered')
          return
        }
        
        throw new Error(data.error || 'Failed to create hotel')
      }

      // Success
      toast.success(data.message || 'Hotel created successfully!', {
        description: 'The hotel has been created, approved, and published.',
        duration: 5000,
      })
      
      // Redirect to hotels list
      setTimeout(() => {
        router.push('/dashboard/admin/hotels')
      }, 1500)

    } catch (error: any) {
      console.error('Hotel creation error:', error)
      toast.error(error.message || 'An unexpected error occurred. Please try again later.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Plus className="w-8 h-8 text-primary" />
            Create Hotel
          </h1>
          <p className="text-gray-600 mt-2">Create a new hotel and publish it directly</p>
        </div>
        <Link href="/dashboard/admin/hotels">
          <Button variant="outline">
            Back to Hotels
          </Button>
        </Link>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 space-y-8">
        {/* Hotel Information Section */}
        <div className="space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b border-gray-200">
            <Building2 className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold text-gray-900">Hotel Information</h2>
          </div>

          <div className="space-y-6">
            <div>
              <Label htmlFor="hotelName" className="mb-2 block">Hotel Name *</Label>
              <Input
                id="hotelName"
                type="text"
                placeholder="Grand Colombo Hotel"
                value={formData.hotelName}
                onChange={(e) => handleInputChange('hotelName', e.target.value)}
                required
              />
            </div>

            <div>
              <Label htmlFor="description" className="mb-2 block">Description *</Label>
              <textarea
                id="description"
                rows={5}
                placeholder="Tell us about your hotel, amenities, and what makes it special..."
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="city" className="mb-2 block">City *</Label>
                <Input
                  id="city"
                  type="text"
                  placeholder="Colombo"
                  value={formData.city}
                  onChange={(e) => handleInputChange('city', e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="country" className="mb-2 block">Country *</Label>
                <Input
                  id="country"
                  type="text"
                  placeholder="Sri Lanka"
                  value={formData.country}
                  onChange={(e) => handleInputChange('country', e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="address" className="mb-2 block">Full Address *</Label>
              <Input
                id="address"
                type="text"
                placeholder="123 Galle Road, Colombo 03"
                value={formData.address}
                onChange={(e) => handleInputChange('address', e.target.value)}
                required
              />
            </div>
          </div>
        </div>

        {/* Owner Information Section */}
        <div className="space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b border-gray-200">
            <User className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold text-gray-900">Contact Information</h2>
          </div>

          <div className="space-y-6">
            <div>
              <Label htmlFor="ownerName" className="mb-2 block">Owner Name *</Label>
              <Input
                id="ownerName"
                type="text"
                placeholder="John Smith"
                value={formData.ownerName}
                onChange={(e) => handleInputChange('ownerName', e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="contactEmail" className="mb-2 block">Email *</Label>
                <Input
                  id="contactEmail"
                  type="email"
                  placeholder="owner@hotel.com"
                  value={formData.contactEmail}
                  onChange={(e) => handleInputChange('contactEmail', e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="phone" className="mb-2 block">Phone Number *</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+94 77 123 4567"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="ownerId" className="mb-2 block">
                Owner Clerk ID (Optional)
              </Label>
              <Input
                id="ownerId"
                type="text"
                placeholder="user_xxxxx (leave empty to use your ID)"
                value={formData.ownerId}
                onChange={(e) => handleInputChange('ownerId', e.target.value)}
              />
              <p className="text-xs text-gray-500 mt-1">
                If provided, this hotel will be assigned to the specified user. Leave empty to assign to yourself.
              </p>
            </div>
          </div>
        </div>

        {/* Images Upload Section */}
        <div className="space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b border-gray-200">
            <Upload className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold text-gray-900">Hotel Images</h2>
          </div>

          <div>
            <Label htmlFor="images" className="mb-3 block">Upload Images (Max 10) *</Label>

            {/* Upload Area */}
            {formData.images.length < 10 && (
              <div className="flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-primary transition-colors cursor-pointer mb-6">
                <div className="space-y-1 text-center">
                  <Upload className="mx-auto h-12 w-12 text-gray-400" />
                  <div className="flex text-sm text-gray-600">
                    <label
                      htmlFor="images"
                      className="relative cursor-pointer rounded-md font-medium text-primary hover:text-primary/80"
                    >
                      <span>Upload files</span>
                      <input
                        id="images"
                        type="file"
                        multiple
                        accept="image/*"
                        className="sr-only"
                        onChange={handleImageUpload}
                        required={formData.images.length === 0}
                      />
                    </label>
                    <p className="pl-1">or drag and drop</p>
                  </div>
                  <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB each</p>
                  {formData.images.length > 0 && (
                    <p className="text-sm font-medium text-primary mt-2">
                      {formData.images.length} of 10 images selected
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Image Previews Grid */}
            {imagePreviews.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-700">
                    Selected Images ({imagePreviews.length}/10)
                  </p>
                  {formData.images.length === 10 && (
                    <p className="text-xs text-gray-500">Maximum limit reached</p>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {imagePreviews.map((preview, index) => (
                    <div
                      key={index}
                      className="relative group aspect-square rounded-lg overflow-hidden border-2 border-gray-200 hover:border-primary transition-colors"
                    >
                      <Image
                        src={preview}
                        alt={`Preview ${index + 1}`}
                        fill
                        className="object-cover"
                      />

                      {/* Remove Button */}
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute top-2 right-2 p-1.5 bg-red-500 hover:bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                        aria-label="Remove image"
                      >
                        <X className="w-4 h-4" />
                      </button>

                      {/* Image Number Badge */}
                      <div className="absolute bottom-2 left-2 px-2 py-1 bg-black/60 text-white text-xs rounded-md">
                        {index + 1}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Empty State */}
            {imagePreviews.length === 0 && (
              <div className="text-center py-4">
                <ImageIcon className="mx-auto h-8 w-8 text-gray-300 mb-2" />
                <p className="text-sm text-gray-500">No images selected yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex items-center justify-between pt-6 border-t border-gray-200">
          <p className="text-sm text-gray-600">
            Hotel will be automatically approved and published upon creation
          </p>
          <div className="flex gap-3">
            <Link href="/dashboard/admin/hotels">
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="px-8"
            >
              {isSubmitting ? 'Creating...' : 'Create Hotel'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
