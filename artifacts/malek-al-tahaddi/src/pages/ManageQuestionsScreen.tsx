import { useState, useRef } from 'react';
import {
  ArrowRight, Plus, Trash2, Edit3, Check, X, ChevronDown, ChevronUp,
  ImageIcon, Link, CheckCircle, BookOpen, Star, Copy, Pencil,
  List, ChevronRight, AlertTriangle, ToggleLeft, ToggleRight, Music
} from 'lucide-react';
import type { Question, QuestionBank } from '../types';

interface Props {
  questions: Question[];
  questionBanks: QuestionBank[];
  activeBankIds: string[];
  onAdd: (q: Omit<Question, 'id'>, bankId?: string) => void;
  onUpdate: (id: string, q: Partial<Question>, bankId?: string) => void;
  onDelete: (id: string, bankId?: string) => void;
  onAddBank: (name: string) => void;
  onRenameBank: (bankId: string, name: string) => void;
  onDeleteBank: (bankId: string) => void;
  onDeleteAllBanks: () => void;
  onDuplicateBank: (bankId: string) => void;
  onToggleActiveBank: (bankId: string) => void;
  onBack: () => void;
}

type CorrectKey = 'A' | 'B' | 'C' | 'D';
const EMPTY_FORM: { text: string; options: Record<CorrectKey, string>; correct: CorrectKey; category: string; imageUrl: string; audioUrl: string } = {
  text: '',
  options: { A: '', B: '', C: '', D: '' },
  correct: 'A',
  category: '',
  imageUrl: '',
  audioUrl: ''
};

type View = 'bank-list' | 'bank-detail';

export function ManageQuestionsScreen({
  questions, questionBanks, activeBankIds,
  onAdd, onUpdate, onDelete,
  onAddBank, onRenameBank, onDeleteBank, onDeleteAllBanks, onDuplicateBank, onToggleActiveBank,
  onBack
}: Props) {
  const [view, setView] = useState<View>('bank-list');
  const [selectedBankId, setSelectedBankId] = useState<string>(activeBankIds[0] ?? questionBanks[0]?.id ?? '');
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM, options: { ...EMPTY_FORM.options } });
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [imageMode, setImageMode] = useState<'url' | 'upload'>('url');
  const [imageSuccess, setImageSuccess] = useState(false);
  const imageFileRef = useRef<HTMLInputElement>(null);
  const [audioMode, setAudioMode] = useState<'url' | 'upload'>('url');
  const [audioSuccess, setAudioSuccess] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioFileRef = useRef<HTMLInputElement>(null);

  const [showAddBank, setShowAddBank] = useState(false);
  const [newBankName, setNewBankName] = useState('');
  const [renamingBankId, setRenamingBankId] = useState<string | null>(null);
  const [renameBankName, setRenameBankName] = useState('');
  const [deletingBankId, setDeletingBankId] = useState<string | null>(null);

  const selectedBank = questionBanks.find(b => b.id === selectedBankId) ?? questionBanks[0];
  const bankQuestions = selectedBank?.questions ?? [];

  function openBank(bankId: string) {
    setSelectedBankId(bankId);
    setView('bank-detail');
    setShowAddForm(false);
    setEditingId(null);
    setExpandedId(null);
  }

  function handleSave() {
    if (!form.text.trim() || !form.options.A || !form.options.B || !form.options.C || !form.options.D) return;
    if (editingId) {
      onUpdate(editingId, form, selectedBankId);
      setEditingId(null);
    } else {
      onAdd(form, selectedBankId);
      setShowAddForm(false);
    }
    setForm({ ...EMPTY_FORM, options: { ...EMPTY_FORM.options } });
  }

  function handleEdit(q: Question) {
    setForm({ text: q.text, options: { ...q.options }, correct: q.correct, category: q.category ?? '', imageUrl: q.imageUrl ?? '', audioUrl: q.audioUrl ?? '' });
    setEditingId(q.id);
    setShowAddForm(false);
  }

  function handleCancel() {
    setEditingId(null);
    setShowAddForm(false);
    setForm({ ...EMPTY_FORM, options: { ...EMPTY_FORM.options } });
  }

  function handleImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      setForm(f => ({ ...f, imageUrl: ev.target?.result as string }));
      setImageSuccess(true);
      setTimeout(() => setImageSuccess(false), 3000);
      if (imageFileRef.current) imageFileRef.current.value = '';
    };
    reader.readAsDataURL(file);
  }

  function handleAudioFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    // Server caps JSON body at 5MB; base64 inflates ~33%, so cap raw audio at ~3.5MB.
    const MAX_BYTES = 3.5 * 1024 * 1024;
    if (file.size > MAX_BYTES) {
      setAudioError('الملف كبير جداً (الحد الأقصى 3.5 ميجا). استخدم رابطاً خارجياً للملفات الأكبر.');
      setTimeout(() => setAudioError(null), 5000);
      if (audioFileRef.current) audioFileRef.current.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = ev => {
      setForm(f => ({ ...f, audioUrl: ev.target?.result as string }));
      setAudioSuccess(true);
      setAudioError(null);
      setTimeout(() => setAudioSuccess(false), 3000);
      if (audioFileRef.current) audioFileRef.current.value = '';
    };
    reader.readAsDataURL(file);
  }

  function handleAddBank() {
    if (!newBankName.trim()) return;
    onAddBank(newBankName.trim());
    setNewBankName('');
    setShowAddBank(false);
  }

  function handleStartRename(bank: QuestionBank) {
    setRenamingBankId(bank.id);
    setRenameBankName(bank.name);
  }

  function handleSaveRename() {
    if (renamingBankId && renameBankName.trim()) {
      onRenameBank(renamingBankId, renameBankName.trim());
    }
    setRenamingBankId(null);
    setRenameBankName('');
  }

  function handleDeleteBank(bankId: string) {
    if (questionBanks.length <= 1) return;
    onDeleteBank(bankId);
    setDeletingBankId(null);
    if (selectedBankId === bankId) {
      const remaining = questionBanks.find(b => b.id !== bankId);
      if (remaining) setSelectedBankId(remaining.id);
    }
  }

  function handleDeleteAll() {
    onDeleteAllBanks();
    setConfirmDeleteAll(false);
    setSelectedBankId('');
  }

  function renderQuestionForm() { return (
    <div className="card-glow rounded-2xl p-4 flex flex-col gap-3 border-2 border-blue-500/30">
      <div>
        <label className="text-muted-foreground text-xs font-bold mb-1 block">نص السؤال</label>
        <textarea
          value={form.text}
          onChange={e => setForm(f => ({ ...f, text: e.target.value }))}
          className="w-full bg-background border border-input rounded-xl px-3 py-2.5 text-white text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          rows={2}
          placeholder="اكتب السؤال هنا..."
        />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-muted-foreground text-xs font-bold flex items-center gap-1">
          <ImageIcon className="w-3 h-3" /> صورة السؤال (اختياري)
        </label>
        {imageSuccess && (
          <div className="flex items-center gap-2 bg-emerald-500/20 border border-emerald-500/40 rounded-xl px-3 py-2.5">
            <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <p className="text-emerald-300 font-bold text-sm">تم رفع الصورة بنجاح!</p>
          </div>
        )}
        {form.imageUrl && (
          <div className="rounded-xl overflow-hidden border-2 border-emerald-500/40 bg-black/20">
            <img src={form.imageUrl} alt="preview" className="w-full max-h-56 object-contain"
              onError={e => { (e.target as HTMLImageElement).parentElement!.style.display = 'none'; }} />
          </div>
        )}
        <div className="flex gap-2">
          <button onClick={() => setImageMode('url')} className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 border transition-all ${imageMode === 'url' ? 'border-blue-500 bg-blue-600/20 text-blue-300' : 'border-border bg-card text-muted-foreground'}`}>
            <Link className="w-3 h-3" /> رابط
          </button>
          <button onClick={() => { setImageMode('upload'); imageFileRef.current?.click(); }} className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 border transition-all ${imageMode === 'upload' ? 'border-blue-500 bg-blue-600/20 text-blue-300' : 'border-border bg-card text-muted-foreground'}`}>
            <ImageIcon className="w-3 h-3" /> رفع صورة
          </button>
        </div>
        <input ref={imageFileRef} type="file" accept="image/*" className="hidden" onChange={handleImageFile} />
        {imageMode === 'url' && (
          <input type="url" value={form.imageUrl.startsWith('data:') ? '' : form.imageUrl}
            onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))}
            className="w-full bg-background border border-input rounded-xl px-3 py-2 text-white text-sm font-bold text-left focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="https://example.com/image.jpg" dir="ltr" />
        )}
        {form.imageUrl && (
          <button onClick={() => setForm(f => ({ ...f, imageUrl: '' }))} className="text-red-400 text-xs font-bold text-right">حذف الصورة</button>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-muted-foreground text-xs font-bold flex items-center gap-1">
          <Music className="w-3 h-3" /> مقطع صوتي MP3 (اختياري)
        </label>
        {audioSuccess && (
          <div className="flex items-center gap-2 bg-emerald-500/20 border border-emerald-500/40 rounded-xl px-3 py-2.5">
            <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <p className="text-emerald-300 font-bold text-sm">تم رفع المقطع الصوتي بنجاح!</p>
          </div>
        )}
        {audioError && (
          <div className="flex items-center gap-2 bg-red-500/20 border border-red-500/40 rounded-xl px-3 py-2.5">
            <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <p className="text-red-300 font-bold text-sm">{audioError}</p>
          </div>
        )}
        {form.audioUrl && (
          <div className="rounded-xl border-2 border-emerald-500/40 bg-black/20 px-3 py-2">
            <audio src={form.audioUrl} controls preload="metadata" className="w-full h-10" />
          </div>
        )}
        <div className="flex gap-2">
          <button onClick={() => setAudioMode('url')} className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 border transition-all ${audioMode === 'url' ? 'border-blue-500 bg-blue-600/20 text-blue-300' : 'border-border bg-card text-muted-foreground'}`}>
            <Link className="w-3 h-3" /> رابط
          </button>
          <button onClick={() => { setAudioMode('upload'); audioFileRef.current?.click(); }} className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 border transition-all ${audioMode === 'upload' ? 'border-blue-500 bg-blue-600/20 text-blue-300' : 'border-border bg-card text-muted-foreground'}`}>
            <Music className="w-3 h-3" /> رفع MP3
          </button>
        </div>
        <input ref={audioFileRef} type="file" accept="audio/mpeg,audio/mp3,audio/*" className="hidden" onChange={handleAudioFile} />
        {audioMode === 'url' && (
          <input type="url" value={form.audioUrl.startsWith('data:') ? '' : form.audioUrl}
            onChange={e => setForm(f => ({ ...f, audioUrl: e.target.value }))}
            className="w-full bg-background border border-input rounded-xl px-3 py-2 text-white text-sm font-bold text-left focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="https://example.com/audio.mp3" dir="ltr" />
        )}
        {form.audioUrl && (
          <button onClick={() => setForm(f => ({ ...f, audioUrl: '' }))} className="text-red-400 text-xs font-bold text-right">حذف المقطع الصوتي</button>
        )}
      </div>

      {(['A', 'B', 'C', 'D'] as const).map(k => (
        <div key={k} className="flex items-center gap-2">
          <button onClick={() => setForm(f => ({ ...f, correct: k }))}
            className={`w-8 h-8 flex-shrink-0 rounded-lg font-black text-sm transition-all ${form.correct === k ? 'bg-emerald-500 text-white' : 'bg-card border border-border text-muted-foreground'}`}>
            {k}
          </button>
          <input value={form.options[k]}
            onChange={e => setForm(f => ({ ...f, options: { ...f.options, [k]: e.target.value } }))}
            className="flex-1 bg-background border border-input rounded-xl px-3 py-2 text-white text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder={`الخيار ${k}`} />
        </div>
      ))}

      <input value={form.category}
        onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
        className="w-full bg-background border border-input rounded-xl px-3 py-2 text-white text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
        placeholder="الفئة (اختياري)" />

      <div className="flex gap-2">
        <button onClick={handleSave} className="flex-1 py-3 rounded-xl bg-blue-600 text-white font-black flex items-center justify-center gap-2 active:scale-95">
          <Check className="w-4 h-4" /> حفظ
        </button>
        <button onClick={handleCancel} className="flex-1 py-3 rounded-xl bg-card border border-border text-muted-foreground font-black flex items-center justify-center gap-2 active:scale-95">
          <X className="w-4 h-4" /> إلغاء
        </button>
      </div>
    </div>
  ); }

  if (view === 'bank-list') {
    return (
      <div className="min-h-screen bg-electric flex flex-col p-4 pb-10">
        <div className="w-full max-w-3xl mx-auto flex flex-col gap-4">

          <div className="flex items-center gap-3 pt-4 pb-2">
            <button onClick={onBack} className="p-2 rounded-xl bg-card border border-border active:scale-95">
              <ArrowRight className="w-5 h-5 text-white" />
            </button>
            <div className="flex-1">
              <h2 className="text-xl font-black text-white">قوائم الأسئلة</h2>
              <p className="text-muted-foreground text-xs font-bold">
                {questionBanks.length} قائمة · {activeBankIds.length} نشطة
              </p>
            </div>
            <button
              onClick={() => setConfirmDeleteAll(true)}
              className="p-2 rounded-xl bg-red-600/15 border border-red-500/30 active:scale-95"
              title="حذف جميع القوائم"
            >
              <Trash2 className="w-4 h-4 text-red-400" />
            </button>
            <button
              onClick={() => setShowAddBank(true)}
              className="p-2 rounded-xl bg-blue-600/20 border border-blue-500/40 active:scale-95"
            >
              <Plus className="w-5 h-5 text-blue-300" />
            </button>
          </div>

          {/* Confirm delete all */}
          {confirmDeleteAll && (
            <div className="card-glow rounded-2xl p-4 flex flex-col gap-3 border-2 border-red-500/40">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
                <p className="text-white font-black text-sm">حذف جميع القوائم؟</p>
              </div>
              <p className="text-muted-foreground text-xs font-bold leading-relaxed">
                سيتم حذف جميع القوائم وأسئلتها نهائياً وإنشاء قائمة فارغة جديدة.
              </p>
              <div className="flex gap-2">
                <button onClick={handleDeleteAll} className="flex-1 py-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-300 font-black flex items-center justify-center gap-2 active:scale-95">
                  <Trash2 className="w-4 h-4" /> حذف الكل
                </button>
                <button onClick={() => setConfirmDeleteAll(false)} className="flex-1 py-3 rounded-xl bg-card border border-border text-muted-foreground font-black flex items-center justify-center gap-2 active:scale-95">
                  <X className="w-4 h-4" /> إلغاء
                </button>
              </div>
            </div>
          )}

          {showAddBank && (
            <div className="card-glow rounded-2xl p-4 flex flex-col gap-3 border-2 border-blue-500/30">
              <label className="text-white font-black text-sm">اسم القائمة الجديدة</label>
              <input
                value={newBankName}
                onChange={e => setNewBankName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAddBank()}
                autoFocus
                className="w-full bg-background border border-input rounded-xl px-3 py-2.5 text-white text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="مثال: أسئلة الجغرافيا"
              />
              <div className="flex gap-2">
                <button onClick={handleAddBank} className="flex-1 py-3 rounded-xl bg-blue-600 text-white font-black flex items-center justify-center gap-2 active:scale-95">
                  <Check className="w-4 h-4" /> إنشاء
                </button>
                <button onClick={() => { setShowAddBank(false); setNewBankName(''); }} className="flex-1 py-3 rounded-xl bg-card border border-border text-muted-foreground font-black flex items-center justify-center gap-2 active:scale-95">
                  <X className="w-4 h-4" /> إلغاء
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3">
            {questionBanks.map(bank => (
              <div key={bank.id}>
                {renamingBankId === bank.id ? (
                  <div className="card-glow rounded-2xl p-4 flex flex-col gap-3 border-2 border-yellow-500/30">
                    <label className="text-white font-black text-sm">تعديل اسم القائمة</label>
                    <input
                      value={renameBankName}
                      onChange={e => setRenameBankName(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleSaveRename()}
                      autoFocus
                      className="w-full bg-background border border-input rounded-xl px-3 py-2.5 text-white text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-yellow-500"
                    />
                    <div className="flex gap-2">
                      <button onClick={handleSaveRename} className="flex-1 py-3 rounded-xl bg-yellow-600/30 border border-yellow-500/40 text-yellow-300 font-black flex items-center justify-center gap-2 active:scale-95">
                        <Check className="w-4 h-4" /> حفظ
                      </button>
                      <button onClick={() => setRenamingBankId(null)} className="flex-1 py-3 rounded-xl bg-card border border-border text-muted-foreground font-black flex items-center justify-center gap-2 active:scale-95">
                        <X className="w-4 h-4" /> إلغاء
                      </button>
                    </div>
                  </div>
                ) : deletingBankId === bank.id ? (
                  <div className="card-glow rounded-2xl p-4 flex flex-col gap-3 border-2 border-red-500/40">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
                      <p className="text-white font-black text-sm">حذف قائمة "{bank.name}"؟</p>
                    </div>
                    <p className="text-muted-foreground text-xs font-bold">
                      سيتم حذف {bank.questions.length} سؤال بشكل نهائي.
                      {questionBanks.length <= 1 && ' لا يمكن حذف القائمة الوحيدة.'}
                    </p>
                    <div className="flex gap-2">
                      {questionBanks.length > 1 && (
                        <button onClick={() => handleDeleteBank(bank.id)} className="flex-1 py-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-300 font-black flex items-center justify-center gap-2 active:scale-95">
                          <Trash2 className="w-4 h-4" /> حذف
                        </button>
                      )}
                      <button onClick={() => setDeletingBankId(null)} className="flex-1 py-3 rounded-xl bg-card border border-border text-muted-foreground font-black flex items-center justify-center gap-2 active:scale-95">
                        <X className="w-4 h-4" /> إلغاء
                      </button>
                    </div>
                  </div>
                ) : (() => {
                  const isActive = activeBankIds.includes(bank.id);
                  const isOnlyActive = isActive && activeBankIds.length === 1;
                  return (
                  <div className={`card-glow rounded-2xl border-2 overflow-hidden ${isActive ? 'border-emerald-500/40' : 'border-border/30'}`}>
                    <button
                      onClick={() => openBank(bank.id)}
                      className="w-full p-4 flex items-center gap-3 text-right"
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${isActive ? 'bg-emerald-500/20' : 'bg-blue-600/15'}`}>
                        <BookOpen className={`w-5 h-5 ${isActive ? 'text-emerald-400' : 'text-blue-400'}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-white font-black text-base truncate">{bank.name}</p>
                          {isActive && (
                            <span className="flex-shrink-0 flex items-center gap-1 text-xs font-black text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                              <Star className="w-2.5 h-2.5" /> نشطة
                            </span>
                          )}
                        </div>
                        <p className="text-muted-foreground text-xs font-bold">{bank.questions.length} سؤال</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    </button>

                    <div className="border-t border-border/20 px-4 py-2.5 flex gap-2">
                      {/* Toggle active */}
                      <button
                        onClick={() => { if (!isOnlyActive) onToggleActiveBank(bank.id); }}
                        disabled={isOnlyActive}
                        className={`flex-1 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1 active:scale-95 transition-all disabled:opacity-50 ${
                          isActive
                            ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                            : 'bg-card border border-border text-muted-foreground hover:border-emerald-500/40 hover:text-emerald-400'
                        }`}
                        title={isOnlyActive ? 'لا يمكن إلغاء القائمة الوحيدة النشطة' : isActive ? 'إلغاء التفعيل' : 'تفعيل'}
                      >
                        {isActive
                          ? <ToggleRight className="w-3.5 h-3.5" />
                          : <ToggleLeft className="w-3.5 h-3.5" />
                        }
                        {isActive ? 'نشطة' : 'تفعيل'}
                      </button>
                      <button
                        onClick={() => handleStartRename(bank)}
                        className="flex-1 py-2 rounded-lg bg-card border border-border text-muted-foreground font-bold text-xs flex items-center justify-center gap-1 active:scale-95"
                      >
                        <Pencil className="w-3 h-3" /> تعديل
                      </button>
                      <button
                        onClick={() => onDuplicateBank(bank.id)}
                        className="flex-1 py-2 rounded-lg bg-card border border-border text-muted-foreground font-bold text-xs flex items-center justify-center gap-1 active:scale-95"
                      >
                        <Copy className="w-3 h-3" /> نسخ
                      </button>
                      <button
                        onClick={() => setDeletingBankId(bank.id)}
                        className="py-2 px-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 font-bold text-xs flex items-center justify-center active:scale-95"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  );
                })()}
              </div>
            ))}
          </div>

          {questionBanks.length === 0 && (
            <div className="text-center py-12">
              <List className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground font-black">لا توجد قوائم أسئلة</p>
              <p className="text-muted-foreground/60 text-sm font-bold mt-1">اضغط + لإنشاء قائمة جديدة</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-electric flex flex-col p-4 pb-10">
      <div className="w-full max-w-3xl mx-auto flex flex-col gap-4">

        <div className="flex items-center gap-3 pt-4 pb-2">
          <button onClick={() => { setView('bank-list'); setShowAddForm(false); setEditingId(null); }} className="p-2 rounded-xl bg-card border border-border active:scale-95">
            <ArrowRight className="w-5 h-5 text-white" />
          </button>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-black text-white truncate">{selectedBank?.name ?? 'القائمة'}</h2>
            <div className="flex items-center gap-2">
              <p className="text-muted-foreground text-xs font-bold">{bankQuestions.length} سؤال</p>
              {activeBankIds.includes(selectedBankId) && (
                <span className="text-xs font-black text-emerald-400 flex items-center gap-0.5">
                  <Star className="w-2.5 h-2.5" /> نشطة للمسابقة
                </span>
              )}
            </div>
          </div>
          <button
            onClick={() => {
              const isActive = activeBankIds.includes(selectedBankId);
              const isOnly = isActive && activeBankIds.length === 1;
              if (!isOnly) onToggleActiveBank(selectedBankId);
            }}
            disabled={activeBankIds.includes(selectedBankId) && activeBankIds.length === 1}
            className={`flex-shrink-0 py-2 px-3 rounded-xl font-black text-xs flex items-center gap-1 active:scale-95 disabled:opacity-50 transition-all ${
              activeBankIds.includes(selectedBankId)
                ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                : 'bg-card border border-border text-muted-foreground hover:border-emerald-500/40 hover:text-emerald-400'
            }`}
          >
            {activeBankIds.includes(selectedBankId)
              ? <><ToggleRight className="w-3.5 h-3.5" /> نشطة</>
              : <><ToggleLeft className="w-3.5 h-3.5" /> تفعيل</>
            }
          </button>
        </div>

        {!showAddForm && !editingId && (
          <button
            onClick={() => { setShowAddForm(true); setForm({ ...EMPTY_FORM, options: { ...EMPTY_FORM.options } }); }}
            className="w-full py-4 rounded-2xl border-2 border-dashed border-blue-500/50 text-blue-400 font-black flex items-center justify-center gap-2 hover:bg-blue-600/10 transition-all active:scale-95"
          >
            <Plus className="w-5 h-5" /> إضافة سؤال جديد
          </button>
        )}

        {showAddForm && renderQuestionForm()}

        <div className="flex flex-col gap-2">
          {bankQuestions.map((q, i) => (
            <div key={q.id}>
              {editingId === q.id ? (
                renderQuestionForm()
              ) : (
                <div className="card-glow rounded-xl overflow-hidden">
                  <button
                    className="w-full p-3 flex items-start gap-3 text-right"
                    onClick={() => setExpandedId(expandedId === q.id ? null : q.id)}
                  >
                    {q.imageUrl ? (
                      <div className="w-7 h-7 flex-shrink-0 rounded-lg overflow-hidden border border-border">
                        <img src={q.imageUrl} alt="" className="w-full h-full object-cover"
                          onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                      </div>
                    ) : (
                      <span className="w-7 h-7 flex-shrink-0 flex items-center justify-center rounded-lg bg-blue-600/20 text-blue-300 font-black text-xs mt-0.5">{i + 1}</span>
                    )}
                    <p className="text-white font-bold text-sm flex-1 text-right">{q.text}</p>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {q.audioUrl && <Music className="w-3.5 h-3.5 text-emerald-400" />}
                      {q.category && <span className="text-xs text-muted-foreground bg-card px-1.5 py-0.5 rounded">{q.category}</span>}
                      {expandedId === q.id ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                    </div>
                  </button>

                  {expandedId === q.id && (
                    <div className="px-3 pb-3 flex flex-col gap-2">
                      {q.imageUrl && (
                        <div className="rounded-xl overflow-hidden border border-border">
                          <img src={q.imageUrl} alt="question" className="w-full max-h-40 object-contain bg-black/20"
                            onError={e => { (e.target as HTMLImageElement).parentElement!.style.display = 'none'; }} />
                        </div>
                      )}
                      {q.audioUrl && (
                        <div className="rounded-xl border border-border bg-black/20 px-2 py-1.5">
                          <audio src={q.audioUrl} controls preload="metadata" className="w-full h-9" />
                        </div>
                      )}
                      {(['A', 'B', 'C', 'D'] as const).map(k => (
                        <div key={k} className={`flex items-center gap-2 py-1.5 px-2 rounded-lg ${k === q.correct ? 'bg-emerald-500/15 border border-emerald-500/30' : ''}`}>
                          <span className={`w-6 h-6 flex items-center justify-center rounded font-black text-xs flex-shrink-0 ${k === q.correct ? 'bg-emerald-500 text-white' : 'bg-card text-muted-foreground'}`}>{k}</span>
                          <span className="text-white text-sm font-bold">{q.options[k]}</span>
                          {k === q.correct && <span className="text-emerald-400 text-xs mr-auto">✓ الإجابة الصحيحة</span>}
                        </div>
                      ))}
                      <div className="flex gap-2 mt-1">
                        <button onClick={() => handleEdit(q)} className="flex-1 py-2 rounded-lg bg-blue-600/20 border border-blue-500/40 text-blue-300 font-bold text-sm flex items-center justify-center gap-1 active:scale-95">
                          <Edit3 className="w-3.5 h-3.5" /> تعديل
                        </button>
                        <button onClick={() => onDelete(q.id, selectedBankId)} className="flex-1 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 font-bold text-sm flex items-center justify-center gap-1 active:scale-95">
                          <Trash2 className="w-3.5 h-3.5" /> حذف
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {bankQuestions.length === 0 && !showAddForm && (
          <div className="text-center py-12">
            <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground font-black">القائمة فارغة</p>
            <p className="text-muted-foreground/60 text-sm font-bold mt-1">اضغط "إضافة سؤال جديد" للبدء</p>
          </div>
        )}
      </div>
    </div>
  );
}
