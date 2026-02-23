// src/store/gameStore.ts
import AsyncStorage from "@react-native-async-storage/async-storage"; // Eklendi
import { router } from "expo-router";
import type { StateCreator } from "zustand";
import { create } from "zustand";

import { ALL_LEVELS_DATA } from "../core/levelData";
import { clearAllLevelStates, clearLevelState, loadLevelState } from "../core/levelState";
import {
    CATEGORY_DEFINITIONS,
    CategoryType,
    ProgressionType,
    TOTAL_STATIC_LEVEL_COUNT
} from "../core/levels";
import {
    type Progress,
    createDefaultProgress,
    loadProgress,
    markLevelComplete,
    saveProgress,
    updateEconomy,
} from "../core/progress";

// ✅ RNFirebase Modular API
import { getAnalytics, logEvent, setUserProperties } from "@react-native-firebase/analytics";
import { getApp } from "@react-native-firebase/app";
import { getAuth } from "@react-native-firebase/auth";
import {
    doc,
    getDoc,
    getFirestore,
    setDoc,
    updateDoc,
} from "@react-native-firebase/firestore";
import {
    fetchAndActivate,
    getRemoteConfig,
    getValue,
    setDefaults,
} from "@react-native-firebase/remote-config";
import { leaderboardService } from "../services/leaderboardService";

// --- Types ---
export type LanguageRank = {
    rank: string;
    code: string;
    color: string;
};

export type MasteryScores = {
    vocabulary: number;
    journey: number;
    focus: number;
};

export type DerivedProfile = {
    currentLevel: number;
    wordsLearned: number;
    streak: number;
    bestStreak: number;
    lang: LanguageRank;
    mastery: MasteryScores;
    playTimeStr: string;
    memberDays: number;
};

export type WorldLike = {
    name: string;
    startLevel: number;
    endLevel: number;
};

export type DerivedDiscoveryMeta = {
    currentLevel: number;
    totalWorlds: number;
    unlockedWorlds: number;
    overallPercent: number;
    lastEndLevel: number;
    currentWorldIndex: number;
    currentWorldName: string | null;
    nextWorldName: string | null;
    nextWorldUnlockLevel: number | null;
};

export type CategoryDiscoveryMeta = {
    completedCount: number;
    totalLevels: number;
    percent: number;
    isFinished: boolean;
    currentLevel: number;
};

const SAFIR_PACKAGES = [
    { id: 0, safir: 3, cost: 100 },
    { id: 1, safir: 10, cost: 300 },
    { id: 2, safir: 50, cost: 1250 },
    { id: 3, safir: 250, cost: 5000 },
];

const app = getApp();
const analyticsInstance = getAnalytics(app);
const authInstance = getAuth(app);
const db = getFirestore(app);
const rc = getRemoteConfig(app);

// --- Helper Functions ---
function clamp01to100(n: number) {
    return Math.max(0, Math.min(100, n));
}

function calcLanguageRank(level: number): LanguageRank {
    if (level <= 20) return { rank: "Beginner", code: "A1", color: "#F97316" };
    if (level <= 100) return { rank: "Elementary", code: "A2", color: "#FACC15" };
    if (level <= 250) return { rank: "Intermediate", code: "B1", color: "#10B981" };
    if (level <= 500) return { rank: "Upper Intermediate", code: "B2", color: "#3B82F6" };
    if (level <= 1000) return { rank: "Advanced", code: "C1", color: "#6366F1" };
    return { rank: "Proficiency", code: "C2", color: "#A855F7" };
}

function calcWordsLearned(level: number) {
    let count = 0;
    const safeLevel = Math.max(1, level);
    const staticLimit = Math.min(safeLevel - 1, TOTAL_STATIC_LEVEL_COUNT);
    for (let i = 0; i < staticLimit; i++) {
        count += ALL_LEVELS_DATA[i]?.answers?.length || 0;
    }
    if (safeLevel > TOTAL_STATIC_LEVEL_COUNT) {
        count += (safeLevel - TOTAL_STATIC_LEVEL_COUNT) * 6;
    }
    return count;
}

// --- Store State Definition ---
export type GameState = {
    progress: Progress;
    isLoaded: boolean;
    dailyLevelId: number;

    // ✅ Yeni: Ses Ayarları
    soundEnabled: boolean;
    musicEnabled: boolean;
    setSoundEnabled: (val: boolean) => Promise<void>;
    setMusicEnabled: (val: boolean) => Promise<void>;

    load: (force?: boolean) => Promise<void>;
    syncWithCloud: () => Promise<void>;
    resetProgress: () => Promise<void>;

    addCoins: (amount: number) => Promise<void>;
    spendCoins: (amount: number) => Promise<void>;
    addSafir: (amount: number) => Promise<void>;

    buySafirPackage: (packageId: number) => Promise<{ success: boolean; error?: string }>;
    setCoinsSafir: (coins: number, safir: number) => Promise<void>;

    markComplete: (
        levelId: number,
        progType: ProgressionType,
        category: CategoryType | "MAIN",
        rewardCoins: number,
        rewardSafir?: number
    ) => Promise<void>;

    abandonLevelAndRefund: (levelId: number) => Promise<void>;

    getDerivedProfile: (category?: CategoryType | "MAIN") => DerivedProfile;
    getDerivedDiscoveryMeta: (worlds: WorldLike[]) => DerivedDiscoveryMeta;
    getCategoryDiscoveryMeta: (categoryId: string) => CategoryDiscoveryMeta;
};

const creator: StateCreator<GameState, [], [], GameState> = (set, get) => ({
    progress: createDefaultProgress(),
    isLoaded: false,
    dailyLevelId: 1,

    // ✅ Yeni: Ses Ayarları Başlangıç Değerleri
    soundEnabled: true,
    musicEnabled: true,

    setSoundEnabled: async (val: boolean) => {
        set({ soundEnabled: val });
        await AsyncStorage.setItem("settings_sound", JSON.stringify(val));
    },

    setMusicEnabled: async (val: boolean) => {
        set({ musicEnabled: val });
        await AsyncStorage.setItem("settings_music", JSON.stringify(val));
    },

    load: async (force = false) => {
        const state = get();
        if (state.isLoaded && !force) return;

        try {
            const p = await loadProgress();

            // ✅ Yeni: Ses Ayarlarını AsyncStorage'dan yükle
            const sSetting = await AsyncStorage.getItem("settings_sound");
            const mSetting = await AsyncStorage.getItem("settings_music");

            set({
                progress: p,
                isLoaded: true,
                soundEnabled: sSetting !== null ? JSON.parse(sSetting) : true,
                musicEnabled: mSetting !== null ? JSON.parse(mSetting) : true
            });

            await setDefaults(rc, { daily_level_id: 1 });
            await fetchAndActivate(rc);

            const dailyId = getValue(rc, "daily_level_id").asNumber();
            set({ dailyLevelId: dailyId || 1 });

            const user = authInstance.currentUser;
            if (user) {
                await get().syncWithCloud();
                const profile = get().getDerivedProfile();

                await setUserProperties(analyticsInstance, {
                    user_level: profile.currentLevel.toString(),
                    user_rank: profile.lang.code,
                    total_words: profile.wordsLearned.toString(),
                }).catch(() => { });
            }
        } catch (e) {
            console.warn("Load Process Warning:", e);
            set({ isLoaded: true });
        }
    },

    syncWithCloud: async () => {
        const user = authInstance.currentUser;
        if (!user) return;

        try {
            const ref = doc(db, "users", user.uid);
            const snap = await getDoc(ref);

            if (snap.exists()) {
                const cloudData = snap.data() as Progress;
                set({ progress: cloudData });
                await saveProgress(cloudData);
            } else {
                await setDoc(ref, get().progress);
            }
        } catch (error) {
            console.error("Cloud Sync Error:", error);
        }
    },

    buySafirPackage: async (packageId: number) => {
        const pkg = SAFIR_PACKAGES.find((p) => p.id === packageId);
        if (!pkg) return { success: false, error: "Geçersiz Paket" };

        const { progress } = get();
        if (progress.coins < pkg.cost) return { success: false, error: "Yetersiz Elmas" };

        const updated: Progress = {
            ...progress,
            coins: progress.coins - pkg.cost,
            safir: progress.safir + pkg.safir,
        };

        try {
            set({ progress: updated });
            await saveProgress(updated);

            const user = authInstance.currentUser;
            if (user) {
                const ref = doc(db, "users", user.uid);
                await updateDoc(ref, { coins: updated.coins, safir: updated.safir });
            }

            await logEvent(analyticsInstance, "safir_exchange", {
                package_id: packageId,
                cost: pkg.cost,
                safir_gained: pkg.safir,
            });

            return { success: true };
        } catch (e) {
            console.error("Buy Package Error:", e);
            return { success: false, error: "İşlem Başarısız" };
        }
    },

    resetProgress: async () => {
        try {
            await clearAllLevelStates();
            const defaultProgress = createDefaultProgress();
            await saveProgress(defaultProgress);

            const user = authInstance.currentUser;
            if (user) {
                const ref = doc(db, "users", user.uid);
                await setDoc(ref, defaultProgress);
            }

            set({ progress: defaultProgress, isLoaded: true });
            await logEvent(analyticsInstance, "progress_reset");

            router.replace("/" as any);
        } catch (e) {
            console.error("Reset Progress Error:", e);
        }
    },

    addCoins: async (amount: number) => {
        const updated = updateEconomy(get().progress, amount, 0);
        set({ progress: updated });
        await saveProgress(updated);
        const user = authInstance.currentUser;
        if (user) {
            const ref = doc(db, "users", user.uid);
            await updateDoc(ref, { coins: updated.coins }).catch(() => { });
        }
    },

    spendCoins: async (amount: number) => {
        const updated = updateEconomy(get().progress, -amount, 0);
        set({ progress: updated });
        await saveProgress(updated);
        const user = authInstance.currentUser;
        if (user) {
            const ref = doc(db, "users", user.uid);
            await updateDoc(ref, { coins: updated.coins }).catch(() => { });
        }
    },

    addSafir: async (amount: number) => {
        const updated = updateEconomy(get().progress, 0, amount);
        set({ progress: updated });
        await saveProgress(updated);
        const user = authInstance.currentUser;
        if (user) {
            const ref = doc(db, "users", user.uid);
            await updateDoc(ref, { safir: updated.safir }).catch(() => { });
        }
    },

    setCoinsSafir: async (coins: number, safir: number) => {
        set((state) => ({
            progress: { ...state.progress, coins, safir }
        }));
        const updatedProgress = get().progress;
        await saveProgress(updatedProgress);
        const user = authInstance.currentUser;
        if (user) {
            const ref = doc(db, "users", user.uid);
            updateDoc(ref, { coins, safir }).catch(() => { });
        }
    },

    markComplete: async (levelId, progType, category, rewardCoins, rewardSafir = 0) => {
        const currentProgress = get().progress;

        const updated = markLevelComplete(
            currentProgress,
            levelId,
            progType,
            category,
            rewardCoins,
            rewardSafir
        );

        set({ progress: updated });
        await saveProgress(updated);
        await clearLevelState(levelId);

        const profile = get().getDerivedProfile(category);
        const user = authInstance.currentUser;

        if (user) {
            if (progType === "MAIN") {
                const nameToDisplay = user.displayName ?? user.email?.split('@')[0] ?? 'Explorer';
                await leaderboardService.updateScore(profile.currentLevel, nameToDisplay).catch(() => { });
            }
            const ref = doc(db, "users", user.uid);
            await setDoc(ref, updated, { merge: true }).catch(() => { });
        }

        await logEvent(analyticsInstance, "level_end", {
            level: String(levelId),
            category: String(category),
            prog_type: String(progType),
            success: "true",
        }).catch(() => { });
    },

    abandonLevelAndRefund: async (levelId: number) => {
        const saved = await loadLevelState(levelId);
        if (saved) {
            const refundCoins = -(saved.coinsEarned ?? 0);
            const refundSafir = -(saved.safirEarned ?? 0);
            const updated = updateEconomy(get().progress, refundCoins, refundSafir);
            set({ progress: updated });
            await saveProgress(updated);
            const user = authInstance.currentUser;
            if (user) {
                const ref = doc(db, "users", user.uid);
                await updateDoc(ref, updated).catch(() => { });
            }
        }
        await clearLevelState(levelId);
    },

    getDerivedProfile: (category = "MAIN") => {
        const p = get().progress;

        if (!p || !p.categoryMaxLevels) {
            return {
                currentLevel: 1, streak: 1, bestStreak: 0, wordsLearned: 0,
                lang: calcLanguageRank(1), mastery: { vocabulary: 0, journey: 0, focus: 0 },
                playTimeStr: "0m", memberDays: 1
            };
        }

        const currentLevel = p.categoryMaxLevels[category] ?? 1;
        const progressFactor = Math.min(1, (Math.max(1, currentLevel) - 1) / 2000);

        const startDate = p.createdAt ? new Date(p.createdAt) : new Date();
        const memberDays = Math.max(1, Math.ceil(Math.abs(new Date().getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)));
        const totalMinutes = p.totalPlayTimeMinutes || 0;

        const hours = Math.floor(totalMinutes / 60);
        const mins = totalMinutes % 60;

        return {
            currentLevel,
            streak: Math.max(1, p.fireStreak || 1),
            bestStreak: Math.max(1, p.bestStreak || 0, p.fireStreak || 0),
            wordsLearned: calcWordsLearned(currentLevel),
            lang: calcLanguageRank(currentLevel),
            playTimeStr: hours > 0 ? `${hours}h ${mins}m` : `${mins}m`,
            memberDays,
            mastery: {
                vocabulary: clamp01to100(progressFactor * 100 * 1.2),
                journey: clamp01to100((memberDays / 365) * 100),
                focus: clamp01to100((totalMinutes / (500 * 60)) * 100)
            },
        };
    },

    getDerivedDiscoveryMeta: (worlds: WorldLike[]) => {
        const p = get().progress;
        if (!p || !p.categoryMaxLevels || !Array.isArray(worlds)) {
            return { currentLevel: 1, totalWorlds: worlds?.length ?? 0, unlockedWorlds: 0, overallPercent: 0, lastEndLevel: 10, currentWorldIndex: -1, currentWorldName: null, nextWorldName: null, nextWorldUnlockLevel: null };
        }
        const unlockedLevel = p.categoryMaxLevels["MAIN"] ?? 1;
        const lastEndLevel = worlds.length > 0 ? worlds[worlds.length - 1].endLevel : 1000;
        const currentWorldIndex = worlds.findIndex((w) => unlockedLevel >= w.startLevel && unlockedLevel <= w.endLevel);
        const next = worlds.find((w) => unlockedLevel < w.startLevel) ?? null;

        return {
            currentLevel: unlockedLevel,
            totalWorlds: worlds.length,
            unlockedWorlds: worlds.filter((w) => unlockedLevel >= w.startLevel).length,
            overallPercent: clamp01to100(((unlockedLevel - 1) / lastEndLevel) * 100),
            lastEndLevel,
            currentWorldIndex,
            currentWorldName: currentWorldIndex >= 0 ? worlds[currentWorldIndex]?.name ?? null : null,
            nextWorldName: next?.name ?? null,
            nextWorldUnlockLevel: next?.startLevel ?? null,
        };
    },

    getCategoryDiscoveryMeta: (categoryId: string): CategoryDiscoveryMeta => {
        const p = get().progress;
        const config = CATEGORY_DEFINITIONS.find(c => c.id === categoryId);

        if (!p || !config) {
            return { completedCount: 0, totalLevels: 10, percent: 0, isFinished: false, currentLevel: 1 };
        }

        const currentLevel = p.categoryMaxLevels[categoryId] ?? 1;
        const completedCount = Math.max(0, currentLevel - 1);
        const total = config.totalLevels;

        return {
            completedCount,
            totalLevels: total,
            percent: clamp01to100((completedCount / total) * 100),
            isFinished: completedCount >= total,
            currentLevel
        };
    }
});

export const useGameStore = create<GameState>(creator);