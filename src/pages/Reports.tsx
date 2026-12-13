import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Settings } from '@/types';
import { DailySalesReport } from '@/components/DailySalesReport';
import { FileText, TrendingUp, Receipt, Calendar } from 'lucide-react';

export const Reports = () => {
  const [settings] = useLocalStorage<Settings>('settings', {
    minStockThreshold: 5,
    language: 'en',
    backup: {
      isEnabled: false,
      interval: 'daily',
      savePath: '',
      includeExcelExport: true,
    }
  });

  return (
    <div className="container mx-auto p-4 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
          {settings.language === 'ar' ? 'تقارير الأعمال' : 'Business Reports'}
        </h1>
        <p className="text-slate-600 dark:text-slate-400 text-lg">
          {settings.language === 'ar' 
            ? 'تتبع أداء عملك من خلال التقارير والتحليلات التفصيلية'
            : 'Track your business performance with detailed reports and analytics'}
        </p>
      </div>

      {/* Report Types */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-6 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200/50 dark:border-slate-700/50 hover:shadow-xl transition-all duration-200">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-200">
                {settings.language === 'ar' ? 'المبيعات اليومية' : 'Daily Sales'}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {settings.language === 'ar' ? 'معاملات اليوم' : "Today's transactions"}
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200/50 dark:border-slate-700/50 opacity-50 cursor-not-allowed">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-200">
                {settings.language === 'ar' ? 'التحليلات' : 'Analytics'}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {settings.language === 'ar' ? 'قريباً' : 'Coming soon'}
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200/50 dark:border-slate-700/50 opacity-50 cursor-not-allowed">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-lg bg-gradient-to-br from-green-500 to-green-600">
              <Receipt className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-200">
                {settings.language === 'ar' ? 'المصروفات' : 'Expenses'}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {settings.language === 'ar' ? 'قريباً' : 'Coming soon'}
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200/50 dark:border-slate-700/50 opacity-50 cursor-not-allowed">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-lg bg-gradient-to-br from-orange-500 to-orange-600">
              <Calendar className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-200">
                {settings.language === 'ar' ? 'التقرير الشهري' : 'Monthly'}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {settings.language === 'ar' ? 'قريباً' : 'Coming soon'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Report Content */}
      <div className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-xl rounded-xl p-6 shadow-lg border border-slate-200/50 dark:border-slate-700/50">
        <DailySalesReport language={settings.language as 'en' | 'ar'} />
      </div>
    </div>
  );
}; 