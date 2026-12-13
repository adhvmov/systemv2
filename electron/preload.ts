const { contextBridge, ipcRenderer } = require('electron');

// Add immediate debug logging
console.log('[PRELOAD] Script starting...');

// Define types for database operations
interface Product {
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
}

interface Sale {
    id?: number;
    total_amount: number;
    paid_amount: number;
    remaining_amount: number;
    is_credit: boolean;
    customer_id?: number;
    payment_method: string;
    notes?: string;
}

interface SaleItem {
    id?: number;
    sale_id: number;
    product_id: number;
    quantity: number;
    unit_price: number;
    total_price: number;
    discount?: number;
}

interface Setting {
    key: string;
    value: string;
    data_type: 'string' | 'number' | 'boolean' | 'json';
}

interface PrintResponse {
    success: boolean;
    error?: string;
}

// Helper function to handle IPC calls with error handling
const ipcCall = async <T>(channel: string, ...args: any[]): Promise<T> => {
    try {
        console.log(`[PRELOAD] IPC Call to ${channel}`, args);
        const result = await ipcRenderer.invoke(channel, ...args);
        console.log(`[PRELOAD] IPC Call result from ${channel}:`, result);
        return result as T;
    } catch (error) {
        console.error(`[PRELOAD] Error in IPC call to ${channel}:`, error);
        throw error;
    }
};

// Log before exposing to window
console.log('[PRELOAD] About to expose Electron API to window...');

// Create a type for our electron API
interface ElectronAPI {
    _debug: {
        preloadExecuted: boolean;
        timestamp: number;
    };
    ipcRenderer: {
        send: (channel: string, ...args: any[]) => void;
        on: (channel: string, func: (...args: any[]) => void) => void;
        invoke: (channel: string, ...args: any[]) => Promise<any>;
        removeListener: (channel: string, func: (...args: any[]) => void) => void;
    };
    printInvoice: (html: string) => Promise<PrintResponse>;
    backup: {
        selectDirectory: () => Promise<string>;
        saveFile: (data: any, filePath: string) => Promise<void>;
    };
}

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
try {
contextBridge.exposeInMainWorld(
    'electron',
    {
            // Add debug property to verify exposure
            _debug: {
                preloadExecuted: true,
                timestamp: Date.now()
            },
        // IPC communication
        ipcRenderer: {
            send: (channel: string, ...args: any[]) => {
                    console.log(`[PRELOAD] IPC Send: ${channel}`, args);
                ipcRenderer.send(channel, ...args);
            },
            on: (channel: string, func: (...args: any[]) => void) => {
                    console.log(`[PRELOAD] IPC On: ${channel}`);
                ipcRenderer.on(channel, (event, ...args) => func(...args));
            },
                invoke: (channel: string, ...args: any[]) => {
                    console.log(`[PRELOAD] IPC Invoke: ${channel}`, args);
                    return ipcRenderer.invoke(channel, ...args);
                },
            removeListener: (channel: string, func: (...args: any[]) => void) => {
                    console.log(`[PRELOAD] IPC Remove listener: ${channel}`);
                ipcRenderer.removeListener(channel, func);
            }
        },
            // Add print functionality with detailed logging
        printInvoice: async (html: string): Promise<PrintResponse> => {
            try {
                    console.log('[PRELOAD] Print invoice function called');
                    console.log('[PRELOAD] HTML content length:', html.length);
                    console.log('[PRELOAD] Sending print request to main process...');
                    
                const result = await ipcRenderer.invoke('print-invoice', html) as PrintResponse;
                    console.log('[PRELOAD] Print response from main process:', result);
                
                if (!result?.success) {
                        console.error('[PRELOAD] Print failed:', result?.error);
                    throw new Error(result?.error || 'Print job failed');
                }
                
                    console.log('[PRELOAD] Print job completed successfully');
                return result;
            } catch (error) {
                    console.error('[PRELOAD] Print error in preload:', error);
                throw error;
            }
        },
        backup: {
            selectDirectory: async () => {
                return await ipcRenderer.invoke('select-backup-directory');
            },
            saveFile: async (data: any, filePath: string) => {
                return await ipcRenderer.invoke('save-backup', { data, filePath });
            }
        }
    }
);
    console.log('[PRELOAD] Successfully exposed Electron API to window');
} catch (error) {
    console.error('[PRELOAD] Failed to expose Electron API:', error);
}

// Log after exposure
console.log('[PRELOAD] Script completed'); 