-- Add images column to apartments table if it doesn't exist
-- This column stores an array of image URLs for each listing

ALTER TABLE apartments 
ADD COLUMN IF NOT EXISTS images TEXT[] DEFAULT '{}';

-- Add comment to document the column
COMMENT ON COLUMN apartments.images IS 'Array of image URLs for the apartment listing';

