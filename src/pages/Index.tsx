import { useState } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { Dashboard } from '@/components/Dashboard';
import { Products } from '@/components/Products';
import { Sales } from '@/components/Sales';
import { Suppliers } from '@/components/Suppliers';
import { Returns } from '@/components/Returns';
import { Debtors } from '@/components/Debtors';
import { Reports } from '@/components/Reports';
import { Settings } from '@/components/Settings';
import { NotesCalendar } from '@/components/NotesCalendar';
import { Expenses } from '@/components/Expenses';
import { ProfitStatistics } from '@/components/ProfitStatistics';
import { DarkModeToggle } from '@/components/DarkModeToggle';
import { NotificationCenter } from '@/components/NotificationCenter';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Button } from '@/components/ui/button';
import { FileText } from 'lucide-react';
import { printDailyReport } from '@/services/dailyReport';
import { useToast } from '@/components/ui/use-toast';
import { Settings as SettingsType } from '@/types';

export type Page = 'dashboard' | 'products' | 'sales' | 'suppliers' | 'returns' | 'debtors' | 'reports' | 'settings' | 'notes' | 'expenses' | 'profit';

const Index = () => {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [darkMode, setDarkMode] = useLocalStorage('darkMode', false);
  const [settings] = useLocalStorage<SettingsType>('settings', {
    minStockThreshold: 5,
    language: 'en',
    backup: {
      isEnabled: false,
      interval: 'daily',
      savePath: '',
      includeExcelExport: true,
    }
  });

  const { toast } = useToast();

  const handleQuickDailyReport = async () => {
    try {
      await printDailyReport('en');
      toast({ title: 'Report sent to printer', description: 'Printing in progress...' });
    } catch (error) {
      console.error('Quick print error:', error);
      toast({ variant: 'destructive', title: 'Print Error', description: 'Could not print daily report. Check printer connection.' });
    }
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard setCurrentPage={(page: Page) => setCurrentPage(page)} />;
      case 'products':
        return <Products />;
      case 'sales':
        return <Sales />;
      case 'suppliers':
        return <Suppliers />;
      case 'returns':
        return <Returns />;
      case 'debtors':
        return <Debtors />;
      case 'notes':
        return <NotesCalendar />;
      case 'expenses':
        return <Expenses />;
      case 'profit':
        return <ProfitStatistics />;
      case 'reports':
        return <Reports />;
      case 'settings':
        return <Settings darkMode={darkMode} setDarkMode={setDarkMode} />;
      default:
        return <Dashboard setCurrentPage={(page: Page) => setCurrentPage(page)} />;
    }
  };

  const getPageTitle = () => {
    const titles = {
      dashboard: settings.language === 'ar' ? 'لوحة التحكم' : 'Dashboard',
      products: settings.language === 'ar' ? 'المنتجات' : 'Products',
      sales: settings.language === 'ar' ? 'المبيعات' : 'Sales',
      suppliers: settings.language === 'ar' ? 'الموردين' : 'Suppliers',
      returns: settings.language === 'ar' ? 'المرتجعات' : 'Returns',
      debtors: settings.language === 'ar' ? 'المدينون' : 'Debtors',
      notes: settings.language === 'ar' ? 'الملاحظات والتقويم' : 'Notes & Calendar',
      expenses: settings.language === 'ar' ? 'المصروفات' : 'Expenses',
      profit: settings.language === 'ar' ? 'الأرباح والإحصائيات' : 'Profit & Statistics',
      reports: settings.language === 'ar' ? 'التقارير' : 'Reports',
      settings: settings.language === 'ar' ? 'الإعدادات' : 'Settings',
    };
    return titles[currentPage] || titles.dashboard;
  };

  const getPageDescription = () => {
    const descriptions = {
      dashboard: settings.language === 'ar' ? 'نظرة عامة على نظام المخزون' : 'Overview of your inventory system',
      products: settings.language === 'ar' ? 'إدارة كتالوج المنتجات' : 'Manage your product catalog',
      sales: settings.language === 'ar' ? 'معالجة معاملات العملاء' : 'Process customer transactions',
      suppliers: settings.language === 'ar' ? 'إدارة علاقات الموردين' : 'Manage supplier relationships',
      returns: settings.language === 'ar' ? 'معالجة مرتجعات المنتجات' : 'Handle product returns',
      debtors: settings.language === 'ar' ? 'تتبع مدفوعات العملاء الآجلة' : 'Track customer credit payments',
      notes: settings.language === 'ar' ? 'إدارة الملاحظات وأحداث التقويم' : 'Manage notes and calendar events',
      expenses: settings.language === 'ar' ? 'تتبع مصروفات العمل' : 'Track business expenses',
      profit: settings.language === 'ar' ? 'عرض الأرباح والإحصاءات المالية' : 'View profit and financial statistics',
      reports: settings.language === 'ar' ? 'تحليلات الأعمال والرؤى' : 'Business analytics and insights',
      settings: settings.language === 'ar' ? 'إعدادات التطبيق' : 'Application configuration',
    };
    return descriptions[currentPage] || descriptions.dashboard;
  };

  return (
    <div className={`min-h-screen flex w-full ${darkMode ? 'dark' : ''}`}>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 transition-all duration-500">
        <Sidebar currentPage={currentPage} setCurrentPage={setCurrentPage} />
        <div className="flex-1 flex flex-col">
          <header className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-700/50 px-6 py-4 flex justify-between items-center shadow-sm sticky top-0 z-10">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 dark:from-slate-200 dark:to-slate-400 bg-clip-text text-transparent">
                {getPageTitle()}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {getPageDescription()}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-2 bg-white dark:bg-slate-800"
                onClick={handleQuickDailyReport}
              >
                <FileText className="w-4 h-4" />
                {settings.language === 'ar' ? 'التقارير اليومية' : 'Daily Reports'}
              </Button>
              <NotificationCenter setCurrentPage={setCurrentPage} />
              <DarkModeToggle darkMode={darkMode} setDarkMode={setDarkMode} />
            </div>
          </header>
          <main className="flex-1 p-6 overflow-auto">
            <div className="max-w-7xl mx-auto">
              {renderPage()}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default Index;
