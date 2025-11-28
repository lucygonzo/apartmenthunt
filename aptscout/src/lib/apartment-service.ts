import { mockApartments } from "@/lib/apartments";
import { createSupabaseBrowserClient } from "@/lib/supabase-client";
import type { Apartment, ListingStatus, FollowUpStatus } from "@/types/apartment";

// Database row type (snake_case) - matches canonical schema
type DbApartmentRow = {
  id: string;
  listing_id?: string | null;
  source: string;
  link: string;
  address: string;
  neighborhood: string;
  building_name?: string | null;
  unit_number?: string | null;
  // Pricing fields
  price: number;
  previous_price?: number | null;
  parking_type?: "street" | "garage" | "unknown" | null;
  parking_cost?: number | null;
  amenity_fee?: number | null;
  pet_rent?: number | null;
  utility_estimate?: number | null;
  deposit?: number | null;
  lease_term?: number | null;
  deposit_monthly_equivalent?: number | null;
  other_fees?: number | null;
  gym_cost?: number | null;
  total_monthly_cost?: number | null;
  // Unit details
  beds?: number | null;
  baths?: number | null;
  sqft?: number | null;
  floor_level?: string | null;
  // Location fields
  latitude?: number | null;
  longitude?: number | null;
  walk_score?: number | null;
  transit_score?: number | null;
  bike_score?: number | null;
  nearest_bart?: string | null;
  bart_distance_meters?: number | null;
  nearest_muni?: string | null;
  muni_distance_meters?: number | null;
  // Date fields
  available_date: string;
  posted_date?: string | null;
  tour_date?: string | null;
  last_checked?: string | null;
  // Amenity fields
  has_gym?: boolean | null;
  has_pool?: boolean | null;
  has_rooftop?: boolean | null;
  has_elevator?: boolean | null;
  has_ac?: boolean | null;
  has_heat?: boolean | null;
  in_unit_laundry?: boolean | null;
  is_pet_friendly?: boolean | null;
  dog_breed_restrictions?: string | null;
  // Media and text
  image_urls: string[];
  thumbnail?: string | null;
  description?: string | null;
  amenities?: string[];
  keywords?: string[];
  // Status fields (system-controlled)
  status: string;
  unavailable: boolean;
  is_active?: boolean | null;
  is_removed?: boolean | null;
  // User-managed fields
  follow_up_status?: string | null;
  notes?: string | null;
  rating?: number | null;
  // Future fields
  auto_rating?: number | null;
  // Timestamps
  created_at: string;
  updated_at: string;
};

// Map database snake_case to TypeScript camelCase
function mapDbToApartment(dbRow: DbApartmentRow): Apartment {
  return {
    id: dbRow.id,
    listingId: dbRow.listing_id,
    source: dbRow.source,
    link: dbRow.link,
    address: dbRow.address,
    neighborhood: dbRow.neighborhood,
    buildingName: dbRow.building_name,
    unitNumber: dbRow.unit_number,
    // Pricing fields
    price: Number(dbRow.price),
    previousPrice: dbRow.previous_price ? Number(dbRow.previous_price) : undefined,
    parkingType: dbRow.parking_type as "street" | "garage" | "unknown" | null | undefined,
    parkingCost: dbRow.parking_cost ? Number(dbRow.parking_cost) : undefined,
    amenityFee: dbRow.amenity_fee ? Number(dbRow.amenity_fee) : undefined,
    petRent: dbRow.pet_rent ? Number(dbRow.pet_rent) : undefined,
    utilityEstimate: dbRow.utility_estimate ? Number(dbRow.utility_estimate) : undefined,
    deposit: dbRow.deposit ? Number(dbRow.deposit) : undefined,
    leaseTerm: dbRow.lease_term ?? undefined,
    depositMonthlyEquivalent: dbRow.deposit_monthly_equivalent ? Number(dbRow.deposit_monthly_equivalent) : undefined,
    otherFees: dbRow.other_fees ? Number(dbRow.other_fees) : undefined,
    gymCost: dbRow.gym_cost ? Number(dbRow.gym_cost) : undefined,
    totalMonthlyCost: dbRow.total_monthly_cost ? Number(dbRow.total_monthly_cost) : undefined,
    // Unit details
    beds: dbRow.beds ?? undefined,
    baths: dbRow.baths ? Number(dbRow.baths) : undefined,
    sqft: dbRow.sqft ?? undefined,
    floorLevel: dbRow.floor_level,
    // Location fields
    latitude: dbRow.latitude ? Number(dbRow.latitude) : undefined,
    longitude: dbRow.longitude ? Number(dbRow.longitude) : undefined,
    walkScore: dbRow.walk_score ?? undefined,
    transitScore: dbRow.transit_score ?? undefined,
    bikeScore: dbRow.bike_score ?? undefined,
    nearestBart: dbRow.nearest_bart,
    bartDistanceMeters: dbRow.bart_distance_meters ? Number(dbRow.bart_distance_meters) : undefined,
    nearestMuni: dbRow.nearest_muni,
    muniDistanceMeters: dbRow.muni_distance_meters ? Number(dbRow.muni_distance_meters) : undefined,
    // Date fields
    availableDate: dbRow.available_date,
    postedDate: dbRow.posted_date,
    tourDate: dbRow.tour_date,
    lastChecked: dbRow.last_checked,
    // Amenity fields
    hasGym: dbRow.has_gym ?? undefined,
    hasPool: dbRow.has_pool ?? undefined,
    hasRooftop: dbRow.has_rooftop ?? undefined,
    hasElevator: dbRow.has_elevator ?? undefined,
    hasAc: dbRow.has_ac ?? undefined,
    hasHeat: dbRow.has_heat ?? undefined,
    inUnitLaundry: dbRow.in_unit_laundry,
    isPetFriendly: dbRow.is_pet_friendly,
    dogBreedRestrictions: dbRow.dog_breed_restrictions,
    // Media and text
    imageUrls: dbRow.image_urls || [],
    thumbnail: dbRow.thumbnail,
    description: dbRow.description,
    amenities: dbRow.amenities || [],
    keywords: dbRow.keywords || [],
    // Status fields (system-controlled)
    status: dbRow.status as ListingStatus,
    unavailable: dbRow.unavailable || false,
    isActive: dbRow.is_active ?? undefined,
    isRemoved: dbRow.is_removed ?? undefined,
    // User-managed fields
    followUpStatus: dbRow.follow_up_status as FollowUpStatus | null | undefined,
    notes: dbRow.notes,
    rating: dbRow.rating,
    // Future fields
    autoRating: dbRow.auto_rating ? Number(dbRow.auto_rating) : undefined,
    // Timestamps
    createdAt: dbRow.created_at,
    updatedAt: dbRow.updated_at,
  };
}

// Map TypeScript camelCase to database snake_case
function mapApartmentToDb(apartment: Partial<Apartment>): Partial<DbApartmentRow> {
  const dbRow: Partial<DbApartmentRow> = {};
  
  // Core fields
  if (apartment.id !== undefined) dbRow.id = apartment.id;
  if (apartment.listingId !== undefined) dbRow.listing_id = apartment.listingId;
  if (apartment.source !== undefined) dbRow.source = apartment.source;
  if (apartment.link !== undefined) dbRow.link = apartment.link;
  if (apartment.address !== undefined) dbRow.address = apartment.address;
  if (apartment.neighborhood !== undefined) dbRow.neighborhood = apartment.neighborhood;
  if (apartment.buildingName !== undefined) dbRow.building_name = apartment.buildingName;
  if (apartment.unitNumber !== undefined) dbRow.unit_number = apartment.unitNumber;
  
  // Pricing fields
  if (apartment.price !== undefined) dbRow.price = apartment.price;
  if (apartment.previousPrice !== undefined) dbRow.previous_price = apartment.previousPrice;
  if (apartment.parkingType !== undefined) dbRow.parking_type = apartment.parkingType;
  if (apartment.parkingCost !== undefined) dbRow.parking_cost = apartment.parkingCost;
  if (apartment.amenityFee !== undefined) dbRow.amenity_fee = apartment.amenityFee;
  if (apartment.petRent !== undefined) dbRow.pet_rent = apartment.petRent;
  if (apartment.utilityEstimate !== undefined) dbRow.utility_estimate = apartment.utilityEstimate;
  if (apartment.deposit !== undefined) dbRow.deposit = apartment.deposit;
  if (apartment.leaseTerm !== undefined) dbRow.lease_term = apartment.leaseTerm;
  if (apartment.otherFees !== undefined) dbRow.other_fees = apartment.otherFees;
  if (apartment.gymCost !== undefined) dbRow.gym_cost = apartment.gymCost;
  if (apartment.totalMonthlyCost !== undefined) dbRow.total_monthly_cost = apartment.totalMonthlyCost;
  
  // Unit details
  if (apartment.beds !== undefined) dbRow.beds = apartment.beds;
  if (apartment.baths !== undefined) dbRow.baths = apartment.baths;
  if (apartment.sqft !== undefined) dbRow.sqft = apartment.sqft;
  if (apartment.floorLevel !== undefined) dbRow.floor_level = apartment.floorLevel;
  
  // Location fields
  if (apartment.latitude !== undefined) dbRow.latitude = apartment.latitude;
  if (apartment.longitude !== undefined) dbRow.longitude = apartment.longitude;
  if (apartment.walkScore !== undefined) dbRow.walk_score = apartment.walkScore;
  if (apartment.transitScore !== undefined) dbRow.transit_score = apartment.transitScore;
  if (apartment.bikeScore !== undefined) dbRow.bike_score = apartment.bikeScore;
  if (apartment.nearestBart !== undefined) dbRow.nearest_bart = apartment.nearestBart;
  if (apartment.bartDistanceMeters !== undefined) dbRow.bart_distance_meters = apartment.bartDistanceMeters;
  if (apartment.nearestMuni !== undefined) dbRow.nearest_muni = apartment.nearestMuni;
  if (apartment.muniDistanceMeters !== undefined) dbRow.muni_distance_meters = apartment.muniDistanceMeters;
  
  // Date fields
  if (apartment.availableDate !== undefined) dbRow.available_date = apartment.availableDate;
  if (apartment.postedDate !== undefined) dbRow.posted_date = apartment.postedDate;
  if (apartment.tourDate !== undefined) dbRow.tour_date = apartment.tourDate;
  
  // Amenity fields
  if (apartment.hasGym !== undefined) dbRow.has_gym = apartment.hasGym;
  if (apartment.hasPool !== undefined) dbRow.has_pool = apartment.hasPool;
  if (apartment.hasRooftop !== undefined) dbRow.has_rooftop = apartment.hasRooftop;
  if (apartment.hasElevator !== undefined) dbRow.has_elevator = apartment.hasElevator;
  if (apartment.hasAc !== undefined) dbRow.has_ac = apartment.hasAc;
  if (apartment.hasHeat !== undefined) dbRow.has_heat = apartment.hasHeat;
  if (apartment.inUnitLaundry !== undefined) dbRow.in_unit_laundry = apartment.inUnitLaundry;
  if (apartment.isPetFriendly !== undefined) dbRow.is_pet_friendly = apartment.isPetFriendly;
  if (apartment.dogBreedRestrictions !== undefined) dbRow.dog_breed_restrictions = apartment.dogBreedRestrictions;
  
  // Media and text
  if (apartment.imageUrls !== undefined) dbRow.image_urls = apartment.imageUrls;
  if (apartment.thumbnail !== undefined) dbRow.thumbnail = apartment.thumbnail;
  if (apartment.description !== undefined) dbRow.description = apartment.description;
  if (apartment.amenities !== undefined) dbRow.amenities = apartment.amenities;
  if (apartment.keywords !== undefined) dbRow.keywords = apartment.keywords;
  
  // Status fields (system-controlled)
  if (apartment.status !== undefined) dbRow.status = apartment.status;
  if (apartment.unavailable !== undefined) dbRow.unavailable = apartment.unavailable;
  if (apartment.isActive !== undefined) dbRow.is_active = apartment.isActive;
  if (apartment.isRemoved !== undefined) dbRow.is_removed = apartment.isRemoved;
  
  // User-managed fields (preserve follow_up_status, never overwrite)
  if (apartment.followUpStatus !== undefined) dbRow.follow_up_status = apartment.followUpStatus;
  if (apartment.notes !== undefined) dbRow.notes = apartment.notes;
  if (apartment.rating !== undefined) dbRow.rating = apartment.rating;
  
  // Future fields
  if (apartment.autoRating !== undefined) dbRow.auto_rating = apartment.autoRating;
  
  return dbRow as Partial<DbApartmentRow>;
}

export async function fetchApartments(): Promise<Apartment[]> {
  const supabase = createSupabaseBrowserClient();

  if (!supabase) {
    return mockApartments;
  }

  const { data, error } = await supabase
    .from("apartments")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(100);

  if (error || !data) {
    console.warn("Supabase fetch failed, reverting to mock data.", error);
    return mockApartments;
  }

  return data.map(mapDbToApartment);
}

export async function updateApartment(
  id: string,
  updates: Partial<Apartment>,
): Promise<Apartment | null> {
  const supabase = createSupabaseBrowserClient();

  if (!supabase) {
    console.warn("Supabase not available, update skipped.");
    return null;
  }

  const dbUpdates = mapApartmentToDb(updates);

  const { data, error } = await supabase
    .from("apartments")
    .update(dbUpdates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Failed to update apartment:", error);
    return null;
  }

  return data ? mapDbToApartment(data) : null;
}

export async function createApartment(
  apartment: Omit<Apartment, "createdAt" | "updatedAt">,
): Promise<Apartment | null> {
  const supabase = createSupabaseBrowserClient();

  if (!supabase) {
    console.warn("Supabase not available, create skipped.");
    return null;
  }

  const dbRow = mapApartmentToDb(apartment);

  const { data, error } = await supabase
    .from("apartments")
    .insert(dbRow)
    .select()
    .single();

  if (error) {
    console.error("Failed to create apartment:", error);
    return null;
  }

  return data ? mapDbToApartment(data) : null;
}
