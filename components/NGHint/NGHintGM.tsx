import React, { useState, useEffect, useCallback, useRef } from 'react';
import { NGHintState, NGHintStatus, NGMode, NGGameModeType, NGHintSettings, CustomNGQuestion } from '../../types';
import { getRandomWord, generateNGWords, getNGCountByMode } from '../../services/wordService';
import { ngWordData } from '../../services/ngWordData';
import { suggestNGWords } from '../../services/customNGPresets';
import RulesModal from '../RulesModal';
import Timer from '../Timer';
import { 
  PlayIcon, 
  PauseIcon, 
  SkipForwardIcon, 
  CheckCircleIcon, 
  EyeIcon, 
  EyeOffIcon, 
  ClipboardIcon, 
  RotateCcwIcon, 
  ClockIcon,
  TrophyIcon,
  ShieldCheckIcon,
  HomeIcon,
  ArrowLeftIcon,
  QuestionMarkCircleIcon,
  InfinityIcon,
  SparklesIcon,
  ShuffleIcon,
  LightbulbIcon,
  TrashIcon,
  PlusIcon,
  XMarkIcon
} from '../Icons';

interface NGHintGMProps {
  initialSettings: NGHintSettings;
  onRestart: () => void;
  onBack?: () => void;
}

interface QuestionLogEntry {
  word: string;
  result: 'correct' | 'pass';
  hints?: string[];
}

const NGHintGM: React.FC<NGHintGMProps> = ({ initialSettings, onRestart, onBack }) => {
  const [state, setState] = useState<NGHintState>({
    gameModeType: initialSettings.gameModeType,
    questionSource:
      initialSettings.questionSource ||
      (initialSettings.customQuestions && initialSettings.customQuestions.length > 0 ? 'custom' : 'random'),
    timeLimit: initialSettings.timeLimit,
    remainingTime: initialSettings.timeLimit,
    elapsedTime: 0,
    score: 0,
    currentWord: '',
    currentNGWords: [],
    ngMode: initialSettings.ngMode,
    usedWords: [],
    customQuestions: initialSettings.customQuestions || [],
    currentQuestionIndex: 0,
    status: NGHintStatus.Setup,
    isWordHidden: true,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [scoreCopied, setScoreCopied] = useState(false);
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addWord, setAddWord] = useState('');
  const [addNGWords, setAddNGWords] = useState('');
  const [questionLogs, setQuestionLogs] = useState<QuestionLogEntry[]>([]);
  const [spokenHints, setSpokenHints] = useState<string[]>([]);
  const [hintInput, setHintInput] = useState('');
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const addSuggestions = addWord.trim() ? suggestNGWords(addWord) : [];

  // Update local state helper
  const updateState = (updates: Partial<NGHintState>) => {
    setState(prev => ({ ...prev, ...updates }));
  };

  // Timer logic (standard timed mode only)
  useEffect(() => {
    if (state.status !== NGHintStatus.Playing || state.gameModeType !== NGGameModeType.STANDARD) {
      return;
    }

    timerRef.current = setInterval(() => {
      setState(prev => {
        if (prev.remainingTime <= 1) {
          return { ...prev, remainingTime: 0, status: NGHintStatus.Finished };
        }
        return {
          ...prev,
          remainingTime: prev.remainingTime - 1,
          elapsedTime: prev.elapsedTime + 1,
        };
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [state.status, state.gameModeType]);

  // Random mode (standard timed OR untimed random): fetch next random word
  const nextWordRandom = useCallback(async (isCorrect: boolean, recordLog: boolean = true) => {
    if (recordLog && state.currentWord) {
      setQuestionLogs(prev => [
        ...prev,
        {
          word: state.currentWord,
          result: isCorrect ? 'correct' : 'pass',
          hints: spokenHints.length > 0 ? [...spokenHints] : undefined,
        },
      ]);
    }

    setSpokenHints([]);
    setHintInput('');
    setIsLoading(true);
    updateState({ 
      isWordHidden: true,
      currentWord: '',
      currentNGWords: [] 
    });
    
    const word = getRandomWord(state.usedWords);
    const ngWords = await generateNGWords(word, getNGCountByMode(state.ngMode));
    
    updateState({
      currentWord: word,
      currentNGWords: ngWords,
      usedWords: [...state.usedWords, word],
      score: isCorrect ? state.score + 1 : state.score,
      isWordHidden: true,
    });
    setIsLoading(false);
  }, [state.usedWords, state.score, state.ngMode, state.currentWord, spokenHints]);

  // Custom list mode: advance through questions
  const nextWordCustom = useCallback((isCorrect: boolean) => {
    const newScore = isCorrect ? state.score + 1 : state.score;
    const nextIndex = state.currentQuestionIndex + 1;

    if (state.currentWord) {
      setQuestionLogs(prev => [
        ...prev,
        {
          word: state.currentWord,
          result: isCorrect ? 'correct' : 'pass',
          hints: spokenHints.length > 0 ? [...spokenHints] : undefined,
        },
      ]);
    }

    setSpokenHints([]);
    setHintInput('');

    if (nextIndex < state.customQuestions.length) {
      const nextQ = state.customQuestions[nextIndex];
      updateState({
        currentQuestionIndex: nextIndex,
        currentWord: nextQ.word,
        currentNGWords: nextQ.ngWords,
        score: newScore,
        isWordHidden: true,
      });
    } else {
      // Completed all custom questions
      updateState({
        score: newScore,
        status: NGHintStatus.Finished,
      });
    }
  }, [state.score, state.currentQuestionIndex, state.customQuestions, state.currentWord, spokenHints]);

  // Unified nextWord
  const handleNextWord = useCallback((isCorrect: boolean) => {
    if (state.gameModeType === NGGameModeType.CUSTOM && state.questionSource === 'custom') {
      nextWordCustom(isCorrect);
    } else {
      nextWordRandom(isCorrect, true);
    }
  }, [state.gameModeType, state.questionSource, nextWordCustom, nextWordRandom]);

  const loadFirstRandomWord = async (ngMode: NGMode, initialStatus: NGHintStatus = NGHintStatus.Ready) => {
    setIsLoading(true);
    const word = getRandomWord([]);
    const ngWords = await generateNGWords(word, getNGCountByMode(ngMode));
    setState(prev => ({
      ...prev,
      score: 0,
      elapsedTime: 0,
      usedWords: [word],
      currentWord: word,
      currentNGWords: ngWords,
      status: initialStatus,
      isWordHidden: true,
    }));
    setIsLoading(false);
  };

  // Start game
  const startGame = async () => {
    setQuestionLogs([]);
    setSpokenHints([]);
    setHintInput('');
    if (state.gameModeType === NGGameModeType.CUSTOM && state.questionSource === 'custom') {
      const firstQ = state.customQuestions[0];
      if (firstQ) {
        updateState({
          currentWord: firstQ.word,
          currentNGWords: firstQ.ngWords,
          currentQuestionIndex: 0,
          status: NGHintStatus.Playing,
          isWordHidden: true,
        });
      }
    } else if (state.gameModeType === NGGameModeType.CUSTOM && state.questionSource === 'random') {
      await loadFirstRandomWord(state.ngMode, NGHintStatus.Playing);
    } else {
      await loadFirstRandomWord(state.ngMode, NGHintStatus.Ready);
    }
  };

  // Replay questions
  const handleReplay = async () => {
    setQuestionLogs([]);
    setSpokenHints([]);
    setHintInput('');
    if (state.gameModeType === NGGameModeType.CUSTOM && state.questionSource === 'custom') {
      const firstQ = state.customQuestions[0];
      setState(prev => ({
        ...prev,
        score: 0,
        elapsedTime: 0,
        currentQuestionIndex: 0,
        currentWord: firstQ ? firstQ.word : '',
        currentNGWords: firstQ ? firstQ.ngWords : [],
        status: NGHintStatus.Playing,
        isWordHidden: true,
      }));
    } else if (state.gameModeType === NGGameModeType.CUSTOM && state.questionSource === 'random') {
      await loadFirstRandomWord(state.ngMode, NGHintStatus.Playing);
    } else {
      setState(prev => ({
        ...prev,
        remainingTime: prev.timeLimit,
        elapsedTime: 0,
        score: 0,
        usedWords: [],
        currentWord: '',
        currentNGWords: [],
        status: NGHintStatus.Setup,
        isWordHidden: true,
      }));
    }
  };

  const handleAddSpokenHint = () => {
    const trimmed = hintInput.trim();
    if (!trimmed) return;
    setSpokenHints(prev => [...prev, trimmed]);
    setHintInput('');
  };

  const handleRemoveSpokenHint = (index: number) => {
    setSpokenHints(prev => prev.filter((_, i) => i !== index));
  };

  // Change NG word difficulty during untimed random play
  const handleChangeNGMode = (newMode: NGMode) => {
    if (newMode === state.ngMode || isLoading) return;
    const targetCount = getNGCountByMode(newMode);

    setState(prev => {
      let updatedNGWords = prev.currentNGWords;
      const pool = ngWordData[prev.currentWord];

      if (pool && pool.length > 0) {
        if (targetCount < prev.currentNGWords.length) {
          updatedNGWords = prev.currentNGWords.slice(0, targetCount);
        } else if (targetCount > prev.currentNGWords.length) {
          const existingSet = new Set(prev.currentNGWords);
          const remaining = pool.filter(w => !existingSet.has(w)).sort(() => 0.5 - Math.random());
          updatedNGWords = [...prev.currentNGWords, ...remaining].slice(0, targetCount);
        }
      }

      return {
        ...prev,
        ngMode: newMode,
        currentNGWords: updatedNGWords,
      };
    });
  };

  // Add an extra question during custom play
  const handleAddQuestionOnFly = () => {
    if (!addWord.trim()) return;
    const ngList = addNGWords.split(/[,、\n\t]+/).map(s => s.trim()).filter(Boolean);
    const newQ: CustomNGQuestion = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      word: addWord.trim(),
      ngWords: ngList,
    };
    updateState({
      customQuestions: [...state.customQuestions, newQ],
    });
    setAddWord('');
    setAddNGWords('');
    setIsAddModalOpen(false);
  };

  const handleApplyAddSuggestion = (ngWord: string) => {
    const currentList = addNGWords
      .split(/[,、\n\t]+/)
      .map(s => s.trim())
      .filter(Boolean);
    if (!currentList.includes(ngWord)) {
      setAddNGWords([...currentList, ngWord].join(', '));
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isAddModalOpen || isRulesOpen || isLoading || e.isComposing) return;

      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      if (state.status !== NGHintStatus.Playing && state.status !== NGHintStatus.Ready) return;
      
      if (e.key === 'Enter') {
        e.preventDefault();
        if (state.status === NGHintStatus.Ready) {
          updateState({ status: NGHintStatus.Playing });
        } else {
          handleNextWord(true);
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        if (state.status === NGHintStatus.Ready) {
          updateState({ status: NGHintStatus.Playing });
        } else {
          handleNextWord(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state.status, handleNextWord, isAddModalOpen, isRulesOpen, isLoading]);

  // Copy to clipboard
  const handleCopy = () => {
    let text = `【お題】\n${state.currentWord}`;
    if (state.currentNGWords.length > 0) {
      text += `\n【NGワード】\n${state.currentNGWords.join('\n')}`;
    }
    
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const isUntimedMode = state.gameModeType === NGGameModeType.CUSTOM;
  const isCustomListMode = isUntimedMode && state.questionSource === 'custom';
  const isRandomUntimedMode = isUntimedMode && state.questionSource === 'random';

  const handleCopyScore = () => {
    let text = '';
    if (isCustomListMode) {
      text = `【NGワードゲーム（制限時間なしモード）結果】\n正解数：${state.score} / ${state.customQuestions.length}問！`;
    } else if (isRandomUntimedMode) {
      text = `【NGワードゲーム（制限時間なし・ランダム）結果】\n正解数：${state.score} / ${questionLogs.length}問！`;
    } else {
      text = `正解数：${state.score}個！`;
    }

    navigator.clipboard.writeText(text).then(() => {
      setScoreCopied(true);
      setTimeout(() => setScoreCopied(false), 2000);
    });
  };

  // SETUP SCREEN
  if (state.status === NGHintStatus.Setup) {
    return (
      <div className="text-center p-8">
        <h2 className="text-3xl font-black text-slate-800 mb-8 flex items-center justify-center gap-3">
          {isUntimedMode ? (
            <SparklesIcon className="w-9 h-9 text-amber-500" />
          ) : (
            <PlayIcon className="w-9 h-9 text-sky-500" />
          )}
          NGワードゲーム GM<ruby>画面<rt>がめん</rt></ruby>
        </h2>
        
        <div className="grid grid-cols-2 gap-6 max-w-lg mx-auto mb-10">
          {isUntimedMode ? (
            <>
              <div className="bg-amber-50 p-6 rounded-2xl border border-amber-200">
                <InfinityIcon className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                <div className="text-sm text-amber-700 font-bold uppercase"><ruby>制限時間<rt>せいげんじかん</rt></ruby></div>
                <div className="text-xl font-black text-amber-900">なし（無制限）</div>
              </div>
              {isCustomListMode ? (
                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                  <SparklesIcon className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <div className="text-sm text-slate-400 font-bold uppercase"><ruby>登録<rt>とうろく</rt></ruby>お<ruby>題数<rt>だいすう</rt></ruby></div>
                  <div className="text-2xl font-black text-slate-800">{state.customQuestions.length}<ruby>問<rt>もん</rt></ruby></div>
                </div>
              ) : (
                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                  <ShuffleIcon className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <div className="text-sm text-slate-400 font-bold uppercase">お<ruby>題<rt>だい</rt></ruby>形式</div>
                  <div className="text-lg font-black text-slate-800">ランダム ({state.ngMode})</div>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                <ClockIcon className="w-8 h-8 text-sky-500 mx-auto mb-2" />
                <div className="text-sm text-slate-400 font-bold uppercase"><ruby>制限時間<rt>せいげんじかん</rt></ruby></div>
                <div className="text-2xl font-black text-slate-800">{state.timeLimit}<ruby>秒<rt>びょう</rt></ruby></div>
              </div>
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                <ShieldCheckIcon className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <div className="text-sm text-slate-400 font-bold uppercase">NGモード</div>
                <div className="text-2xl font-black text-slate-800">{state.ngMode}</div>
              </div>
            </>
          )}
        </div>

        <button
          onClick={startGame}
          className={`px-12 py-5 text-white font-black text-2xl rounded-2xl shadow-xl active:scale-95 transition-all flex items-center gap-3 mx-auto ${
            isUntimedMode 
              ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-200' 
              : 'bg-sky-500 hover:bg-sky-600 shadow-sky-200'
          }`}
        >
          <PlayIcon className="w-8 h-8" />
          プレイ<ruby>開始<rt>かいし</rt></ruby>！
        </button>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-8">
          {onBack && (
            <button
              onClick={onBack}
              className="px-6 py-3 text-slate-500 font-bold hover:text-slate-700 transition-all flex items-center gap-2"
            >
              <ArrowLeftIcon className="w-5 h-5" />
              設定へ戻る
            </button>
          )}
          <button
            onClick={onRestart}
            className="px-6 py-3 text-slate-400 font-bold hover:text-slate-600 transition-all flex items-center gap-2"
          >
            <HomeIcon className="w-5 h-5" />
            ホームへ<ruby>戻<rt>もど</rt></ruby>る
          </button>
        </div>
        <button
          onClick={() => setIsRulesOpen(true)}
          className="mt-4 px-8 py-3 text-slate-400 font-bold hover:text-sky-500 transition-all flex items-center gap-2 mx-auto"
        >
          <QuestionMarkCircleIcon className="w-5 h-5" />
          ルールを<ruby>確認<rt>かくにん</rt></ruby>
        </button>
      </div>
    );
  }

  // FINISHED SCREEN
  if (state.status === NGHintStatus.Finished) {
    return (
      <div className="text-center p-8">
        <TrophyIcon className="w-24 h-24 text-amber-500 mx-auto mb-4" />
        <h2 className="text-4xl font-black text-slate-800 mb-2">ゲーム<ruby>終了<rt>しゅうりょう</rt></ruby>！</h2>
        
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="text-5xl sm:text-6xl font-black text-sky-500">
            {isCustomListMode ? (
              <span><ruby>正解数<rt>せいかいすう</rt></ruby>: {state.score} / {state.customQuestions.length}<ruby>問<rt>もん</rt></ruby></span>
            ) : isRandomUntimedMode ? (
              <span><ruby>正解数<rt>せいかいすう</rt></ruby>: {state.score} / {questionLogs.length}<ruby>問<rt>もん</rt></ruby></span>
            ) : (
              <span><ruby>正解数<rt>せいかいすう</rt></ruby>: {state.score}</span>
            )}
          </div>

          {isUntimedMode && questionLogs.length > 0 && (
            <div className="mt-4 w-full max-w-md bg-slate-50 rounded-2xl border border-slate-100 p-4 text-left space-y-2 max-h-60 overflow-y-auto custom-scrollbar">
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">お<ruby>題<rt>だい</rt></ruby>ごとの<ruby>結果<rt>けっか</rt></ruby></div>
              <div className="space-y-2">
                {questionLogs.map((entry, idx) => (
                  <div key={idx} className="bg-white px-3 py-2 rounded-xl border border-slate-100 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-700 truncate mr-2">
                        <span className="text-slate-400 mr-1.5">Q{idx + 1}.</span>
                        {entry.word}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                        entry.result === 'correct'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}>
                        {entry.result === 'correct' ? '正解' : 'PASS'}
                      </span>
                    </div>
                    {entry.hints && entry.hints.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {entry.hints.map((h, hIdx) => (
                          <span
                            key={hIdx}
                            className="text-[10px] px-2 py-0.5 bg-amber-50 text-amber-800 rounded-md border border-amber-100 font-medium"
                          >
                            💡 {h}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={handleCopyScore}
            className="mt-3 text-sm px-4 py-2 bg-slate-100 text-slate-600 rounded-full hover:bg-slate-200 transition-all flex items-center gap-2 relative font-bold"
          >
            <ClipboardIcon className="w-4 h-4" />
            <ruby>結果<rt>けっか</rt></ruby>をコピー
            {scoreCopied && (
              <span className="absolute -top-10 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] px-2 py-1 rounded animate-bounce whitespace-nowrap">
                Copied!
              </span>
            )}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-lg mx-auto">
          {isUntimedMode && (
            <button
              onClick={handleReplay}
              className="flex-1 px-6 py-4 bg-amber-500 text-white font-black text-lg rounded-2xl shadow-lg shadow-amber-100 hover:bg-amber-600 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <RotateCcwIcon className="w-5 h-5" />
              もう<ruby>一度遊<rt>いちどあそ</rt></ruby>ぶ
            </button>
          )}

          {onBack && (
            <button
              onClick={onBack}
              className="flex-1 px-6 py-4 bg-slate-100 text-slate-700 font-black text-lg rounded-2xl hover:bg-slate-200 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <ArrowLeftIcon className="w-5 h-5" />
              設定へ<ruby>戻<rt>もど</rt></ruby>る
            </button>
          )}

          <button
            onClick={onRestart}
            className="flex-1 px-6 py-4 bg-slate-800 text-white font-black text-lg rounded-2xl shadow-xl shadow-slate-200 hover:bg-slate-900 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <HomeIcon className="w-5 h-5" />
            トップへ<ruby>戻<rt>もど</rt></ruby>る
          </button>
        </div>

        <button
          onClick={() => setIsRulesOpen(true)}
          className="mt-8 px-8 py-3 text-slate-400 font-bold hover:text-sky-500 transition-all flex items-center gap-2 mx-auto"
        >
          <QuestionMarkCircleIcon className="w-5 h-5" />
          ルールを<ruby>確認<rt>かくにん</rt></ruby>
        </button>
      </div>
    );
  }

  // PLAYING / READY / PAUSED SCREEN
  const isLastCustomQuestion = isCustomListMode && state.currentQuestionIndex === state.customQuestions.length - 1;

  return (
    <div className="w-full max-w-4xl mx-auto p-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Status / Timer */}
        <div className="space-y-4">
          {isUntimedMode ? (
            /* Untimed status panel (no timer display) */
            <div className="bg-amber-50/70 p-4 rounded-3xl border border-amber-200 flex flex-col items-center">
              <div className="flex items-center gap-2 text-amber-700 font-black text-xs uppercase tracking-widest">
                <InfinityIcon className="w-4 h-4 text-amber-500" />
                <ruby>制限時間<rt>せいげんじかん</rt></ruby>なしモード
              </div>

              {isCustomListMode ? (
                /* Custom question progress bar */
                <div className="w-full mt-3 pt-3 border-t border-amber-200/60">
                  <div className="flex justify-between items-center text-xs font-black text-slate-600 mb-1.5">
                    <span><ruby>進捗<rt>しんちょく</rt></ruby></span>
                    <span className="text-amber-700">
                      {state.currentQuestionIndex + 1} / {state.customQuestions.length}<ruby>問<rt>もん</rt></ruby>
                    </span>
                  </div>
                  <div className="w-full h-2 bg-amber-200/50 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-amber-500 transition-all duration-300"
                      style={{ width: `${((state.currentQuestionIndex + 1) / state.customQuestions.length) * 100}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className="w-full mt-3 pt-3 border-t border-amber-200/60 space-y-2.5">
                  <div className="flex justify-between items-center text-xs font-black text-amber-800">
                    <span className="flex items-center gap-1">
                      <ShieldCheckIcon className="w-3.5 h-3.5 text-amber-600" />
                      NG難易度
                    </span>
                    <span className="text-[11px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                      {getNGCountByMode(state.ngMode)}個
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(Object.keys(NGMode) as Array<keyof typeof NGMode>).map((modeKey) => {
                      const modeVal = NGMode[modeKey];
                      const isActive = state.ngMode === modeVal;
                      return (
                        <button
                          key={modeKey}
                          type="button"
                          disabled={isLoading}
                          onClick={() => handleChangeNGMode(modeVal)}
                          className={`py-1.5 px-2 rounded-xl font-bold text-xs transition-all flex items-center justify-between ${
                            isActive
                              ? 'bg-amber-500 text-white shadow-sm'
                              : 'bg-white text-slate-600 border border-amber-200 hover:bg-amber-100'
                          } disabled:opacity-50`}
                        >
                          <span>{modeVal}</span>
                          <span className={`text-[10px] ${isActive ? 'text-amber-100' : 'text-slate-400'}`}>
                            {getNGCountByMode(modeVal)}個
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Standard timer */
            <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100 flex flex-col items-center">
              <div className="flex items-center gap-2 text-slate-400 font-bold text-xs uppercase tracking-widest mb-2">
                <ClockIcon className="w-4 h-4" />
                <ruby>残<rt>のこ</rt></ruby>り<ruby>時間<rt>じかん</rt></ruby>
              </div>
              <Timer 
                timeLeft={state.remainingTime} 
                timeLimit={state.timeLimit} 
                isRunning={state.status === NGHintStatus.Playing}
                size="sm"
                onClick={() => {
                  if (state.status === NGHintStatus.Playing) updateState({ status: NGHintStatus.Paused });
                  else if (state.status === NGHintStatus.Paused) updateState({ status: NGHintStatus.Playing });
                }}
              />
            </div>
          )}

          {/* Score box */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-400 font-bold text-sm uppercase">
              <TrophyIcon className="w-4 h-4 text-amber-500" />
              スコア（<ruby>正解数<rt>せいかいすう</rt></ruby>）
            </div>
            <div className="text-3xl font-black text-sky-500">
              {state.score}
            </div>
          </div>
          
          {/* Controls */}
          <div className="pt-2 space-y-2">
            {state.status === NGHintStatus.Ready ? (
              <button
                onClick={() => updateState({ status: NGHintStatus.Playing })}
                className="w-full py-4 bg-emerald-500 text-white font-black rounded-xl hover:bg-emerald-600 shadow-lg shadow-emerald-100 transition-all flex items-center justify-center gap-2 animate-bounce"
              >
                <PlayIcon className="w-6 h-6" />
                ゲームスタート！
              </button>
            ) : (
              <>
                {!isUntimedMode && (
                  <button
                    onClick={() => updateState({ status: state.status === NGHintStatus.Playing ? NGHintStatus.Paused : NGHintStatus.Playing })}
                    className="w-full py-3 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-all flex items-center justify-center gap-2"
                  >
                    {state.status === NGHintStatus.Playing ? <PauseIcon className="w-5 h-5" /> : <PlayIcon className="w-5 h-5" />}
                    {state.status === NGHintStatus.Playing ? <ruby>一時停止<rt>いちじていし</rt></ruby> : <ruby>再開<rt>さいかい</rt></ruby>}
                  </button>
                )}
                <button
                  onClick={() => updateState({ status: NGHintStatus.Finished })}
                  className="w-full py-3 mt-2 bg-rose-50 text-rose-500 font-bold rounded-xl hover:bg-rose-100 border border-rose-100 transition-all flex items-center justify-center gap-2"
                >
                  <TrophyIcon className="w-5 h-5" />
                  ゲームを<ruby>終了<rt>しゅうりょう</rt></ruby>する
                </button>
              </>
            )}

            {isCustomListMode && (
              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="w-full py-2.5 bg-amber-50 text-amber-700 font-bold rounded-xl hover:bg-amber-100 border border-amber-200 transition-all flex items-center justify-center gap-1.5 text-xs"
              >
                <PlusIcon className="w-4 h-4" />
                お<ruby>題<rt>だい</rt></ruby>を<ruby>途中追加<rt>とちゅうついか</rt></ruby>
              </button>
            )}

            <button
              onClick={onRestart}
              className="w-full py-3 text-slate-400 font-bold hover:text-slate-600 transition-all flex items-center justify-center gap-2"
            >
              <HomeIcon className="w-4 h-4" />
              ホームへ
            </button>
            <button
              onClick={() => setIsRulesOpen(true)}
              className="w-full py-3 text-slate-400 font-bold hover:text-sky-500 transition-all flex items-center justify-center gap-2"
            >
              <QuestionMarkCircleIcon className="w-4 h-4" />
              ルールを<ruby>確認<rt>かくにん</rt></ruby>
            </button>
          </div>
        </div>

        {/* Center & Right Column: Current Word & Question Panel */}
        <div className="md:col-span-2 space-y-4">
          <p className="text-xs sm:text-sm font-bold text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100">
            ゲームマスターはお題とNGワードをコピーしてゲーム用チャットに貼ってください
          </p>

          <div className={`bg-white p-6 sm:p-8 rounded-3xl border-4 shadow-xl relative overflow-hidden ${
            isUntimedMode ? 'border-amber-400' : 'border-sky-500'
          }`}>
            {/* Top header badge */}
            <div className="flex items-center justify-between mb-2">
              <div className={`text-xs font-black uppercase tracking-widest ${
                isUntimedMode ? 'text-amber-500' : 'text-sky-400'
              }`}>
                {isCustomListMode ? (
                  <span className="flex items-center gap-1.5">
                    <SparklesIcon className="w-4 h-4" />
                    第 {state.currentQuestionIndex + 1} 問 / 全 {state.customQuestions.length} 問
                  </span>
                ) : isRandomUntimedMode ? (
                  <span className="flex items-center gap-1.5">
                    <ShuffleIcon className="w-4 h-4" />
                    ランダム出題・第 {questionLogs.length + 1} 問
                  </span>
                ) : (
                  'CURRENT WORD'
                )}
              </div>
              {isCustomListMode && isLastCustomQuestion && (
                <span className="text-[10px] font-black bg-rose-100 text-rose-600 px-2 py-0.5 rounded-full animate-pulse">
                  最後の問題
                </span>
              )}
            </div>
            
            <div className="mt-4 flex flex-col items-center justify-center min-h-[160px]">
              {isLoading ? (
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500"></div>
              ) : isUntimedMode && state.isWordHidden ? (
                /* Spoken Hint Input Area (shown ONLY while word is hidden in untimed mode) */
                <div className="w-full space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-black text-amber-700">
                      <LightbulbIcon className="w-4 h-4 text-amber-500" />
                      <span><ruby>出題者<rt>しゅつだいしゃ</rt></ruby>が<ruby>発言<rt>はつげん</rt></ruby>したヒント</span>
                      {spokenHints.length > 0 && (
                        <span className="bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full text-[10px]">
                          {spokenHints.length}件
                        </span>
                      )}
                    </div>
                    {spokenHints.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSpokenHints([])}
                        className="text-[11px] font-bold text-slate-400 hover:text-rose-500 flex items-center gap-1 transition-colors"
                      >
                        <TrashIcon className="w-3.5 h-3.5" />
                        クリア
                      </button>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={hintInput}
                      onChange={(e) => setHintInput(e.target.value)}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          handleAddSpokenHint();
                        }
                      }}
                      placeholder="発言されたヒントを入力（Enterで追加）"
                      className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-100"
                    />
                    <button
                      type="button"
                      onClick={handleAddSpokenHint}
                      disabled={!hintInput.trim()}
                      className="px-4 py-2.5 bg-amber-500 text-white font-black text-sm rounded-xl hover:bg-amber-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1 shrink-0"
                    >
                      <PlusIcon className="w-4 h-4" />
                      追加
                    </button>
                  </div>

                  {spokenHints.length === 0 ? (
                    <div className="py-5 px-4 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 text-center text-xs text-slate-400 font-medium">
                      お題は隠れています。出題者が発言したヒントをここに入力・記録できます。
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-3 bg-amber-50/50 rounded-2xl border border-amber-100 custom-scrollbar">
                      {spokenHints.map((hint, idx) => (
                        <div
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-slate-800 font-bold text-sm rounded-xl border border-amber-200 shadow-sm"
                        >
                          <span className="text-[10px] font-black text-amber-500">{idx + 1}.</span>
                          <span>{hint}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSpokenHint(idx)}
                            className="p-0.5 text-slate-300 hover:text-rose-500 transition-colors"
                            title="ヒントを削除"
                          >
                            <XMarkIcon className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className={`text-5xl sm:text-6xl font-black text-slate-800 transition-all ${
                    state.isWordHidden ? 'blur-xl select-none opacity-20' : ''
                  }`}>
                    {state.currentWord || '（お題なし）'}
                  </div>
                  
                  {state.currentNGWords.length > 0 && !state.isWordHidden && (
                    <div className="mt-8 w-full">
                      <div className="text-xs font-black text-rose-400 uppercase tracking-widest mb-2 text-center">NG WORDS</div>
                      <div className="flex flex-wrap justify-center gap-2">
                        {state.currentNGWords.map((ng, i) => (
                          <span key={i} className="px-4 py-2 bg-rose-50 text-rose-600 font-black rounded-lg border border-rose-100">
                            {ng}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Action buttons on card */}
            <div className="mt-8 flex justify-center gap-3">
              <button
                onClick={() => updateState({ isWordHidden: !state.isWordHidden })}
                className="p-3 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-all"
                title={state.isWordHidden ? 'お題を表示' : 'お題を隠す'}
              >
                {state.isWordHidden ? <EyeIcon className="w-6 h-6" /> : <EyeOffIcon className="w-6 h-6" />}
              </button>
              <button
                onClick={handleCopy}
                className="p-3 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-all relative"
                title="お題とNGワードをコピー"
              >
                <ClipboardIcon className="w-6 h-6" />
                {copied && (
                  <span className="absolute -top-10 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] px-2 py-1 rounded animate-bounce whitespace-nowrap">
                    Copied!
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Primary next/pass buttons */}
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => handleNextWord(true)}
              disabled={isLoading || state.status !== NGHintStatus.Playing}
              className="py-6 bg-emerald-500 text-white font-black rounded-2xl shadow-lg shadow-emerald-100 hover:bg-emerald-600 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 transition-all flex items-center justify-center gap-3"
            >
              <CheckCircleIcon className="w-8 h-8 flex-shrink-0" />
              <div className="flex flex-col items-start leading-tight">
                <span className="text-xl sm:text-2xl">
                  {isLastCustomQuestion ? (
                    <><ruby>正解<rt>せいかい</rt></ruby>（<ruby>終了<rt>しゅうりょう</rt></ruby>）</>
                  ) : (
                    <><ruby>次<rt>つぎ</rt></ruby>のお<ruby>題<rt>だい</rt></ruby>へ</>
                  )}
                </span>
                <span className="text-[10px] opacity-70 font-bold uppercase tracking-widest">ENTER</span>
              </div>
            </button>
            <button
              onClick={() => handleNextWord(false)}
              disabled={isLoading || state.status !== NGHintStatus.Playing}
              className="py-6 bg-amber-500 text-white font-black rounded-2xl shadow-lg shadow-amber-100 hover:bg-amber-600 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 transition-all flex items-center justify-center gap-3"
            >
              <SkipForwardIcon className="w-8 h-8 flex-shrink-0" />
              <div className="flex flex-col items-start leading-tight">
                <span className="text-xl sm:text-2xl font-black">
                  {isLastCustomQuestion ? 'PASS (終了)' : 'PASS'}
                </span>
                <span className="text-[10px] opacity-70 font-bold uppercase tracking-widest">SPACE</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Add Question on-the-fly Modal */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 font-black text-slate-800 text-lg">
                <PlusIcon className="w-5 h-5 text-amber-500" />
                お<ruby>題<rt>だい</rt></ruby>を<ruby>追加<rt>ついか</rt></ruby>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-black text-slate-600 block mb-1">お題</label>
                <input
                  type="text"
                  autoFocus
                  value={addWord}
                  onChange={(e) => setAddWord(e.target.value)}
                  placeholder="例: たこ焼き"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm focus:outline-none focus:border-amber-500"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      handleAddQuestionOnFly();
                    }
                  }}
                />
              </div>

              {addSuggestions.length > 0 && (
                <div className="p-2.5 bg-amber-50/70 rounded-xl border border-amber-100 text-xs">
                  <div className="text-amber-800 font-bold mb-1">💡 おすすめNGワード候補:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {addSuggestions.map((s, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleApplyAddSuggestion(s)}
                        className="px-2 py-0.5 bg-white text-amber-700 rounded-md border border-amber-200 text-[11px] font-bold hover:bg-amber-100"
                      >
                        + {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-black text-slate-600 block mb-1">NGワード（カンマ区切り）</label>
                <input
                  type="text"
                  value={addNGWords}
                  onChange={(e) => setAddNGWords(e.target.value)}
                  placeholder="例: タコ, ソース, 大阪, 丸い"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm focus:outline-none focus:border-amber-500"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      handleAddQuestionOnFly();
                    }
                  }}
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={handleAddQuestionOnFly}
                disabled={!addWord.trim()}
                className="flex-1 py-3 bg-amber-500 text-white font-bold text-sm rounded-xl hover:bg-amber-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-md shadow-amber-100"
              >
                <ruby>追加<rt>ついか</rt></ruby>する
              </button>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="px-5 py-3 bg-slate-100 text-slate-600 font-bold text-sm rounded-xl hover:bg-slate-200 transition-all"
              >
                キャンセル
              </button>
            </div>
          </div>
        </div>
      )}

      <RulesModal
        isOpen={isRulesOpen}
        onClose={() => setIsRulesOpen(false)}
        mode={isUntimedMode ? 'ng-hint-untimed' : 'ng-hint'}
      />
    </div>
  );
};

export default NGHintGM;
