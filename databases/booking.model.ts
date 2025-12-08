import mongoose, { Schema, Model, Document } from 'mongoose';

export interface IBooking extends Document {
    // Booking Reference
    referenceNumber: string              // Unique booking reference (e.g., "BK-2024-001234")
    
    // User Information
    userId: mongoose.Types.ObjectId     // Reference to User
    guestName: string                    // Guest full name
    guestEmail: string                   // Guest email
    guestPhone: string                   // Guest phone number
    specialRequests?: string             // Special requests/notes
    
    // Hotel & Room Information
    hotelId: mongoose.Types.ObjectId     // Reference to Hotel
    hotelName: string                    // Hotel name (denormalized for easy access)
    rooms: Array<{                      // Multiple rooms can be booked
        roomId: mongoose.Types.ObjectId  // Reference to Room
        roomName: string                 // Room name (denormalized)
        quantity: number                // Number of rooms of this type
        pricePerNight: number           // Price per night for this room
    }>
    
    // Booking Dates
    checkIn: Date                        // Check-in date
    checkOut: Date                       // Check-out date
    nights: number                       // Total number of nights
    
    // Guest Count
    numberOfGuests: number               // Total number of guests
    
    // Pricing
    roomPricePerNight: number            // Average room price per night
    totalNights: number                  // Total nights
    subtotal: number                     // Subtotal (roomPricePerNight * totalNights * room quantities)
    taxes: number                        // Taxes amount
    fees: number                         // Service fees
    totalAmount: number                   // Total amount (subtotal + taxes + fees)
    currency: string                     // Currency (default: "LKR")
    
    // Booking Status
    status: 'pending' | 'confirmed' | 'rejected' | 'cancelled_by_user' | 'completed'
    rejectionReason?: string             // Reason if rejected
    cancelledAt?: Date                   // When cancelled
    cancelledBy?: string                 // Who cancelled (user/manager)
    
    // Confirmation
    confirmedAt?: Date                   // When confirmed by manager
    confirmedBy?: mongoose.Types.ObjectId // Manager who confirmed
    
    // Metadata
    createdAt: Date
    updatedAt: Date
}

const bookingSchema = new Schema<IBooking>({
    referenceNumber: { 
        type: String, 
        required: true, 
        unique: true,
        index: true 
    },
    userId: { 
        type: Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    guestName: { 
        type: String, 
        required: true 
    },
    guestEmail: { 
        type: String, 
        required: true 
    },
    guestPhone: { 
        type: String, 
        required: true 
    },
    specialRequests: { 
        type: String 
    },
    hotelId: { 
        type: Schema.Types.ObjectId, 
        ref: 'Hotel', 
        required: true 
    },
    hotelName: { 
        type: String, 
        required: true 
    },
    rooms: [{
        roomId: { 
            type: Schema.Types.ObjectId, 
            ref: 'Room', 
            required: true 
        },
        roomName: { 
            type: String, 
            required: true 
        },
        quantity: { 
            type: Number, 
            required: true,
            min: 1
        },
        pricePerNight: { 
            type: Number, 
            required: true 
        }
    }],
    checkIn: { 
        type: Date, 
        required: true 
    },
    checkOut: { 
        type: Date, 
        required: true 
    },
    nights: { 
        type: Number, 
        required: true,
        min: 1
    },
    numberOfGuests: { 
        type: Number, 
        required: true,
        min: 1
    },
    roomPricePerNight: { 
        type: Number, 
        required: true 
    },
    totalNights: { 
        type: Number, 
        required: true 
    },
    subtotal: { 
        type: Number, 
        required: true 
    },
    taxes: { 
        type: Number, 
        default: 0 
    },
    fees: { 
        type: Number, 
        default: 0 
    },
    totalAmount: { 
        type: Number, 
        required: true 
    },
    currency: { 
        type: String, 
        default: 'LKR' 
    },
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'rejected', 'cancelled_by_user', 'completed'],
        default: 'pending',
        index: true
    },
    rejectionReason: { 
        type: String 
    },
    cancelledAt: { 
        type: Date 
    },
    cancelledBy: { 
        type: String 
    },
    confirmedAt: { 
        type: Date 
    },
    confirmedBy: { 
        type: Schema.Types.ObjectId, 
        ref: 'User' 
    }
}, { timestamps: true });

// Indexes for better query performance
bookingSchema.index({ userId: 1, createdAt: -1 });
bookingSchema.index({ hotelId: 1, status: 1 });
bookingSchema.index({ status: 1, createdAt: -1 });
bookingSchema.index({ checkIn: 1, checkOut: 1 });

const Booking: Model<IBooking> = mongoose.models.Booking || mongoose.model<IBooking>('Booking', bookingSchema);

export default Booking;
