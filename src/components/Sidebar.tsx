import { BarChart3, Package, ShoppingCart, Users, FileText, Settings, LayoutDashboard, Truck, RotateCcw, ChevronRight, Calendar, Receipt, TrendingUp } from 'lucide-react';
import { Page } from '@/pages/Index';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { STORE_NAME } from '@/lib/storeConfig';

interface SidebarProps {
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
}

export const Sidebar = ({ currentPage, setCurrentPage }: SidebarProps) => {
  const [settings] = useLocalStorage('settings', { language: 'en' });

  const menuItems = [
    { id: 'dashboard' as Page, label: settings.language === 'ar' ? 'لوحة التحكم' : 'Dashboard', icon: LayoutDashboard, color: 'from-blue-500 to-blue-600' },
    { id: 'products' as Page, label: settings.language === 'ar' ? 'المنتجات' : 'Products', icon: Package, color: 'from-emerald-500 to-emerald-600' },
    { id: 'sales' as Page, label: settings.language === 'ar' ? 'المبيعات' : 'Sales', icon: ShoppingCart, color: 'from-green-500 to-green-600' },
    { id: 'suppliers' as Page, label: settings.language === 'ar' ? 'الموردين' : 'Suppliers', icon: Truck, color: 'from-indigo-500 to-indigo-600' },
    { id: 'returns' as Page, label: settings.language === 'ar' ? 'المرتجعات' : 'Returns', icon: RotateCcw, color: 'from-red-500 to-red-600' },
    { id: 'debtors' as Page, label: settings.language === 'ar' ? 'المدينون' : 'Debtors', icon: Users, color: 'from-orange-500 to-orange-600' },
    { id: 'notes' as Page, label: settings.language === 'ar' ? 'الملاحظات والتقويم' : 'Notes & Calendar', icon: Calendar, color: 'from-pink-500 to-pink-600' },
    { id: 'expenses' as Page, label: settings.language === 'ar' ? 'المصروفات' : 'Expenses', icon: Receipt, color: 'from-amber-500 to-amber-600' },
    { id: 'profit' as Page, label: settings.language === 'ar' ? 'الأرباح والإحصائيات' : 'Profit & Statistics', icon: TrendingUp, color: 'from-cyan-500 to-cyan-600' },
    { id: 'reports' as Page, label: settings.language === 'ar' ? 'التقارير' : 'Reports', icon: FileText, color: 'from-violet-500 to-violet-600' },
    { id: 'settings' as Page, label: settings.language === 'ar' ? 'الإعدادات' : 'Settings', icon: Settings, color: 'from-slate-500 to-slate-600' },
  ];

  return (
    <div className="w-64 bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border-r border-slate-200/50 dark:border-slate-700/50 shadow-lg">
      <div className="p-6 border-b border-slate-200/50 dark:border-slate-700/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
            <BarChart3 className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              {STORE_NAME}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {settings.language === 'ar' ? 'نظام المخزون' : 'Inventory System'}
            </p>
          </div>
        </div>
      </div>
      
      <nav className="p-4">
        <div className="mb-4">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
            {settings.language === 'ar' ? 'القائمة' : 'Navigation'}
          </p>
        </div>
        
        <ul className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            
            return (
              <li key={item.id}>
                <button
                  onClick={() => setCurrentPage(item.id)}
                  className={`w-full group flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/30 dark:to-indigo-900/30 text-blue-600 dark:text-blue-400 shadow-md border border-blue-200/50 dark:border-blue-800/50'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <div className={`p-2 rounded-lg transition-all duration-200 ${
                    isActive 
                      ? `bg-gradient-to-br ${item.color} shadow-sm` 
                      : 'bg-slate-100 dark:bg-slate-700 group-hover:bg-slate-200 dark:group-hover:bg-slate-600'
                  }`}>
                    <Icon className={`w-4 h-4 ${
                      isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                    }`} />
                  </div>
                  <span className="font-medium flex-1 text-left">{item.label}</span>
                  {isActive && (
                    <ChevronRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        
        <div className="mt-8 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl border border-blue-200/50 dark:border-blue-800/50">
          <div className="text-center">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center mx-auto mb-2">
              <BarChart3 className="w-4 h-4 text-white" />
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{STORE_NAME}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Advanced inventory management
            </p>
          </div>
        </div>
      </nav>
    </div>
  );
};
