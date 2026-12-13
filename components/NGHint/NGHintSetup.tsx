import React, { useState, useEffect } from 'react';
import { NGMode, NGGameModeType, CustomNGQuestion, NGHintSettings, UntimedQuestionSource } from '../../types';
import { 
  ClockIcon, 
  ShieldCheckIcon, 
  PlayIcon, 
  ArrowLeftIcon, 
  HomeIcon, 
  ListIcon, 
  LightbulbIcon, 
  UsersIcon, 
  TrophyIcon,
  PlusIcon,
  TrashIcon,
  SparklesIcon,
  FileTextIcon,
  InfinityIcon,
  ShuffleIcon,
  XMarkIcon
} from '../Icons';
import {
  defaultSampleQuestions,
  parseBulkQuestions,
  suggestNGWords,
  pickRandomPresetQuestions,
  presetWordCount,
} from '../../services/customNGPresets';
import { getNGCountByMode } from '../../services/wordService';

interface NGHintSetupProps {
  initialModeType?: NGGameModeType;
  onStart: (settings: NGHintSettings) => void;
  onBack: () => void;
  onHome: () => void;
}

const CUSTOM_QUESTIONS_STORAGE_KEY = 'ngHintCustomQuestions';

const NGHintSetup: React.FC<NGHintSetupProps> = ({ 
  initialModeType = NGGameModeType.STANDARD, 
  onStart, 
  onBack, 
  onHome 
}) => {
  const [gameModeType, setGameModeType] = useState<NGGameModeType>(initialModeType);
  const [timeLimit, setTimeLimit] = useState(60);
  const [ngMode, setNgMode] = useState<NGMode>(NGMode.NORMAL);
  const [questionSource, setQuestionSource] = useState<UntimedQuestionSource>('random');
  
  // Custom mode state (persisted in localStorage)
  const [customQuestions, setCustomQuestions] = useState<CustomNGQuestion[]>(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_QUESTIONS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage/parse errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_QUESTIONS_STORAGE_KEY, JSON.stringify(customQuestions));
    } catch {
      // Ignore storage errors
    }
  }, [customQuestions]);
  const [inputWord, setInputWord] = useState('');
  const [inputNGWords, setInputNGWords] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Bulk input modal state
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkError, setBulkError] = useState<string | null>(null);

  // Auto-suggestions when typing custom word
  const suggestions = inputWord.trim() ? suggestNGWords(inputWord) : [];

  const handleAddQuestion = () => {
    const trimmedWord = inputWord.trim();
    if (!trimmedWord) {
      setValidationError('お題を入力してください');
      return;
    }

    const ngList = inputNGWords
      .split(/[,、\n\t]+/)
      .map(s => s.trim())
      .filter(Boolean);

    const newQuestion: CustomNGQuestion = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      word: trimmedWord,
      ngWords: ngList,
    };

    setCustomQuestions(prev => [...prev, newQuestion]);
    setInputWord('');
    setInputNGWords('');
    setValidationError(null);
  };

  const handleApplySuggestion = (ngWord: string) => {
    const currentList = inputNGWords
      .split(/[,、\n\t]+/)
      .map(s => s.trim())
      .filter(Boolean);

    if (!currentList.includes(ngWord)) {
      setInputNGWords([...currentList, ngWord].join(', '));
    }
  };

  const handleApplyAllSuggestions = () => {
    if (suggestions.length === 0) return;
    setInputNGWords(suggestions.join(', '));
  };

  const handleDeleteQuestion = (id: string) => {
    setCustomQuestions(prev => prev.filter(q => q.id !== id));
  };

  const handleMoveQuestion = (index: number, direction: 'up' | 'down') => {
    const newQuestions = [...customQuestions];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newQuestions.length) return;
    const temp = newQuestions[index];
    newQuestions[index] = newQuestions[targetIndex];
    newQuestions[targetIndex] = temp;
    setCustomQuestions(newQuestions);
  };

  const handleLoadSamples = () => {
    setCustomQuestions(defaultSampleQuestions);
    setValidationError(null);
  };

  const renderNGModeSelector = (activeColor: 'sky' | 'amber') => (
    <section>
      <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
        <ShieldCheckIcon className="w-4 h-4" />
        NGワード難易度
      </h4>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(Object.keys(NGMode) as Array<keyof typeof NGMode>).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => setNgMode(NGMode[mode])}
            className={`py-3 px-2 rounded-xl font-bold text-xs sm:text-sm transition-all ${
              ngMode === NGMode[mode]
                ? activeColor === 'amber'
                  ? 'bg-amber-500 text-white shadow-lg shadow-amber-200'
                  : 'bg-sky-500 text-white shadow-lg shadow-sky-200'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {NGMode[mode]}
          </button>
        ))}
      </div>
      <p className="mt-2 text-[10px] text-slate-400 font-bold italic leading-tight">
        ※難易度ごとにNGワード数が変わります（EASY: 2個、NORMAL: 3個、HARD: 4個、超HARD: 5個）
      </p>
    </section>
  );

  const handlePickOneRandomToForm = () => {
    const existingWords = customQuestions.map(q => q.word);
    if (inputWord.trim()) existingWords.push(inputWord.trim());
    const [picked] = pickRandomPresetQuestions(1, getNGCountByMode(ngMode), existingWords);
    if (picked) {
      setInputWord(picked.word);
      setInputNGWords(picked.ngWords.join(', '));
      setValidationError(null);
    }
  };

  const handleAddRandomPresetQuestions = (count: number) => {
    const existingWords = customQuestions.map(q => q.word);
    const picked = pickRandomPresetQuestions(count, getNGCountByMode(ngMode), existingWords);
    if (picked.length > 0) {
      setCustomQuestions(prev => [...prev, ...picked]);
      setValidationError(null);
    }
  };

  const handleShuffleQuestions = () => {
    setCustomQuestions(prev => [...prev].sort(() => 0.5 - Math.random()));
  };

  const handleClearAllQuestions = () => {
    setCustomQuestions([]);
  };

  const handleApplyBulkText = () => {
    if (!bulkText.trim()) {
      setBulkError('テキストを入力してください。');
      return;
    }
    const parsed = parseBulkQuestions(bulkText);
    if (parsed.length > 0) {
      setCustomQuestions(prev => [...prev, ...parsed]);
      setBulkText('');
      setBulkError(null);
      setIsBulkModalOpen(false);
      setValidationError(null);
    } else {
      setBulkError('お題を認識できませんでした。形式を確認してください。');
    }
  };

  const handleStart = () => {
    if (gameModeType === NGGameModeType.CUSTOM) {
      if (questionSource === 'custom' && customQuestions.length === 0) {
        setValidationError('お題を1問以上追加してください（「ランダム追加」や「サンプルを読み込む」も使えます）');
        return;
      }
      onStart({
        gameModeType: NGGameModeType.CUSTOM,
        timeLimit: 0,
        ngMode,
        questionSource,
        customQuestions: questionSource === 'custom' ? customQuestions : [],
      });
    } else {
      onStart({
        gameModeType: NGGameModeType.STANDARD,
        timeLimit,
        ngMode,
      });
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      {/* Title */}
      <div className="text-center mb-8">
        <h2 className="text-3xl font-black text-slate-800 mb-2 flex items-center justify-center gap-3">
          <PlayIcon className="w-10 h-10 text-sky-500" />
          NGワードゲーム
        </h2>
        <p className="text-slate-400 font-bold uppercase tracking-widest text-sm">NG Hint Game Setup</p>
      </div>

      {/* Mode Selector Tabs */}
      <div className="mb-8 p-1.5 bg-slate-100 rounded-2xl grid grid-cols-2 gap-2 shadow-inner">
        <button
          onClick={() => {
            setGameModeType(NGGameModeType.STANDARD);
            setValidationError(null);
          }}
          className={`py-3.5 px-4 rounded-xl font-black text-sm sm:text-base flex items-center justify-center gap-2 transition-all ${
            gameModeType === NGGameModeType.STANDARD
              ? 'bg-white text-sky-600 shadow-md scale-[1.02]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <ClockIcon className="w-5 h-5 flex-shrink-0" />
          <div className="text-left">
            <div><ruby>通常<rt>つうじょう</rt></ruby>モード</div>
            <div className="text-[10px] font-normal opacity-75">タイマー<ruby>有<rt>あ</rt></ruby>り・<ruby>自動<rt>じどう</rt></ruby>お<ruby>題<rt>だい</rt></ruby></div>
          </div>
        </button>

        <button
          onClick={() => {
            setGameModeType(NGGameModeType.CUSTOM);
            setValidationError(null);
          }}
          className={`py-3.5 px-4 rounded-xl font-black text-sm sm:text-base flex items-center justify-center gap-2 transition-all ${
            gameModeType === NGGameModeType.CUSTOM
              ? 'bg-white text-amber-600 shadow-md scale-[1.02]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <SparklesIcon className="w-5 h-5 flex-shrink-0" />
          <div className="text-left">
            <div><ruby>制限時間<rt>せいげんじかん</rt></ruby>なし</div>
            <div className="text-[10px] font-normal opacity-75">ランダム / <ruby>自由<rt>じゆう</rt></ruby>お<ruby>題<rt>だい</rt></ruby></div>
          </div>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column: Rules & Guide */}
        <div className="space-y-6">
          <h3 className="text-lg font-black text-slate-700 flex items-center gap-2 border-b-2 border-slate-100 pb-2">
            <ListIcon className="w-5 h-5 text-sky-500" />
            <ruby>遊<rt>あそ</rt></ruby>び<ruby>方<rt>かた</rt></ruby>・ルール
          </h3>
          
          <div className="space-y-4">
            {gameModeType === NGGameModeType.STANDARD ? (
              <>
                <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow group">
                  <div className="flex gap-4">
                    <div className="bg-sky-500 text-white w-11 h-11 rounded-2xl flex items-center justify-center font-black shrink-0 shadow-lg shadow-sky-100 group-hover:scale-110 transition-transform">
                      <UsersIcon className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-black text-sky-500 uppercase tracking-widest">Step 01</span>
                        <div className="font-black text-slate-800 text-base"><ruby>役割<rt>やくわり</rt></ruby>を<ruby>決<rt>き</rt></ruby>める</div>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-500 leading-relaxed font-medium">
                        1〜2人が<span className="text-sky-600 font-bold">「<ruby>回答者<rt>かいとうしゃ</rt></ruby>」</span>になり、残りの全員が<span className="text-sky-600 font-bold">「ヒント<ruby>出題者<rt>しゅつだいしゃ</rt></ruby>」</span>になります。
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow group">
                  <div className="flex gap-4">
                    <div className="bg-amber-400 text-white w-11 h-11 rounded-2xl flex items-center justify-center font-black shrink-0 shadow-lg shadow-amber-100 group-hover:scale-110 transition-transform">
                      <LightbulbIcon className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-black text-amber-500 uppercase tracking-widest">Step 02</span>
                        <div className="font-black text-slate-800 text-base">ヒントを<ruby>出<rt>だ</rt></ruby>す</div>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-500 leading-relaxed font-medium">
                        ヒント<ruby>出題者<rt>しゅつだいしゃ</rt></ruby>はお<ruby>題<rt>だい</rt></ruby>を<ruby>見<rt>み</rt></ruby>てヒントを<ruby>出<rt>だ</rt></ruby>します。<span className="text-rose-500 font-bold">NGワード</span>がある<ruby>場合<rt>ばあい</rt></ruby>は、それを使わずに<ruby>伝<rt>つた</rt></ruby>えましょう。
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-emerald-50 p-4 rounded-3xl border border-emerald-100 flex gap-4 items-center">
                  <div className="bg-emerald-500 text-white p-2 rounded-xl shrink-0">
                    <TrophyIcon className="w-5 h-5" />
                  </div>
                  <p className="text-xs text-emerald-700 font-bold leading-relaxed">
                    <ruby>制限時間内<rt>せいげんじかんない</rt></ruby>にどれだけ<ruby>多<rt>おお</rt></ruby>くの<ruby>正解<rt>せいかい</rt></ruby>を<ruby>導<rt>みちび</rt></ruby>き<ruby>出<rt>だ</rt></ruby>せるか、チームで<ruby>協力<rt>きょうりょく</rt></ruby>して<ruby>挑戦<rt>ちょうせん</rt></ruby>しましょう！
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow group">
                  <div className="flex gap-4">
                    <div className="bg-sky-500 text-white w-11 h-11 rounded-2xl flex items-center justify-center font-black shrink-0 shadow-lg shadow-sky-100 group-hover:scale-110 transition-transform">
                      <UsersIcon className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-black text-sky-500 uppercase tracking-widest">STEP1</span>
                        <div className="font-black text-slate-800 text-base"><ruby>役割<rt>やくわり</rt></ruby>を<ruby>決<rt>き</rt></ruby>める</div>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                        ヒントを<ruby>出<rt>だ</rt></ruby>す<span className="text-sky-600 font-bold"><ruby>出題者<rt>しゅつだいしゃ</rt></ruby>１人</span><br />
                        <ruby>残<rt>のこ</rt></ruby>りのみんなでお<ruby>題<rt>だい</rt></ruby>を<ruby>当<rt>あ</rt></ruby>てよう
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow group">
                  <div className="flex gap-4">
                    <div className="bg-amber-400 text-white w-11 h-11 rounded-2xl flex items-center justify-center font-black shrink-0 shadow-lg shadow-amber-100 group-hover:scale-110 transition-transform">
                      <LightbulbIcon className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-black text-amber-500 uppercase tracking-widest">STEP2</span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                        <ruby>出題者<rt>しゅつだいしゃ</rt></ruby>は<span className="text-rose-500 font-bold">NGワード</span>を<ruby>使<rt>つか</rt></ruby>わずヒントの「<ruby>単語<rt>たんご</rt></ruby>での<ruby>言葉<rt>ことば</rt></ruby>」を<ruby>考<rt>かんが</rt></ruby>よう！<br />
                        ヒントは１つずつ<ruby>教<rt>おし</rt></ruby>えてね
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-amber-50 p-4 sm:p-5 rounded-3xl border border-amber-200 shadow-sm flex gap-4 items-start">
                  <div className="bg-amber-500 text-white w-11 h-11 rounded-2xl flex items-center justify-center font-black shrink-0 shadow-lg shadow-amber-100">
                    <TrophyIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-black text-amber-600 uppercase tracking-widest">STEP3</span>
                    </div>
                    <p className="text-xs sm:text-sm text-amber-900 font-bold leading-relaxed">
                      より<ruby>少<rt>すく</rt></ruby>ないヒントの<ruby>数<rt>かず</rt></ruby>で<ruby>当<rt>あ</rt></ruby>てることを<ruby>目指<rt>めざ</rt></ruby>そう
                    </p>
                  </div>
                </div>
              </>
            )}

            {/* Hint Example Section */}
            <div className="p-5 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                <LightbulbIcon className="w-4 h-4" />
                ヒントの<ruby>例<rt>れい</rt></ruby>
              </h4>
              
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="bg-sky-100 text-sky-600 px-3 py-1 rounded-full text-[10px] font-black uppercase">お<ruby>題<rt>だい</rt></ruby></div>
                  <div className="text-lg font-black text-slate-800">りんご</div>
                </div>

                <div className="flex gap-3">
                  <div className="shrink-0 w-8 h-8 bg-white rounded-full border border-slate-200 flex items-center justify-center shadow-sm">
                    <span className="text-base">💡</span>
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <div className="bg-white p-2.5 rounded-2xl rounded-tl-none border border-slate-200 shadow-sm">
                      <p className="text-xs text-slate-600 font-bold leading-relaxed">
                        「<ruby>丸<rt>まる</rt></ruby>い<ruby>食<rt>た</rt></ruby>べ<ruby>物<rt>もの</rt></ruby>」「ニュートン」「<ruby>青森県<rt>あおもりけん</rt></ruby>」
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] font-black text-rose-400 bg-rose-50 px-2 py-0.5 rounded border border-rose-100 italic">NG: フルーツ, 赤</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Settings */}
        <div className="space-y-6">
          <h3 className="text-lg font-black text-slate-700 flex items-center gap-2 border-b-2 border-slate-100 pb-2">
            <ShieldCheckIcon className="w-5 h-5 text-sky-500" />
            ゲーム<ruby>設定<rt>せってい</rt></ruby>
          </h3>

          {/* STANDARD MODE SETTINGS */}
          {gameModeType === NGGameModeType.STANDARD && (
            <div className="space-y-6">
              {/* Time Limit Selection */}
              <section>
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <ClockIcon className="w-4 h-4" />
                  <ruby>制限時間<rt>せいげんじかん</rt></ruby>
                </h4>
                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                  <div className="flex justify-between items-end mb-3">
                    <div className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Duration</div>
                    <div className="text-3xl font-black text-sky-500 flex items-baseline gap-1">
                      {timeLimit >= 60 ? Math.floor(timeLimit / 60) : 0}
                      <span className="text-sm text-slate-400 font-bold">{timeLimit >= 60 ? '分' : ''}</span>
                      {timeLimit % 60 > 0 || timeLimit < 60 ? timeLimit % 60 : ''}
                      <span className="text-sm text-slate-400 font-bold">{timeLimit % 60 > 0 || timeLimit < 60 ? '秒' : ''}</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="600"
                    step="10"
                    value={timeLimit}
                    onChange={(e) => setTimeLimit(parseInt(e.target.value))}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-500"
                  />
                  <div className="flex justify-between mt-2 px-1">
                    <span className="text-[10px] font-bold text-slate-400">10s</span>
                    <span className="text-[10px] font-bold text-slate-400">5m</span>
                    <span className="text-[10px] font-bold text-slate-400">10m</span>
                  </div>
                </div>
              </section>

              {/* NG Mode Selection */}
              {renderNGModeSelector('sky')}
            </div>
          )}

          {/* UNTIMED MODE SETTINGS */}
          {gameModeType === NGGameModeType.CUSTOM && (
            <div className="space-y-5">
              {/* Untimed Banner */}
              <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200 flex items-center gap-3">
                <div className="bg-amber-500 text-white p-2 rounded-xl">
                  <InfinityIcon className="w-6 h-6" />
                </div>
                <div>
                  <div className="font-black text-amber-900 text-sm">タイマー（<ruby>制限時間<rt>せいげんじかん</rt></ruby>）：なし</div>
                  <div className="text-[11px] text-amber-700 font-medium">時間のカウントダウンはありません。マイペースで進行できます。</div>
                </div>
              </div>

              {/* Question Source Selector */}
              <section>
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-2">
                  <ShuffleIcon className="w-4 h-4" />
                  お<ruby>題<rt>だい</rt></ruby>の出<ruby>題<rt>だい</rt></ruby>方法
                </h4>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setQuestionSource('random');
                      setValidationError(null);
                    }}
                    className={`py-2.5 px-3 rounded-lg font-black text-xs transition-all flex items-center justify-center gap-1.5 ${
                      questionSource === 'random'
                        ? 'bg-white text-amber-600 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <ShuffleIcon className="w-4 h-4" />
                    <span>ランダムお<ruby>題<rt>だい</rt></ruby></span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuestionSource('custom');
                      setValidationError(null);
                    }}
                    className={`py-2.5 px-3 rounded-lg font-black text-xs transition-all flex items-center justify-center gap-1.5 ${
                      questionSource === 'custom'
                        ? 'bg-white text-amber-600 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <SparklesIcon className="w-4 h-4" />
                    <span>
                      <ruby>自由<rt>じゆう</rt></ruby>お<ruby>題<rt>だい</rt></ruby>
                      {customQuestions.length > 0 && ` (${customQuestions.length})`}
                    </span>
                  </button>
                </div>
              </section>

              {/* Random Preset Source Settings */}
              {questionSource === 'random' && (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-600 leading-relaxed font-medium">
                    <span className="font-black text-amber-600">全{presetWordCount}語</span>の既存お題リストからランダムに出題します。お題を登録せずにすぐスタートでき、好きなタイミングで終了できます。
                  </div>

                  {renderNGModeSelector('amber')}
                </div>
              )}

              {/* Custom Questions Setup Form */}
              {questionSource === 'custom' && (
                <>
              <section className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-black text-slate-600 uppercase tracking-wider flex items-center gap-2">
                    <PlusIcon className="w-4 h-4 text-amber-500" />
                    お<ruby>題<rt>だい</rt></ruby>＆NGワードの<ruby>追加<rt>ついか</rt></ruby>
                  </h4>
                  <button
                    type="button"
                    onClick={handlePickOneRandomToForm}
                    className="px-2.5 py-1 bg-white text-amber-600 border border-amber-200 rounded-lg text-[11px] font-black hover:bg-amber-50 active:scale-95 transition-all flex items-center gap-1"
                    title="既存のお題リストからランダムに1問入力欄へセット"
                  >
                    <ShuffleIcon className="w-3.5 h-3.5" />
                    ランダム1問セット
                  </button>
                </div>

                <div>
                  <label className="text-[11px] font-black text-slate-500 block mb-1">
                    お<ruby>題<rt>だい</rt></ruby>（<ruby>単語<rt>たんご</rt></ruby>）
                  </label>
                  <input
                    type="text"
                    value={inputWord}
                    onChange={(e) => setInputWord(e.target.value)}
                    placeholder="例: 富士山"
                    className="w-full px-3 py-2 bg-white rounded-xl border border-slate-200 text-slate-800 text-sm font-bold focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        handleAddQuestion();
                      }
                    }}
                  />
                </div>

                {/* Suggestions if typed word is in presets */}
                {suggestions.length > 0 && (
                  <div className="p-2.5 bg-amber-50/70 rounded-xl border border-amber-100 text-xs">
                    <div className="flex items-center justify-between text-amber-800 font-bold mb-1">
                      <span>💡 おすすめNGワード候補:</span>
                      <button
                        type="button"
                        onClick={handleApplyAllSuggestions}
                        className="text-[10px] text-amber-600 hover:text-amber-800 underline font-black"
                      >
                        すべて追加
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {suggestions.map((s, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleApplySuggestion(s)}
                          className="px-2 py-0.5 bg-white text-amber-700 rounded-md border border-amber-200 text-[11px] font-bold hover:bg-amber-100 active:scale-95 transition-all"
                        >
                          + {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-[11px] font-black text-slate-500 block mb-1">
                    NGワード（カンマ区切りで複数指定可）
                  </label>
                  <input
                    type="text"
                    value={inputNGWords}
                    onChange={(e) => setInputNGWords(e.target.value)}
                    placeholder="例: 山, 日本一, 静岡, 高い"
                    className="w-full px-3 py-2 bg-white rounded-xl border border-slate-200 text-slate-800 text-sm font-bold focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        handleAddQuestion();
                      }
                    }}
                  />
                </div>

                <button
                  type="button"
                  onClick={handleAddQuestion}
                  className="w-full py-2.5 bg-amber-500 text-white font-bold text-sm rounded-xl hover:bg-amber-600 active:scale-95 shadow-md shadow-amber-100 transition-all flex items-center justify-center gap-1.5"
                >
                  <PlusIcon className="w-4 h-4" />
                  お<ruby>題<rt>だい</rt></ruby>リストに<ruby>追加<rt>ついか</rt></ruby>
                </button>
              </section>

              {/* Utility buttons */}
              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => handleAddRandomPresetQuestions(5)}
                  className="px-3 py-2 bg-amber-50 text-amber-700 border border-amber-200 font-bold rounded-xl hover:bg-amber-100 transition-all flex items-center gap-1.5"
                  title="既存のお題リストからランダムに5問追加"
                >
                  <ShuffleIcon className="w-4 h-4 text-amber-600" />
                  ランダム5<ruby>問追加<rt>もんついか</rt></ruby>
                </button>

                <button
                  type="button"
                  onClick={handleLoadSamples}
                  className="px-3 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-all flex items-center gap-1.5"
                  title="サンプルの5問を自動セット"
                >
                  <SparklesIcon className="w-4 h-4 text-amber-500" />
                  サンプルを<ruby>読<rt>よ</rt></ruby>み<ruby>込<rt>こ</rt></ruby>む
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setBulkError(null);
                    setIsBulkModalOpen(true);
                  }}
                  className="px-3 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-all flex items-center gap-1.5"
                  title="テキストでまとめて追加"
                >
                  <FileTextIcon className="w-4 h-4 text-sky-500" />
                  テキスト<ruby>一括入力<rt>いっかつにゅうりょく</rt></ruby>
                </button>

                {customQuestions.length > 1 && (
                  <button
                    type="button"
                    onClick={handleShuffleQuestions}
                    className="px-3 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-all flex items-center gap-1.5"
                    title="お題の順番をシャッフル"
                  >
                    <ShuffleIcon className="w-4 h-4 text-indigo-500" />
                    シャッフル
                  </button>
                )}

                {customQuestions.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAllQuestions}
                    className="px-3 py-2 bg-rose-50 text-rose-600 font-bold rounded-xl hover:bg-rose-100 transition-all flex items-center gap-1.5 ml-auto"
                  >
                    <TrashIcon className="w-3.5 h-3.5" />
                    クリア
                  </button>
                )}
              </div>

              {/* Question list display */}
              <section className="space-y-2">
                <div className="flex items-center justify-between text-xs font-black text-slate-500 uppercase tracking-wider">
                  <span>
                    <ruby>登録済<rt>とうろくず</rt></ruby>みお<ruby>題<rt>だい</rt></ruby> ({customQuestions.length}<ruby>問<rt>もん</rt></ruby>)
                  </span>
                  {customQuestions.length === 0 && (
                    <span className="text-amber-500 font-bold">※お題がまだありません</span>
                  )}
                </div>

                {customQuestions.length === 0 ? (
                  <div className="p-6 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 text-center text-slate-400 text-xs">
                    お題を追加するか、「ランダム5問追加」「サンプルを読み込む」を押してください
                  </div>
                ) : (
                  <div className="max-h-56 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                    {customQuestions.map((q, idx) => (
                      <div
                        key={q.id}
                        className="p-3 bg-white rounded-xl border border-slate-200 shadow-sm flex items-start justify-between gap-2"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded">
                              Q{idx + 1}
                            </span>
                            <span className="font-black text-slate-800 text-sm truncate">
                              {q.word}
                            </span>
                          </div>
                          {q.ngWords.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {q.ngWords.map((ng, i) => (
                                <span
                                  key={i}
                                  className="text-[10px] px-1.5 py-0.5 bg-rose-50 text-rose-600 rounded border border-rose-100 font-medium"
                                >
                                  NG: {ng}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Order & Delete actions */}
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMoveQuestion(idx, 'up')}
                            disabled={idx === 0}
                            className="p-1 text-slate-400 hover:text-slate-600 disabled:opacity-20"
                            title="上へ"
                          >
                            ▲
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveQuestion(idx, 'down')}
                            disabled={idx === customQuestions.length - 1}
                            className="p-1 text-slate-400 hover:text-slate-600 disabled:opacity-20"
                            title="下へ"
                          >
                            ▼
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="p-1 text-rose-400 hover:text-rose-600 transition-colors"
                            title="削除"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
                </>
              )}
            </div>
          )}

          {/* Validation error message */}
          {validationError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-600 text-xs font-bold animate-shake">
              ⚠️ {validationError}
            </div>
          )}

          {/* Start and back buttons */}
          <div className="pt-4 flex flex-col gap-3">
            <button
              onClick={handleStart}
              className={`w-full py-5 text-white font-black text-xl rounded-2xl shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3 ${
                gameModeType === NGGameModeType.CUSTOM
                  ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-200'
                  : 'bg-sky-500 hover:bg-sky-600 shadow-sky-200'
              }`}
            >
              <PlayIcon className="w-6 h-6" />
              ゲームスタート！
            </button>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={onBack}
                className="py-3 bg-slate-100 text-slate-500 font-bold rounded-xl hover:bg-slate-200 flex items-center justify-center gap-2 transition-all"
              >
                <ArrowLeftIcon className="w-4 h-4" />
                <ruby>戻<rt>もど</rt></ruby>る
              </button>
              <button
                onClick={onHome}
                className="py-3 bg-slate-100 text-slate-500 font-bold rounded-xl hover:bg-slate-200 flex items-center justify-center gap-2 transition-all"
              >
                <HomeIcon className="w-4 h-4" />
                ホーム
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Input Modal */}
      {isBulkModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          onClick={() => setIsBulkModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl w-full max-w-lg p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileTextIcon className="w-5 h-5 text-sky-500" />
                <h3 className="font-black text-slate-800 text-lg">テキスト<ruby>一括入力<rt>いっかつにゅうりょく</rt></ruby></h3>
              </div>
              <button
                onClick={() => setIsBulkModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              1行ごとに「お題 / NGワード1, NGワード2...」または「お題, NGワード1, NGワード2...」の形式で入力してください。
            </p>

            <textarea
              value={bulkText}
              onChange={(e) => {
                setBulkText(e.target.value);
                if (bulkError) setBulkError(null);
              }}
              placeholder={`例:\n富士山 / 山, 日本一, 静岡, 高い\nカレーライス / 辛い, インド, ルー\nスマートフォン, 電話, 画面, アプリ`}
              rows={6}
              className="w-full p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs font-mono text-slate-800 focus:outline-none focus:border-sky-500 focus:bg-white"
            />

            {bulkError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-600 text-xs font-bold">
                ⚠️ {bulkError}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={handleApplyBulkText}
                className="flex-1 py-3 bg-sky-500 text-white font-bold text-sm rounded-xl hover:bg-sky-600 transition-all shadow-md shadow-sky-100"
              >
                リストに<ruby>追加<rt>ついか</rt></ruby>する
              </button>
              <button
                onClick={() => setIsBulkModalOpen(false)}
                className="px-5 py-3 bg-slate-100 text-slate-600 font-bold text-sm rounded-xl hover:bg-slate-200 transition-all"
              >
                キャンセル
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NGHintSetup;
