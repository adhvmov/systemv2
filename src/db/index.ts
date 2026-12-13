import sqlite3 from 'better-sqlite3';
import path from 'path';
import { app } from 'electron';

// Database Types
export interface Product {
    id: number;
    name: string;
    description: string;
    barcode: string;
    purchase_price: number;
    selling_price: number;
    quantity: number;
    expiry_date: string | null;
    image_path: string | null;
    category_id: number | null;
    supplier_id: number | null;
    created_at: string;
    updated_at: string;
    is_active: boolean;
}

// Database initialization
const dbPath = path.join(app.getPath('userData'), 'store.db');
const db = sqlite3(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Database error wrapper
function handleDatabaseError(operation: string) {
    return function (error: Error) {
        console.error(`Database error during ${operation}:`, error);
        throw new Error(`Database error during ${operation}: ${error.message}`);
    };
}

// Products operations
export const productsDb = {
    getAll: (): Product[] => {
        try {
            return db.prepare(`
                SELECT * FROM products 
                WHERE is_active = 1 
                ORDER BY name
            `).all();
        } catch (error) {
            handleDatabaseError('fetching products')(error as Error);
            return [];
        }
    },

    getById: (id: number): Product | undefined => {
        try {
            return db.prepare('SELECT * FROM products WHERE id = ? AND is_active = 1')
                .get(id);
        } catch (error) {
            handleDatabaseError('fetching product by id')(error as Error);
            return undefined;
        }
    },

    getByBarcode: (barcode: string): Product | undefined => {
        try {
            return db.prepare('SELECT * FROM products WHERE barcode = ? AND is_active = 1')
                .get(barcode);
        } catch (error) {
            handleDatabaseError('fetching product by barcode')(error as Error);
            return undefined;
        }
    },

    create: (product: Omit<Product, 'id' | 'created_at' | 'updated_at'>): number => {
        try {
            const stmt = db.prepare(`
                INSERT INTO products (
                    name, description, barcode, purchase_price, selling_price,
                    quantity, expiry_date, image_path, category_id, supplier_id,
                    is_active
                ) VALUES (
                    @name, @description, @barcode, @purchase_price, @selling_price,
                    @quantity, @expiry_date, @image_path, @category_id, @supplier_id,
                    @is_active
                )
            `);

            const result = stmt.run(product);
            return result.lastInsertRowid as number;
        } catch (error) {
            handleDatabaseError('creating product')(error as Error);
            return -1;
        }
    },

    update: (id: number, updates: Partial<Omit<Product, 'id' | 'created_at' | 'updated_at'>>): boolean => {
        try {
            const updateFields = Object.keys(updates)
                .map(field => `${field} = @${field}`)
                .join(', ');

            const stmt = db.prepare(`
                UPDATE products 
                SET ${updateFields}, updated_at = CURRENT_TIMESTAMP 
                WHERE id = @id AND is_active = 1
            `);

            const result = stmt.run({ ...updates, id });
            return result.changes > 0;
        } catch (error) {
            handleDatabaseError('updating product')(error as Error);
            return false;
        }
    },

    delete: (id: number): boolean => {
        try {
            // Soft delete by setting is_active to false
            const stmt = db.prepare(`
                UPDATE products 
                SET is_active = 0, updated_at = CURRENT_TIMESTAMP 
                WHERE id = ? AND is_active = 1
            `);

            const result = stmt.run(id);
            return result.changes > 0;
        } catch (error) {
            handleDatabaseError('deleting product')(error as Error);
            return false;
        }
    },

    getLowStock: (): Product[] => {
        try {
            const minStockThreshold = db.prepare('SELECT value FROM settings WHERE key = ?')
                .get('min_stock_threshold')?.value ?? '5';

            return db.prepare(`
                SELECT * FROM products 
                WHERE quantity <= ? AND quantity > 0 AND is_active = 1
                ORDER BY quantity ASC
            `).all(parseInt(minStockThreshold));
        } catch (error) {
            handleDatabaseError('fetching low stock products')(error as Error);
            return [];
        }
    },

    getExpiringSoon: (): Product[] => {
        try {
            return db.prepare(`
                SELECT * FROM products 
                WHERE expiry_date IS NOT NULL 
                AND expiry_date <= date('now', '+30 days')
                AND expiry_date > date('now')
                AND is_active = 1
                ORDER BY expiry_date ASC
            `).all();
        } catch (error) {
            handleDatabaseError('fetching expiring products')(error as Error);
            return [];
        }
    },

    getExpired: (): Product[] => {
        try {
            return db.prepare(`
                SELECT * FROM products 
                WHERE expiry_date IS NOT NULL 
                AND expiry_date <= date('now')
                AND is_active = 1
                ORDER BY expiry_date ASC
            `).all();
        } catch (error) {
            handleDatabaseError('fetching expired products')(error as Error);
            return [];
        }
    }
}; 