import { useState, useEffect, useCallback } from 'react';
import { Product, productsDb } from '@/db';

export function useProducts() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    // Fetch all products
    const fetchProducts = useCallback(async () => {
        try {
            setLoading(true);
            const data = productsDb.getAll();
            setProducts(data);
            setError(null);
        } catch (err) {
            setError(err as Error);
        } finally {
            setLoading(false);
        }
    }, []);

    // Initial fetch
    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    // Create product
    const createProduct = useCallback(async (productData: Omit<Product, 'id' | 'created_at' | 'updated_at'>) => {
        try {
            setLoading(true);
            const newId = productsDb.create(productData);
            if (newId > 0) {
                await fetchProducts(); // Refresh the list
                return newId;
            }
            throw new Error('Failed to create product');
        } catch (err) {
            setError(err as Error);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [fetchProducts]);

    // Update product
    const updateProduct = useCallback(async (id: number, updates: Partial<Omit<Product, 'id' | 'created_at' | 'updated_at'>>) => {
        try {
            setLoading(true);
            const success = productsDb.update(id, updates);
            if (success) {
                await fetchProducts(); // Refresh the list
                return true;
            }
            throw new Error('Failed to update product');
        } catch (err) {
            setError(err as Error);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [fetchProducts]);

    // Delete product
    const deleteProduct = useCallback(async (id: number) => {
        try {
            setLoading(true);
            const success = productsDb.delete(id);
            if (success) {
                await fetchProducts(); // Refresh the list
                return true;
            }
            throw new Error('Failed to delete product');
        } catch (err) {
            setError(err as Error);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [fetchProducts]);

    // Get low stock products
    const getLowStockProducts = useCallback(async () => {
        try {
            return productsDb.getLowStock();
        } catch (err) {
            setError(err as Error);
            return [];
        }
    }, []);

    // Get expiring products
    const getExpiringProducts = useCallback(async () => {
        try {
            return productsDb.getExpiringSoon();
        } catch (err) {
            setError(err as Error);
            return [];
        }
    }, []);

    // Get expired products
    const getExpiredProducts = useCallback(async () => {
        try {
            return productsDb.getExpired();
        } catch (err) {
            setError(err as Error);
            return [];
        }
    }, []);

    return {
        products,
        loading,
        error,
        createProduct,
        updateProduct,
        deleteProduct,
        getLowStockProducts,
        getExpiringProducts,
        getExpiredProducts,
        refreshProducts: fetchProducts
    };
} 