export interface Product {
    id?: number;
    name: string;
    description?: string;
    barcode?: string;
    purchase_price: number;
    selling_price: number;
    quantity: number;
    expiry_date?: string;
    image_path?: string;
    category_id?: number;
    supplier_id?: number;
    is_active: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface Sale {
    id?: number;
    total_amount: number;
    paid_amount: number;
    remaining_amount: number;
    is_credit: boolean;
    customer_id?: number;
    payment_method: string;
    notes?: string;
    created_at?: string;
    updated_at?: string;
}

export interface SaleItem {
    id?: number;
    sale_id: number;
    product_id: number;
    quantity: number;
    unit_price: number;
    total_price: number;
    discount?: number;
    created_at?: string;
}

export interface Customer {
    id?: number;
    name: string;
    email?: string;
    phone?: string;
    address?: string;
    is_active: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface Supplier {
    id?: number;
    name: string;
    email?: string;
    phone?: string;
    address?: string;
    is_active: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface Category {
    id?: number;
    name: string;
    description?: string;
    is_active: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface Notification {
    id?: number;
    title: string;
    message: string;
    type: 'info' | 'warning' | 'error' | 'success';
    status: 'read' | 'unread';
    created_at?: string;
    read_at?: string;
}

export interface Setting {
    key: string;
    value: string;
    data_type: 'string' | 'number' | 'boolean' | 'json';
    created_at?: string;
    updated_at?: string;
}

export interface DatabaseError extends Error {
    code?: string;
    errno?: number;
    sql?: string;
} 