import React, { useState } from 'react';
import { PlayIcon, QuestionMarkCircleIcon, SparklesIcon, ClockIcon } from './Icons';
import { NGGameModeType } from '../types';
import RulesModal from './RulesModal';

interface StartScreenProps {
  onStart: () => void;
  onStartNGHint: (modeType?: NGGameModeType) => void;
}

const StartScreen: React.FC<StartScreenProps> = ({ onStart, onStartNGHint }) => {
  const [isRulesModalOpen, setIsRulesModalOpen] = useState(false);

  return (
    <>
      <div className="text-center flex flex-col items-center justify-center h-full">
        <h2 className="text-2xl font-semibold text-slate-700">ジャストワンへようこそ！</h2>
        <p className="mt-2 max-w-md mx-auto text-slate-500">
          『ジャスト・ワン』は、プレイヤーみんなが<ruby>力<rt>ちから</rt></ruby>を<ruby>合<rt>あ</rt></ruby>わせて<ruby>遊<rt>あそ</rt></ruby>ぶ<ruby>協力型<rt>きょうりょくがた</rt></ruby>のパーティゲームです。
        </p>
        <div className="mt-8 flex flex-col items-center gap-3.5 w-full max-w-sm">
          {/* Just One Standard */}
          <button
            onClick={onStart}
            className="w-full flex items-center justify-center px-6 py-4 bg-sky-500 text-white font-bold rounded-xl shadow-md hover:bg-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-opacity-50 transition-transform transform hover:scale-[1.02]"
          >
            <PlayIcon className="w-6 h-6 mr-2 flex-shrink-0" />
            <span className="text-base sm:text-lg">
              <ruby>新<rt>あたら</rt></ruby>しいゲームを<ruby>始<rt>はじ</rt></ruby>める
            </span>
          </button>
          
          {/* NG Word Game - Standard Mode */}
          <button
            onClick={() => onStartNGHint(NGGameModeType.STANDARD)}
            className="w-full flex items-center justify-between px-6 py-3.5 bg-amber-500 text-white font-bold rounded-xl shadow-md hover:bg-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-opacity-50 transition-transform transform hover:scale-[1.02]"
          >
            <div className="flex items-center">
              <ClockIcon className="w-5 h-5 mr-2.5 flex-shrink-0" />
              <div className="text-left">
                <div className="text-sm sm:text-base leading-tight">NGワードゲーム（<ruby>通常<rt>つうじょう</rt></ruby>）</div>
                <div className="text-[10px] font-normal opacity-85">タイマー<ruby>有<rt>あ</rt></ruby>り・<ruby>自動<rt>じどう</rt></ruby>お<ruby>題<rt>だい</rt></ruby></div>
              </div>
            </div>
            <PlayIcon className="w-5 h-5 opacity-70" />
          </button>

          {/* NG Word Game - Untimed Mode */}
          <button
            onClick={() => onStartNGHint(NGGameModeType.CUSTOM)}
            className="w-full flex items-center justify-between px-6 py-3.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold rounded-xl shadow-md hover:from-amber-600 hover:to-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-opacity-50 transition-transform transform hover:scale-[1.02]"
          >
            <div className="flex items-center">
              <SparklesIcon className="w-5 h-5 mr-2.5 flex-shrink-0 text-amber-200" />
              <div className="text-left">
                <div className="text-sm sm:text-base leading-tight">NGワードゲーム（<ruby>制限時間<rt>せいげんじかん</rt></ruby>なし）</div>
                <div className="text-[10px] font-normal opacity-85">タイマーなし・ランダム / <ruby>自由<rt>じゆう</rt></ruby>お<ruby>題<rt>だい</rt></ruby></div>
              </div>
            </div>
            <span className="text-[10px] bg-white/20 text-white px-2 py-0.5 rounded-full font-black uppercase tracking-wider">
              NEW
            </span>
          </button>

          {/* Rules */}
          <button
            onClick={() => setIsRulesModalOpen(true)}
            className="w-full flex items-center justify-center px-6 py-3 bg-white border border-slate-300 text-slate-600 font-bold rounded-xl shadow-sm hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-opacity-50 transition-transform transform hover:scale-[1.02]"
          >
            <QuestionMarkCircleIcon className="w-5 h-5 mr-2" />
            ゲームのルール
          </button>
        </div>
      </div>
      <RulesModal isOpen={isRulesModalOpen} onClose={() => setIsRulesModalOpen(false)} mode={isRulesModalOpen ? 'standard' : undefined} />
    </>
  );
};

export default StartScreen;
