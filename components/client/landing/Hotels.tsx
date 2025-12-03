'use client'

import { useState, useEffect } from "react"
import HotelCard from "../HotelCard"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { ArrowRight, Hotel, Sparkles, DollarSign, TrendingUp } from "lucide-react"
import { getPublishedHotels } from "@/lib/actions/hotel.actions"

const Hotels = () => {
    const [activeCategory, setActiveCategory] = useState("all")
    const [hotels, setHotels] = useState<any[]>([])
    const [isLoading, setIsLoading] = useState(true)

    const categories = [
        { id: "all", label: "All Hotels", icon: <Hotel className="w-4 h-4" /> },
        { id: "popular", label: "Most Popular", icon: <TrendingUp className="w-4 h-4" /> },
        { id: "luxury", label: "Luxury", icon: <Sparkles className="w-4 h-4" /> },
        { id: "budget", label: "Budget Friendly", icon: <DollarSign className="w-4 h-4" /> },
    ]

    // Fetch published hotels on component mount
    useEffect(() => {
        const fetchHotels = async () => {
            try {
                setIsLoading(true)
                const publishedHotels = await getPublishedHotels()
                
                // Map database hotel data to HotelCard format
                const mappedHotels = publishedHotels.map((hotel: any) => ({
                    id: hotel.slug || hotel._id,
                    name: hotel.name,
                    location: hotel.location || `${hotel.city}, ${hotel.country}`,
                    image: hotel.images && hotel.images.length > 0 ? hotel.images[0] : "/images/hotel1.png",
                    price: hotel.price || 0,
                    rating: hotel.rating || 0,
                    reviews: hotel.reviewsCount || 0,
                    amenities: hotel.amenities || [],
                    description: hotel.description || "",
                    category: hotel.category?.toLowerCase() || "all"
                }))
                
                setHotels(mappedHotels)
            } catch (error) {
                console.error('Error fetching hotels:', error)
                setHotels([])
            } finally {
                setIsLoading(false)
            }
        }

        fetchHotels()
    }, [])

    // Filter hotels based on active category
    const filteredHotels = activeCategory === "all" 
        ? hotels 
        : hotels.filter(hotel => hotel.category === activeCategory)

    return (
        <section className="py-16 sm:py-20 lg:py-24 bg-gradient-to-b from-white to-gray-50">
            <div className="px-4 mx-auto max-w-7xl sm:px-6 lg:px-8">
                {/* Header Section */}
                <div className="text-center max-w-3xl mx-auto mb-12">
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-full text-sm font-medium mb-4">
                        <Hotel className="w-4 h-4" />
                        Featured Properties
                    </div>
                    
                    <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 mb-4">
                        Discover Amazing Hotels in 
                        <span className="text-primary"> Sri Lanka</span>
                    </h2>
                    
                    <p className="text-lg text-gray-600">
                        From luxury resorts to budget-friendly stays, find the perfect 
                        accommodation for your next adventure
                    </p>
                </div>

                {/* Category Tabs */}
                <div className="flex flex-wrap justify-center gap-3 mb-12">
                    {categories.map((category) => (
                        <button
                            key={category.id}
                            onClick={() => setActiveCategory(category.id)}
                            className={`
                                inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-medium 
                                transition-all duration-300 
                                ${activeCategory === category.id 
                                    ? 'bg-primary text-white shadow-lg shadow-primary/25 scale-105' 
                                    : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200 hover:border-primary/30'
                                }
                            `}
                        >
                            {category.icon}
                            {category.label}
                        </button>
                    ))}
                </div>

                {/* Loading State */}
                {isLoading && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 mb-12">
                        {[...Array(6)].map((_, i) => (
                            <div key={i} className="animate-pulse">
                                <div className="bg-gray-200 rounded-xl h-56 mb-4"></div>
                                <div className="bg-gray-200 rounded h-4 w-3/4 mb-2"></div>
                                <div className="bg-gray-200 rounded h-4 w-1/2"></div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Hotels Grid */}
                {!isLoading && filteredHotels.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 mb-12">
                        {filteredHotels.map((hotel) => (
                            <HotelCard 
                                key={hotel.id}
                                {...hotel}
                            />
                        ))}
                    </div>
                )}

                {/* Empty State */}
                {!isLoading && filteredHotels.length === 0 && (
                    <div className="text-center py-12">
                        <Hotel className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">
                            No hotels found
                        </h3>
                        <p className="text-gray-600">
                            {activeCategory === "all" 
                                ? "No published hotels available at the moment."
                                : "Try selecting a different category"}
                        </p>
                    </div>
                )}

                {/* View All Button */}
                {!isLoading && (
                    <div className="text-center mt-12">
                        <Button 
                            size="lg" 
                            variant="outline"
                            className="group"
                            asChild
                        >
                            <Link href="/hotels">
                                View All Hotels
                                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                            </Link>
                        </Button>
                        <p className="text-sm text-gray-500 mt-4">
                            Showing {filteredHotels.length} of {hotels.length} hotels
                        </p>
                    </div>
                )}
            </div>
        </section>
    )
}

export default Hotels