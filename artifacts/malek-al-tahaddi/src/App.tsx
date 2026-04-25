import { useEffect } from 'react';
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

export default function App() {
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

  const currentQuestion = activeQuestions[currentQuestionIndex];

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
    return (
      <TikTokGuideScreen
        onBack={() => setScreen('home')}
      />
    );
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

  if (screen === 'question' && currentQuestion) {
    return (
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
    );
  }

  if (screen === 'team-score') {
    return (
      <TeamScoreScreen
        players={players}
        settings={settings}
        questionIndex={currentQuestionIndex}
        totalQuestions={activeQuestions.length}
        onNext={nextQuestion}
      />
    );
  }

  if (screen === 'final') {
    return (
      <FinalScreen
        players={getLeaderboard()}
        settings={settings}
        onRestart={resetGame}
      />
    );
  }

  return (
    <div className="min-h-screen bg-electric flex items-center justify-center">
      <p className="text-white font-bold">جارٍ التحميل...</p>
    </div>
  );
}
