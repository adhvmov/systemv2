import { useState } from 'react';
import { Calendar, Plus, Edit, Trash2, Save, X } from 'lucide-react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { formatDate } from '@/lib/utils';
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

interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

export const NotesCalendar = () => {
  const [notes, setNotes] = useLocalStorage<Note[]>('notes', []);
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [newNote, setNewNote] = useState({ title: '', content: '' });
  const [showAddForm, setShowAddForm] = useState(false);
  const [noteToDelete, setNoteToDelete] = useState<string | null>(null);
  const [settings] = useLocalStorage('settings', { language: 'en' });

  const texts = {
    // Page Header
    title: settings.language === 'ar' ? 'الملاحظات' : 'Notes',
    addNote: settings.language === 'ar' ? 'إضافة ملاحظة' : 'Add Note',
    
    // Empty State
    noNotes: settings.language === 'ar' ? 'لا توجد ملاحظات حتى الآن' : 'No notes yet',
    addFirstNote: settings.language === 'ar' ? 'إضافة ملاحظة جديدة' : 'Add a Note',
    
    // Note Actions
    edit: settings.language === 'ar' ? 'تعديل' : 'Edit',
    delete: settings.language === 'ar' ? 'حذف' : 'Delete',
    save: settings.language === 'ar' ? 'حفظ' : 'Save',
    cancel: settings.language === 'ar' ? 'إلغاء' : 'Cancel',
    
    // Add/Edit Form
    addNewNote: settings.language === 'ar' ? 'إضافة ملاحظة جديدة' : 'Add New Note',
    editNote: settings.language === 'ar' ? 'تعديل الملاحظة' : 'Edit Note',
    titleLabel: settings.language === 'ar' ? 'العنوان' : 'Title',
    titlePlaceholder: settings.language === 'ar' ? 'عنوان الملاحظة' : 'Note title',
    contentLabel: settings.language === 'ar' ? 'المحتوى' : 'Content',
    contentPlaceholder: settings.language === 'ar' ? 'محتوى الملاحظة' : 'Note content',
    saveNote: settings.language === 'ar' ? 'حفظ الملاحظة' : 'Save Note',
    
    // Confirmation
    deleteConfirmation: settings.language === 'ar' ? 'هل أنت متأكد من حذف هذه الملاحظة؟ لا يمكن التراجع عن هذا الإجراء.' : 'Are you sure you want to delete this note? This action cannot be undone.',
    
    // Validation
    titleRequired: settings.language === 'ar' ? 'العنوان مطلوب' : 'Title is required',
    contentRequired: settings.language === 'ar' ? 'المحتوى مطلوب' : 'Content is required',
  };

  const addNote = () => {
    if (!newNote.title.trim() || !newNote.content.trim()) return;

    const note: Note = {
      id: Date.now().toString(),
      title: newNote.title,
      content: newNote.content,
      createdAt: new Date().toISOString(),
    };

    setNotes([...notes, note]);
    setNewNote({ title: '', content: '' });
    setShowAddForm(false);
  };

  const updateNote = (id: string, updates: Partial<Note>) => {
    setNotes(notes.map(note => note.id === id ? { ...note, ...updates } : note));
    setEditingNote(null);
  };

  const deleteNote = (id: string) => {
      setNotes(notes.filter(note => note.id !== id));
    setNoteToDelete(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">{texts.title}</h2>
        <Button 
          onClick={() => setShowAddForm(true)}
          className="bg-blue-600 hover:bg-blue-700"
        >
          <Plus className="w-4 h-4 mr-2" />
          {texts.addNote}
        </Button>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
        {/* Notes List */}
        <div className="space-y-4">
          {notes.length === 0 ? (
            <div className="text-center py-8 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-dashed border-slate-200 dark:border-slate-700">
              <Calendar className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="text-slate-500 dark:text-slate-400">{texts.noNotes}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAddForm(true)}
                className="mt-4"
              >
                <Plus className="w-4 h-4 mr-2" />
                {texts.addFirstNote}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {notes.map(note => (
                <Card key={note.id} className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="font-medium text-slate-800 dark:text-slate-200">
                        {note.title}
                      </h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {formatDate(note.createdAt)}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingNote(note.id)}
                        className="hover:bg-slate-200/50 dark:hover:bg-slate-700/50"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setNoteToDelete(note.id)}
                        className="hover:bg-red-100 dark:hover:bg-red-900/20 text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  {editingNote === note.id ? (
                    <div className="space-y-3">
                      <Input
                        value={note.title}
                        onChange={(e) => updateNote(note.id, { title: e.target.value })}
                        className="dark:bg-slate-700 dark:border-slate-600"
                        placeholder={texts.titlePlaceholder}
                      />
                      <Textarea
                        value={note.content}
                        onChange={(e) => updateNote(note.id, { content: e.target.value })}
                        className="dark:bg-slate-700 dark:border-slate-600"
                        placeholder={texts.contentPlaceholder}
                        rows={3}
                      />
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => setEditingNote(null)}>
                          <Save className="w-4 h-4 mr-1" />
                          {texts.save}
                        </Button>
                        <Button variant="cancel" size="sm" onClick={() => setEditingNote(null)}>
                          <X className="w-4 h-4 mr-1" />
                          {texts.cancel}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-slate-600 dark:text-slate-400 whitespace-pre-wrap">{note.content}</p>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add Note Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
              {texts.addNewNote}
            </h3>
            <div className="space-y-4">
              <div>
                <Label htmlFor="title" className="text-slate-700 dark:text-slate-200">
                  {texts.titleLabel}
                </Label>
                <Input
                  id="title"
                  value={newNote.title}
                  onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
                  placeholder={texts.titlePlaceholder}
                  className="dark:bg-slate-700 dark:border-slate-600"
                />
              </div>
              <div>
                <Label htmlFor="content" className="text-slate-700 dark:text-slate-200">
                  {texts.contentLabel}
                </Label>
                <Textarea
                  id="content"
                  value={newNote.content}
                  onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
                  placeholder={texts.contentPlaceholder}
                  className="dark:bg-slate-700 dark:border-slate-600"
                  rows={4}
                />
              </div>
              <div className="flex gap-3">
                <Button onClick={addNote} className="flex-1">
                  <Save className="w-4 h-4 mr-2" />
                  {texts.saveNote}
                </Button>
                <Button variant="cancel" onClick={() => setShowAddForm(false)} className="flex-1">
                  {texts.cancel}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog 
        open={noteToDelete !== null} 
        onOpenChange={(open) => !open && setNoteToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{texts.delete}</AlertDialogTitle>
            <AlertDialogDescription>
              {texts.deleteConfirmation}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setNoteToDelete(null)}>
              {texts.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => noteToDelete && deleteNote(noteToDelete)}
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
