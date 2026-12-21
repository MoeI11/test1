-- ============================================================
-- schema  (Judy, with Retaj promo_codes table)
-- All the tables in the database, db runs this file when the
-- server starts, IF NOT EXISTS means running it twice is safe
-- ============================================================

-- One row per restaurant
CREATE TABLE IF NOT EXISTS restaurants (
  id           TEXT PRIMARY KEY,            -- "r1", same ids as the website
  name         TEXT NOT NULL,
  cuisine      TEXT NOT NULL,               -- "Burgers · Seaside grill"
  description  TEXT NOT NULL DEFAULT '',
  delivery_fee REAL NOT NULL DEFAULT 0,     -- in dollars
  min_order    REAL NOT NULL DEFAULT 0,     -- smallest subtotal allowed
  eta_minutes  INTEGER NOT NULL DEFAULT 30, -- usual delivery time
  offer_type   TEXT,                        -- NULL, 'pct' (percent off) or 'freedel' (free delivery)
  offer_value  REAL NOT NULL DEFAULT 0,     -- like 20 for "20% off"
  offer_label  TEXT,                        -- text shown on the website, like "20% off"
  active       INTEGER NOT NULL DEFAULT 1   -- 1 = open, 0 = hidden
);

-- One row per dish on a menu
CREATE TABLE IF NOT EXISTS dishes (
  id            TEXT PRIMARY KEY,           -- "d1"
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id),   -- which restaurant sells it
  name          TEXT NOT NULL,
  category      TEXT NOT NULL,              -- "Main Dishes", "Drinks" and so on
  price         REAL NOT NULL,              -- base price before options
  description   TEXT NOT NULL DEFAULT '',
  calories      INTEGER,                    -- can be empty (NULL)
  vegetarian    INTEGER NOT NULL DEFAULT 0, -- 1 = yes, 0 = no
  available     INTEGER NOT NULL DEFAULT 1  -- 0 = sold out
);

-- A group of choices in the item popup, like "Make it a meal" or "Extras"
CREATE TABLE IF NOT EXISTS option_groups (
  id          TEXT PRIMARY KEY,             -- unique key, like "burgerExtras"
  code        TEXT NOT NULL,                -- the name the website sends, like "extras"
  title       TEXT NOT NULL,                -- "Extras"
  type        TEXT NOT NULL,                -- 'one' = pick exactly one, 'many' = pick any
  max_choices INTEGER                       -- most you can pick in a 'many' group (NULL = no limit)
);

-- The choices inside a group, like "Extra cheese +$1"
CREATE TABLE IF NOT EXISTS options (
  group_id   TEXT NOT NULL REFERENCES option_groups(id),
  option_id  TEXT NOT NULL,                 -- "cheese" (only unique inside its group)
  label      TEXT NOT NULL,                 -- "Extra cheese"
  price      REAL NOT NULL DEFAULT 0,       -- added to the dish price
  is_default INTEGER NOT NULL DEFAULT 0,    -- 1 = ticked when the popup opens
  sort       INTEGER NOT NULL DEFAULT 0,    -- order shown on screen
  PRIMARY KEY (group_id, option_id)         -- the pair must be unique
);

-- Which dishes show which groups (a "link" table)
CREATE TABLE IF NOT EXISTS dish_option_groups (
  dish_id  TEXT NOT NULL REFERENCES dishes(id),
  group_id TEXT NOT NULL REFERENCES option_groups(id),
  sort     INTEGER NOT NULL DEFAULT 0,      -- order of the groups in the popup
  PRIMARY KEY (dish_id, group_id)
);

-- Promo codes customers type at checkout (Retaj)
CREATE TABLE IF NOT EXISTS promo_codes (
  code          TEXT PRIMARY KEY,           -- "AKELNY20" (always saved in capitals)
  label         TEXT NOT NULL,              -- "20% off, up to $8"
  min_order     REAL NOT NULL DEFAULT 0,    -- subtotal needed to use it
  percent_off   REAL NOT NULL DEFAULT 0,    -- 20 = 20% off
  max_discount  REAL,                       -- biggest percent discount allowed (NULL = no cap)
  amount_off    REAL NOT NULL DEFAULT 0,    -- fixed money off, like 5
  free_delivery INTEGER NOT NULL DEFAULT 0  -- 1 = delivery fee becomes 0
);

-- One row per order
CREATE TABLE IF NOT EXISTS orders (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,   -- given by SQLite
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id),
  customer_name TEXT NOT NULL,
  phone         TEXT NOT NULL,
  mode          TEXT NOT NULL,              -- 'Delivery' or 'Pickup'
  address       TEXT,                       -- empty for pickup
  notes         TEXT NOT NULL DEFAULT '',
  promo_code    TEXT,
  subtotal      REAL NOT NULL,
  offer_discount REAL NOT NULL,             -- restaurant's own offer
  promo_discount REAL NOT NULL,             -- from the promo code
  delivery_fee  REAL NOT NULL,
  service_fee   REAL NOT NULL,
  tip           REAL NOT NULL,
  tax           REAL NOT NULL,
  total         REAL NOT NULL,
  created_at    TEXT NOT NULL               -- "2026-12-13T14:05:00", used for the live status
);

-- The dishes inside each order
CREATE TABLE IF NOT EXISTS order_items (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id   INTEGER NOT NULL REFERENCES orders(id),
  dish_id    TEXT NOT NULL REFERENCES dishes(id),
  name       TEXT NOT NULL,                 -- copied, so old receipts stay right if the menu changes
  qty        INTEGER NOT NULL,
  unit_price REAL NOT NULL,                 -- price of one, with options
  choices    TEXT NOT NULL DEFAULT '',      -- readable list, like "Meal · fries & drink, Extra cheese"
  note       TEXT NOT NULL DEFAULT ''       -- "no onions please"
);