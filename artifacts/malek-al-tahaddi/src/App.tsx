import { useEffect, useState } from 'react';
import { LogOut, AlertTriangle } from 'lucide-react';
import { useGame } from './hooks/useGame';
import { useTikFinity } from './hooks/useTikFinity';
import { HomeScreen } from './pages/HomeScreen';
import { SettingsScreen } from './pages/SettingsScreen';
import { QuestionScreen } from './pages/QuestionScreen';
import { TeamScoreScreen } from './pages/TeamScoreScreen';
import { FinalScreen } from './pages/FinalScreen';
import { ManageQuestionsScreen } from './pages/ManageQuestionsScreen';
import { TikTokGuideScreen } from './pages/TikTokGuideScreen';
import { TikFinityConnectScreen } from './pages/TikFinityConnectScreen';

const IN_GAME_SCREENS = new Set(['question', 'team-score', 'final']);

function EndGameModal({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center pb-6 px-4"
      style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)' }}
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm bg-card border border-border rounded-3xl p-6 flex flex-col gap-4 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Icon + title */}
        <div className="flex flex-col items-center gap-3 pb-2">
          <div className="w-14 h-14 rounded-2xl bg-red-500/15 border border-red-500/30 flex items-center justify-center">
            <AlertTriangle className="w-7 h-7 text-red-400" />
          </div>
          <h3 className="text-white font-black text-xl text-center">إنهاء المسابقة؟</h3>
          <p className="text-muted-foreground text-sm text-center leading-relaxed">
            سيتم إيقاف المسابقة الحالية والعودة إلى الصفحة الرئيسية.
            <br />
            الإعدادات وبنك الأسئلة محفوظان.
          </p>
        </div>

        {/* Buttons */}
        <div className="flex flex-col gap-2">
          <button
            onClick={onConfirm}
            className="w-full py-4 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-black text-lg flex items-center justify-center gap-2 active:scale-95 transition-all"
          >
            <LogOut className="w-5 h-5" />
            نعم، إنهاء المسابقة
          </button>
          <button
            onClick={onCancel}
            className="w-full py-4 rounded-2xl bg-background border border-border text-white font-black text-lg active:scale-95 transition-all"
          >
            متابعة المسابقة
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [showEndConfirm, setShowEndConfirm] = useState(false);

  const {
    screen, setScreen,
    currentQuestionIndex,
    activeQuestions,
    questions,
    questionBanks,
    activeBankId,
    players,
    answers,
    questionStartTime,
    showingResult,
    floatingAnswers,
    settings, setSettings,
    startGame,
    submitAnswer,
    revealAnswer,
    revealAndGoToTeamScore,
    nextQuestion,
    simulateFakeAnswer,
    simulateMultipleFakeAnswers,
    resetGame,
    getLeaderboard,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    addBank,
    renameBank,
    deleteBank,
    duplicateBank,
    setActiveBank,
  } = useGame();

  const tikfinity = useTikFinity(submitAnswer);

  useEffect(() => {
    document.title = settings.competitionName || 'ملك التحدي';
    document.documentElement.lang = 'ar';
    document.documentElement.dir = 'rtl';
    document.documentElement.classList.add('dark');
  }, [settings.competitionName]);

  function handleEndGame() {
    setShowEndConfirm(false);
    resetGame();
  }

  const currentQuestion = activeQuestions[currentQuestionIndex];
  const isInGame = IN_GAME_SCREENS.has(screen);

  if (screen === 'home') {
    return (
      <HomeScreen
        settings={settings}
        onStart={startGame}
        onSettings={() => setScreen('settings')}
        onManageQuestions={() => setScreen('manage-questions')}
        onTikTokGuide={() => setScreen('tiktok-guide')}
        onTikFinityConnect={() => setScreen('tikfinity-connect')}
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
      />
    );
  }

  if (screen === 'manage-questions') {
    return (
      <ManageQuestionsScreen
        questions={questions}
        questionBanks={questionBanks}
        activeBankId={activeBankId}
        onAdd={addQuestion}
        onUpdate={updateQuestion}
        onDelete={deleteQuestion}
        onAddBank={addBank}
        onRenameBank={renameBank}
        onDeleteBank={deleteBank}
        onDuplicateBank={duplicateBank}
        onSetActiveBank={setActiveBank}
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
        status={tikfinity.status}
        enabled={tikfinity.enabled}
        messageCount={tikfinity.messageCount}
        answerCount={tikfinity.answerCount}
        lastMessage={tikfinity.lastMessage}
        onSaveUrl={tikfinity.saveUrl}
        onTest={tikfinity.testConnection}
        onEnable={tikfinity.enableConnection}
        onDisable={tikfinity.disableConnection}
        onBack={() => setScreen('home')}
      />
    );
  }

  // ── In-game screens (question / team-score / final) ──
  // Rendered with a shared "End Game" button fixed at the top
  return (
    <div className="relative">
      {/* End-game floating button — visible on all in-game screens */}
      {isInGame && (
        <button
          onClick={() => setShowEndConfirm(true)}
          aria-label="إنهاء المسابقة"
          className="fixed top-3 right-3 z-40 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-black/60 border border-red-500/40 text-red-400 text-xs font-black backdrop-blur-sm active:scale-95 transition-all hover:bg-red-500/20 hover:border-red-400/60 shadow-lg"
        >
          <LogOut className="w-4 h-4" />
          إنهاء
        </button>
      )}

      {/* Confirmation modal */}
      {showEndConfirm && (
        <EndGameModal
          onConfirm={handleEndGame}
          onCancel={() => setShowEndConfirm(false)}
        />
      )}

      {/* Page content */}
      {screen === 'question' && currentQuestion && (
        <QuestionScreen
          question={currentQuestion}
          questionIndex={currentQuestionIndex}
          totalQuestions={activeQuestions.length}
          players={players}
          answers={answers}
          showingResult={showingResult}
          questionStartTime={questionStartTime}
          settings={settings}
          floatingAnswers={floatingAnswers}
          onReveal={revealAnswer}
          onGoToTeamScore={revealAndGoToTeamScore}
          onSimulateFake={simulateFakeAnswer}
          onSimulateMultiple={simulateMultipleFakeAnswers}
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
          onNext={nextQuestion}
        />
      )}

      {screen === 'final' && (
        <FinalScreen
          players={getLeaderboard()}
          settings={settings}
          onRestart={resetGame}
        />
      )}

      {/* Fallback */}
      {!['question', 'team-score', 'final'].includes(screen) && (
        <div className="min-h-screen bg-electric flex items-center justify-center">
          <p className="text-white font-bold">جارٍ التحميل...</p>
        </div>
      )}
    </div>
  );
}
