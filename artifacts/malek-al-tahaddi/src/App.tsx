import { useEffect } from 'react';
import { useGame } from './hooks/useGame';
import { HomeScreen } from './pages/HomeScreen';
import { SettingsScreen } from './pages/SettingsScreen';
import { QuestionScreen } from './pages/QuestionScreen';
import { TeamScoreScreen } from './pages/TeamScoreScreen';
import { FinalScreen } from './pages/FinalScreen';
import { ManageQuestionsScreen } from './pages/ManageQuestionsScreen';
import { TikTokGuideScreen } from './pages/TikTokGuideScreen';

export default function App() {
  const {
    screen, setScreen,
    currentQuestionIndex,
    activeQuestions,
    questions,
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
  } = useGame();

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
        totalQuestions={questions.length}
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
        onAdd={addQuestion}
        onUpdate={updateQuestion}
        onDelete={deleteQuestion}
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
          submitAnswer({ playerName, answer, timestamp: Date.now(), team: 1 })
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
