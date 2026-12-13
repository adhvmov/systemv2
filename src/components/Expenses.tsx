import { useState } from 'react';
import { Receipt, Plus, Edit, Trash2, Save, X, Zap, Fuel, Wrench, ShoppingBag } from 'lucide-react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog';
import { formatDate } from '@/lib/utils';

interface Expense {
  id: string;
  category: string;
  description: string;
  amount: number;
  date: string;
  notes?: string;
}

export const Expenses = () => {
  const [expenses, setExpenses] = useLocalStorage<Expense[]>('expenses', []);
  const [editingExpense, setEditingExpense] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<string | null>(null);
  const [settings] = useLocalStorage('settings', { language: 'en' });
  const [newExpense, setNewExpense] = useState({
    category: '',
    description: '',
    amount: 0,
    date: new Date().toISOString().split('T')[0],
    notes: '',
  });

  const texts = {
    // Page Header
    title: settings.language === 'ar' ? 'إدارة المصروفات' : 'Expenses Management',
    addExpense: settings.language === 'ar' ? 'إضافة مصروف' : 'Add Expense',
    
    // Categories
    electricity: settings.language === 'ar' ? 'الكهرباء' : 'Electricity',
    gas: settings.language === 'ar' ? 'الغاز' : 'Gas',
    damagesRepairs: settings.language === 'ar' ? 'الأضرار/الإصلاحات' : 'Damages/Repairs',
    supplies: settings.language === 'ar' ? 'المستلزمات' : 'Supplies',
    other: settings.language === 'ar' ? 'أخرى' : 'Other',
    
    // Summary Cards
    totalExpenses: settings.language === 'ar' ? 'إجمالي المصروفات' : 'Total Expenses',
    recentExpenses: settings.language === 'ar' ? 'المصروفات الأخيرة' : 'Recent Expenses',
    noExpenses: settings.language === 'ar' ? 'لا توجد مصروفات مسجلة حتى الآن' : 'No expenses recorded yet',
    
    // Form Labels
    category: settings.language === 'ar' ? 'الفئة' : 'Category',
    description: settings.language === 'ar' ? 'الوصف' : 'Description',
    amount: settings.language === 'ar' ? 'المبلغ' : 'Amount',
    date: settings.language === 'ar' ? 'التاريخ' : 'Date',
    notes: settings.language === 'ar' ? 'ملاحظات' : 'Notes',
    optional: settings.language === 'ar' ? '(اختياري)' : '(Optional)',
    
    // Placeholders
    selectCategory: settings.language === 'ar' ? 'اختر الفئة' : 'Select category',
    expenseDescription: settings.language === 'ar' ? 'وصف المصروف' : 'Expense description',
    additionalNotes: settings.language === 'ar' ? 'ملاحظات إضافية' : 'Additional notes',
    
    // Actions
    save: settings.language === 'ar' ? 'حفظ' : 'Save',
    cancel: settings.language === 'ar' ? 'إلغاء' : 'Cancel',
    edit: settings.language === 'ar' ? 'تعديل' : 'Edit',
    delete: settings.language === 'ar' ? 'حذف' : 'Delete',
    
    // Modal Titles
    addNewExpense: settings.language === 'ar' ? 'إضافة مصروف جديد' : 'Add New Expense',
    editExpense: settings.language === 'ar' ? 'تعديل المصروف' : 'Edit Expense',
    
    // Confirmation Dialog
    deleteConfirmation: settings.language === 'ar' ? 'هل أنت متأكد من حذف هذا المصروف؟ لا يمكن التراجع عن هذا الإجراء.' : 'Are you sure you want to delete this expense? This action cannot be undone.',
  };

  const expenseCategories = [
    { id: 'electricity', name: texts.electricity, icon: Zap, color: 'text-yellow-500' },
    { id: 'gas', name: texts.gas, icon: Fuel, color: 'text-blue-500' },
    { id: 'damages', name: texts.damagesRepairs, icon: Wrench, color: 'text-red-500' },
    { id: 'supplies', name: texts.supplies, icon: ShoppingBag, color: 'text-green-500' },
    { id: 'other', name: texts.other, icon: Receipt, color: 'text-gray-500' },
  ];

  const addExpense = () => {
    if (!newExpense.category || !newExpense.description || newExpense.amount <= 0) return;

    const expense: Expense = {
      id: Date.now().toString(),
      ...newExpense,
    };

    setExpenses([...expenses, expense]);
    setNewExpense({
      category: '',
      description: '',
      amount: 0,
      date: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setShowAddForm(false);
  };

  const updateExpense = (id: string, updates: Partial<Expense>) => {
    setExpenses(expenses.map(expense => expense.id === id ? { ...expense, ...updates } : expense));
    setEditingExpense(null);
  };

  const deleteExpense = (id: string) => {
      setExpenses(expenses.filter(expense => expense.id !== id));
    setExpenseToDelete(null);
  };

  const getTotalExpenses = () => {
    return expenses.reduce((sum, expense) => sum + expense.amount, 0);
  };

  const getExpensesByCategory = () => {
    const categoryTotals: Record<string, number> = {};
    expenses.forEach(expense => {
      categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount;
    });
    return categoryTotals;
  };

  const categoryTotals = getExpensesByCategory();

  return (
    <div className="space-y-6" dir={settings.language === 'ar' ? 'rtl' : 'ltr'}>
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">{texts.title}</h2>
        <Button 
          onClick={() => setShowAddForm(true)}
          className="bg-blue-600 hover:bg-blue-700"
        >
          <Plus className="w-4 h-4 mr-2" />
          {texts.addExpense}
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">{texts.totalExpenses}</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                ${getTotalExpenses().toFixed(2)}
              </p>
            </div>
            <Receipt className="w-8 h-8 text-red-500" />
          </div>
        </div>

        {expenseCategories.slice(0, 3).map(category => (
          <div key={category.id} className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{category.name}</p>
                <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">
                  ${(categoryTotals[category.id] || 0).toFixed(2)}
                </p>
              </div>
              <category.icon className={`w-8 h-8 ${category.color}`} />
            </div>
          </div>
        ))}
      </div>

      {/* Expenses List */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="p-6 border-b border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">{texts.recentExpenses}</h3>
        </div>
        
        <div className="p-6">
          {expenses.length === 0 ? (
            <div className="text-center py-8">
              <Receipt className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="text-slate-500 dark:text-slate-400">{texts.noExpenses}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {expenses.map(expense => {
                const category = expenseCategories.find(cat => cat.id === expense.category);
                const Icon = category?.icon || Receipt;
                
                return (
                  <div key={expense.id} className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-lg bg-slate-100 dark:bg-slate-700`}>
                            <Icon className={`w-5 h-5 ${category?.color || 'text-slate-500'}`} />
                          </div>
                          <div>
                            <h4 className="font-medium text-slate-800 dark:text-slate-200">{expense.description}</h4>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                          {category?.name} • {formatDate(new Date(expense.date))}
                            </p>
                            {expense.notes && (
                              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{expense.notes}</p>
                            )}
                          </div>
                        </div>
                    <div className="text-right">
                          <span className="text-lg font-semibold text-red-600 dark:text-red-400">
                            ${expense.amount.toFixed(2)}
                          </span>
                      </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Add Expense Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">{texts.addNewExpense}</h3>
            <div className="space-y-4">
              <div>
                <Label htmlFor="category">{texts.category}</Label>
                <Select value={newExpense.category} onValueChange={(value) => setNewExpense({ ...newExpense, category: value })}>
                  <SelectTrigger className="dark:bg-slate-700 dark:border-slate-600">
                    <SelectValue placeholder={texts.selectCategory} />
                  </SelectTrigger>
                  <SelectContent>
                    {expenseCategories.map(cat => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="description">{texts.description}</Label>
                <Input
                  id="description"
                  value={newExpense.description}
                  onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                  placeholder={texts.expenseDescription}
                  className="dark:bg-slate-700 dark:border-slate-600"
                />
              </div>
              <div>
                <Label htmlFor="amount">{texts.amount}</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  value={newExpense.amount}
                  onChange={(e) => setNewExpense({ ...newExpense, amount: parseFloat(e.target.value) || 0 })}
                  placeholder="0.00"
                  className="dark:bg-slate-700 dark:border-slate-600"
                />
              </div>
              <div>
                <Label htmlFor="date">{texts.date}</Label>
                <Input
                  id="date"
                  type="date"
                  value={newExpense.date}
                  onChange={(e) => setNewExpense({ ...newExpense, date: e.target.value })}
                  className="dark:bg-slate-700 dark:border-slate-600"
                />
              </div>
              <div>
                <Label htmlFor="notes">{texts.notes} {texts.optional}</Label>
                <Textarea
                  id="notes"
                  value={newExpense.notes}
                  onChange={(e) => setNewExpense({ ...newExpense, notes: e.target.value })}
                  placeholder={texts.additionalNotes}
                  className="dark:bg-slate-700 dark:border-slate-600"
                  rows={2}
                />
              </div>
              <div className="flex gap-3">
                <Button onClick={addExpense} className="flex-1">
                  <Save className="w-4 h-4 mr-2" />
                  {texts.addExpense}
                </Button>
                <Button variant="outline" onClick={() => setShowAddForm(false)} className="flex-1">
                  {texts.cancel}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog 
        open={expenseToDelete !== null} 
        onOpenChange={(open) => !open && setExpenseToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{texts.delete}</AlertDialogTitle>
            <AlertDialogDescription>
              {texts.deleteConfirmation}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setExpenseToDelete(null)}>
              {texts.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => expenseToDelete && deleteExpense(expenseToDelete)}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {texts.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
