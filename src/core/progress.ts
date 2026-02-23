// src/core/progress.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { CategoryType, ProgressionType } from "./levels";

const KEY = "wordmentor_progress_v4";

export type Progress = {
    coins: number;             // Yeşil Elmaslar
    safir: number;             // Mavi Safirler
    
    // Kategori bazlı ilerleme verileri
    categoryCompletedLevels: Record<string, number[]>;
    
    // Kategori bazlı kilit açma durumu
    categoryMaxLevels: Record<string, number>;

    fireStreak: number;        // Günlük seri
    bestStreak: number;        // En yüksek rekor
    completedDays: string[];   // Tamamlanan günler (YYYY-MM-DD)
    lastLoginDate?: string;    // Son aktivite tarihi

    // ✅ EKLENEN ALANLAR
    createdAt: number;             // Hesabın oluşturulma zamanı (timestamp)
    totalPlayTimeMinutes: number;  // Toplam oynama süresi
};

// Yerel tarih yardımcı fonksiyonu
function getLocalDateString(date: Date = new Date()): string {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

export function createDefaultProgress(): Progress {
    return {
        coins: 250,
        safir: 10,
        categoryCompletedLevels: { MAIN: [] },
        categoryMaxLevels: { MAIN: 1 },
        fireStreak: 0,
        bestStreak: 0,
        completedDays: [],
        lastLoginDate: "",
        // ✅ VARSAYILAN DEĞERLER
        createdAt: Date.now(),      
        totalPlayTimeMinutes: 0,    
    };
}

/**
 * Streak (Ateş Serisi) Mantığını hesaplar
 */
function calculateStreak(parsed: any): { streak: number; lastDate: string } {
    const today = getLocalDateString();
    if (!parsed.lastLoginDate) return { streak: parsed.fireStreak || 0, lastDate: "" };

    const lastDate = new Date(parsed.lastLoginDate);
    const currentDate = new Date(today);
    const diffTime = currentDate.getTime() - lastDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0 || diffDays === 1) {
        return { streak: parsed.fireStreak || 0, lastDate: parsed.lastLoginDate };
    } else {
        return { streak: 0, lastDate: parsed.lastLoginDate };
    }
}

/**
 * Verileri yeni kategori tabanlı v4 yapısına taşır ve eksik alanları onarır
 */
function migrateAndHeal(parsed: any): Progress {
    const { streak, lastDate } = calculateStreak(parsed);

    const oldLevels = Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [];
    const oldMax = typeof parsed.unlockedMaxLevel === "number" ? parsed.unlockedMaxLevel : 1;

    const categoryCompleted = parsed.categoryCompletedLevels || { MAIN: oldLevels };
    const categoryMax = parsed.categoryMaxLevels || { MAIN: oldMax };

    let validDays = Array.isArray(parsed.completedDays) ? parsed.completedDays : [];
    validDays = Array.from(new Set(validDays)).sort();

    return {
        coins: typeof parsed.coins === "number" ? parsed.coins : 250,
        safir: typeof parsed.safir === "number" ? parsed.safir : 10,
        categoryCompletedLevels: categoryCompleted,
        categoryMaxLevels: categoryMax,
        fireStreak: streak,
        bestStreak: typeof parsed.bestStreak === "number" ? Math.max(parsed.bestStreak, streak) : streak,
        completedDays: validDays,
        lastLoginDate: lastDate,
        // ✅ MIGRATION: Eksik alanları tamamla
        createdAt: parsed.createdAt || Date.now(),
        totalPlayTimeMinutes: parsed.totalPlayTimeMinutes || 0,
    };
}

export async function loadProgress(): Promise<Progress> {
    try {
        let raw = await AsyncStorage.getItem(KEY);
        if (!raw) {
            raw = await AsyncStorage.getItem("wordmentor_progress_v3");
        }

        if (!raw) return createDefaultProgress();

        const parsed = JSON.parse(raw);
        return migrateAndHeal(parsed);
    } catch (e) {
        console.error("Progress yüklenemedi:", e);
        return createDefaultProgress();
    }
}

export async function saveProgress(p: Progress): Promise<void> {
    try {
        await AsyncStorage.setItem(KEY, JSON.stringify(p));
    } catch (e) {
        console.error("Progress kaydedilemedi:", e);
    }
}

export function markLevelComplete(
    p: Progress,
    levelId: number,
    progType: ProgressionType,
    category: CategoryType | "MAIN",
    coinsEarned: number,
    safirEarned: number = 0
): Progress {
    const today = getLocalDateString();
    const catKey = progType === "MAIN" ? "MAIN" : category;

    const currentCompleted = p.categoryCompletedLevels[catKey] || [];
    const completedSet = new Set(currentCompleted);
    completedSet.add(levelId);

    const newCompletedDays = p.completedDays.includes(today)
        ? p.completedDays
        : [...p.completedDays, today];

    let newStreak = p.fireStreak;
    if (!p.lastLoginDate) {
        newStreak = 1;
    } else {
        const diffDays = Math.floor((new Date(today).getTime() - new Date(p.lastLoginDate).getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) newStreak += 1;
        else if (diffDays > 1) newStreak = 1;
    }

    const currentMax = p.categoryMaxLevels[catKey] || 1;
    const nextUnlocked = Math.max(currentMax, levelId + 1);

    return {
        ...p,
        coins: p.coins + coinsEarned,
        safir: p.safir + safirEarned,
        categoryCompletedLevels: {
            ...p.categoryCompletedLevels,
            [catKey]: Array.from(completedSet).sort((a, b) => a - b)
        },
        categoryMaxLevels: {
            ...p.categoryMaxLevels,
            [catKey]: nextUnlocked
        },
        fireStreak: newStreak,
        bestStreak: Math.max(p.bestStreak, newStreak),
        completedDays: newCompletedDays,
        lastLoginDate: today,
        createdAt: p.createdAt,
        totalPlayTimeMinutes: p.totalPlayTimeMinutes
    };
}

export function updateEconomy(p: Progress, coinDelta: number, safirDelta: number): Progress {
    return {
        ...p,
        coins: Math.max(0, p.coins + coinDelta),
        safir: Math.max(0, p.safir + safirDelta),
    };
}

/**
 * Oyun süresini artıran yardımcı fonksiyon
 */
export function addPlayTime(p: Progress, minutes: number): Progress {
    return {
        ...p,
        totalPlayTimeMinutes: p.totalPlayTimeMinutes + minutes
    };
}