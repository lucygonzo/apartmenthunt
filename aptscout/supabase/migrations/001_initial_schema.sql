-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create apartments table
CREATE TABLE IF NOT EXISTS apartments (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  link TEXT NOT NULL,
  address TEXT NOT NULL,
  neighborhood TEXT NOT NULL,
  price NUMERIC NOT NULL,
  previous_price NUMERIC,
  unit_type TEXT NOT NULL,
  move_in_date DATE NOT NULL,
  images TEXT[] DEFAULT '{}',
  status TEXT NOT NULL CHECK (status IN ('new', 'interested', 'rejected', 'unavailable')),
  score INTEGER CHECK (score >= 0 AND score <= 10),
  notes TEXT,
  unavailable BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create activities table (optional, for future use)
CREATE TABLE IF NOT EXISTS activities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  apartment_id TEXT NOT NULL REFERENCES apartments(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('messaged', 'called', 'toured', 'custom')),
  date TIMESTAMPTZ DEFAULT NOW(),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_apartments_status ON apartments(status);
CREATE INDEX IF NOT EXISTS idx_apartments_unavailable ON apartments(unavailable);
CREATE INDEX IF NOT EXISTS idx_apartments_updated_at ON apartments(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_activities_apartment_id ON activities(apartment_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update updated_at
CREATE TRIGGER update_apartments_updated_at
  BEFORE UPDATE ON apartments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security (RLS)
ALTER TABLE apartments ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;

-- Create policies (adjust based on your auth setup)
-- For now, allow all operations (you can restrict later with user auth)
CREATE POLICY "Allow all operations on apartments" ON apartments
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on activities" ON activities
  FOR ALL USING (true) WITH CHECK (true);

