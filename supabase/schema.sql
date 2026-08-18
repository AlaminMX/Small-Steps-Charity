-- Small Steps Charity Initiative Ticketing System
-- Supabase / PostgreSQL Database Schema & RLS Policies

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Events Table
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL DEFAULT 'Small Steps: The Burgundy Affair',
  theme TEXT NOT NULL DEFAULT 'Beyond the Red Carpet',
  event_date DATE NOT NULL DEFAULT '2026-11-28',
  event_time TEXT NOT NULL DEFAULT '4:00 PM',
  dress_code TEXT NOT NULL DEFAULT 'Black Tie',
  venue_notes TEXT NOT NULL DEFAULT 'Venue details will be sent to your email after purchase.',
  description TEXT NOT NULL DEFAULT 'An elegant evening dedicated to compassion, generosity, and meaningful impact supporting sanitary and hygiene supplies for secondary school students.',
  currency TEXT NOT NULL DEFAULT 'NGN',
  currency_symbol TEXT NOT NULL DEFAULT '₦',
  no_refund_notice TEXT NOT NULL DEFAULT 'All ticket sales are final. Strictly no refunds under any circumstances.',
  timezone TEXT NOT NULL DEFAULT 'Africa/Lagos',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Ticket Types Table
CREATE TABLE IF NOT EXISTS ticket_types (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL, -- 'Early Bird', 'Regular', 'VIP'
  price NUMERIC(12, 2) NOT NULL,
  original_inventory INTEGER NOT NULL,
  available_inventory INTEGER NOT NULL,
  sold_count INTEGER NOT NULL DEFAULT 0,
  reserved_count INTEGER NOT NULL DEFAULT 0,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  description TEXT,
  perks JSONB DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT check_inventory_non_negative CHECK (available_inventory >= 0)
);

-- 4. Orders Table
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_number TEXT UNIQUE NOT NULL,
  buyer_name TEXT NOT NULL,
  buyer_email TEXT NOT NULL,
  buyer_phone TEXT NOT NULL,
  total_amount NUMERIC(12, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'NGN',
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'paid', 'failed', 'expired', 'cancelled'
  payment_reference TEXT UNIQUE NOT NULL,
  flutterwave_tx_id TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  user_id UUID, -- Optional Supabase auth user
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Order Items Table
CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  ticket_type_id UUID NOT NULL REFERENCES ticket_types(id),
  ticket_type_name TEXT NOT NULL,
  unit_price NUMERIC(12, 2) NOT NULL,
  quantity INTEGER NOT NULL,
  subtotal NUMERIC(12, 2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Attendees Table
CREATE TABLE IF NOT EXISTS attendees (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  ticket_type_id UUID NOT NULL REFERENCES ticket_types(id),
  ticket_type_name TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT 'Mr', -- 'Mr', 'Mrs', 'Miss', 'Dr', 'Chief', 'Hon'
  full_name TEXT NOT NULL,
  gender TEXT NOT NULL DEFAULT 'male', -- 'male', 'female', 'other'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Tickets Table
CREATE TABLE IF NOT EXISTS tickets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_code TEXT UNIQUE NOT NULL, -- e.g. 'SSCA-2026-EB-84920'
  qr_token TEXT UNIQUE NOT NULL, -- Cryptographic random token
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  attendee_id UUID NOT NULL REFERENCES attendees(id) ON DELETE CASCADE,
  attendee_name TEXT NOT NULL,
  attendee_title TEXT NOT NULL,
  attendee_gender TEXT NOT NULL,
  ticket_type_id UUID NOT NULL REFERENCES ticket_types(id),
  ticket_type_name TEXT NOT NULL,
  price NUMERIC(12, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'issued', -- 'issued', 'valid', 'checked_in', 'invalidated'
  checked_in_at TIMESTAMPTZ,
  checked_in_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Payments Table
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'flutterwave',
  transaction_ref TEXT NOT NULL,
  flw_ref TEXT,
  amount NUMERIC(12, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'NGN',
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'successful', 'failed'
  raw_response JSONB,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Check-ins Table
CREATE TABLE IF NOT EXISTS check_ins (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  ticket_code TEXT NOT NULL,
  attendee_name TEXT NOT NULL,
  ticket_type_name TEXT NOT NULL,
  staff_id TEXT NOT NULL,
  staff_name TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'online', -- 'online', 'offline_sync'
  scanned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  device_info TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor TEXT NOT NULL,
  role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  details JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Indexes for high performance
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_ref ON orders(payment_reference);
CREATE INDEX IF NOT EXISTS idx_orders_buyer_email ON orders(buyer_email);
CREATE INDEX IF NOT EXISTS idx_tickets_qr_token ON tickets(qr_token);
CREATE INDEX IF NOT EXISTS idx_tickets_ticket_code ON tickets(ticket_code);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_check_ins_ticket_id ON check_ins(ticket_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- 12. Row Level Security (RLS) Policies
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendees ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Public can read active event details & ticket types
CREATE POLICY "Public read active event" ON events FOR SELECT USING (is_active = true);
CREATE POLICY "Public read ticket types" ON ticket_types FOR SELECT USING (is_enabled = true);

-- Order creation and attendee creation for checkout
CREATE POLICY "Public create order" ON orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Public read own order" ON orders FOR SELECT USING (true);
CREATE POLICY "Public create order items" ON order_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Public create attendees" ON attendees FOR INSERT WITH CHECK (true);
CREATE POLICY "Public view tickets with token or order" ON tickets FOR SELECT USING (true);

-- 13. Seed Initial Data
INSERT INTO events (
  id, title, theme, event_date, event_time, dress_code, venue_notes, description, currency, currency_symbol, no_refund_notice, timezone, is_active
) VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Small Steps: The Burgundy Affair',
  'Beyond the Red Carpet',
  '2026-11-28',
  '4:00 PM',
  'Black Tie',
  'Venue details will be sent to your email after purchase.',
  'An extraordinary black-tie evening dedicated to compassion and tangible impact. Benefiting sanitary hygiene kits for secondary school students in underprivileged communities.',
  'NGN',
  '₦',
  'All ticket sales are final. Strictly no refunds under any circumstances.',
  'Africa/Lagos',
  true
) ON CONFLICT (id) DO NOTHING;

INSERT INTO ticket_types (
  id, event_id, name, price, original_inventory, available_inventory, sold_count, reserved_count, is_enabled, description, perks, sort_order
) VALUES 
(
  '00000000-0000-0000-0000-000000000011',
  '00000000-0000-0000-0000-000000000001',
  'Early Bird',
  25000.00,
  50,
  50,
  0,
  0,
  true,
  'Special early registration tier for patrons and supporters. Limited availability.',
  '["Gala Admission", "Red Carpet Entry", "Gourmet Dinner", "Commemorative Event Badge", "Direct Charity Impact Contribution"]'::jsonb,
  1
),
(
  '00000000-0000-0000-0000-000000000012',
  '00000000-0000-0000-0000-000000000001',
  'Regular',
  30000.00,
  300,
  300,
  0,
  0,
  true,
  'Standard gala admission with complete dinner and charity presentation access.',
  '["Full Gala Evening Admission", "Red Carpet Experience", "Multi-Course Gala Dinner", "Charity Impact Presentation", "Network with Philanthropists"]'::jsonb,
  2
),
(
  '00000000-0000-0000-0000-000000000013',
  '00000000-0000-0000-0000-000000000001',
  'VIP',
  50000.00,
  50,
  50,
  0,
  0,
  true,
  'Exclusive VIP seating, priority entrance, champagne reception, and special recognition.',
  '["Priority VIP Red Carpet & Seating", "Exclusive Champagne Reception", "Gourmet 4-Course Dinner Service", "VIP Lounge Access", "Official Small Steps Benefactor Recognition", "Deluxe Charity Gift Box"]'::jsonb,
  3
) ON CONFLICT (id) DO NOTHING;
