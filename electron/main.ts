import { app, BrowserWindow, ipcMain, session, dialog, webContents, WebContents, PrinterInfo } from 'electron';
import path from 'path';
import { initializeDatabase, dbOperations } from './database';

let mainWindow: BrowserWindow | null = null;

function createWindow() {
    mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    title: 'ALRAHMAN STORE',
        webPreferences: {
      nodeIntegration: true,
            contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
        mainWindow.webContents.openDevTools();
    } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();
  initializeDatabase();

  app.on('activate', () => {
    if (mainWindow === null) {
      createWindow();
        }
    });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC handlers for database operations
        ipcMain.handle('get-products', async () => {
            try {
    return await dbOperations.getProducts();
            } catch (error) {
                console.error('Error getting products:', error);
                throw error;
            }
        });

        ipcMain.handle('add-product', async (_, product) => {
            try {
    return await dbOperations.addProduct(product);
            } catch (error) {
                console.error('Error adding product:', error);
                throw error;
            }
        });

        ipcMain.handle('get-sales', async () => {
            try {
    return await dbOperations.getSales();
            } catch (error) {
                console.error('Error getting sales:', error);
                throw error;
            }
        });

ipcMain.handle('add-sale', async (_, sale) => {
            try {
    return await dbOperations.addSale(sale);
            } catch (error) {
                console.error('Error adding sale:', error);
                throw error;
            }
        });

ipcMain.handle('get-debtors', async () => {
            try {
    return await dbOperations.getDebtors();
            } catch (error) {
    console.error('Error getting debtors:', error);
                throw error;
            }
        });

ipcMain.handle('add-debtor', async (_, debtor) => {
            try {
    return await dbOperations.addDebtor(debtor);
            } catch (error) {
    console.error('Error adding debtor:', error);
                throw error;
            }
        });

// IPC handler for printing
ipcMain.handle('print-invoice', async (_, html) => {
  try {
    if (!mainWindow) {
      throw new Error('Main window not available');
    }
        
        // Create a hidden window for printing
    const printWindow = new BrowserWindow({
            show: false,
            webPreferences: {
                nodeIntegration: true,
        contextIsolation: true,
        preload: path.join(__dirname, 'preload.js')
            }
        });

        // Load the HTML content
        await printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);

    try {
        // Wait for content to load
        await new Promise(resolve => setTimeout(resolve, 1000));

      return new Promise((resolve) => {
        // Print with callback to handle the result
        printWindow.webContents.print({
          silent: false,
            printBackground: true,
          margins: {
            marginType: 'none'
          }
        }, (success, failureReason) => {
          printWindow.close();
          
          if (!success) {
            resolve({ 
              success: false, 
              error: failureReason || 'Print job was cancelled or failed'
            });
          } else {
            resolve({ success: true });
          }
        });
      });
    } catch (error) {
      // Make sure to close the window even if printing fails
      printWindow.close();
      throw error;
    }
  } catch (error) {
    console.error('Error printing:', error);
        return { 
            success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred while printing'
        };
    }
}); 