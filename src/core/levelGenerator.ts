// src/core/levelGenerator.ts
import { getTranslation, WordDefinition } from "./dictionary";
import { CorpusCategory, VOCABULARY_CORPUS } from "./vocabularyCorpus";

const DIFFICULTY_CONFIG = {
    INTRO: { minWords: 2, maxWords: 3, allowedLetters: 3 },
    A1:    { minWords: 3, maxWords: 4, allowedLetters: 4 },
    A2:    { minWords: 4, maxWords: 5, allowedLetters: 5 },
    B1:    { minWords: 5, maxWords: 6, allowedLetters: 6 },
    B2:    { minWords: 6, maxWords: 7, allowedLetters: 7 },
    C1:    { minWords: 7, maxWords: 8, allowedLetters: 8 },
    C2:    { minWords: 8, maxWords: 10, allowedLetters: 8 }, // Max 8
};

export const LevelGenerator = {
    getCategory(levelId: number): CorpusCategory | 'INTRO' {
        if (levelId <= 10) return 'INTRO';
        if (levelId <= 50) return 'A1';
        if (levelId <= 200) return 'A2';
        if (levelId <= 500) return 'B1';
        if (levelId <= 1000) return 'B2';
        if (levelId <= 2000) return 'C1';
        return 'C2';
    },

    getCumulativePool(targetCategory: CorpusCategory | 'INTRO'): string[] {
        const categories: (CorpusCategory | 'INTRO')[] = ['INTRO', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
        const stopIndex = categories.indexOf(targetCategory);
        let combinedPool: string[] = [];
        for (let i = 0; i <= stopIndex; i++) {
            const cat = categories[i];
            const pool = VOCABULARY_CORPUS[cat as keyof typeof VOCABULARY_CORPUS] || [];
            combinedPool = combinedPool.concat(pool);
        }
        return combinedPool;
    },

    /**
     * SMART ENGINE: Kategori Duyarlı ve Dinamik Üretim
     */
    engine(levelId: number, pool: string[], config: any, themePool: string[] = []) {
        const upperPool = pool.map(w => w.toUpperCase());
        const upperThemePool = themePool.map(w => w.toUpperCase());
        
        // Eğer config boş geldiyse (levels.ts'den), levelId'ye göre config belirle
        const finalConfig = config?.allowedLetters ? config : DIFFICULTY_CONFIG[this.getCategory(levelId)];
        const targetLetterCount = Math.min(finalConfig.allowedLetters, 8);

        // 1. Kök Kelime Seçimi (Tema öncelikli)
        let rootCandidates = upperThemePool.filter(w => w.length === targetLetterCount);
        if (rootCandidates.length === 0) {
            rootCandidates = upperPool.filter(w => w.length === targetLetterCount);
        }

        const scoredCandidates = rootCandidates
            .map(root => {
                const rootChars = root.split('');
                const derivatives = upperPool.filter(w =>
                    w.length >= 3 && w !== root && this.canBuildWord(w, rootChars)
                );
                const themeBonus = upperThemePool.includes(root) ? 15 : 0;
                return { root, derivatives, score: derivatives.length + themeBonus + (Math.random() * 10) };
            })
            .filter(item => item.derivatives.length >= finalConfig.minWords - 1)
            .sort((a, b) => b.score - a.score);

        if (scoredCandidates.length === 0) return this.legacyEngine(levelId, pool, finalConfig);

        // En iyi 3 adaydan birini seç (Tekrarı önlemek için)
        const bestRoot = scoredCandidates[Math.floor(Math.random() * Math.min(scoredCandidates.length, 3))];
        let selectedAnswers: string[] = [bestRoot.root];

        // 2. Alt Kelimeleri Seç (Bağlanabilirlik + Tema)
        const scoredDerivatives = bestRoot.derivatives.map(word => {
            let connectivity = 0;
            const uniqueChars = new Set(word.split(''));
            uniqueChars.forEach(char => { if (bestRoot.root.includes(char)) connectivity++; });
            const contextBonus = upperThemePool.includes(word) ? 5 : 0;
            return { word, connectivity: connectivity + contextBonus + Math.random() };
        });

        const sorted = scoredDerivatives.sort((a, b) => b.connectivity - a.connectivity);
        for (const item of sorted) {
            if (selectedAnswers.length >= finalConfig.maxWords) break;
            selectedAnswers.push(item.word);
        }

        const wheelLetters = [...bestRoot.root.split('')].sort(() => Math.random() - 0.5);
        const meanings: Record<string, WordDefinition> = {};
        selectedAnswers.forEach(word => { meanings[word] = getTranslation(word); });

        return {
            id: levelId,
            answers: selectedAnswers.sort((a, b) => a.length - b.length),
            letters: wheelLetters,
            bonus: upperPool.filter(w => !selectedAnswers.includes(w) && this.canBuildWord(w, wheelLetters)).slice(0, 12),
            meanings
        };
    },

    legacyEngine(levelId: number, pool: string[], config: any) {
        const shuffled = [...pool].sort(() => Math.random() - 0.5).map(w => w.toUpperCase());
        const selected: string[] = [];
        const first = shuffled.find(w => w.length >= 3 && w.length <= 8);
        if (first) selected.push(first);

        for (let i = 0; i < shuffled.length && selected.length < (config.maxWords || 5); i++) {
            const word = shuffled[i];
            if (!selected.includes(word) && word.length >= 3) {
                if (word.split('').some(c => selected.join('').includes(c))) {
                    const letters = Array.from(new Set([...selected.join(''), ...word]));
                    if (letters.length <= 8) selected.push(word);
                }
            }
        }
        const letters = Array.from(new Set(selected.join('').split(''))).sort(() => Math.random() - 0.5);
        return { id: levelId, answers: selected, letters, bonus: [], meanings: {} };
    },

    canBuildWord(word: string, letters: string[]): boolean {
        if (word.length < 3) return false;
        const map: any = {};
        for (const L of letters) map[L] = (map[L] || 0) + 1;
        for (const char of word.toUpperCase()) {
            if (!map[char] || map[char] <= 0) return false;
            map[char]--;
        }
        return true;
    }
};