import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import User from "@/databases/user.model";
import dbConnect from "@/lib/db";
import Hotel from "@/databases/hotel.model";
import { v2 as cloudinary } from "cloudinary";

// Validate configuration
if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    throw new Error('Missing Cloudinary environment variables');
}
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function POST(request: NextRequest) {
    try {
        // 1. Authenticate user
        const { userId } = await auth();
        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const clerkUser = await currentUser();
        if (!clerkUser) {
            return NextResponse.json({ error: 'Clerk user not found' }, { status: 404 });
        }

        // 2. Check admin role
        const userRole = (clerkUser.unsafeMetadata as { role?: string })?.role;
        if (userRole !== 'admin') {
            return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
        }

        // 3. Connect to database
        await dbConnect();

        // 4. Verify user exists in database
        const user = await User.findOne({ clerkId: userId });
        if (!user) {
            return NextResponse.json({ error: 'User not found in database' }, { status: 404 });
        }

        // 5. Extract FormData
        const formData = await request.formData();

        const hotelName = formData.get('hotelName') as string;
        const description = formData.get('description') as string;
        const city = formData.get('city') as string;
        const country = formData.get('country') as string;
        const address = formData.get('address') as string;
        const ownerName = formData.get('ownerName') as string;
        const contactEmail = formData.get('contactEmail') as string;
        const phone = formData.get('phone') as string;
        const ownerId = formData.get('ownerId') as string; // Optional: if creating for a specific user
        const images = formData.getAll('images') as File[];

        // 6. Validate required fields
        if (!hotelName || !description || !city || !country || !address ||
            !ownerName || !contactEmail || !phone) {
            return NextResponse.json({
                error: 'Missing required fields'
            }, { status: 400 });
        }

        // 7. Validate images
        if (images.length === 0) {
            return NextResponse.json({
                error: 'At least one image is required'
            }, { status: 400 });
        }

        if (images.length > 10) {
            return NextResponse.json({
                error: 'Maximum 10 images allowed'
            }, { status: 400 });
        }

        // Validate image types and sizes
        const invalidImages = images.filter(image => {
            const isValidType = image.type.startsWith('image/');
            const isValidSize = image.size <= 10 * 1024 * 1024; // 10MB
            return !isValidType || !isValidSize;
        });

        if (invalidImages.length > 0) {
            return NextResponse.json({
                error: 'All images must be valid image files under 10MB'
            }, { status: 400 });
        }

        // 8. Upload images to Cloudinary
        const imageUrls = await Promise.all(images.map(async (image) => {
            const arrayBuffer = await image.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            const uploadResult = await new Promise<{ secure_url: string }>((resolve, reject) => {
                cloudinary.uploader.upload_stream({
                    resource_type: "image",
                    folder: "Hotels"
                }, (error, result) => {
                    if (error) {
                        reject(error);
                    } else {
                        resolve({ secure_url: result?.secure_url || '' });
                    }
                }).end(buffer);
            });
            return uploadResult.secure_url;
        }));

        // 9. Check if ownerId is provided and valid
        let finalOwnerId = userId; // Default to admin's ID
        if (ownerId) {
            const ownerUser = await User.findOne({ clerkId: ownerId });
            if (!ownerUser) {
                return NextResponse.json({
                    error: 'Owner user not found'
                }, { status: 404 });
            }
            finalOwnerId = ownerId;
        }

        // 10. Check if hotel with same name already exists for this owner
        const existingHotel = await Hotel.findOne({
            ownerId: finalOwnerId
        });

        if (existingHotel) {
            return NextResponse.json({
                error: 'This owner already has a hotel registered. Each owner can only have one hotel.'
            }, { status: 409 });
        }

        // 11. Generate unique slug
        function generateSlug(name: string, suffix?: number): string {
            const baseSlug = name
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '');
            return suffix ? `${baseSlug}-${suffix}` : baseSlug;
        }

        let slug = generateSlug(hotelName);
        let suffix = 1;
        while (await Hotel.findOne({ slug })) {
            slug = generateSlug(hotelName, suffix++);
        }

        if (suffix > 100) {
            return NextResponse.json({
                error: 'Unable to generate unique slug. Please use a different hotel name.'
            }, { status: 400 });
        }

        // 12. Create hotel with admin privileges (auto-approved and published)
        const hotel = await Hotel.create({
            slug: slug,
            name: hotelName,
            description: description,
            city: city,
            country: country,
            fullAddress: address,
            ownerName: ownerName,
            contactEmail: contactEmail,
            contactPhone: phone,
            images: imageUrls,
            ownerId: finalOwnerId,
            location: `${city}, ${country}`,
            status: 'approved', // Auto-approved by admin
            verified: true,
            publishStatus: 'published', // Auto-published by admin
            isPublished: true,
        });

        // 13. Return success response
        return NextResponse.json({
            success: true,
            message: 'Hotel created successfully and published!',
            hotel: {
                id: hotel._id,
                name: hotel.name,
                slug: hotel.slug,
                status: hotel.status,
                isPublished: hotel.isPublished,
            }
        }, { status: 201 });

    } catch (error) {
        console.error('Hotel creation error:', error);
        return NextResponse.json({
            error: 'Failed to create hotel. Please try again.'
        }, { status: 500 });
    }
}
