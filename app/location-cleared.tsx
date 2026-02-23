// app/location-cleared.tsx
import { Audio } from "expo-av"; // Ses kütüphanesi eklendi
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useMemo, useRef } from "react";
import {
  Animated,
  ImageBackground,
  Platform,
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
  WORLDS,
} from "../src/core/levels";
import { useGameStore } from "../src/store/gameStore";

export default function LocationClearedScreen() {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  const REWARD_COINS = 50;
  const REWARD_SAFIR = 5;

  // ✅ Store'dan gerekli verileri çekiyoruz
  const markComplete = useGameStore((state) => state.markComplete);
  const soundEnabled = useGameStore((state) => state.soundEnabled);

  const params = useLocalSearchParams<{
    worldName?: string;
    nextLevelId: string;
    progType?: ProgressionType;
    category?: CategoryType;
  }>();

  const pType = (params.progType as ProgressionType) || "MAIN";
  const cat = params.category || "MAIN";

  // Animasyon referansları
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(0.8)).current;
  const cardRotate = useRef(new Animated.Value(0)).current;
  const fanfareSoundRef = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    // ✅ 1. Bölge Tamamlama Fanfar Sesi
    async function playFanfare() {
      if (!soundEnabled) return;
      try {
        const { sound } = await Audio.Sound.createAsync(
          require("../assets/sounds/world_clear_fanfare.mp3"),
        );
        fanfareSoundRef.current = sound;
        await sound.playAsync();
      } catch (error) {
        console.log("Fanfar sesi çalınamadı:", error);
      }
    }

    playFanfare();

    // 2. Animasyonları Başlat
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(cardScale, {
        toValue: 1,
        friction: 5,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(cardRotate, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
    ]).start();

    // Cleanup: Ses kaynağını serbest bırak
    return () => {
      fanfareSoundRef.current?.unloadAsync();
    };
  }, []);

  const rotation = cardRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["-10deg", "0deg"],
  });

  const areaVisual = useMemo(() => {
    if (pType === "CATEGORY") {
      const found = CATEGORY_DEFINITIONS.find((c) => c.id === cat);
      return found ? found.img : require("../assets/bg_main_screen.jpg");
    }
    const foundWorld = WORLDS.find((w) => w.name === params.worldName);
    return foundWorld ? foundWorld.image : require("../assets/bg_egypt.jpg");
  }, [pType, cat, params.worldName]);

  const handleContinue = async () => {
    try {
      await markComplete(
        Number(params.nextLevelId) - 1,
        pType,
        cat as any,
        REWARD_COINS,
        REWARD_SAFIR,
      );

      router.replace({
        pathname: "/level/[levelId]" as any,
        params: {
          levelId: params.nextLevelId,
          progType: pType,
          category: cat,
        },
      });
    } catch (error) {
      console.error("Reward Processing Error:", error);
      router.replace({
        pathname: "/level/[levelId]" as any,
        params: { levelId: params.nextLevelId, progType: pType, category: cat },
      });
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <ImageBackground
        source={areaVisual}
        style={[
          StyleSheet.absoluteFillObject,
          { width: windowWidth, height: windowHeight },
        ]}
        imageStyle={{ resizeMode: "cover" }}
        blurRadius={Platform.OS === "ios" ? 20 : 10}
      >
        <View style={styles.overlay} />
      </ImageBackground>

      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <Text style={styles.worldTitle}>
          {pType === "CATEGORY"
            ? "QUEST COMPLETE"
            : String(params.worldName || "WORLD").toUpperCase()}
        </Text>
        <Text style={styles.locationSubTitle}>
          {pType === "CATEGORY" ? cat.toUpperCase() : "MODULE"} MASTERED
        </Text>

        <Animated.View
          style={[
            styles.cardContainer,
            {
              width: Math.min(windowWidth * 0.75, 320),
              height: Math.min(windowHeight * 0.45, 380),
              transform: [{ scale: cardScale }, { rotate: rotation }],
            },
          ]}
        >
          <ImageBackground
            source={areaVisual}
            style={styles.cardImg}
            imageStyle={{ borderRadius: 24 }}
          >
            <View style={styles.glassLayer}>
              <View style={styles.successBadge}>
                <Text style={styles.checkMark}>✓</Text>
              </View>
              <View style={styles.cardInfo}>
                <Text style={styles.stampText}>COLLECTED</Text>
              </View>
            </View>
          </ImageBackground>
          <View style={styles.cardGlow} />
        </Animated.View>

        <Text style={styles.congratsMessage}>
          {pType === "CATEGORY"
            ? `You've mastered the ${cat} collection! Your linguistic horizon is expanding rapidly.`
            : "Excellent progress! You have completed this module and earned a new vocabulary badge."}
        </Text>

        <View style={styles.rewardRow}>
          <View style={styles.rewardPill}>
            <Text style={styles.rewardLabel}>💎 +{REWARD_COINS}</Text>
          </View>
          <View style={[styles.rewardPill, { borderColor: "#A29BFE" }]}>
            <Text style={styles.rewardLabel}>🅦 +{REWARD_SAFIR}</Text>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.continueBtn,
            pressed && styles.btnPressed,
          ]}
          onPress={handleContinue}
        >
          <Text style={styles.continueText}>
            {pType === "CATEGORY" ? "BACK TO DISCOVERY" : "CONTINUE JOURNEY"}
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#020617" },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(2, 6, 23, 0.8)",
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
    width: "100%",
    maxWidth: 500,
    alignSelf: "center",
  },
  worldTitle: {
    color: "#FBBF24",
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: 4,
    textShadowColor: "rgba(251, 191, 36, 0.4)",
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 15,
    textAlign: "center",
  },
  locationSubTitle: {
    color: "#CBD5E1",
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 2,
    marginTop: 5,
    marginBottom: 35,
    textAlign: "center",
  },
  cardContainer: {
    borderRadius: 28,
    padding: 10,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    zIndex: 2,
    shadowColor: "#FBBF24",
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  cardImg: {
    flex: 1,
    overflow: "hidden",
    borderRadius: 24,
  },
  glassLayer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  successBadge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#10B981",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 4,
    borderColor: "#FFF",
    elevation: 10,
  },
  checkMark: { color: "white", fontSize: 40, fontWeight: "900" },
  cardInfo: {
    position: "absolute",
    bottom: 25,
    right: -10,
    backgroundColor: "#6366F1",
    paddingHorizontal: 15,
    paddingVertical: 6,
    transform: [{ rotate: "-5deg" }],
    borderWidth: 2,
    borderColor: "#FFF",
  },
  stampText: {
    color: "#FFF",
    fontWeight: "900",
    fontSize: 12,
    letterSpacing: 1,
  },
  cardGlow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#FBBF24",
    opacity: 0.1,
    borderRadius: 28,
    zIndex: -1,
    transform: [{ scale: 1.15 }],
  },
  congratsMessage: {
    color: "#94A3B8",
    textAlign: "center",
    marginTop: 35,
    marginBottom: 25,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: "600",
    paddingHorizontal: 15,
  },
  rewardRow: { flexDirection: "row", gap: 15, marginBottom: 35 },
  rewardPill: {
    backgroundColor: "rgba(15, 23, 42, 0.9)",
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 30,
    borderWidth: 1.5,
    borderColor: "#FBBF24",
  },
  rewardLabel: { color: "#FFF", fontWeight: "900", fontSize: 16 },
  continueBtn: {
    backgroundColor: "#6366F1",
    width: "100%",
    paddingVertical: 18,
    borderRadius: 22,
    alignItems: "center",
    shadowColor: "#6366F1",
    shadowOpacity: 0.5,
    shadowRadius: 15,
    elevation: 8,
  },
  btnPressed: { transform: [{ scale: 0.97 }], opacity: 0.9 },
  continueText: {
    color: "white",
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
});
