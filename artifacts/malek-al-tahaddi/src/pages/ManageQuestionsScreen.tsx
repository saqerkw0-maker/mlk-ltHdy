import { useState } from 'react';
import { ArrowRight, Plus, Trash2, Edit3, Check, X, ChevronDown, ChevronUp } from 'lucide-react';
import type { Question } from '../types';

interface Props {
  questions: Question[];
  onAdd: (q: Omit<Question, 'id'>) => void;
  onUpdate: (id: string, q: Partial<Question>) => void;
  onDelete: (id: string) => void;
  onBack: () => void;
}

const EMPTY_FORM = {
  text: '',
  options: { A: '', B: '', C: '', D: '' },
  correct: 'A' as const,
  category: ''
};

export function ManageQuestionsScreen({ questions, onAdd, onUpdate, onDelete, onBack }: Props) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM, options: { ...EMPTY_FORM.options } });
  const [expandedId, setExpandedId] = useState<string | null>(null);

  function handleSave() {
    if (!form.text.trim() || !form.options.A || !form.options.B || !form.options.C || !form.options.D) return;
    if (editingId) {
      onUpdate(editingId, form);
      setEditingId(null);
    } else {
      onAdd(form);
      setShowAddForm(false);
    }
    setForm({ ...EMPTY_FORM, options: { ...EMPTY_FORM.options } });
  }

  function handleEdit(q: Question) {
    setForm({ text: q.text, options: { ...q.options }, correct: q.correct, category: q.category ?? '' });
    setEditingId(q.id);
    setShowAddForm(false);
  }

  function handleCancel() {
    setEditingId(null);
    setShowAddForm(false);
    setForm({ ...EMPTY_FORM, options: { ...EMPTY_FORM.options } });
  }

  const FormBlock = () => (
    <div className="card-glow rounded-2xl p-4 flex flex-col gap-3 border-2 border-blue-500/30">
      <div>
        <label className="text-muted-foreground text-xs font-bold mb-1 block">نص السؤال</label>
        <textarea
          value={form.text}
          onChange={e => setForm(f => ({ ...f, text: e.target.value }))}
          data-testid="input-question-text"
          className="w-full bg-background border border-input rounded-xl px-3 py-2.5 text-white text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          rows={2}
          placeholder="اكتب السؤال هنا..."
        />
      </div>
      {(['A', 'B', 'C', 'D'] as const).map(k => (
        <div key={k} className="flex items-center gap-2">
          <button
            onClick={() => setForm(f => ({ ...f, correct: k }))}
            data-testid={`button-correct-${k}`}
            className={`w-8 h-8 flex-shrink-0 rounded-lg font-black text-sm transition-all ${
              form.correct === k ? 'bg-emerald-500 text-white' : 'bg-card border border-border text-muted-foreground'
            }`}
          >
            {k}
          </button>
          <input
            value={form.options[k]}
            onChange={e => setForm(f => ({ ...f, options: { ...f.options, [k]: e.target.value } }))}
            data-testid={`input-option-${k}`}
            className="flex-1 bg-background border border-input rounded-xl px-3 py-2 text-white text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder={`الخيار ${k}`}
          />
        </div>
      ))}
      <div>
        <input
          value={form.category}
          onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
          data-testid="input-category"
          className="w-full bg-background border border-input rounded-xl px-3 py-2 text-white text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="الفئة (اختياري)"
        />
      </div>
      <div className="flex gap-2">
        <button
          onClick={handleSave}
          data-testid="button-save-question"
          className="flex-1 py-3 rounded-xl bg-blue-600 text-white font-black flex items-center justify-center gap-2 active:scale-95"
        >
          <Check className="w-4 h-4" /> حفظ
        </button>
        <button
          onClick={handleCancel}
          data-testid="button-cancel-question"
          className="flex-1 py-3 rounded-xl bg-card border border-border text-muted-foreground font-black flex items-center justify-center gap-2 active:scale-95"
        >
          <X className="w-4 h-4" /> إلغاء
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-electric flex flex-col p-4">
      <div className="w-full max-w-md mx-auto flex flex-col gap-4">
        <div className="flex items-center gap-3 pt-4 pb-2">
          <button onClick={onBack} data-testid="button-back-manage" className="p-2 rounded-xl bg-card border border-border active:scale-95">
            <ArrowRight className="w-5 h-5 text-white" />
          </button>
          <h2 className="text-xl font-black text-white flex-1">إدارة الأسئلة</h2>
          <span className="text-muted-foreground text-sm font-bold">{questions.length} سؤال</span>
        </div>

        {!showAddForm && !editingId && (
          <button
            onClick={() => { setShowAddForm(true); setForm({ ...EMPTY_FORM, options: { ...EMPTY_FORM.options } }); }}
            data-testid="button-add-question"
            className="w-full py-4 rounded-2xl border-2 border-dashed border-blue-500/50 text-blue-400 font-black flex items-center justify-center gap-2 hover:bg-blue-600/10 transition-all active:scale-95"
          >
            <Plus className="w-5 h-5" /> إضافة سؤال جديد
          </button>
        )}

        {showAddForm && <FormBlock />}

        <div className="flex flex-col gap-2">
          {questions.map((q, i) => (
            <div key={q.id}>
              {editingId === q.id ? (
                <FormBlock />
              ) : (
                <div className="card-glow rounded-xl overflow-hidden">
                  <button
                    className="w-full p-3 flex items-start gap-3 text-right"
                    onClick={() => setExpandedId(expandedId === q.id ? null : q.id)}
                    data-testid={`button-expand-question-${i}`}
                  >
                    <span className="w-7 h-7 flex-shrink-0 flex items-center justify-center rounded-lg bg-blue-600/20 text-blue-300 font-black text-xs mt-0.5">
                      {i + 1}
                    </span>
                    <p className="text-white font-bold text-sm flex-1 text-right">{q.text}</p>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {q.category && (
                        <span className="text-xs text-muted-foreground bg-card px-1.5 py-0.5 rounded">{q.category}</span>
                      )}
                      {expandedId === q.id ? (
                        <ChevronUp className="w-4 h-4 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-muted-foreground" />
                      )}
                    </div>
                  </button>

                  {expandedId === q.id && (
                    <div className="px-3 pb-3 flex flex-col gap-2">
                      {(['A', 'B', 'C', 'D'] as const).map(k => (
                        <div key={k} className={`flex items-center gap-2 py-1.5 px-2 rounded-lg ${k === q.correct ? 'bg-emerald-500/15 border border-emerald-500/30' : ''}`}>
                          <span className={`w-6 h-6 flex items-center justify-center rounded font-black text-xs flex-shrink-0 ${k === q.correct ? 'bg-emerald-500 text-white' : 'bg-card text-muted-foreground'}`}>{k}</span>
                          <span className="text-white text-sm font-bold">{q.options[k]}</span>
                          {k === q.correct && <span className="text-emerald-400 text-xs mr-auto">✓ الإجابة الصحيحة</span>}
                        </div>
                      ))}
                      <div className="flex gap-2 mt-1">
                        <button
                          onClick={() => handleEdit(q)}
                          data-testid={`button-edit-question-${i}`}
                          className="flex-1 py-2 rounded-lg bg-blue-600/20 border border-blue-500/40 text-blue-300 font-bold text-sm flex items-center justify-center gap-1 active:scale-95"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> تعديل
                        </button>
                        <button
                          onClick={() => onDelete(q.id)}
                          data-testid={`button-delete-question-${i}`}
                          className="flex-1 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 font-bold text-sm flex items-center justify-center gap-1 active:scale-95"
                        >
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
      </div>
    </div>
  );
}
