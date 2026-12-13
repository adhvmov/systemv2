-- Enable foreign key support
PRAGMA foreign_keys = ON;

-- Categories table
CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Suppliers table
CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    contact_person TEXT,
    phone TEXT,
    email TEXT,
    address TEXT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT 1
);

-- Products table
CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    barcode TEXT UNIQUE,
    purchase_price DECIMAL(10,2) NOT NULL,
    selling_price DECIMAL(10,2) NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0,
    expiry_date DATE,
    image_path TEXT,
    category_id INTEGER,
    supplier_id INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT 1,
    FOREIGN KEY (category_id) REFERENCES categories(id),
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
);

-- Customers table
CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    address TEXT,
    credit_limit DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT 1
);

-- Sales table
CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    total_amount DECIMAL(10,2) NOT NULL,
    paid_amount DECIMAL(10,2) NOT NULL,
    remaining_amount DECIMAL(10,2) NOT NULL,
    profit DECIMAL(10,2) NOT NULL DEFAULT 0,
    is_credit BOOLEAN DEFAULT 0,
    customer_id INTEGER,
    sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    payment_method TEXT,
    notes TEXT,
    FOREIGN KEY (customer_id) REFERENCES customers(id)
);

-- Sale Items table
CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    discount DECIMAL(10,2) DEFAULT 0,
    FOREIGN KEY (sale_id) REFERENCES sales(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Returns table
CREATE TABLE IF NOT EXISTS returns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL,
    return_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reason TEXT,
    refund_amount DECIMAL(10,2) NOT NULL,
    notes TEXT,
    FOREIGN KEY (sale_id) REFERENCES sales(id)
);

-- Return Items table
CREATE TABLE IF NOT EXISTS return_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    return_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (return_id) REFERENCES returns(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Stock Movements table
CREATE TABLE IF NOT EXISTS stock_movements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    movement_type TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    reference_type TEXT,
    reference_id INTEGER,
    movement_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Settings table
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    data_type TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT DEFAULT 'unread',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMP
);

-- Offers table
CREATE TABLE IF NOT EXISTS offers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    original_price DECIMAL(10,2) NOT NULL,
    offer_price DECIMAL(10,2) NOT NULL,
    new_profit DECIMAL(10,2) NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('single', 'bundle')),
    active BOOLEAN DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Bundle Offer Products table for bundle type offers
CREATE TABLE IF NOT EXISTS bundle_offer_products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    offer_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    is_free_product BOOLEAN DEFAULT 0,
    FOREIGN KEY (offer_id) REFERENCES offers(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_supplier ON products(supplier_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_sale ON sale_items(sale_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_product ON sale_items(product_id);
CREATE INDEX IF NOT EXISTS idx_return_items_return ON return_items(return_id);
CREATE INDEX IF NOT EXISTS idx_return_items_product ON return_items(product_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_product ON stock_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_date ON stock_movements(movement_date);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON notifications(status);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
CREATE INDEX IF NOT EXISTS idx_offers_product ON offers(product_id);
CREATE INDEX IF NOT EXISTS idx_offers_type ON offers(type);
CREATE INDEX IF NOT EXISTS idx_bundle_offer_products_offer ON bundle_offer_products(offer_id);
CREATE INDEX IF NOT EXISTS idx_bundle_offer_products_product ON bundle_offer_products(product_id);

-- Insert default settings
INSERT OR IGNORE INTO settings (key, value, data_type) VALUES
    ('min_stock_threshold', '5', 'number'),
    ('enable_notifications', 'true', 'boolean'),
    ('business_name', 'My Store', 'string'),
    ('currency', 'USD', 'string'),
    ('backup_frequency_days', '7', 'number'),
    ('theme', 'light', 'string');

-- Create triggers
DROP TRIGGER IF EXISTS update_product_timestamp;
CREATE TRIGGER update_product_timestamp 
AFTER UPDATE ON products
BEGIN
    UPDATE products SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

DROP TRIGGER IF EXISTS create_stock_movement_on_sale;
CREATE TRIGGER create_stock_movement_on_sale 
AFTER INSERT ON sale_items
BEGIN
    INSERT INTO stock_movements (product_id, movement_type, quantity, reference_type, reference_id, notes)
    VALUES (NEW.product_id, 'OUT', NEW.quantity, 'SALE', NEW.sale_id, 'Sale transaction');
    UPDATE products SET quantity = quantity - NEW.quantity WHERE id = NEW.product_id;
END;

DROP TRIGGER IF EXISTS create_stock_movement_on_return;
CREATE TRIGGER create_stock_movement_on_return 
AFTER INSERT ON return_items
BEGIN
    INSERT INTO stock_movements (product_id, movement_type, quantity, reference_type, reference_id, notes)
    VALUES (NEW.product_id, 'IN', NEW.quantity, 'RETURN', NEW.return_id, 'Return transaction');
    UPDATE products SET quantity = quantity + NEW.quantity WHERE id = NEW.product_id;
END;

DROP TRIGGER IF EXISTS prevent_insufficient_stock_sale;
CREATE TRIGGER prevent_insufficient_stock_sale
BEFORE INSERT ON sale_items
BEGIN
    SELECT CASE
        WHEN (SELECT quantity FROM products WHERE id = NEW.product_id) < NEW.quantity
        THEN RAISE(ABORT, 'Insufficient stock for this product')
    END;
END;

DROP TRIGGER IF EXISTS prevent_negative_stock_update;
CREATE TRIGGER prevent_negative_stock_update
BEFORE UPDATE ON products
BEGIN
    SELECT CASE
        WHEN NEW.quantity < 0
        THEN RAISE(ABORT, 'Product quantity cannot be negative')
    END;
END;

DROP TRIGGER IF EXISTS create_low_stock_notification;
CREATE TRIGGER create_low_stock_notification
AFTER UPDATE ON products
WHEN NEW.quantity <= (SELECT CAST(value AS INTEGER) FROM settings WHERE key = 'min_stock_threshold')
  AND NEW.quantity > 0
  AND NOT EXISTS (
    SELECT 1 FROM notifications 
    WHERE type = 'LOW_STOCK' 
    AND message LIKE '%' || NEW.name || '%'
    AND status = 'unread'
  )
BEGIN
  INSERT INTO notifications (type, title, message)
  VALUES (
    'LOW_STOCK',
    'Low Stock Alert',
    'Product "' || NEW.name || '" is running low on stock (' || NEW.quantity || ' remaining)'
  );
END;

DROP TRIGGER IF EXISTS create_expiry_notification;
CREATE TRIGGER create_expiry_notification
AFTER UPDATE ON products
WHEN NEW.expiry_date IS NOT NULL
  AND date(NEW.expiry_date) <= date('now', '+30 days')
  AND NOT EXISTS (
    SELECT 1 FROM notifications 
    WHERE type = 'EXPIRING_SOON' 
    AND message LIKE '%' || NEW.name || '%'
    AND status = 'unread'
  )
BEGIN
  INSERT INTO notifications (type, title, message)
  VALUES (
    CASE 
      WHEN date(NEW.expiry_date) <= date('now') THEN 'EXPIRED'
      ELSE 'EXPIRING_SOON'
    END,
    CASE 
      WHEN date(NEW.expiry_date) <= date('now') THEN 'Product Expired'
      ELSE 'Product Expiring Soon'
    END,
    'Product "' || NEW.name || '" will expire on ' || NEW.expiry_date
  );
END;

-- Create backup trigger (runs daily)
CREATE TRIGGER daily_backup_reminder
AFTER UPDATE ON settings
WHEN (
    SELECT CAST(value AS INTEGER) FROM settings WHERE key = 'backup_frequency_days'
) <= (
    SELECT CAST(
        (julianday('now') - julianday(
            (SELECT value FROM settings WHERE key = 'last_backup_date')
        )) AS INTEGER
    )
)
BEGIN
    INSERT INTO notifications (type, title, message)
    VALUES (
        'BACKUP_NEEDED',
        'Database Backup Needed',
        'It has been ' || (
            SELECT value FROM settings WHERE key = 'backup_frequency_days'
        ) || ' days since your last backup. Please backup your database.'
    );
    
    UPDATE settings 
    SET value = date('now')
    WHERE key = 'last_backup_date';
END;

-- Add backup-related settings
INSERT INTO settings (key, value, data_type) VALUES
('last_backup_date', date('now'), 'string'),
('backup_location', 'backups/', 'string'); 

-- Create trigger to update offer timestamp
DROP TRIGGER IF EXISTS update_offer_timestamp;
CREATE TRIGGER update_offer_timestamp 
AFTER UPDATE ON offers
BEGIN
    UPDATE offers SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END; 