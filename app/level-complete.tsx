// app/level-complete.tsx
import { Audio } from "expo-av"; // Ses kütüphanesi eklendi
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useMemo, useRef } from "react";
import {
  Animated,
  ImageBackground,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import {
  CATEGORY_DEFINITIONS,
  CategoryType,
  ProgressionType,
} from "../src/core/levels";
import { useGameStore } from "../src/store/gameStore";

export default function LevelCompleteScreen() {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  // STORE ENTEGRASYONU
  const getDerivedProfile = useGameStore((s) => s.getDerivedProfile);
  const soundEnabled = useGameStore((s) => s.soundEnabled); // Global ses ayarını çekiyoruz

  const params = useLocalSearchParams<{
    nextLevelId: string;
    completedLevelId: string;
    coinsEarned: string;
    progType?: ProgressionType;
    category?: CategoryType;
  }>();

  const pType = (params.progType as ProgressionType) || "MAIN";
  const cat = params.category || "MAIN";

  const profile = useMemo(
    () => getDerivedProfile(cat),
    [getDerivedProfile, cat],
  );

  // Animasyon Değerleri
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const winSoundRef = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    // 1. Başarı Sesini Hazırla ve Çal
    async function playSuccessSound() {
      if (!soundEnabled) return; // Eğer sesler ayarlardan kapalıysa çalma

      try {
        const { sound } = await Audio.Sound.createAsync(
          require("../assets/sounds/success_fanfare.mp3"), // Ses dosyanızın yolu
        );
        winSoundRef.current = sound;
        await sound.playAsync();
      } catch (error) {
        console.log("Ses çalma hatası:", error);
      }
    }

    playSuccessSound();

    // 2. Görsel Animasyonları Başlat
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 20,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    // Cleanup: Sayfadan çıkıldığında sesi bellekten temizle
    return () => {
      winSoundRef.current?.unloadAsync();
    };
  }, []);

  const handleNextLevel = () => {
    router.replace({
      pathname: "/level/[levelId]" as any,
      params: {
        levelId: params.nextLevelId,
        progType: pType,
        category: cat,
      },
    });
  };

  const bgSource = useMemo(() => {
    if (pType === "CATEGORY") {
      const found = CATEGORY_DEFINITIONS.find((c) => c.id === cat);
      return found ? found.img : require("../assets/A2.jpg");
    }
    return require("../assets/A2.jpg");
  }, [pType, cat]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <ImageBackground
        source={bgSource}
        style={[
          StyleSheet.absoluteFillObject,
          { width: windowWidth, height: windowHeight },
        ]}
        imageStyle={{ resizeMode: "cover" }}
        blurRadius={10}
      >
        <View style={styles.overlay} />
      </ImageBackground>

      <Animated.View
        style={[
          styles.content,
          {
            width: Math.min(windowWidth * 0.88, 420),
            opacity: opacityAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <Text style={styles.congratsText}>
          {pType === "CATEGORY" ? "QUEST COMPLETE!" : "LESSON CLEARED!"}
        </Text>
        <Text style={styles.levelText}>
          {pType === "CATEGORY" ? cat.toUpperCase() : "MODULE"}{" "}
          {params.completedLevelId} COMPLETED
        </Text>

        <View style={styles.wordsLearnedBox}>
          <Text style={styles.wordsLearnedText}>Vocabulary Mastered 🧠</Text>
        </View>

        <View style={styles.rewardContainer}>
          <View style={styles.rewardBox}>
            <Text style={styles.rewardLabel}>REWARD</Text>
            <Text style={styles.rewardEmoji}>💎</Text>
            <Text style={styles.rewardValue}>+{params.coinsEarned || 0}</Text>
          </View>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statCol}>
            <Text style={styles.statLabel}>RANK</Text>
            <Text style={[styles.statValue, { color: profile.lang.color }]}>
              {profile.lang.code}
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCol}>
            <Text style={styles.statLabel}>STREAK</Text>
            <Text style={[styles.statValue, { color: "#F97316" }]}>
              {profile.streak} 🔥
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCol}>
            <Text style={styles.statLabel}>TOTAL WORDS</Text>
            <Text style={[styles.statValue, { color: "#10B981" }]}>
              {profile.wordsLearned}
            </Text>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.nextBtn,
            pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
          ]}
          onPress={handleNextLevel}
        >
          <Text style={styles.nextBtnText}>
            NEXT {pType === "CATEGORY" ? "QUEST" : "LESSON"}
          </Text>
        </Pressable>

        <Pressable style={styles.homeBtn} onPress={() => router.replace("/")}>
          <Text style={styles.homeBtnText}>MAIN MENU</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center" },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(2, 6, 23, 0.85)",
  },
  content: {
    backgroundColor: "rgba(15, 23, 42, 0.85)",
    borderRadius: 32,
    padding: 30,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.2)",
    shadowColor: "#000",
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 15,
  },
  congratsText: {
    fontSize: 28,
    fontWeight: "900",
    color: "#FBBF24",
    letterSpacing: 2,
    textAlign: "center",
  },
  levelText: {
    color: "#CBD5E1",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 2,
    marginTop: 8,
    textAlign: "center",
  },
  wordsLearnedBox: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    marginTop: 16,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  wordsLearnedText: {
    color: "#A7F3D0",
    fontSize: 12,
    fontWeight: "700",
  },
  rewardContainer: {
    flexDirection: "row",
    marginTop: 25,
    marginBottom: 20,
  },
  rewardBox: {
    alignItems: "center",
    backgroundColor: "rgba(2, 6, 23, 0.5)",
    paddingVertical: 12,
    paddingHorizontal: 40,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(251, 191, 36, 0.3)", // Elmas rengine yakın vurgu
  },
  rewardLabel: {
    color: "#94A3B8",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  rewardEmoji: { fontSize: 32, marginBottom: 4 },
  rewardValue: { color: "#FFF", fontSize: 24, fontWeight: "900" },
  statsContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(2, 6, 23, 0.4)",
    paddingVertical: 14,
    borderRadius: 20,
    marginBottom: 25,
    width: "100%",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.1)",
  },
  statCol: { alignItems: "center", flex: 1 },
  statLabel: {
    color: "#94A3B8",
    fontSize: 8,
    fontWeight: "900",
    marginBottom: 4,
  },
  statValue: { fontSize: 14, fontWeight: "900" },
  statDivider: {
    width: 1,
    height: 25,
    backgroundColor: "rgba(148, 163, 184, 0.2)",
  },
  nextBtn: {
    backgroundColor: "#6366F1",
    width: "100%",
    paddingVertical: 16,
    borderRadius: 20,
    alignItems: "center",
    shadowColor: "#6366F1",
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  nextBtnText: {
    color: "white",
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 1,
  },
  homeBtn: { marginTop: 15, padding: 10 },
  homeBtnText: {
    color: "#94A3B8",
    fontWeight: "800",
    fontSize: 12,
  },
});
