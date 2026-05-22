import { useEffect, useState } from 'react';
import { LogOut, X, Crown, Users, ChevronLeft } from 'lucide-react';
import { useGame } from './hooks/useGame';
import { useAuth } from './hooks/useAuth';
import type { AppUser } from './hooks/useAuth';
import { setupAudioUnlock } from './utils/audioUnlock';
import { useTikFinity } from './hooks/useTikFinity';
import { useWebhookSync, resetWebhookState, notifyWebhookNewQuestion } from './hooks/useWebhookSync';
import { LoginScreen } from './pages/LoginScreen';
import { TikFinityDebugBox } from './components/TikFinityDebugBox';
import { WebhookLivePanel } from './components/WebhookLivePanel';
import { AdminUsersScreen } from './pages/AdminUsersScreen';
import { HomeScreen } from './pages/HomeScreen';
import { SettingsScreen } from './pages/SettingsScreen';
import { QuestionScreen } from './pages/QuestionScreen';
import { TeamScoreScreen } from './pages/TeamScoreScreen';
import { FinalScreen } from './pages/FinalScreen';
import { ManageQuestionsScreen } from './pages/ManageQuestionsScreen';
import { TikTokGuideScreen } from './pages/TikTokGuideScreen';
import { TikFinityConnectScreen } from './pages/TikFinityConnectScreen';
import { HistoryScreen } from './pages/HistoryScreen';
import { TeamJoinScreen } from './pages/TeamJoinScreen';
import type { CompetitionRecord, Player } from './types';
import { saveRecord } from './utils/history';

const IN_GAME_SCREENS = new Set(['question', 'team-score', 'final', 'team-join']);

// ── Build competition record from current state ──
function buildRecord(
  players: Map<string, Player>,
  settings: { gameMode: 'teams' | 'followers' | 'group-turn'; competitionName: string; team1Name: string; team2Name: string },
  questionsPlayed: number,
  totalQuestions: number,
  groupTurnTeamWins?: { 1: number; 2: number },
): CompetitionRecord {
  const allPlayers = Array.from(players.values()).sort((a, b) => b.score - a.score);
  let t1Score = 0, t2Score = 0;
  if (settings.gameMode === 'group-turn' && groupTurnTeamWins) {
    t1Score = groupTurnTeamWins[1];
    t2Score = groupTurnTeamWins[2];
  } else {
    allPlayers.forEach(p => {
      if (p.team === 1) t1Score += p.score;
      else t2Score += p.score;
    });
  }

  let winner = '';
  if (settings.gameMode === 'teams' || settings.gameMode === 'group-turn') {
    if (t1Score > t2Score) winner = settings.team1Name;
    else if (t2Score > t1Score) winner = settings.team2Name;
    else winner = 'تعادل';
  } else {
    winner = allPlayers[0]?.name ?? 'لا يوجد';
  }

  return {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    date: Date.now(),
    gameMode: settings.gameMode,
    competitionName: settings.competitionName,
    team1Name: settings.team1Name,
    team2Name: settings.team2Name,
    team1Score: t1Score,
    team2Score: t2Score,
    topPlayers: allPlayers.slice(0, 5).map(p => ({ name: p.name, score: p.score, team: p.team })),
    winner,
    questionsPlayed,
    totalQuestions,
  };
}

// ── Summary Modal (regular end) ──
interface SummaryModalProps {
  players: Map<string, Player>;
  settings: { gameMode: 'teams' | 'followers' | 'group-turn'; team1Name: string; team2Name: string };
  onContinue: () => void;
  onGoFinal: () => void;
  onGoHome: () => void;
}

function SummaryModal({ players, settings, onContinue, onGoFinal, onGoHome }: SummaryModalProps) {
  const isTeams = settings.gameMode !== 'followers';
  const allPlayers = Array.from(players.values()).sort((a, b) => b.score - a.score);

  let t1Score = 0, t2Score = 0;
  allPlayers.forEach(p => {
    if (p.team === 1) t1Score += p.score;
    else t2Score += p.score;
  });
  const t1Leads = t1Score > t2Score;
  const t2Leads = t2Score > t1Score;
  const tied = t1Score === t2Score;

  const leader = isTeams
    ? (tied ? 'تعادل' : t1Leads ? settings.team1Name : settings.team2Name)
    : (allPlayers[0]?.name ?? '—');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center pb-6 px-4"
      style={{ background: 'rgba(0,0,0,0.80)', backdropFilter: 'blur(6px)' }}
      onClick={onContinue}
    >
      <div
        className="w-full max-w-sm bg-card border border-border rounded-3xl overflow-hidden shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <h3 className="text-white font-black text-lg">إنهاء المسابقة؟</h3>
          <button onClick={onContinue} className="p-1.5 rounded-lg bg-card border border-border text-muted-foreground active:scale-95">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Current score snapshot */}
        <div className="px-5 pb-4">
          {isTeams ? (
            <div className="bg-background rounded-2xl p-4 flex items-center gap-3 mb-3">
              <div className={`flex-1 text-center rounded-xl p-2.5 ${t1Leads ? 'bg-yellow-400/10 border border-yellow-400/30' : 'bg-card'}`}>
                {t1Leads && <Crown className="w-4 h-4 text-yellow-400 mx-auto mb-1" />}
                <p className="text-blue-200 font-bold text-xs truncate">{settings.team1Name}</p>
                <p className={`font-black text-3xl ${t1Leads ? 'text-yellow-300' : 'text-white'}`}>{t1Score}</p>
              </div>
              <div className="text-center px-1">
                <p className="text-muted-foreground font-black">vs</p>
                {tied && <p className="text-yellow-300 text-xs font-black mt-0.5">تعادل</p>}
              </div>
              <div className={`flex-1 text-center rounded-xl p-2.5 ${t2Leads ? 'bg-yellow-400/10 border border-yellow-400/30' : 'bg-card'}`}>
                {t2Leads && <Crown className="w-4 h-4 text-yellow-400 mx-auto mb-1" />}
                <p className="text-purple-200 font-bold text-xs truncate">{settings.team2Name}</p>
                <p className={`font-black text-3xl ${t2Leads ? 'text-yellow-300' : 'text-white'}`}>{t2Score}</p>
              </div>
            </div>
          ) : (
            <div className="bg-background rounded-2xl p-4 mb-3 flex flex-col gap-2">
              {allPlayers.slice(0, 3).map((p, i) => (
                <div key={p.id} className="flex items-center gap-2">
                  <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-black text-xs flex-shrink-0 ${
                    i === 0 ? 'bg-yellow-400/20 text-yellow-400' :
                    i === 1 ? 'bg-gray-400/15 text-gray-400' :
                    'bg-orange-400/15 text-orange-400'
                  }`}>{i + 1}</span>
                  <span className="flex-1 text-white font-bold text-sm truncate">{p.name}</span>
                  <span className="text-yellow-400 font-black">{p.score}</span>
                </div>
              ))}
              {allPlayers.length === 0 && (
                <p className="text-muted-foreground text-sm text-center py-1">لا يوجد مشاركون بعد</p>
              )}
            </div>
          )}

          {/* Leader pill */}
          <div className="flex items-center justify-center gap-2 py-2 px-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl mb-4">
            <Crown className="w-4 h-4 text-yellow-400 flex-shrink-0" />
            <p className="text-yellow-200 font-black text-sm">
              {tied ? 'التعادل — كلاهما متساوٍ' : `المتقدم حالياً: ${leader}`}
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col gap-2">
            <button
              onClick={onGoFinal}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-yellow-600 to-yellow-500 text-white font-black text-base flex items-center justify-center gap-2 active:scale-95"
            >
              <Crown className="w-5 h-5" />
              عرض النتائج النهائية
            </button>
            <button
              onClick={onGoHome}
              className="w-full py-3.5 rounded-2xl bg-red-600/20 border border-red-500/40 text-red-300 font-black text-base flex items-center justify-center gap-2 active:scale-95"
            >
              <LogOut className="w-5 h-5" />
              العودة للرئيسية
            </button>
            <button
              onClick={onContinue}
              className="w-full py-3 rounded-2xl bg-background border border-border text-muted-foreground font-bold text-sm active:scale-95"
            >
              متابعة المسابقة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Emergency Stop Button (no confirmation) ──
function EmergencyButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="إيقاف طارئ"
      title="إيقاف طارئ — يرجع فوراً للرئيسية"
      className="fixed bottom-5 left-4 z-40 flex items-center gap-1.5 px-3 py-2.5 rounded-2xl bg-red-600/90 border border-red-400/50 text-white text-xs font-black shadow-lg shadow-red-500/30 active:scale-95 transition-all hover:bg-red-500"
    >
      <X className="w-4 h-4" />
      إيقاف طارئ
    </button>
  );
}

// ── Regular End Button ──
function EndButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="إنهاء المسابقة"
      className="fixed top-3 right-3 z-40 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-black/60 border border-border/50 text-muted-foreground text-xs font-black backdrop-blur-sm active:scale-95 transition-all hover:text-white hover:border-red-500/40 shadow-lg"
    >
      <LogOut className="w-3.5 h-3.5" />
      إنهاء
    </button>
  );
}

// ── Per-user game instance (remounts when user changes via key prop) ──
interface GameAppProps {
  currentUser: AppUser;
  onLogout: () => void;
  addUser: ReturnType<typeof useAuth>['addUser'];
  removeUser: ReturnType<typeof useAuth>['removeUser'];
  allUsers: ReturnType<typeof useAuth>['allUsers'];
  exportUsersCode: ReturnType<typeof useAuth>['exportUsersCode'];
  exportUserCode: ReturnType<typeof useAuth>['exportUserCode'];
}

function GameApp({ currentUser, onLogout, addUser, removeUser, allUsers, exportUsersCode, exportUserCode }: GameAppProps) {
  const [showSummary, setShowSummary] = useState(false);

  const {
    screen, setScreen,
    currentQuestionIndex,
    activeTurnTeam,
    activeQuestions,
    questions,
    questionBanks,
    activeBankIds,
    players,
    answers,
    questionStartTime,
    showingResult,
    manualCorrectAnswer,
    groupTurnTeamWins,
    floatingAnswers,
    settings, setSettings,
    startGame,
    beginQuestions,
    joinTeam,
    submitAnswer,
    revealAnswer,
    revealWithManualAnswer,
    revealAndGoToTeamScore,
    nextQuestion,
    simulateFakeAnswer,
    simulateFakeJoin,
    simulateMultipleFakeAnswers,
    resetGame,
    getLeaderboard,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    addBank,
    renameBank,
    deleteBank,
    deleteAllBanks,
    duplicateBank,
    toggleActiveBank,
  } = useGame(currentUser.username);

  const tikfinity = useTikFinity(
    submitAnswer,
    screen === 'team-join' ? joinTeam : undefined,
    { team1: settings.team1Name, team2: settings.team2Name },
    currentUser.username,
  );

  // Server-controlled round identifier. The bridge ignores any /api/data snapshot
  // whose roundId doesn't match this value, preventing stale answers from leaking
  // across question transitions.
  const [webhookRoundId, setWebhookRoundId] = useState<string | null>(null);

  // Bridge: forward webhook events (POST /api/webhook from TikFinity HTTP integration)
  // into the game state. Only active during in-game screens.
  useWebhookSync({
    enabled: screen === 'team-join' || screen === 'question',
    expectedRoundId: webhookRoundId,
    onJoin: screen === 'team-join' ? joinTeam : undefined,
    onAnswer: screen === 'question' ? submitAnswer : undefined,
  });

  // When entering team-join (game start), clear any leftover API state and
  // capture the new roundId before allowing the bridge to forward events.
  useEffect(() => {
    if (screen !== 'team-join' || currentQuestionIndex !== 0) return undefined;
    let cancelled = false;
    setWebhookRoundId(null); // pause forwarding until reset completes
    resetWebhookState().then(id => {
      if (!cancelled && id) setWebhookRoundId(id);
    });
    return () => { cancelled = true; };
  }, [screen, currentQuestionIndex]);

  // On each new question, tell the API the correct letter and capture the new roundId.
  useEffect(() => {
    if (screen !== 'question') return undefined;
    const q = activeQuestions[currentQuestionIndex];
    if (!q?.correct) return undefined;
    let cancelled = false;
    setWebhookRoundId(null); // pause forwarding until notify completes
    notifyWebhookNewQuestion(q.correct).then(id => {
      if (!cancelled && id) setWebhookRoundId(id);
    });
    return () => { cancelled = true; };
  }, [screen, currentQuestionIndex, activeQuestions]);

  useEffect(() => setupAudioUnlock(), []);

  useEffect(() => {
    document.title = settings.competitionName || 'ملك التحدي';
    document.documentElement.lang = 'ar';
    document.documentElement.dir = 'rtl';
    document.documentElement.classList.add('dark');
  }, [settings.competitionName]);

  const currentQuestion = activeQuestions[currentQuestionIndex];
  const isInGame = IN_GAME_SCREENS.has(screen);

  function saveAndReset() {
    if (players.size > 0) {
      const rec = buildRecord(players, settings, currentQuestionIndex + 1, activeQuestions.length, groupTurnTeamWins);
      saveRecord(rec);
    }
    resetGame();
  }

  function saveAndGoFinal() {
    if (players.size > 0) {
      const rec = buildRecord(players, settings, activeQuestions.length, activeQuestions.length, groupTurnTeamWins);
      saveRecord(rec);
    }
    setShowSummary(false);
    setScreen('final');
  }

  function handleEmergencyStop() {
    setShowSummary(false);
    saveAndReset();
  }

  function handleRegularEnd() {
    setShowSummary(true);
  }

  if (screen === 'admin-users') {
    return (
      <AdminUsersScreen
        allUsers={allUsers}
        onAddUser={addUser}
        onRemoveUser={removeUser}
        onExportCode={exportUsersCode}
        onExportUserCode={exportUserCode}
        onBack={() => setScreen('home')}
      />
    );
  }

  if (screen === 'home') {
    return (
      <HomeScreen
        settings={settings}
        onStart={startGame}
        onSettings={() => setScreen('settings')}
        onManageQuestions={() => setScreen('manage-questions')}
        onTikTokGuide={() => setScreen('tiktok-guide')}
        onTikFinityConnect={() => setScreen('tikfinity-connect')}
        onHistory={() => setScreen('history')}
        onAdminUsers={() => setScreen('admin-users')}
        onLogout={onLogout}
        currentUser={currentUser}
        totalQuestions={questions.length}
        tikfinityStatus={tikfinity.status}
        tikfinityEnabled={tikfinity.enabled}
      />
    );
  }

  if (screen === 'settings') {
    return (
      <SettingsScreen
        settings={settings}
        onSave={setSettings}
        onBack={() => setScreen('home')}
        questionBanks={questionBanks}
        activeBankIds={activeBankIds}
      />
    );
  }

  if (screen === 'manage-questions') {
    return (
      <ManageQuestionsScreen
        questions={questions}
        questionBanks={questionBanks}
        activeBankIds={activeBankIds}
        onAdd={addQuestion}
        onUpdate={updateQuestion}
        onDelete={deleteQuestion}
        onAddBank={addBank}
        onRenameBank={renameBank}
        onDeleteBank={deleteBank}
        onDeleteAllBanks={deleteAllBanks}
        onDuplicateBank={duplicateBank}
        onToggleActiveBank={toggleActiveBank}
        onBack={() => setScreen('home')}
      />
    );
  }

  if (screen === 'tiktok-guide') {
    return <TikTokGuideScreen onBack={() => setScreen('home')} />;
  }

  if (screen === 'tikfinity-connect') {
    return (
      <TikFinityConnectScreen
        wsUrl={tikfinity.wsUrl}
        webhookUrl={tikfinity.webhookUrl}
        status={tikfinity.status}
        enabled={tikfinity.enabled}
        messageCount={tikfinity.messageCount}
        answerCount={tikfinity.answerCount}
        lastMessage={tikfinity.lastMessage}
        onSaveUrl={tikfinity.saveUrl}
        onSaveWebhookUrl={tikfinity.saveWebhookUrl}
        onTest={tikfinity.testConnection}
        onEnable={tikfinity.enableConnection}
        onDisable={tikfinity.disableConnection}
        onBack={() => setScreen('home')}
      />
    );
  }

  if (screen === 'history') {
    return <HistoryScreen onBack={() => setScreen('home')} />;
  }

  // ── In-game screens ──
  return (
    <div className="relative">

      {isInGame && <EndButton onClick={handleRegularEnd} />}
      {isInGame && <EmergencyButton onClick={handleEmergencyStop} />}

      {showSummary && (
        <SummaryModal
          players={players}
          settings={settings}
          onContinue={() => setShowSummary(false)}
          onGoFinal={saveAndGoFinal}
          onGoHome={() => { setShowSummary(false); saveAndReset(); }}
        />
      )}

      {screen === 'team-join' && (
        <TeamJoinScreen
          settings={settings}
          players={players}
          onStart={beginQuestions}
          onSimulateFake={simulateFakeJoin}
        />
      )}

      {screen === 'question' && currentQuestion && (
        <QuestionScreen
          question={currentQuestion}
          questionIndex={currentQuestionIndex}
          totalQuestions={activeQuestions.length}
          players={players}
          answers={answers}
          showingResult={showingResult}
          manualCorrectAnswer={manualCorrectAnswer}
          groupTurnTeamWins={groupTurnTeamWins}
          questionStartTime={questionStartTime}
          settings={settings}
          floatingAnswers={floatingAnswers}
          activeTurnTeam={activeTurnTeam}
          onReveal={revealAnswer}
          onNextDirect={nextQuestion}
          onAdminSelectAnswer={revealWithManualAnswer}
          onSubmitAnswer={(playerName, answer) =>
            submitAnswer({
              playerName,
              answer,
              timestamp: Date.now(),
              team: settings.gameMode !== 'followers' ? 1 : undefined,
            })
          }
        />
      )}

      {screen === 'team-score' && (
        <TeamScoreScreen
          players={players}
          settings={settings}
          questionIndex={currentQuestionIndex}
          totalQuestions={activeQuestions.length}
          questionStartTime={questionStartTime}
          onNext={nextQuestion}
        />
      )}

      {screen === 'final' && (
        <FinalScreen
          players={getLeaderboard()}
          settings={settings}
          groupTurnTeamWins={groupTurnTeamWins}
          onRestart={resetGame}
        />
      )}

      {!['question', 'team-score', 'final', 'team-join'].includes(screen) && (
        <div className="min-h-screen bg-electric flex items-center justify-center">
          <p className="text-white font-bold">جارٍ التحميل...</p>
        </div>
      )}
    </div>
  );
}

// ── Read TikFinity / Webhook visibility toggles from per-user settings in localStorage ──
function updateDebugFlag(username: string, flag: 'showTikfinityBox' | 'showWebhookPanel', value: boolean) {
  const key = `mtc-settings-v1:${username}`;
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : {};
    parsed[flag] = value;
    localStorage.setItem(key, JSON.stringify(parsed));
    window.dispatchEvent(new CustomEvent('mtc-settings-updated'));
  } catch {}
}

function useDebugVisibility(username: string | undefined): { tikfinityBox: boolean; webhookPanel: boolean } {
  const [state, setState] = useState({ tikfinityBox: false, webhookPanel: false });
  useEffect(() => {
    if (!username) { setState({ tikfinityBox: false, webhookPanel: false }); return; }
    const key = `mtc-settings-v1:${username}`;
    const read = () => {
      try {
        const raw = localStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw);
          // Backward-compat: old single flag still respected if present
          const legacy = !!parsed?.showTikfinityDebug;
          setState({
            tikfinityBox: parsed?.showTikfinityBox !== undefined ? !!parsed.showTikfinityBox : legacy,
            webhookPanel: parsed?.showWebhookPanel !== undefined ? !!parsed.showWebhookPanel : legacy,
          });
          return;
        }
      } catch {}
      setState({ tikfinityBox: false, webhookPanel: false });
    };
    read();
    const onStorage = (e: StorageEvent) => { if (e.key === key) read(); };
    const onCustom = () => read();
    window.addEventListener('storage', onStorage);
    window.addEventListener('mtc-settings-updated', onCustom);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('mtc-settings-updated', onCustom);
    };
  }, [username]);
  return state;
}

// ── Auth gate — renders LoginScreen or GameApp (keyed by username so it remounts on user switch) ──
export default function App() {
  const { currentUser, login, logout, addUser, removeUser, allUsers, exportUsersCode, exportUserCode, importUsersCode } = useAuth();
  const { tikfinityBox, webhookPanel } = useDebugVisibility(currentUser?.username);

  if (!currentUser) {
    return <LoginScreen onLogin={login} onImportCode={importUsersCode} />;
  }

  return (
    <>
      <GameApp
        key={currentUser.username}
        currentUser={currentUser}
        onLogout={logout}
        addUser={addUser}
        removeUser={removeUser}
        allUsers={allUsers}
        exportUsersCode={exportUsersCode}
        exportUserCode={exportUserCode}
      />
      {tikfinityBox && (
        <TikFinityDebugBox onClose={() => updateDebugFlag(currentUser.username, 'showTikfinityBox', false)} />
      )}
      {webhookPanel && (
        <WebhookLivePanel onClose={() => updateDebugFlag(currentUser.username, 'showWebhookPanel', false)} />
      )}
    </>
  );
}
