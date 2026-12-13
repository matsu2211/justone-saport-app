import { CustomNGQuestion } from '../types';
import { ngWordData } from './ngWordData';

export const presetWordCount = Object.keys(ngWordData).length;

/**
 * Picks up to `count` random questions from the built-in ngWordData dictionary,
 * excluding any words already in `excludeWords`.
 */
export const pickRandomPresetQuestions = (
  count: number,
  ngCount: number = 3,
  excludeWords: string[] = []
): CustomNGQuestion[] => {
  const allWords = Object.keys(ngWordData);
  const excludeSet = new Set(excludeWords);
  let pool = allWords.filter(w => !excludeSet.has(w));
  if (pool.length === 0) {
    pool = [...allWords];
  }

  const shuffledWords = [...pool].sort(() => 0.5 - Math.random());
  const selectedWords = shuffledWords.slice(0, Math.min(count, shuffledWords.length));

  return selectedWords.map((word, idx) => {
    const availableNG = ngWordData[word] || [];
    const shuffledNG = [...availableNG].sort(() => 0.5 - Math.random());
    const ngWords = shuffledNG.slice(0, Math.min(ngCount, shuffledNG.length));

    return {
      id: `preset-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      word,
      ngWords,
    };
  });
};

export const defaultSampleQuestions: CustomNGQuestion[] = [
  {
    id: 'sample-1',
    word: '富士山',
    ngWords: ['山', '日本一', '静岡', '高い'],
  },
  {
    id: 'sample-2',
    word: 'カレーライス',
    ngWords: ['辛い', 'インド', '黄色', 'ルー'],
  },
  {
    id: 'sample-3',
    word: 'スマートフォン',
    ngWords: ['電話', '画面', 'アプリ', 'iPhone'],
  },
  {
    id: 'sample-4',
    word: '恐竜',
    ngWords: ['昔', '化石', 'ティラノサウルス', '絶滅'],
  },
  {
    id: 'sample-5',
    word: 'クリスマス',
    ngWords: ['サンタ', 'プレゼント', '12月', 'ツリー'],
  },
];

/**
 * Given a word, checks if ngWordData has suggestions for it.
 */
export const suggestNGWords = (word: string): string[] => {
  const trimmed = word.trim();
  if (!trimmed) return [];
  if (ngWordData[trimmed]) {
    return ngWordData[trimmed];
  }
  // Try partial or case/katakana/hiragana match
  const foundKey = Object.keys(ngWordData).find(
    k => k.toLowerCase() === trimmed.toLowerCase()
  );
  if (foundKey) {
    return ngWordData[foundKey];
  }
  return [];
};

/**
 * Parses freeform bulk text into a list of CustomNGQuestions.
 * Supports:
 * - Line-based: "お題 / NG1, NG2, NG3"
 * - Comma-based: "お題, NG1, NG2, NG3"
 * - Tagged: "お題: xxx \n NG: yyy, zzz"
 */
export const parseBulkQuestions = (text: string): CustomNGQuestion[] => {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const results: CustomNGQuestion[] = [];

  let currentWord = '';
  let currentNGWords: string[] = [];

  const flush = () => {
    if (currentWord) {
      results.push({
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        word: currentWord,
        ngWords: currentNGWords,
      });
      currentWord = '';
      currentNGWords = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check for "お題: xxx" or "問題: xxx" pattern
    const topicMatch = line.match(/^(?:お題|問題|ワード|単語|Word|Topic)[:：\s]+(.+)$/i);
    const ngMatch = line.match(/^(?:NG(?:ワード)?|エヌジー)[:：\s]+(.+)$/i);

    if (topicMatch) {
      flush();
      currentWord = topicMatch[1].trim();
      continue;
    }

    if (ngMatch) {
      const ngParts = ngMatch[1].split(/[,、/／|｜\t]+/).map(s => s.trim()).filter(Boolean);
      currentNGWords.push(...ngParts);
      continue;
    }

    // Check for "お題 / NG1, NG2, NG3"
    if (line.includes('/') || line.includes('／')) {
      flush();
      const delimiter = line.includes('/') ? '/' : '／';
      const parts = line.split(delimiter);
      const word = parts[0].replace(/^(?:お題|問題)[:：\s]*/, '').trim();
      const ngList = parts.slice(1).join(',').split(/[,、\t]+/).map(s => s.trim()).filter(Boolean);
      if (word) {
        results.push({
          id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          word,
          ngWords: ngList,
        });
      }
      continue;
    }

    // Check for comma-separated: first item is word, remainder are NG words
    const commaParts = line.split(/[,、\t]+/).map(s => s.trim()).filter(Boolean);
    if (commaParts.length >= 2) {
      flush();
      const word = commaParts[0].replace(/^(?:お題|問題)[:：\s]*/, '').trim();
      const ngList = commaParts.slice(1);
      if (word) {
        results.push({
          id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          word,
          ngWords: ngList,
        });
      }
      continue;
    }

    // If single line without delimiter and no currentWord, treat as word
    if (!currentWord) {
      currentWord = line.replace(/^(?:お題|問題)[:：\s]*/, '').trim();
    } else {
      // Append as NG words
      const ngList = line.split(/[,、\t]+/).map(s => s.trim()).filter(Boolean);
      currentNGWords.push(...ngList);
    }
  }

  flush();
  return results;
};
