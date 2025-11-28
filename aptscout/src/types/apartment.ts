export type ListingStatus = "active" | "unavailable" | "pending" | "leased" | "removed" | "unknown";

export type FollowUpStatus = "interested" | "contacted" | "in_communication" | "tour_booked" | "toured" | "uninterested";

export type ActivityType = "viewed" | "saved" | "applied" | "messaged" | "called" | "toured" | "custom";

export type ActivityLog = {
  id: string;
  apartmentId: string;
  type: ActivityType;
  date: string;
  notes?: string;
};

export type Apartment = {
  // Core fields
  id: string;
  listingId?: string | null;
  source: string;
  link: string;
  address: string;
  neighborhood: string;
  buildingName?: string | null;
  unitNumber?: string | null;
  
  // Pricing fields (individual components)
  price: number;
  previousPrice?: number | null;
  parkingType?: "street" | "garage" | "unknown" | null;
  parkingCost?: number | null;
  amenityFee?: number | null;
  petRent?: number | null;
  utilityEstimate?: number | null;
  deposit?: number | null;
  leaseTerm?: number | null;
  depositMonthlyEquivalent?: number | null;
  otherFees?: number | null;
  gymCost?: number | null;
  totalMonthlyCost?: number | null;
  
  // Unit details
  beds?: number | null;
  baths?: number | null;
  sqft?: number | null;
  floorLevel?: string | null;
  
  // Location fields
  latitude?: number | null;
  longitude?: number | null;
  walkScore?: number | null;
  transitScore?: number | null;
  bikeScore?: number | null;
  nearestBart?: string | null;
  bartDistanceMeters?: number | null;
  nearestMuni?: string | null;
  muniDistanceMeters?: number | null;
  
  // Date fields
  availableDate: string;
  postedDate?: string | null;
  tourDate?: string | null;
  lastChecked?: string | null;
  
  // Amenity fields (boolean)
  hasGym?: boolean | null;
  hasPool?: boolean | null;
  hasRooftop?: boolean | null;
  hasElevator?: boolean | null;
  hasAc?: boolean | null;
  hasHeat?: boolean | null;
  inUnitLaundry?: boolean | null; // 3-state: true/false/null
  isPetFriendly?: boolean | null; // 3-state: true/false/null
  dogBreedRestrictions?: string | null;
  
  // Media and text
  imageUrls: string[];
  thumbnail?: string | null;
  description?: string | null;
  amenities?: string[];
  keywords?: string[];
  
  // Status fields (system-controlled)
  status: ListingStatus;
  unavailable: boolean;
  isActive?: boolean | null;
  isRemoved?: boolean | null;
  
  // User-managed fields
  followUpStatus?: FollowUpStatus | null;
  notes?: string | null;
  rating?: number | null;
  
  // Future fields
  autoRating?: number | null;
  
  // Timestamps
  createdAt: string;
  updatedAt: string;
  
  // Optional relations
  activities?: ActivityLog[];
};
