// src/core/levelState.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { GameState } from "./gameEngine";
import { CategoryType, ProgressionType } from "./levels";

// Versiyon v3: Kategori ve mod desteği eklendi
const KEY_PREFIX = "wordmentor_level_state_v3:";

export type PersistedLevelState = {
  levelId: number;
  progType: ProgressionType;
  category: CategoryType | "MAIN";
  foundAnswers: string[];
  revealedCells: Record<string, true>;
  foundBonus: string[];
  coinsEarned: number;
  safirEarned: number;
  updatedAt: number;
};

/**
 * Benzersiz anahtar oluşturur. 
 * Örn: wordmentor_level_state_v3:MAIN:main:5 veya ...CATEGORY:ANIMAL:1
 */
export function getLevelKey(levelId: number, progType: ProgressionType = "MAIN", category: string = "MAIN") {
  return `${KEY_PREFIX}${progType}:${category}:${levelId}`;
}

/**
 * Yardımcı: Set yapısını Record yapısına çevirir.
 */
function setToRecord(set: Set<string>): Record<string, true> {
  const rec: Record<string, true> = {};
  if (set) {
    set.forEach((k) => {
      rec[k] = true;
    });
  }
  return rec;
}

/**
 * Yardımcı: Record yapısını tekrar Set'e çevirir.
 */
function recordToSet(rec: Record<string, true>): Set<string> {
  return new Set(Object.keys(rec || {}));
}

/**
 * Mevcut seviye durumunu kaydeder.
 */
export async function saveLevelState(levelId: number, state: GameState) {
  try {
    const payload: PersistedLevelState = {
      levelId,
      progType: state.progType,
      category: state.category,
      foundAnswers: Array.from(state.foundAnswers || []),
      foundBonus: Array.from(state.foundBonus || []),
      revealedCells: setToRecord(state.revealedCells || new Set()),
      coinsEarned: state.coinsEarned || 0,
      safirEarned: state.safirEarned || 0,
      updatedAt: Date.now(),
    };

    const key = getLevelKey(levelId, state.progType, state.category);
    await AsyncStorage.setItem(key, JSON.stringify(payload));
  } catch (e) {
    console.error("Level state kaydedilirken hata:", e);
  }
}

/**
 * Kayıtlı seviye durumunu yükler.
 * Parametre olarak mod ve kategori bilgilerini alması, doğru kayda erişimi sağlar.
 */
export async function loadLevelState(
  levelId: number,
  progType: ProgressionType = "MAIN",
  category: string = "MAIN"
): Promise<PersistedLevelState | null> {
  try {
    const key = getLevelKey(levelId, progType, category);
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as PersistedLevelState;

    return {
      ...parsed,
      foundAnswers: Array.isArray(parsed.foundAnswers) ? parsed.foundAnswers : [],
      foundBonus: Array.isArray(parsed.foundBonus) ? parsed.foundBonus : [],
      revealedCells: parsed.revealedCells ?? {},
      coinsEarned: Number(parsed.coinsEarned) || 0,
      safirEarned: Number(parsed.safirEarned) || 0,
    };
  } catch (e) {
    console.error("Level state yüklenirken hata:", e);
    return null;
  }
}

/**
 * Seviye kaydını siler.
 */
export async function clearLevelState(levelId: number, progType: ProgressionType = "MAIN", category: string = "MAIN") {
  try {
    const key = getLevelKey(levelId, progType, category);
    await AsyncStorage.removeItem(key);
  } catch (e) {
    console.warn(`Seviye kaydı silinemedi:`, e);
  }
}

/**
 * Tüm v3 kayıtlarını temizler.
 */
export async function clearAllLevelStates() {
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const levelKeys = allKeys.filter(key => key.startsWith(KEY_PREFIX));
    if (levelKeys.length > 0) {
      await AsyncStorage.multiRemove(levelKeys);
    }
  } catch (e) {
    console.error("Tüm seviye verileri temizlenirken hata oluştu:", e);
  }
}

/**
 * Kalıcı veriyi Engine state'ine geri yükler.
 */
export function applyPersistedToEngineState(engineState: GameState, persisted: PersistedLevelState): GameState {
  return {
    ...engineState,
    progType: persisted.progType || engineState.progType,
    category: persisted.category || engineState.category,
    foundAnswers: new Set<string>(persisted.foundAnswers || []),
    foundBonus: new Set<string>(persisted.foundBonus || []),
    revealedCells: recordToSet(persisted.revealedCells || {}),
    coinsEarned: persisted.coinsEarned || 0,
    safirEarned: persisted.safirEarned || 0,
  };
}