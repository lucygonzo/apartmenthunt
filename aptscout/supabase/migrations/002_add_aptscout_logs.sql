-- Create aptscout_logs table for ingestion agent logging
CREATE TABLE IF NOT EXISTS aptscout_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  source TEXT NOT NULL,
  building_name TEXT,
  units_found INTEGER DEFAULT 0,
  units_inserted INTEGER DEFAULT 0,
  units_updated INTEGER DEFAULT 0,
  errors JSONB DEFAULT '[]',
  raw_payload JSONB
);

-- Create index for querying logs by source and timestamp
CREATE INDEX IF NOT EXISTS idx_aptscout_logs_source ON aptscout_logs(source);
CREATE INDEX IF NOT EXISTS idx_aptscout_logs_timestamp ON aptscout_logs(timestamp DESC);

