import { useState } from 'react';
import { ArrowRight, Trophy, Clock, Trash2, ChevronDown, ChevronUp, Users, MessageSquare, Crown } from 'lucide-react';
import type { CompetitionRecord } from '../types';
import { loadHistory, clearHistory, formatDate } from '../utils/history';

interface Props {
  onBack: () => void;
}

function RecordCard({ record }: { record: CompetitionRecord }) {
  const [expanded, setExpanded] = useState(false);
  const isTeams = record.gameMode === 'teams' || record.gameMode === 'group-turn';
  const isGroupTurn = record.gameMode === 'group-turn';
  const t1Wins = record.team1Score > record.team2Score;
  const t2Wins = record.team2Score > record.team1Score;
  const tied = record.team1Score === record.team2Score;

  return (
    <div className="card-glow rounded-2xl p-4 flex flex-col gap-3">
      {/* Header row */}
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
          isGroupTurn ? 'bg-orange-600/20 border border-orange-500/30'
          : isTeams ? 'bg-blue-600/20 border border-blue-500/30'
          : 'bg-emerald-600/20 border border-emerald-500/30'
        }`}>
          {isGroupTurn
            ? <span className="text-lg">🔄</span>
            : isTeams
            ? <Users className="w-5 h-5 text-blue-400" />
            : <MessageSquare className="w-5 h-5 text-emerald-400" />
          }
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white font-black text-sm truncate">{record.competitionName}</p>
          <p className="text-muted-foreground text-xs mt-0.5 flex items-center gap-1">
            <Clock className="w-3 h-3 flex-shrink-0" />
            {formatDate(record.date)}
          </p>
        </div>
        <span className={`text-xs font-black px-2 py-0.5 rounded-full flex-shrink-0 ${
          isGroupTurn ? 'bg-orange-600/20 text-orange-300'
          : isTeams ? 'bg-blue-600/20 text-blue-300'
          : 'bg-emerald-600/20 text-emerald-300'
        }`}>
          {isGroupTurn ? 'دوريات' : isTeams ? 'فريقين' : 'متابعين'}
        </span>
      </div>

      {/* Scores / Winner */}
      {isTeams ? (
        <div className="flex items-center gap-2 bg-background rounded-xl p-3">
          <div className={`flex-1 text-center rounded-lg p-2 flex flex-col items-center gap-1 ${t1Wins ? 'bg-yellow-400/10' : 'bg-card'}`}>
            <div className="flex items-center justify-center gap-1 w-full">
              {t1Wins && <Crown className="w-3.5 h-3.5 text-yellow-400 flex-shrink-0" />}
              <p className="text-blue-200 font-bold text-xs truncate">{record.team1Name}</p>
            </div>
            <div className="flex items-baseline gap-1">
              <p className={`font-black text-2xl leading-none ${t1Wins ? 'text-yellow-300' : 'text-white'}`}>{record.team1Score}</p>
              <p className="text-muted-foreground text-xs font-bold">{isGroupTurn ? 'سؤال' : 'نقطة'}</p>
            </div>
          </div>
          <div className="text-center px-1">
            <p className="text-muted-foreground font-black text-sm">vs</p>
            {tied && <p className="text-yellow-300 text-xs font-black">تعادل</p>}
          </div>
          <div className={`flex-1 text-center rounded-lg p-2 flex flex-col items-center gap-1 ${t2Wins ? 'bg-yellow-400/10' : 'bg-card'}`}>
            <div className="flex items-center justify-center gap-1 w-full">
              {t2Wins && <Crown className="w-3.5 h-3.5 text-yellow-400 flex-shrink-0" />}
              <p className="text-purple-200 font-bold text-xs truncate">{record.team2Name}</p>
            </div>
            <div className="flex items-baseline gap-1">
              <p className={`font-black text-2xl leading-none ${t2Wins ? 'text-yellow-300' : 'text-white'}`}>{record.team2Score}</p>
              <p className="text-muted-foreground text-xs font-bold">{isGroupTurn ? 'سؤال' : 'نقطة'}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-background rounded-xl p-3 flex items-center gap-3">
          <Crown className="w-5 h-5 text-yellow-400 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-muted-foreground text-xs">الفائز</p>
            <p className="text-white font-black text-sm truncate">{record.winner}</p>
          </div>
          {record.topPlayers[0] && (
            <div className="flex items-baseline gap-1">
              <p className="text-yellow-400 font-black text-xl leading-none">{record.topPlayers[0].score}</p>
              <p className="text-muted-foreground text-xs font-bold">نقطة</p>
            </div>
          )}
        </div>
      )}

      {/* Meta */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="bg-card rounded-lg px-2 py-1 font-bold">
          {record.questionsPlayed} / {record.totalQuestions} سؤال
        </span>
        {isTeams && (
          <span className="bg-card rounded-lg px-2 py-1 font-bold">
            🏆 {record.winner}
          </span>
        )}
      </div>

      {/* Expand top players */}
      {record.topPlayers.length > 0 && (
        <>
          <button
            onClick={() => setExpanded(e => !e)}
            className="flex items-center justify-between w-full text-xs text-muted-foreground font-bold py-1 active:opacity-70"
          >
            <span>أفضل اللاعبين ({record.topPlayers.length})</span>
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {expanded && (
            <div className="flex flex-col gap-1.5 pt-1 border-t border-border/30">
              {record.topPlayers.map((p, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className={`w-6 h-6 rounded-md flex items-center justify-center font-black text-xs flex-shrink-0 ${
                    i === 0 ? 'bg-yellow-400/20 text-yellow-400' :
                    i === 1 ? 'bg-gray-400/15 text-gray-400' :
                    i === 2 ? 'bg-orange-400/15 text-orange-400' :
                    'bg-card text-muted-foreground'
                  }`}>{i + 1}</span>
                  <span className="flex-1 text-white text-xs font-bold truncate">{p.name}</span>
                  {p.team && isTeams && (
                    <span className={`text-xs px-1.5 py-0.5 rounded font-bold ${
                      p.team === 1 ? 'bg-blue-600/20 text-blue-300' : 'bg-purple-600/20 text-purple-300'
                    }`}>
                      {p.team === 1 ? 'ف١' : 'ف٢'}
                    </span>
                  )}
                  <span className="text-yellow-400 font-black text-sm">{p.score}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function HistoryScreen({ onBack }: Props) {
  const [records, setRecords] = useState<CompetitionRecord[]>(() => loadHistory());
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  function handleClear() {
    clearHistory();
    setRecords([]);
    setShowClearConfirm(false);
  }

  return (
    <div className="min-h-screen bg-electric flex flex-col p-4 pb-10">
      <div className="w-full max-w-3xl mx-auto flex flex-col gap-4">

        {/* Header */}
        <div className="flex items-center justify-between pt-4 pb-2">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="p-2 rounded-xl bg-card border border-border active:scale-95 transition-transform">
              <ArrowRight className="w-5 h-5 text-white" />
            </button>
            <div>
              <h2 className="text-xl font-black text-white">سجل المسابقات</h2>
              <p className="text-muted-foreground text-xs">{records.length} مسابقة مسجّلة</p>
            </div>
          </div>
          {records.length > 0 && !showClearConfirm && (
            <button
              onClick={() => setShowClearConfirm(true)}
              className="p-2 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 active:scale-95 transition-all"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Clear confirm */}
        {showClearConfirm && (
          <div className="card-glow rounded-2xl p-4 border border-red-500/30 bg-red-500/10 flex flex-col gap-3">
            <p className="text-white font-black text-sm text-center">هل تريد حذف سجل المسابقات كاملاً؟</p>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={handleClear} className="py-3 rounded-xl bg-red-600 text-white font-black text-sm active:scale-95">
                نعم، احذف
              </button>
              <button onClick={() => setShowClearConfirm(false)} className="py-3 rounded-xl bg-card border border-border text-white font-bold text-sm active:scale-95">
                إلغاء
              </button>
            </div>
          </div>
        )}

        {/* Empty state */}
        {records.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-20 h-20 rounded-full bg-card border border-border flex items-center justify-center">
              <Trophy className="w-10 h-10 text-muted-foreground/40" />
            </div>
            <p className="text-muted-foreground font-bold text-center">لا يوجد سجل مسابقات بعد</p>
            <p className="text-muted-foreground/60 text-sm text-center">
              سيُحفظ سجل كل مسابقة تلقائياً عند الإنهاء
            </p>
          </div>
        )}

        {/* Records list */}
        {records.map(record => (
          <RecordCard key={record.id} record={record} />
        ))}
      </div>
    </div>
  );
}
