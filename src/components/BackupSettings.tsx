import { useState, useEffect } from 'react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Settings, BackupInterval } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, Calendar, FileSpreadsheet } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { BackupService } from '@/services/backup';
import { useToast } from '@/components/ui/use-toast';
import '@/types/electron';

export const BackupSettings = () => {
  const [settings, setSettings] = useLocalStorage<Settings>('settings', {
    minStockThreshold: 5,
    language: 'en',
    backup: {
      isEnabled: false,
      interval: 'daily',
      savePath: '',
      includeExcelExport: true,
    }
  });

  const [nextBackup, setNextBackup] = useState<string>('');
  const [isBackingUp, setIsBackingUp] = useState(false);
  const { toast } = useToast();
  const backupService = BackupService.getInstance();

  const texts = {
    title: settings.language === 'ar' ? 'إعدادات النسخ الاحتياطي التلقائي' : 'Auto Backup Settings',
    enable: settings.language === 'ar' ? 'تفعيل النسخ الاحتياطي التلقائي' : 'Enable Auto Backup',
    interval: settings.language === 'ar' ? 'الفاصل الزمني' : 'Backup Interval',
    daily: settings.language === 'ar' ? 'يومياً' : 'Daily',
    weekly: settings.language === 'ar' ? 'أسبوعياً' : 'Weekly',
    monthly: settings.language === 'ar' ? 'شهرياً' : 'Monthly',
    custom: settings.language === 'ar' ? 'مخصص' : 'Custom',
    days: settings.language === 'ar' ? 'أيام' : 'days',
    savePath: settings.language === 'ar' ? 'مسار الحفظ' : 'Save Path',
    browse: settings.language === 'ar' ? 'تصفح' : 'Browse',
    includeExcel: settings.language === 'ar' ? 'تضمين تصدير Excel' : 'Include Excel Export',
    nextBackup: settings.language === 'ar' ? 'النسخ الاحتياطي التالي' : 'Next Backup',
    lastBackup: settings.language === 'ar' ? 'آخر نسخة احتياطية' : 'Last Backup',
    save: settings.language === 'ar' ? 'حفظ التغييرات' : 'Save Changes',
    backupNow: settings.language === 'ar' ? 'نسخ احتياطي الآن' : 'Backup Now',
    backupSuccess: settings.language === 'ar' ? 'تم النسخ الاحتياطي بنجاح' : 'Backup completed successfully',
    backupError: settings.language === 'ar' ? 'فشل النسخ الاحتياطي' : 'Backup failed',
    selectFolder: settings.language === 'ar' ? 'اختر مجلد الحفظ' : 'Select backup folder',
  };

  useEffect(() => {
    calculateNextBackup();
  }, [settings.backup.interval, settings.backup.customDays, settings.backup.lastBackup]);

  useEffect(() => {
    if (settings.backup.isEnabled && settings.backup.savePath) {
      backupService.startAutoBackup(settings);
    } else {
      backupService.stopAutoBackup();
    }

    return () => {
      backupService.stopAutoBackup();
    };
  }, [settings.backup.isEnabled, settings.backup.interval, settings.backup.customDays, settings.backup.savePath]);

  const calculateNextBackup = () => {
    if (!settings.backup.isEnabled) {
      setNextBackup('');
      return;
    }

    const lastBackup = settings.backup.lastBackup ? new Date(settings.backup.lastBackup) : new Date();
    let nextDate = new Date(lastBackup);

    switch (settings.backup.interval) {
      case 'daily':
        nextDate.setDate(nextDate.getDate() + 1);
        break;
      case 'weekly':
        nextDate.setDate(nextDate.getDate() + 7);
        break;
      case 'monthly':
        nextDate.setMonth(nextDate.getMonth() + 1);
        break;
      case 'custom':
        nextDate.setDate(nextDate.getDate() + (settings.backup.customDays || 1));
        break;
    }

    setNextBackup(nextDate.toISOString());
  };

  const handleBrowse = async () => {
    try {
      const result = await window.electron.backup.selectDirectory();
      
      if (!result.canceled && result.filePaths.length > 0) {
        updateSettings({ savePath: result.filePaths[0] });
      }
    } catch (error) {
      console.error('Error selecting folder:', error);
      toast({
        title: settings.language === 'ar' ? 'فشل في اختيار المجلد' : 'Failed to select folder',
        variant: 'destructive',
      });
    }
  };

  const handleBackupNow = async () => {
    if (!settings.backup.savePath) return;

    setIsBackingUp(true);
    try {
      await backupService.performBackup(settings);
      toast({
        title: texts.backupSuccess,
        variant: 'default',
      });
      calculateNextBackup();
    } catch (error) {
      console.error('Backup failed:', error);
      toast({
        title: texts.backupError,
        variant: 'destructive',
      });
    } finally {
      setIsBackingUp(false);
    }
  };

  const updateSettings = (updates: Partial<Settings['backup']>) => {
    setSettings(prev => ({
      ...prev,
      backup: {
        ...prev.backup,
        ...updates
      }
    }));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600">
            <Save className="w-5 h-5 text-white" />
          </div>
          {texts.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between">
          <Label htmlFor="auto-backup">{texts.enable}</Label>
          <Switch
            id="auto-backup"
            checked={settings.backup.isEnabled}
            onCheckedChange={(checked) => updateSettings({ isEnabled: checked })}
          />
        </div>

        <div className="space-y-2">
          <Label>{texts.interval}</Label>
          <Select
            value={settings.backup.interval}
            onValueChange={(value: BackupInterval) => updateSettings({ interval: value })}
            disabled={!settings.backup.isEnabled}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="daily">{texts.daily}</SelectItem>
              <SelectItem value="weekly">{texts.weekly}</SelectItem>
              <SelectItem value="monthly">{texts.monthly}</SelectItem>
              <SelectItem value="custom">{texts.custom}</SelectItem>
            </SelectContent>
          </Select>

          {settings.backup.interval === 'custom' && (
            <div className="flex items-center gap-2 mt-2">
              <Input
                type="number"
                min="1"
                value={settings.backup.customDays || 1}
                onChange={(e) => updateSettings({ customDays: parseInt(e.target.value) || 1 })}
                disabled={!settings.backup.isEnabled}
                className="w-24"
              />
              <span className="text-sm text-slate-500">{texts.days}</span>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label>{texts.savePath}</Label>
          <div className="flex gap-2">
            <Input
              value={settings.backup.savePath}
              onChange={(e) => updateSettings({ savePath: e.target.value })}
              disabled={!settings.backup.isEnabled}
              placeholder="C:\Backups"
            />
            <Button
              variant="outline"
              onClick={handleBrowse}
              disabled={!settings.backup.isEnabled}
            >
              {texts.browse}
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="excel-export">{texts.includeExcel}</Label>
          <Switch
            id="excel-export"
            checked={settings.backup.includeExcelExport}
            onCheckedChange={(checked) => updateSettings({ includeExcelExport: checked })}
            disabled={!settings.backup.isEnabled}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
          <div className="space-y-1">
            <Label className="text-sm text-slate-500">{texts.nextBackup}</Label>
            <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
              <Calendar className="w-4 h-4" />
              {nextBackup ? formatDate(new Date(nextBackup)) : '-'}
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-sm text-slate-500">{texts.lastBackup}</Label>
            <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
              <Calendar className="w-4 h-4" />
              {settings.backup.lastBackup ? formatDate(new Date(settings.backup.lastBackup)) : '-'}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button
            variant="outline"
            onClick={handleBackupNow}
            disabled={!settings.backup.isEnabled || !settings.backup.savePath || isBackingUp}
          >
            <Save className="w-4 h-4 mr-2" />
            {isBackingUp ? '...' : texts.backupNow}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}; 