import { app } from 'electron';
import path from 'path';
import BetterSqlite3 from 'better-sqlite3';

interface DatabaseProduct {
    id: string;
    name: string;
    description: string;
    category: string;
    barcode: string;
    purchase_price: number;
    selling_price: number;
    quantity: number;
    expiry_date: string;
    image: string;
}

interface DatabaseSale {
    id: string;
    date: string;
    total: number;
    items: string;
    customer: string;
    payment_method: string;
    is_replacement: number;
}

interface DatabaseDebtor {
    id: string;
    name: string;
    phone: string;
    address: string;
    total_debt: number;
    last_payment_date: string;
}

interface DatabaseNotification {
    id: number;
    title: string;
    message: string;
    type: string;
    status: 'read' | 'unread';
    created_at: string;
    read_at: string | null;
}

interface DatabaseSetting {
    key: string;
    value: string;
    updated_at: string;
}

let database: BetterSqlite3.Database | null = null;

export function initializeDatabase(): void {
    const userDataPath = app.getPath('userData');
    const dbPath = path.join(userDataPath, 'alrahman-store.db');
    
    try {
        database = new BetterSqlite3(dbPath);
        console.log('Database connected');
        createTables();
    } catch (err) {
        console.error('Error opening database:', err);
    }
}

function createTables(): void {
    if (!database) return;

    // Products table
    database.exec(`
        CREATE TABLE IF NOT EXISTS products (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT,
            category TEXT,
            barcode TEXT,
            purchase_price REAL,
            selling_price REAL,
            quantity INTEGER,
            expiry_date TEXT,
            image TEXT
        )
    `);

    // Sales table
    database.exec(`
        CREATE TABLE IF NOT EXISTS sales (
            id TEXT PRIMARY KEY,
            date TEXT NOT NULL,
            total REAL,
            items TEXT,
            customer TEXT,
            payment_method TEXT,
            is_replacement INTEGER
        )
    `);

    // Debtors table
    database.exec(`
        CREATE TABLE IF NOT EXISTS debtors (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            phone TEXT,
            address TEXT,
            total_debt REAL,
            last_payment_date TEXT
        )
    `);

    // Notifications table
    database.exec(`
        CREATE TABLE IF NOT EXISTS notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            message TEXT NOT NULL,
            type TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'unread',
            created_at TEXT NOT NULL,
            read_at TEXT
        )
    `);

    // Settings table
    database.exec(`
        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
    `);
}

function ensureDatabase(): BetterSqlite3.Database {
    if (!database) {
        throw new Error('Database not initialized');
    }
    return database;
}

export const dbOperations = {
    // Products
    getProducts: () => {
        return new Promise<DatabaseProduct[]>((resolve, reject) => {
            try {
                const db = ensureDatabase();
                const products = db.prepare('SELECT * FROM products').all() as DatabaseProduct[];
                resolve(products);
            } catch (err) {
                reject(err);
            }
        });
    },

    addProduct: (product: DatabaseProduct) => {
        return new Promise<boolean>((resolve, reject) => {
            try {
                const db = ensureDatabase();
                const { id, name, description, category, barcode, purchase_price, selling_price, quantity, expiry_date, image } = product;
                db.prepare(
                    'INSERT INTO products VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
                ).run(id, name, description, category, barcode, purchase_price, selling_price, quantity, expiry_date, image);
                resolve(true);
            } catch (err) {
                reject(err);
            }
        });
    },

    updateProduct: (id: string, updates: Partial<DatabaseProduct>) => {
        return new Promise<boolean>((resolve, reject) => {
            try {
                const db = ensureDatabase();
                const updateFields = Object.keys(updates)
                    .map(key => `${key} = @${key}`)
                .join(', ');
                const stmt = db.prepare(`UPDATE products SET ${updateFields} WHERE id = @id`);
                stmt.run({ ...updates, id });
                resolve(true);
            } catch (err) {
                reject(err);
            }
        });
    },

    deleteProduct: (id: string) => {
        return new Promise<boolean>((resolve, reject) => {
            try {
                const db = ensureDatabase();
                db.prepare('DELETE FROM products WHERE id = ?').run(id);
                resolve(true);
            } catch (err) {
                reject(err);
            }
        });
    },

    // Sales
    getSales: () => {
        return new Promise<DatabaseSale[]>((resolve, reject) => {
            try {
                const db = ensureDatabase();
                const sales = db.prepare('SELECT * FROM sales').all() as DatabaseSale[];
                resolve(sales);
            } catch (err) {
                reject(err);
            }
        });
    },

    addSale: (sale: DatabaseSale) => {
        return new Promise<boolean>((resolve, reject) => {
            try {
                const db = ensureDatabase();
                const { id, date, total, items, customer, payment_method, is_replacement } = sale;
                db.prepare(
                    'INSERT INTO sales VALUES (?, ?, ?, ?, ?, ?, ?)'
                ).run(id, date, total, items, customer, payment_method, is_replacement);
                resolve(true);
            } catch (err) {
                reject(err);
            }
        });
    },

    // Notifications
    getNotifications: () => {
        return new Promise<DatabaseNotification[]>((resolve, reject) => {
            try {
                const db = ensureDatabase();
                const notifications = db.prepare(
                    'SELECT * FROM notifications WHERE status = ? ORDER BY created_at DESC'
                ).all('unread') as DatabaseNotification[];
                resolve(notifications);
            } catch (err) {
                reject(err);
            }
        });
    },

    addNotification: (notification: { title: string; message: string; type: string }) => {
        return new Promise<boolean>((resolve, reject) => {
            try {
                const db = ensureDatabase();
                const now = new Date().toISOString();
                db.prepare(
                    'INSERT INTO notifications (title, message, type, status, created_at) VALUES (?, ?, ?, ?, ?)'
                ).run(notification.title, notification.message, notification.type, 'unread', now);
                resolve(true);
            } catch (err) {
                reject(err);
            }
        });
    },

    markNotificationRead: (id: number) => {
        return new Promise<boolean>((resolve, reject) => {
            try {
                const db = ensureDatabase();
                const now = new Date().toISOString();
                db.prepare(
                    'UPDATE notifications SET status = ?, read_at = ? WHERE id = ?'
                ).run('read', now, id);
                resolve(true);
            } catch (err) {
                reject(err);
            }
        });
    },

    // Settings
    getSettings: () => {
        return new Promise<DatabaseSetting[]>((resolve, reject) => {
            try {
                const db = ensureDatabase();
                const settings = db.prepare('SELECT * FROM settings').all() as DatabaseSetting[];
                resolve(settings);
            } catch (err) {
                reject(err);
            }
        });
    },

    updateSetting: (key: string, value: string) => {
        return new Promise<boolean>((resolve, reject) => {
            try {
                const db = ensureDatabase();
                const now = new Date().toISOString();
                db.prepare(
                    'UPDATE settings SET value = ?, updated_at = ? WHERE key = ?'
                ).run(value, now, key);
                resolve(true);
            } catch (err) {
                reject(err);
            }
        });
    },

    clearDatabase: () => {
        return new Promise<boolean>((resolve, reject) => {
            try {
                const db = ensureDatabase();
                const tables = ['products', 'sales', 'debtors', 'notifications'];
                db.transaction(() => {
                    tables.forEach(table => {
                        db.prepare(`DELETE FROM ${table}`).run();
                    });
            })();
                resolve(true);
            } catch (err) {
                reject(err);
            }
        });
    },

    // Debtors
    getDebtors: () => {
        return new Promise<DatabaseDebtor[]>((resolve, reject) => {
            try {
                const db = ensureDatabase();
                const debtors = db.prepare('SELECT * FROM debtors').all() as DatabaseDebtor[];
                resolve(debtors);
            } catch (err) {
                reject(err);
            }
        });
    },

    addDebtor: (debtor: DatabaseDebtor) => {
        return new Promise<boolean>((resolve, reject) => {
            try {
                const db = ensureDatabase();
                const { id, name, phone, address, total_debt, last_payment_date } = debtor;
                db.prepare(
                    'INSERT INTO debtors VALUES (?, ?, ?, ?, ?, ?)'
                ).run(id, name, phone, address, total_debt, last_payment_date);
                resolve(true);
            } catch (err) {
                reject(err);
            }
        });
    }
};

// Export cleanup function
export function closeDatabase() {
    if (database) {
        try {
            database.close();
            database = null;
        } catch (error) {
            console.error('Error closing database:', error);
            throw error;
        }
    }
} 