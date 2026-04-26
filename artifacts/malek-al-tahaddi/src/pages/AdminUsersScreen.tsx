import { useState } from 'react';
import { ArrowRight, UserPlus, Trash2, Crown, Shield, Eye, EyeOff, CheckCircle, Copy } from 'lucide-react';
import type { useAuth } from '../hooks/useAuth';

interface Props {
  allUsers: ReturnType<typeof useAuth>['allUsers'];
  onAddUser: ReturnType<typeof useAuth>['addUser'];
  onRemoveUser: ReturnType<typeof useAuth>['removeUser'];
  onExportCode: ReturnType<typeof useAuth>['exportUsersCode'];
  onExportUserCode: ReturnType<typeof useAuth>['exportUserCode'];
  onBack: () => void;
}

export function AdminUsersScreen({ allUsers, onAddUser, onRemoveUser, onExportUserCode, onBack }: Props) {
  const [newUsername, setNewUsername] = useState('');
  const [newPin,      setNewPin]      = useState('');
  const [showPin,     setShowPin]     = useState(false);
  const [formError,   setFormError]   = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [deleting,    setDeleting]    = useState<string | null>(null);
  const [copiedUser,  setCopiedUser]  = useState<string | null>(null);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');
    if (!newUsername.trim()) { setFormError('أدخل اسم المستخدم'); return; }
    if (!newPin.trim())      { setFormError('أدخل الرقم السري'); return; }
    if (newPin.trim().length < 4) { setFormError('الرقم السري يجب أن يكون 4 خانات على الأقل'); return; }

    const result = onAddUser(newUsername.trim(), newPin.trim());
    if (result === 'exists') {
      setFormError('اسم المستخدم موجود مسبقاً');
    } else if (result === 'invalid') {
      setFormError('بيانات غير صالحة');
    } else {
      setFormSuccess(`تم إضافة "${newUsername.trim()}" بنجاح ✓`);
      setNewUsername('');
      setNewPin('');
      setTimeout(() => setFormSuccess(''), 3000);
    }
  }

  function handleCopyUserCode(username: string) {
    const code = onExportUserCode(username);
    if (!code) return;
    navigator.clipboard.writeText(code).then(() => {
      setCopiedUser(username);
      setTimeout(() => setCopiedUser(null), 3000);
    });
  }

  function confirmDelete(username: string) {
    setDeleting(username);
  }

  function handleDelete(username: string) {
    onRemoveUser(username);
    setDeleting(null);
  }

  return (
    <div className="min-h-screen bg-electric flex flex-col">
      <div className="w-full max-w-3xl mx-auto flex flex-col gap-4 p-4 pb-8">

        {/* Header */}
        <div className="flex items-center gap-3 pt-4 pb-2">
          <button
            onClick={onBack}
            className="p-2 rounded-xl bg-card border border-border active:scale-95 transition-transform"
          >
            <ArrowRight className="w-5 h-5 text-white" />
          </button>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-yellow-400" />
            <h2 className="text-xl font-black text-white">إدارة المستخدمين</h2>
          </div>
        </div>

        {/* Admin note */}
        <div className="bg-yellow-500/8 border border-yellow-500/25 rounded-2xl p-4 flex items-start gap-3">
          <Crown className="w-4 h-4 text-yellow-400 flex-shrink-0 mt-0.5" />
          <p className="text-yellow-200/80 text-xs leading-relaxed">
            أنت المشرف الرئيسي. يمكنك إضافة مستخدمين جدد أو حذفهم. اضغط "نسخ الرمز" بجانب أي مستخدم لمشاركة حسابه مع جهاز آخر.
          </p>
        </div>

        {/* Add user form */}
        <div className="card-glow rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2 mb-1">
            <UserPlus className="w-4 h-4 text-blue-400" />
            <span className="text-white font-black text-sm">إضافة مستخدم جديد</span>
          </div>

          <form onSubmit={handleAdd} className="flex flex-col gap-3">
            <div>
              <label className="text-xs font-bold text-muted-foreground mb-1.5 block">اسم المستخدم</label>
              <input
                type="text"
                value={newUsername}
                onChange={e => { setNewUsername(e.target.value); setFormError(''); }}
                placeholder="مثال: Ahmad2025"
                dir="ltr"
                className="w-full bg-background border border-input rounded-xl px-4 py-3 text-white font-bold text-left focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-muted-foreground/40"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-muted-foreground mb-1.5 block">الرقم السري</label>
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  value={newPin}
                  onChange={e => { setNewPin(e.target.value); setFormError(''); }}
                  placeholder="أدخل رقماً سرياً (4 خانات على الأقل)"
                  inputMode="numeric"
                  dir="ltr"
                  className="w-full bg-background border border-input rounded-xl px-4 py-3 text-white font-bold text-left focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-muted-foreground/40 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPin(v => !v)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-white transition-colors"
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {formError && (
              <p className="text-red-400 text-xs font-bold bg-red-500/10 border border-red-500/25 rounded-xl px-3 py-2">
                ⚠️ {formError}
              </p>
            )}
            {formSuccess && (
              <p className="text-emerald-400 text-xs font-bold bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-3 py-2 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 flex-shrink-0" />
                {formSuccess}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-95 transition-all font-black text-white flex items-center justify-center gap-2"
            >
              <UserPlus className="w-4 h-4" />
              إضافة المستخدم
            </button>
          </form>
        </div>

        {/* Users list */}
        <div className="card-glow rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-border flex items-center gap-2">
            <Shield className="w-4 h-4 text-muted-foreground" />
            <span className="text-white font-black text-sm">المستخدمون ({allUsers.length})</span>
          </div>

          <div className="flex flex-col divide-y divide-border">
            {allUsers.map(user => (
              <div key={user.username} className="px-4 py-3.5 flex items-center gap-3">

                {/* Avatar */}
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  user.isAdmin ? 'bg-yellow-500/15 border border-yellow-500/40' : 'bg-card border border-border'
                }`}>
                  {user.isAdmin
                    ? <Crown className="w-4 h-4 text-yellow-400" />
                    : <span className="text-muted-foreground font-black text-sm">{user.username.charAt(0).toUpperCase()}</span>
                  }
                </div>

                {/* Name */}
                <div className="flex-1 min-w-0">
                  <p className={`font-black text-sm truncate ${user.isAdmin ? 'text-yellow-300' : 'text-white'}`}>
                    {user.username}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {user.isAdmin ? 'مشرف رئيسي' : 'مستخدم'}
                  </p>
                </div>

                {/* Per-user actions */}
                {!user.isAdmin && (
                  deleting === user.username ? (
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        onClick={() => handleDelete(user.username)}
                        className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-black text-xs active:scale-95 transition-all"
                      >
                        تأكيد
                      </button>
                      <button
                        onClick={() => setDeleting(null)}
                        className="px-3 py-1.5 rounded-lg bg-card border border-border text-muted-foreground font-black text-xs active:scale-95 transition-all"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {/* Copy this user's code */}
                      <button
                        onClick={() => handleCopyUserCode(user.username)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-black text-xs active:scale-95 transition-all ${
                          copiedUser === user.username
                            ? 'bg-emerald-600/20 border border-emerald-500/40 text-emerald-300'
                            : 'bg-blue-600/15 border border-blue-500/30 text-blue-300'
                        }`}
                        title="نسخ رمز هذا المستخدم"
                      >
                        {copiedUser === user.username
                          ? <CheckCircle className="w-3.5 h-3.5" />
                          : <Copy className="w-3.5 h-3.5" />
                        }
                        {copiedUser === user.username ? 'تم' : 'نسخ الرمز'}
                      </button>

                      {/* Delete */}
                      <button
                        onClick={() => confirmDelete(user.username)}
                        className="p-2 rounded-xl bg-red-600/10 border border-red-500/25 text-red-400 active:scale-90 transition-all hover:bg-red-600/20"
                        title="حذف المستخدم"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )
                )}
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
