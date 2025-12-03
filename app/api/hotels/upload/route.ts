// app/api/hotels/upload/route.ts
import { auth } from "@clerk/nextjs/server"
import { NextRequest, NextResponse } from "next/server"
import { v2 as cloudinary } from "cloudinary"
import Hotel from "@/databases/hotel.model"
import dbConnect from "@/lib/db"

// Validate configuration
if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    throw new Error('Missing Cloudinary environment variables')
}
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
})

export async function POST(request: NextRequest) {
    try {
        // 1. Authenticate user
        const { userId } = await auth()
        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // 2. Connect to database
        await dbConnect()

        // 3. Verify user has a hotel
        const hotel = await Hotel.findOne({ ownerId: userId })
        if (!hotel) {
            return NextResponse.json({ error: 'Hotel not found' }, { status: 404 })
        }

        // 4. Extract FormData
        const formData = await request.formData()
        const images = formData.getAll('images') as File[]

        // 5. Validate images
        if (images.length === 0) {
            return NextResponse.json({
                error: 'At least one image is required'
            }, { status: 400 })
        }

        // Check total images (existing + new) don't exceed 10
        const currentImageCount = hotel.images?.length || 0
        if (currentImageCount + images.length > 10) {
            return NextResponse.json({
                error: `Maximum 10 images allowed. You currently have ${currentImageCount} images and are trying to add ${images.length}.`
            }, { status: 400 })
        }

        // Validate image types and sizes
        const invalidImages = images.filter(image => {
            const isValidType = image.type.startsWith('image/')
            const isValidSize = image.size <= 10 * 1024 * 1024 // 10MB
            return !isValidType || !isValidSize
        })

        if (invalidImages.length > 0) {
            return NextResponse.json({
                error: 'All images must be valid image files under 10MB'
            }, { status: 400 })
        }

        // 6. Upload images to Cloudinary
        const imageUrls = await Promise.all(images.map(async (image, index) => {
            try {
                const arrayBuffer = await image.arrayBuffer()
                const buffer = Buffer.from(arrayBuffer)
                
                const uploadResult = await new Promise<{ secure_url: string }>((resolve, reject) => {
                    const uploadStream = cloudinary.uploader.upload_stream(
                        {
                            resource_type: "image",
                            folder: "Hotels"
                        },
                        (error, result) => {
                            if (error) {
                                console.error(`Cloudinary upload error for image ${index + 1}:`, error)
                                reject(new Error(`Failed to upload image ${index + 1}: ${error.message || 'Unknown error'}`))
                            } else if (!result?.secure_url) {
                                console.error(`Cloudinary upload succeeded but no URL returned for image ${index + 1}`)
                                reject(new Error(`Upload succeeded but no URL returned for image ${index + 1}`))
                            } else {
                                resolve({ secure_url: result.secure_url })
                            }
                        }
                    )
                    
                    uploadStream.on('error', (streamError) => {
                        console.error(`Upload stream error for image ${index + 1}:`, streamError)
                        reject(new Error(`Upload stream error for image ${index + 1}: ${streamError.message || 'Unknown error'}`))
                    })
                    
                    uploadStream.end(buffer)
                })
                
                return uploadResult.secure_url
            } catch (uploadError: any) {
                console.error(`Error processing image ${index + 1}:`, uploadError)
                throw new Error(`Failed to process image ${index + 1}: ${uploadError.message || 'Unknown error'}`)
            }
        }))

        // 7. Return success response
        return NextResponse.json({
            success: true,
            images: imageUrls
        }, { status: 200 })

    } catch (error: any) {
        console.error('Hotel image upload error:', error)
        console.error('Error details:', {
            message: error?.message,
            stack: error?.stack,
            name: error?.name
        })
        return NextResponse.json({
            error: error?.message || 'Failed to upload images. Please try again.',
            details: process.env.NODE_ENV === 'development' ? error?.message : undefined
        }, { status: 500 })
    }
}

