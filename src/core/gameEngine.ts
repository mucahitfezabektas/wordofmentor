// src/core/gameEngine.ts
import type { CategoryType, Level, ProgressionType } from "./levels";
import { buildWordCellsMap } from "./levels";

// ✅ Oyun dengesi için zenginleştirilmiş ekonomi sabitleri
const ECONOMY = {
    ANSWER_COINS: 10,
    BONUS_COINS: 2,
    HINT_SINGLE_COST: 1,    // Rastgele tek harf
    HINT_HAMMER_COST: 3,    // Hedefli hücre açma
    HINT_ROCKET_COST: 5,    // Tam kelime açma
};

export type SubmitResult =
    | { ok: true; kind: "answer" | "bonus"; word: string; points: number }
    | { ok: false; reason: "too_short" | "not_found" | "already_found" };

export type GameState = {
    levelId: number;
    progType: ProgressionType;
    category: CategoryType | "MAIN";
    foundAnswers: Set<string>;
    foundBonus: Set<string>;
    coins: number;
    safir: number;
    revealedCells: Set<string>;
    coinsEarned: number;
    safirEarned: number; // Harcanan safir toplamı
};

// Joker sonuç tipleri
export type HintResult =
    | { ok: true; type: "single" | "hammer" | "rocket"; cellKeys: string[]; cost: number; wordId?: string }
    | { ok: false; reason: "not_enough_safir" | "no_more_hints" | "invalid_target" };

function normalize(w: string): string {
    return (w || "").trim().toUpperCase();
}

/**
 * Yeni bir oyun durumu oluşturur.
 */
export function createGameState(
    levelId: number,
    progType: ProgressionType = "MAIN",
    category: CategoryType | "MAIN" = "MAIN",
    initialCoins: number = 0,
    initialSafir: number = 0
): GameState {
    return {
        levelId,
        progType,
        category,
        foundAnswers: new Set(),
        foundBonus: new Set(),
        coins: initialCoins,
        safir: initialSafir,
        revealedCells: new Set<string>(),
        coinsEarned: 0,
        safirEarned: 0,
    };
}

/**
 * Kelime gönderimi ve kontrolü
 */
export function submitWord(level: Level, state: GameState, rawWord: string): SubmitResult {
    const word = normalize(rawWord);
    if (word.length < 2) return { ok: false, reason: "too_short" };

    const normalizedAnswers = level.answers.map(normalize);
    const normalizedBonus = (level.bonus ?? []).map(normalize);

    const isAnswer = normalizedAnswers.includes(word);
    const isBonus = !isAnswer && normalizedBonus.includes(word);

    if (!isAnswer && !isBonus) return { ok: false, reason: "not_found" };
    if (isAnswer && state.foundAnswers.has(word)) return { ok: false, reason: "already_found" };
    if (isBonus && state.foundBonus.has(word)) return { ok: false, reason: "already_found" };

    return {
        ok: true,
        kind: isAnswer ? "answer" : "bonus",
        word,
        points: isAnswer ? ECONOMY.ANSWER_COINS : ECONOMY.BONUS_COINS
    };
}

/**
 * Başarılı bir kelimeyi oyun durumuna işler.
 */
export function applySubmitResult(level: Level, state: GameState, res: SubmitResult): GameState {
    if (!res.ok) return state;

    const nextFoundAnswers = new Set(state.foundAnswers);
    const nextFoundBonus = new Set(state.foundBonus);
    const nextRevealed = new Set(state.revealedCells);

    if (res.kind === "answer") {
        nextFoundAnswers.add(res.word);
        const wordCells = buildWordCellsMap(level);
        const cells = wordCells[res.word] || [];
        cells.forEach(key => nextRevealed.add(key));
    } else {
        nextFoundBonus.add(res.word);
    }

    const nextState: GameState = {
        ...state,
        foundAnswers: nextFoundAnswers,
        foundBonus: nextFoundBonus,
        revealedCells: nextRevealed,
        coins: state.coins + res.points,
        coinsEarned: state.coinsEarned + res.points,
    };

    return autoCompleteWordsFromReveals(level, nextState);
}

// --- JOKERLER (HINTS) ---

/**
 * 1. STANDART JOKER: Rastgele bir harf açar.
 */
export function useSingleHint(level: Level, state: GameState): HintResult {
    const cost = ECONOMY.HINT_SINGLE_COST;
    // Bakiye kontrolünü state.safir üzerinden yapar
    if (state.safir < cost) return { ok: false, reason: "not_enough_safir" };

    const wordCells = buildWordCellsMap(level);
    const missingCells: string[] = [];

    Object.entries(wordCells).forEach(([wordId, cells]) => {
        // Sadece henüz bulunmamış kelimelerin harflerini aday göster
        if (!state.foundAnswers.has(normalize(wordId))) {
            cells.forEach(cellKey => {
                if (!state.revealedCells.has(cellKey)) missingCells.push(cellKey);
            });
        }
    });

    if (missingCells.length === 0) return { ok: false, reason: "no_more_hints" };
    const randomCell = missingCells[Math.floor(Math.random() * missingCells.length)];

    return { ok: true, type: "single", cellKeys: [randomCell], cost };
}

/**
 * 2. ÇEKİÇ (HAMMER) JOKERİ: Spesifik hücre açar.
 */
export function useHammerHint(state: GameState, targetCellKey: string): HintResult {
    const cost = ECONOMY.HINT_HAMMER_COST;
    if (state.safir < cost) return { ok: false, reason: "not_enough_safir" };
    if (state.revealedCells.has(targetCellKey)) return { ok: false, reason: "invalid_target" };

    return { ok: true, type: "hammer", cellKeys: [targetCellKey], cost };
}

/**
 * 3. ROKET (ROCKET) JOKERİ: Rastgele bir kelimeyi tamamen açar.
 */
export function useRocketHint(level: Level, state: GameState): HintResult {
    const cost = ECONOMY.HINT_ROCKET_COST;
    if (state.safir < cost) return { ok: false, reason: "not_enough_safir" };

    const wordCells = buildWordCellsMap(level);
    const remainingWords = Object.keys(wordCells).filter(w => !state.foundAnswers.has(normalize(w)));

    if (remainingWords.length === 0) return { ok: false, reason: "no_more_hints" };

    const targetWordId = remainingWords[Math.floor(Math.random() * remainingWords.length)];
    const cellKeys = wordCells[targetWordId];

    return { ok: true, type: "rocket", cellKeys, cost, wordId: targetWordId };
}

/**
 * Joker sonucunu duruma uygular.
 */
export function applyHintResult(level: Level, state: GameState, res: HintResult): GameState {
    if (!res.ok) return state;

    // ✅ Immutability için yeni referans oluşturuyoruz
    const nextRevealed = new Set(state.revealedCells);
    res.cellKeys.forEach(key => nextRevealed.add(key));

    const nextState: GameState = {
        ...state,
        safir: state.safir - res.cost,
        safirEarned: state.safirEarned + res.cost, // Harcamayı biriktiriyoruz
        revealedCells: nextRevealed,
    };

    // ✅ Güncellenmiş nextState ile autoComplete tetikliyoruz
    return autoCompleteWordsFromReveals(level, nextState);
}

/**
 * Hücre eşleşmelerine göre kelimeleri otomatik tamamlar.
 */
export function autoCompleteWordsFromReveals(level: Level, state: GameState): GameState {
    const wordCells = buildWordCellsMap(level);
    const nextFound = new Set(state.foundAnswers);
    let changed = false;

    for (const [wordIdRaw, cells] of Object.entries(wordCells)) {
        const wordId = normalize(wordIdRaw);
        if (nextFound.has(wordId)) continue;

        // Eğer kelimenin tüm harfleri (jokerle veya kesişimle) açılmışsa
        const isDone = cells.every((k) => state.revealedCells.has(k));
        if (isDone) {
            nextFound.add(wordId);
            changed = true;
        }
    }

    return changed ? { ...state, foundAnswers: nextFound } : state;
}

/**
 * Bölümün bitip bitmediğini kontrol eder.
 */
export function isLevelComplete(level: Level, state: GameState): boolean {
    const answers = level.answers.map(normalize);
    return answers.every((w) => state.foundAnswers.has(w));
}