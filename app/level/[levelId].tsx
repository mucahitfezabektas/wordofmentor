// app/level/[levelId].tsx
import { Audio } from "expo-av";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  ImageBackground,
  Platform,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";

import BonusModal from "../../src/components/BonusModal";
import CrosswordGrid from "../../src/components/CrosswordGrid";
import DictionaryModal from "../../src/components/DictionaryModal";
import LetterWheel from "../../src/components/LetterWheel";
import SettingsModal from "../../src/components/SettingsModal";
import {
  applyHintResult,
  applySubmitResult,
  createGameState,
  isLevelComplete,
  submitWord,
  useHammerHint,
  useRocketHint,
  useSingleHint,
} from "../../src/core/gameEngine";
import {
  CATEGORY_DEFINITIONS,
  CategoryType,
  ProgressionType,
  WORLDS,
  getLevel,
} from "../../src/core/levels";
import {
  applyPersistedToEngineState,
  loadLevelState,
  saveLevelState,
} from "../../src/core/levelState";
import { useGameStore } from "../../src/store/gameStore";

const CONTENT_MAX_WIDTH = 500;
const DEFAULT_BG = require("../../assets/bg_main_screen.jpg");

type HintType = "single" | "hammer" | "rocket";

const HINTS: { type: HintType; icon: string; cost: number; label: string }[] = [
  { type: "single", icon: "💡", cost: 1, label: "SINGLE" },
  { type: "hammer", icon: "🎯", cost: 3, label: "TARGET" },
  { type: "rocket", icon: "🚀", cost: 5, label: "ROCKET" },
];

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export default function LevelScreen() {
  const { width: windowWidth } = useWindowDimensions();
  const { levelId, progType, category } = useLocalSearchParams<{
    levelId: string;
    progType?: ProgressionType;
    category?: CategoryType;
  }>();

  const idNum = Number(levelId ?? "1");
  const pType = (progType as ProgressionType) || "MAIN";
  const cat = category || "MAIN";

  // ✅ Store'dan ses ve müzik durumlarını çekiyoruz
  const {
    progress,
    isLoaded,
    load,
    setCoinsSafir,
    markComplete,
    abandonLevelAndRefund,
    soundEnabled,
    musicEnabled,
  } = useGameStore();

  const [gridDimensions, setGridDimensions] = useState({ width: 0, height: 0 });

  // --- SES REFLERİ ---
  const bgMusicRef = useRef<Audio.Sound | null>(null);
  const hintSoundRef = useRef<Audio.Sound | null>(null);
  const winSoundRef = useRef<Audio.Sound | null>(null);

  const level = useMemo(
    () => getLevel(idNum, pType, category),
    [idNum, pType, category],
  );

  const currentWorldOrCategory = useMemo(() => {
    if (pType === "CATEGORY") {
      return (
        CATEGORY_DEFINITIONS.find((c) => c.id === category) || {
          name: "Special Pack",
          img: DEFAULT_BG,
        }
      );
    }
    return (
      WORLDS.find((w) => idNum >= w.startLevel && idNum <= w.endLevel) ??
      WORLDS[0]
    );
  }, [idNum, pType, category]);

  const [state, setState] = useState(() => createGameState(idNum, pType, cat));
  const [wheelLetters, setWheelLetters] = useState<string[]>(
    () => level.letters,
  );
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isBonusOpen, setIsBonusOpen] = useState(false);
  const [isDictOpen, setIsDictOpen] = useState(false);
  const [isReady, setIsReady] = useState(false);

  const [hintIndex, setHintIndex] = useState(0);
  const activeHint = HINTS[hintIndex];
  const hintAnim = useRef(new Animated.Value(0)).current;

  // --- SES KURULUMU VE MÜZİK BAŞLATMA ---
  useEffect(() => {
    async function setupAudio() {
      try {
        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
          shouldDuckAndroid: true,
        });

        // Arka Plan Müziği (Ayara göre başlangıç volümü)
        const { sound: bg } = await Audio.Sound.createAsync(
          require("../../assets/sounds/bg_music.mp3"),
          { isLooping: true, volume: musicEnabled ? 0.3 : 0 },
        );
        bgMusicRef.current = bg;
        await bg.playAsync();

        // İpucu Sesi
        const { sound: hint } = await Audio.Sound.createAsync(
          require("../../assets/sounds/hint_use.mp3"),
        );
        hintSoundRef.current = hint;

        // Kazanma Sesi
        const { sound: win } = await Audio.Sound.createAsync(
          require("../../assets/sounds/level_win.mp3"),
        );
        winSoundRef.current = win;
      } catch (e) {
        console.log("Audio setup error:", e);
      }
    }
    setupAudio();

    return () => {
      bgMusicRef.current?.unloadAsync();
      hintSoundRef.current?.unloadAsync();
      winSoundRef.current?.unloadAsync();
    };
  }, []);

  // ✅ Müzik ayarı değiştikçe anında tepki ver
  useEffect(() => {
    if (bgMusicRef.current) {
      bgMusicRef.current.setVolumeAsync(musicEnabled ? 0.3 : 0);
    }
  }, [musicEnabled]);

  const navigateHint = (dir: "up" | "down") => {
    Animated.timing(hintAnim, {
      toValue: dir === "up" ? -15 : 15,
      duration: 100,
      useNativeDriver: true,
    }).start(() => {
      if (dir === "up")
        setHintIndex((prev) => (prev + 1 >= HINTS.length ? 0 : prev + 1));
      else setHintIndex((prev) => (prev - 1 < 0 ? HINTS.length - 1 : prev - 1));
      hintAnim.setValue(dir === "up" ? 15 : -15);
      Animated.spring(hintAnim, {
        toValue: 0,
        friction: 7,
        useNativeDriver: true,
      }).start();
    });
  };

  const [lastMsg, setLastMsg] = useState("");
  const toastAnim = useRef(new Animated.Value(0)).current;

  const showToast = (msg: string, ms = 1400) => {
    setLastMsg(msg);
    toastAnim.setValue(0);
    Animated.spring(toastAnim, {
      toValue: 1,
      useNativeDriver: true,
      friction: 8,
    }).start();
    setTimeout(() => {
      Animated.timing(toastAnim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }).start(() => setLastMsg(""));
    }, ms);
  };

  useEffect(() => {
    if (isReady)
      setState((prev) => ({
        ...prev,
        coins: progress.coins,
        safir: progress.safir,
      }));
  }, [progress.coins, progress.safir, isReady]);

  const handleExecuteHammer = async (cellKey: string) => {
    const res = useHammerHint(state, cellKey);
    if (res.ok) {
      // ✅ Sadece ses açıksa ipucu sesini çal
      if (soundEnabled) hintSoundRef.current?.replayAsync();

      const next = applyHintResult(level, state, res);
      setState(next);
      await setCoinsSafir(next.coins, next.safir);
      showToast("🎯 Target Hit!");
    } else
      showToast(
        res.reason === "invalid_target" ? "Already Revealed!" : "Not enough 🅦",
      );
  };

  const handleExecuteHint = async () => {
    let res: any;

    if (activeHint.type === "single") {
      res = useSingleHint(level, state);
    } else if (activeHint.type === "rocket") {
      res = useRocketHint(level, state);
    } else {
      showToast("🎯 Tap a cell on the grid!");
      return;
    }

    if (res.ok) {
      // ✅ Sadece ses açıksa ipucu sesini çal
      if (soundEnabled) hintSoundRef.current?.replayAsync();

      const next = applyHintResult(level, state, res);
      setState(next);
      await setCoinsSafir(next.coins, next.safir);
    } else {
      if (res.reason === "no_empty_cells") {
        showToast("All Revealed! ✨");
      } else if (res.reason === "not_enough_safir") {
        showToast("Not enough 🅦");
      } else {
        showToast("Hint not available");
      }
    }
  };

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!isLoaded) return;
    (async () => {
      const base = createGameState(
        idNum,
        pType,
        cat,
        progress.coins,
        progress.safir,
      );
      const saved = await loadLevelState(idNum);
      setState(saved ? applyPersistedToEngineState(base, saved) : base);
      setIsReady(true);
    })();
  }, [isLoaded, idNum, pType, cat]);

  useEffect(() => {
    if (isReady) saveLevelState(idNum, state);
  }, [state, isReady, idNum]);

  const complete = useMemo(() => isLevelComplete(level, state), [level, state]);

  useEffect(() => {
    if (!complete || !isReady) return;

    // Kazanma Sesi ve Müzik Kısma
    if (musicEnabled) bgMusicRef.current?.setVolumeAsync(0.1);
    if (soundEnabled) winSoundRef.current?.playAsync();

    const t = setTimeout(() => setIsDictOpen(true), 1200);
    return () => clearTimeout(t);
  }, [complete, isReady]);

  const handleDictFinish = async (bonusDiamonds: number) => {
    setIsDictOpen(false);
    const totalPrize = 25 + bonusDiamonds;
    await markComplete(idNum, pType, cat, totalPrize);

    if (pType === "CATEGORY") router.replace("/discovery");
    else {
      router.replace({
        pathname:
          (currentWorldOrCategory as any).endLevel === idNum
            ? "/location-cleared"
            : "/level-complete",
        params: {
          nextLevelId: String(idNum + 1),
          worldName: currentWorldOrCategory.name,
          coinsEarned: String(totalPrize),
        },
      });
    }
  };

  const handleWordFinal = async (w: string) => {
    const res = submitWord(level, state, w);
    if (!res.ok) {
      if (res.reason === "already_found") showToast("Already Found", 900);
      return;
    }
    const next = applySubmitResult(level, state, res);
    setState(next);
    await setCoinsSafir(next.coins, next.safir);
    showToast(res.kind === "bonus" ? "Bonus! +10 💎" : "Awesome! ✨", 1300);
  };

  if (!isLoaded || !isReady)
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#FFF" />
      </View>
    );

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />
      <View style={StyleSheet.absoluteFill}>
        <ImageBackground
          source={
            (currentWorldOrCategory as any).image ||
            (currentWorldOrCategory as any).img ||
            DEFAULT_BG
          }
          style={styles.bgImage}
          resizeMode="cover"
          blurRadius={Platform.OS === "ios" ? 10 : 5}
        >
          <View style={styles.overlay} />
        </ImageBackground>
      </View>

      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.statsContainer}
            onPress={() => router.push("/store")}
          >
            <HudItem icon="💎" value={progress.coins} color="#00D2FF" />
            <HudItem icon="🅦" value={progress.safir} color="#A29BFE" />
          </TouchableOpacity>
          <View style={styles.titleContainer}>
            <Text style={styles.worldName}>
              {currentWorldOrCategory.name.toUpperCase()}
            </Text>
            <View style={styles.levelBadge}>
              <Text style={styles.levelText}>
                {pType === "CATEGORY" ? "QUEST" : "LEVEL"} {idNum}
              </Text>
            </View>
          </View>
          <Pressable
            style={styles.settingsBtn}
            onPress={() => setIsSettingsOpen(true)}
          >
            <Text style={styles.settingsIcon}>⚙️</Text>
          </Pressable>
        </View>

        <View style={styles.body}>
          <View style={styles.gridArea}>
            <View
              style={styles.gridCard}
              onLayout={(e) => {
                const { width, height } = e.nativeEvent.layout;
                setGridDimensions({ width: width - 20, height: height - 20 });
              }}
            >
              {gridDimensions.width > 0 && (
                <CrosswordGrid
                  grid={level.grid}
                  revealedWordIds={state.foundAnswers}
                  revealedCells={state.revealedCells}
                  selectionMode={activeHint.type === "hammer"}
                  maxWidth={gridDimensions.width}
                  maxHeight={gridDimensions.height}
                  onCellPress={(key) => {
                    if (activeHint.type === "hammer") handleExecuteHammer(key);
                  }}
                />
              )}
            </View>
          </View>

          <View style={styles.feedbackSlot}>
            {lastMsg ? (
              <Animated.View
                style={[
                  styles.msgBubble,
                  {
                    opacity: toastAnim,
                    transform: [
                      {
                        translateY: toastAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [10, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Text style={styles.msgText}>{lastMsg}</Text>
              </Animated.View>
            ) : null}
          </View>

          <View style={styles.controlsSection}>
            <View style={styles.sideBtnContainer}>
              <View style={styles.verticalActionGroup}>
                <ActionButton
                  icon="📖"
                  label="BONUS"
                  subLabel={String(state.foundBonus.size)}
                  onPress={() => setIsBonusOpen(true)}
                />
                <View style={styles.actionDivider} />
                <ActionButton
                  icon="🛒"
                  label="STORE"
                  onPress={() => router.push("/store")}
                />
              </View>
            </View>

            <LetterWheel
              size={clamp(windowWidth * 0.58, 210, 280)}
              letters={wheelLetters}
              onShuffle={() => {
                setWheelLetters(
                  [...wheelLetters].sort(() => Math.random() - 0.5),
                );
                showToast("Shuffled 🔄", 700);
              }}
              onWordFinal={handleWordFinal}
            />

            <View style={styles.sideBtnContainer}>
              <View style={styles.verticalJokerPicker}>
                <TouchableOpacity
                  style={styles.arrowBtn}
                  onPress={() => navigateHint("up")}
                >
                  <Text style={styles.arrowText}>▲</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.9}
                  style={[
                    styles.mainJokerBtn,
                    activeHint.type === "rocket" && styles.jokerBtnRocket,
                    activeHint.type === "hammer" && styles.jokerBtnHammer,
                  ]}
                  onPress={handleExecuteHint}
                >
                  <Animated.View
                    style={{
                      opacity: hintAnim.interpolate({
                        inputRange: [-15, 0, 15],
                        outputRange: [0, 1, 0],
                      }),
                      transform: [{ translateY: hintAnim }],
                    }}
                  >
                    <Text style={styles.mainJokerIcon}>{activeHint.icon}</Text>
                  </Animated.View>
                  <View style={styles.costBadge}>
                    <Text style={styles.costText}>🅦 {activeHint.cost}</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.arrowBtn}
                  onPress={() => navigateHint("down")}
                >
                  <Text style={styles.arrowText}>▼</Text>
                </TouchableOpacity>
                <Text style={styles.jokerLabel}>{activeHint.label}</Text>
              </View>
            </View>
          </View>
        </View>
      </SafeAreaView>

      <SettingsModal
        visible={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        levelId={idNum}
        onSaveAndQuit={() => router.replace("/")}
        onDiscardAndQuit={async () => {
          await abandonLevelAndRefund(idNum);
          router.replace("/");
        }}
      />
      <BonusModal
        visible={isBonusOpen}
        onClose={() => setIsBonusOpen(false)}
        foundBonusWords={Array.from(state.foundBonus)}
        allBonusWords={level.bonus || []}
      />
      <DictionaryModal
        visible={isDictOpen}
        foundWords={level.answers}
        onClose={handleDictFinish}
      />
    </View>
  );
}

// HudItem ve ActionButton yardımcı bileşenleri...
function HudItem({ icon, value, color }: any) {
  return (
    <View style={styles.hudPill}>
      <Text style={styles.hudIcon}>{icon}</Text>
      <Text style={[styles.hudValue, { color }]}>{value}</Text>
    </View>
  );
}

function ActionButton({ icon, label, subLabel, onPress }: any) {
  return (
    <Pressable style={styles.actionBtn} onPress={onPress}>
      <View style={styles.actionIconContainer}>
        <Text style={styles.actionIconText}>{icon}</Text>
      </View>
      <Text style={styles.actionLabelText}>{label}</Text>
      {subLabel !== undefined && (
        <Text style={styles.actionSubText}>{subLabel}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#020617" },
  loader: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#020617",
  },
  bgImage: { flex: 1, width: "100%", height: "100%" },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(2, 6, 23, 0.45)",
  },
  safe: {
    flex: 1,
    alignSelf: "center",
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    backgroundColor: "transparent",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? 45 : 10,
    height: 110,
    alignItems: "center",
  },
  statsContainer: { gap: 6 },
  hudPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0f172a",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  hudIcon: { fontSize: 12, marginRight: 4 },
  hudValue: { fontWeight: "900", fontSize: 13 },
  titleContainer: { alignItems: "center", flex: 1 },
  worldName: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
  },
  levelBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    paddingHorizontal: 12,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 4,
  },
  levelText: { color: "#FFF", fontSize: 16, fontWeight: "900" },
  settingsBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#0f172a",
    justifyContent: "center",
    alignItems: "center",
  },
  settingsIcon: { fontSize: 20 },
  body: { flex: 1, backgroundColor: "transparent" },
  gridArea: {
    flex: 1,
    paddingHorizontal: 15,
    paddingVertical: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  gridCard: {
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(15, 23, 42, 0.4)",
    borderRadius: 24,
    padding: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  feedbackSlot: { height: 50, justifyContent: "center", alignItems: "center" },
  msgBubble: {
    backgroundColor: "#6366F1",
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 22,
    elevation: 8,
  },
  msgText: { color: "#FFF", fontWeight: "900", fontSize: 15 },
  controlsSection: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingBottom: 30,
    height: 300,
  },
  sideBtnContainer: { flex: 1, alignItems: "center", justifyContent: "center" },
  verticalActionGroup: {
    alignItems: "center",
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    paddingVertical: 15,
    paddingHorizontal: 10,
    borderRadius: 35,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    gap: 15,
  },
  actionDivider: {
    width: 30,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  actionBtn: { alignItems: "center" },
  actionIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#1e293b",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  actionIconText: { fontSize: 20 },
  actionLabelText: {
    color: "#cbd5e1",
    fontSize: 8,
    fontWeight: "800",
    marginTop: 4,
  },
  actionSubText: { color: "#FBBF24", fontSize: 10, fontWeight: "900" },
  verticalJokerPicker: {
    alignItems: "center",
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 35,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    gap: 8,
  },
  arrowBtn: {
    width: 40,
    height: 28,
    backgroundColor: "rgba(30, 41, 59, 0.8)",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  arrowText: { color: "#6366F1", fontSize: 16 },
  mainJokerBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#1E293B",
    borderWidth: 2,
    borderColor: "#6366F1",
    justifyContent: "center",
    alignItems: "center",
  },
  jokerBtnRocket: { borderColor: "#FBBF24" },
  jokerBtnHammer: { borderColor: "#10B981" },
  mainJokerIcon: { fontSize: 24 },
  costBadge: {
    position: "absolute",
    bottom: -6,
    backgroundColor: "#6366F1",
    paddingHorizontal: 6,
    borderRadius: 8,
  },
  costText: { color: "#FFF", fontSize: 9, fontWeight: "900" },
  jokerLabel: {
    color: "#94A3B8",
    fontSize: 7,
    fontWeight: "900",
    marginTop: 2,
    letterSpacing: 1,
  },
});
