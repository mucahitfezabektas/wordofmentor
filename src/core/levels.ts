// src/core/levels.ts
import { ALL_LEVELS_DATA, CATEGORY_LEVELS_DATA } from "./levelData";
import { LevelGenerator } from "./levelGenerator";
import { VOCABULARY_CORPUS } from "./vocabularyCorpus";

// --- TİP TANIMLAMALARI ---

export type CategoryType = "ANIMAL" | "MEAL" | "MAP" | "GENERAL";
export type ProgressionType = "MAIN" | "CATEGORY";

export type GridCell =
    | { type: "block" }
    | {
        type: "cell";
        solution: string;
        id: string;
        sharedIds: string[];
    };

export type Level = {
    id: number;
    letters: string[];
    answers: string[];
    bonus?: string[];
    grid: GridCell[][];
    category?: CategoryType;
};

export type World = {
    name: string;
    startLevel: number;
    endLevel: number;
    image: any;
    subLocations: { name: string; count: number }[];
};

// --- YAPILANDIRMA VE DÜNYALAR ---

const WORLD_DEFINITIONS = [
    { name: "INTRODUCTION", length: 10, img: require("../../assets/bg_main_screen.jpg") },
    { name: "A1: BEGINNER", length: 20, img: require("../../assets/A.jpg") },
    { name: "A2: ELEMENTARY", length: 80, img: require("../../assets/A.jpg") },
    { name: "B1: INTERMEDIATE", length: 150, img: require("../../assets/B.jpg") },
    { name: "B2: UPPER INT.", length: 250, img: require("../../assets/B.jpg") },
    { name: "C1: ADVANCED", length: 500, img: require("../../assets/C.jpg") },
    { name: "C2: PROFICIENCY", length: 1000, img: require("../../assets/C.jpg") },
];

/**
 * KATEGORİ YAPILANDIRMASI
 * Her kategorinin kaç bölümden oluştuğunu (totalLevels) buradan yönetiyoruz.
 */
export const CATEGORY_DEFINITIONS = [
    { 
        id: "GENERAL", 
        name: "General Knowledge", 
        img: require("../../assets/general.jpg"), 
        unlockLevel: 1,
        totalLevels: 25 // Toplam 25 bölüm
    },
    { 
        id: "ANIMAL", 
        name: "Animal Kingdom", 
        img: require("../../assets/animal.jpg"), 
        unlockLevel: 5, 
        totalLevels: 25 // Toplam 25 bölüm
    },
    { 
        id: "MEAL", 
        name: "Chef's Kitchen", 
        img: require("../../assets/kitchen.jpg"), 
        unlockLevel: 10, 
        totalLevels: 25 // Toplam 25 bölüm
    },
    { 
        id: "MAP", 
        name: "World Explorer", 
        img: require("../../assets/map.jpg"), 
        unlockLevel: 15, 
        totalLevels: 25 // Toplam 25 bölüm
    },
];

let currentPointer = 1;
export const WORLDS: World[] = WORLD_DEFINITIONS.map((def) => {
    const start = currentPointer;
    const end = currentPointer + def.length - 1;
    currentPointer = end + 1;

    return {
        name: def.name,
        startLevel: start,
        endLevel: end,
        image: def.img,
        subLocations: [
            { name: "Phase I", count: Math.floor(def.length / 2) },
            { name: "Phase II", count: Math.ceil(def.length / 2) },
        ],
    };
});

// --- ENGINE: GRID GENERATOR ---

type CellData = { letter: string; words: string[] };

function canPlaceWord(board: (CellData | null)[][], word: string, x: number, y: number, isHorizontal: boolean): boolean {
    const len = word.length;
    const SIZE = board.length;

    if (isHorizontal) {
        if (x < 0 || x + len > SIZE || y < 0 || y >= SIZE) return false;
    } else {
        if (x < 0 || x >= SIZE || y < 0 || y + len > SIZE) return false;
    }

    const getCell = (bx: number, by: number) => {
        if (by < 0 || by >= SIZE || bx < 0 || bx >= SIZE) return undefined;
        return board[by][bx];
    };

    for (let i = 0; i < len; i++) {
        const cx = isHorizontal ? x + i : x;
        const cy = isHorizontal ? y : y + i;
        const current = getCell(cx, cy);

        if (current) {
            if (current.letter !== word[i]) return false;
        } else {
            if (isHorizontal) {
                if (getCell(cx, cy - 1) || getCell(cx, cy + 1)) return false;
            } else {
                if (getCell(cx - 1, cy) || getCell(cx + 1, cy)) return false;
            }
        }
    }

    const bX = isHorizontal ? x - 1 : x, bY = isHorizontal ? y : y - 1;
    const aX = isHorizontal ? x + len : x, aY = isHorizontal ? y : y + len;
    if (getCell(bX, bY) || getCell(aX, aY)) return false;

    return true;
}

function generateGrid(answers: string[]): GridCell[][] {
    const SIZE = 30;
    const normalized = answers.map(w => w.toUpperCase()).filter(Boolean);
    if (normalized.length === 0) return [];

    for (let attempt = 0; attempt < 300; attempt++) {
        const board: (CellData | null)[][] = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
        let words = [...normalized].sort((a, b) => b.length - a.length);

        if (attempt > 0) {
            words = [words[0], ...words.slice(1).sort(() => Math.random() - 0.5)];
        }

        let placedCount = 0;

        for (let i = 0; i < words.length; i++) {
            const word = words[i];

            if (i === 0) {
                const sX = Math.floor(SIZE / 2) - Math.floor(word.length / 2);
                const sY = Math.floor(SIZE / 2);
                for (let j = 0; j < word.length; j++) {
                    board[sY][sX + j] = { letter: word[j], words: [word] };
                }
                placedCount++;
                continue;
            }

            let found = false;
            search: for (let r = 0; r < SIZE; r++) {
                for (let c = 0; c < SIZE; c++) {
                    const cell = board[r][c];
                    if (!cell) continue;

                    for (let charIdx = 0; charIdx < word.length; charIdx++) {
                        if (word[charIdx] === cell.letter) {
                            if (canPlaceWord(board, word, c - charIdx, r, true)) {
                                placeWordOnBoard(board, word, c - charIdx, r, true);
                                found = true;
                                break search;
                            }
                            if (canPlaceWord(board, word, c, r - charIdx, false)) {
                                placeWordOnBoard(board, word, c, r - charIdx, false);
                                found = true;
                                break search;
                            }
                        }
                    }
                }
            }
            if (found) placedCount++;
        }

        if (placedCount === normalized.length) {
            return finalizeGrid(board, SIZE);
        }
    }
    return finalizeGrid(createEmergencyFallback(normalized, SIZE), SIZE);
}

function placeWordOnBoard(board: (CellData | null)[][], word: string, x: number, y: number, isHorizontal: boolean) {
    for (let j = 0; j < word.length; j++) {
        const cx = isHorizontal ? x + j : x, cy = isHorizontal ? y : y + j;
        if (!board[cy][cx]) {
            board[cy][cx] = { letter: word[j], words: [word] };
        } else if (!board[cy][cx]!.words.includes(word)) {
            board[cy][cx]!.words.push(word);
        }
    }
}

function createEmergencyFallback(answers: string[], SIZE: number) {
    const board: (CellData | null)[][] = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
    answers.forEach((word, idx) => {
        const r = 5 + (idx * 2), c = 5;
        for (let j = 0; j < word.length; j++) {
            if (r < SIZE && c + j < SIZE) board[r][c + j] = { letter: word[j], words: [word] };
        }
    });
    return board;
}

function finalizeGrid(board: (CellData | null)[][], SIZE: number): GridCell[][] {
    let minX = SIZE, maxX = 0, minY = SIZE, maxY = 0, hasCells = false;
    board.forEach((row, y) => row.forEach((cell, x) => {
        if (cell) {
            minX = Math.min(minX, x); maxX = Math.max(maxX, x);
            minY = Math.min(minY, y); maxY = Math.max(maxY, y);
            hasCells = true;
        }
    }));
    if (!hasCells) return [];
    const finalGrid: GridCell[][] = [];
    for (let y = minY; y <= maxY; y++) {
        const row: GridCell[] = [];
        for (let x = minX; x <= maxX; x++) {
            const cell = board[y][x];
            row.push(cell ? {
                type: "cell",
                solution: cell.letter,
                id: cell.words[0],
                sharedIds: cell.words.slice(1)
            } : { type: "block" });
        }
        finalGrid.push(row);
    }
    return finalGrid;
}

// --- DATA FETCHING ---

const levelCache: Record<string, Level> = {};

export function getLevel(levelId: number, progType: ProgressionType = "MAIN", category?: CategoryType): Level {
    const cacheKey = `${progType}_${category || "main"}_${levelId}`;

    if (progType === "MAIN" && levelCache[cacheKey]) return levelCache[cacheKey];

    const safeId = Math.max(1, levelId);
    let levelData: any;

    if (progType === "MAIN") {
        if (safeId <= ALL_LEVELS_DATA.length) {
            const raw = ALL_LEVELS_DATA[safeId - 1];
            levelData = {
                answers: raw.answers.map(w => w.toUpperCase()),
                letters: raw.letters.map(l => l.toUpperCase()),
                bonus: (raw.bonus || []).map(b => b.toUpperCase())
            };
        } else {
            const currentCat = LevelGenerator.getCategory(safeId);
            const pool = LevelGenerator.getCumulativePool(currentCat);
            levelData = LevelGenerator.engine(safeId, pool, {}); 
        }
    } else {
        const catKey = category || "GENERAL";
        const staticCat = CATEGORY_LEVELS_DATA[catKey];

        if (staticCat && safeId <= staticCat.length) {
            const raw = staticCat[safeId - 1];
            levelData = {
                answers: raw.answers.map(w => w.toUpperCase()),
                letters: raw.letters.map(l => l.toUpperCase()),
                bonus: (raw.bonus || []).map(b => b.toUpperCase())
            };
        } else {
            const themeKey = `CATEGORY_${catKey}` as keyof typeof VOCABULARY_CORPUS;
            const themePool = VOCABULARY_CORPUS[themeKey] || [];
            const basePool = LevelGenerator.getCumulativePool(LevelGenerator.getCategory(safeId));
            const finalPool = Array.from(new Set([...themePool, ...basePool]));
            
            levelData = LevelGenerator.engine(safeId, finalPool, {}, themePool);
        }
    }

    const generatedLevel: Level = {
        id: safeId,
        letters: levelData.letters,
        answers: levelData.answers,
        bonus: levelData.bonus,
        grid: generateGrid(levelData.answers),
        category: category
    };

    if (progType === "MAIN") levelCache[cacheKey] = generatedLevel;

    return generatedLevel;
}

export function buildWordCellsMap(level: Level): Record<string, string[]> {
    const map: Record<string, string[]> = {};
    level.grid.forEach((row, rowIndex) => {
        row.forEach((cell, colIndex) => {
            if (cell.type !== "cell") return;
            const key = `${rowIndex}-${colIndex}`;
            const allWordIds = [cell.id, ...(cell.sharedIds || [])];
            allWordIds.forEach((wordId) => {
                const cleanId = String(wordId).toUpperCase();
                if (!map[cleanId]) map[cleanId] = [];
                if (!map[cleanId].includes(key)) map[cleanId].push(key);
            });
        });
    });
    return map;
}

export const TOTAL_STATIC_LEVEL_COUNT = ALL_LEVELS_DATA.length;