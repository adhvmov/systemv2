import { useState, useEffect } from 'react';
import { Bell, AlertTriangle, Calendar, Package, X } from 'lucide-react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Page } from '@/pages/Index';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface Product {
  id: string;
  name: string;
  quantity: number;
  expiryDate: string;
  category: string;
}

interface DatabaseNotification {
  id: number;
  type: string;
  title: string;
  message: string;
  status: 'read' | 'unread';
  created_at: string;
  read_at?: string;
}

interface NotificationCenterProps {
  setCurrentPage: (page: Page) => void;
}

export const NotificationCenter = ({ setCurrentPage }: NotificationCenterProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [products] = useLocalStorage<Product[]>('products', []);
  const [settings] = useLocalStorage('settings', { minStockThreshold: 5 });
  const [localNotifications, setLocalNotifications] = useState({
    expired: [] as Product[],
    expiringSoon: [] as Product[],
    lowStock: [] as Product[],
    outOfStock: [] as Product[]
  });
  const [dbNotifications, setDbNotifications] = useState<DatabaseNotification[]>([]);
  const [lastFetch, setLastFetch] = useState(0);
  const [isElectronReady, setIsElectronReady] = useState(false);

  const texts = {
    notifications: settings.language === 'ar' ? 'الإشعارات' : 'Notifications',
    noNewNotifications: settings.language === 'ar' ? 'لا توجد إشعارات جديدة' : 'No new notifications',
    outOfStock: settings.language === 'ar' ? 'نفاد المخزون' : 'Out of Stock',
    outOfStockMessage: settings.language === 'ar' ? 'نفد مخزون' : 'is out of stock',
    lowStockWarning: settings.language === 'ar' ? 'تحذير انخفاض المخزون' : 'Low Stock Warning',
    lowStockMessage: settings.language === 'ar' ? 'متبقي فقط' : 'Only',
    lowStockUnits: settings.language === 'ar' ? 'وحدة' : 'left',
    expiringSoon: settings.language === 'ar' ? 'قرب انتهاء الصلاحية' : 'Expiring Soon',
    expiresIn: settings.language === 'ar' ? 'ينتهي خلال' : 'expires in',
    days: settings.language === 'ar' ? 'يوم' : 'days',
    expired: settings.language === 'ar' ? 'منتهي الصلاحية' : 'Expired',
    hasExpired: settings.language === 'ar' ? 'انتهت صلاحيته' : 'has expired',
  };

  // Get expired products
  const getExpiredProducts = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return products.filter(product => {
      if (!product.expiryDate) return false;
      const expiryDate = new Date(product.expiryDate);
      expiryDate.setHours(0, 0, 0, 0);
      return expiryDate < today && product.quantity > 0;
    });
  };

  // Get products expiring soon (within 30 days but not expired)
  const getExpiringSoonProducts = () => {
    const today = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    today.setHours(0, 0, 0, 0);
    thirtyDaysFromNow.setHours(0, 0, 0, 0);

    return products.filter(product => {
      if (!product.expiryDate) return false;
      const expiryDate = new Date(product.expiryDate);
      expiryDate.setHours(0, 0, 0, 0);
      return expiryDate >= today && expiryDate <= thirtyDaysFromNow && product.quantity > 0;
    });
  };

  // Get products with low stock
  const getLowStockProducts = () => {
    return products.filter(product => 
      product.quantity > 0 && product.quantity <= settings.minStockThreshold
    );
  };

  // Get out of stock products
  const getOutOfStockProducts = () => {
    return products.filter(product => product.quantity === 0);
  };

  // Check if Electron is ready
  useEffect(() => {
    const checkElectron = () => {
      if (window.electron?.database?.getNotifications) {
        setIsElectronReady(true);
        return true;
      }
      return false;
    };

    // Initial check
    if (checkElectron()) {
      fetchDatabaseNotifications();
    } else {
      // Retry mechanism
      const retryInterval = setInterval(() => {
        if (checkElectron()) {
          clearInterval(retryInterval);
        }
      }, 1000); // Retry every second

      // Cleanup
      return () => clearInterval(retryInterval);
    }
  }, []);

  // Fetch database notifications
  const fetchDatabaseNotifications = async () => {
    if (!isElectronReady) return;
    
    try {
      const notifications = await window.electron.database.getNotifications();
      setDbNotifications(notifications);
      setLastFetch(Date.now());
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  // Listen for new notifications
  useEffect(() => {
    if (!isElectronReady) return;

    const handleNewNotification = () => {
      fetchDatabaseNotifications();
    };

    // Listen for notification events
    window.electron.ipcRenderer.on('new-notification', handleNewNotification);

    return () => {
      window.electron.ipcRenderer.removeListener('new-notification', handleNewNotification);
    };
  }, [isElectronReady]);

  // Update local notifications whenever products or settings change
  useEffect(() => {
    setLocalNotifications({
      expired: getExpiredProducts(),
      expiringSoon: getExpiringSoonProducts(),
      lowStock: getLowStockProducts(),
      outOfStock: getOutOfStockProducts()
    });
  }, [products, settings.minStockThreshold]);

  // Fetch database notifications periodically and when component becomes visible
  useEffect(() => {
    if (!isElectronReady) return;

    fetchDatabaseNotifications();
    
    // Fetch notifications every 30 seconds
    const interval = setInterval(fetchDatabaseNotifications, 30000);

    return () => clearInterval(interval);
  }, [isElectronReady]);

  // Also fetch notifications when the component becomes visible
  useEffect(() => {
    if (isOpen && Date.now() - lastFetch > 5000 && isElectronReady) {
      fetchDatabaseNotifications();
    }
  }, [isOpen, isElectronReady]);

  // Mark notification as read
  const markAsRead = async (id: number) => {
    if (!isElectronReady) return;

    try {
      await window.electron.database.markNotificationRead(id);
      setDbNotifications(prev => prev.filter(n => n.id !== id));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const totalNotifications = localNotifications.expired.length + 
                           localNotifications.expiringSoon.length + 
                           localNotifications.lowStock.length +
                           localNotifications.outOfStock.length +
                           dbNotifications.length;

  const handleNotificationClick = (type?: string) => {
    setIsOpen(false);
    setCurrentPage('reports');
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          className="relative p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300 transition-colors"
          aria-label={texts.notifications}
        >
          <Bell className="w-5 h-5" />
          {totalNotifications > 0 && (
            <span className="absolute top-0 right-0 w-4 h-4 text-[10px] font-bold bg-red-500 text-white rounded-full flex items-center justify-center">
              {totalNotifications}
            </span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent 
        className="w-80 p-0 mr-4" 
        align="end" 
        sideOffset={8}
      >
        <div className="p-3 border-b border-slate-200 dark:border-slate-700 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-700/50">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-800 dark:text-slate-200">{texts.notifications}</h3>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 text-slate-400 hover:text-slate-500 dark:text-slate-500 dark:hover:text-slate-400"
              aria-label={settings.language === 'ar' ? 'إغلاق الإشعارات' : 'Close notifications'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {totalNotifications === 0 ? (
          <div className="p-6 text-center">
            <Bell className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-slate-500 dark:text-slate-400 text-sm">{texts.noNewNotifications}</p>
          </div>
        ) : (
          <div className="p-2 max-h-[400px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-700 scrollbar-track-transparent">
            {/* Database Notifications */}
            {dbNotifications.map((notification) => (
              <div
                key={`db-${notification.id}`}
                onClick={() => {
                  markAsRead(notification.id);
                  handleNotificationClick(notification.type);
                }}
                className="p-3 m-2 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleNotificationClick(notification.type)}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-gradient-to-br from-blue-400 to-blue-500">
                    <Bell className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-blue-800 dark:text-blue-200 text-sm">
                      {notification.title}
                    </p>
                    <p className="text-blue-700 dark:text-blue-300 text-xs">
                      {notification.message}
                    </p>
                  </div>
                </div>
              </div>
            ))}

            {/* Out of Stock Notifications */}
            {localNotifications.outOfStock.map((product) => (
              <div
                key={`out-of-stock-${product.id}`}
                onClick={() => handleNotificationClick('OUT_OF_STOCK')}
                className="p-3 m-2 rounded-xl bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 cursor-pointer hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleNotificationClick('OUT_OF_STOCK')}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-gradient-to-br from-purple-400 to-purple-500">
                    <Package className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-purple-800 dark:text-purple-200 text-sm">
                      {texts.outOfStock}
                    </p>
                    <p className="text-purple-700 dark:text-purple-300 text-xs">
                      {product.name} {texts.outOfStockMessage}
                    </p>
                  </div>
                </div>
              </div>
            ))}

            {/* Low Stock Notifications */}
            {localNotifications.lowStock.map((product) => (
              <div
                key={`low-stock-${product.id}`}
                onClick={() => handleNotificationClick('LOW_STOCK')}
                className="p-3 m-2 rounded-xl bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 cursor-pointer hover:bg-yellow-100 dark:hover:bg-yellow-900/30 transition-colors"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleNotificationClick('LOW_STOCK')}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-gradient-to-br from-yellow-400 to-yellow-500">
                    <Package className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-yellow-800 dark:text-yellow-200 text-sm">
                      {texts.lowStockWarning}
                    </p>
                    <p className="text-yellow-700 dark:text-yellow-300 text-xs">
                      {product.name} - {texts.lowStockMessage} {product.quantity} {texts.lowStockUnits}
                    </p>
                  </div>
                </div>
              </div>
            ))}

            {/* Expiring Soon Products */}
            {localNotifications.expiringSoon.map((product) => {
              const daysToExpiry = Math.floor((new Date(product.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
              return (
                <div
                  key={`expiring-${product.id}`}
                  onClick={() => handleNotificationClick('EXPIRING_SOON')}
                  className="p-3 m-2 rounded-xl bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 cursor-pointer hover:bg-orange-100 dark:hover:bg-orange-900/30 transition-colors"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && handleNotificationClick('EXPIRING_SOON')}
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-gradient-to-br from-orange-400 to-orange-500">
                      <Calendar className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-orange-800 dark:text-orange-200 text-sm">
                        {texts.expiringSoon}
                      </p>
                      <p className="text-orange-700 dark:text-orange-300 text-xs">
                        {product.name} {texts.expiresIn} {daysToExpiry} {texts.days}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Expired Products */}
            {localNotifications.expired.map((product) => (
              <div
                key={`expired-${product.id}`}
                onClick={() => handleNotificationClick('EXPIRED')}
                className="p-3 m-2 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 cursor-pointer hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleNotificationClick('EXPIRED')}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-gradient-to-br from-red-400 to-red-500">
                    <AlertTriangle className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-red-800 dark:text-red-200 text-sm">
                      {texts.expired}
                    </p>
                    <p className="text-red-700 dark:text-red-300 text-xs">
                      {product.name} {texts.hasExpired}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};
