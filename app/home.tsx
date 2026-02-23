// app/home.tsx
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useRef } from "react";
import {
  Animated,
  Easing,
  ImageBackground,
  Platform,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextStyle,
  View,
  useWindowDimensions,
} from "react-native";

import MysticParticles from "../src/components/MysticParticles";
import { useGameStore } from "../src/store/gameStore";

const CONTENT_MAX_WIDTH = 500;

export default function HomeScreen() {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  // STORE ENTEGRASYONU
  const { progress, load, getDerivedProfile } = useGameStore();

  // Ana hikaye profilini çekiyoruz (category="MAIN")
  const profile = getDerivedProfile("MAIN");

  const ripple1 = useRef(new Animated.Value(0)).current;
  const ripple2 = useRef(new Animated.Value(0)).current;

  useFocusEffect(
    useCallback(() => {
      load();

      const DURATION = 3400;
      const STAGGER = 1300;
      const HOLD = 200;

      const makeRipple = (v: Animated.Value, delay: number) =>
        Animated.loop(
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(v, {
              toValue: 1,
              duration: DURATION,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.delay(HOLD),
            Animated.timing(v, {
              toValue: 0,
              duration: 0,
              useNativeDriver: true,
            }),
          ]),
        );

      const a = makeRipple(ripple1, 0);
      const b = makeRipple(ripple2, STAGGER);

      a.start();
      b.start();

      return () => {
        a.stop();
        b.stop();
        ripple1.setValue(0);
        ripple2.setValue(0);
      };
    }, [load, ripple1, ripple2]),
  );

  // ✅ Dinamik Seviye Hesaplayıcı
  const currentLevelToPlay = useMemo(() => {
    // Progress.ts içinde p.categoryMaxLevels["MAIN"] üzerinden gelen güncel seviye
    const nextId = profile.currentLevel;
    // getLevel artık statik veri bittikten sonra dinamik generator'ı çağırdığı için
    // her zaman geçerli bir seviye ID'si dönecektir.
    return Math.max(1, nextId);
  }, [profile.currentLevel]);

  const handlePlay = () => {
    // Ana hikaye modunda başlatıyoruz
    router.push({
      pathname: "/level/[levelId]" as any,
      params: {
        levelId: String(currentLevelToPlay),
        progType: "MAIN",
      },
    });
  };

  const rippleStyle = (v: Animated.Value) => ({
    transform: [
      {
        scale: v.interpolate({
          inputRange: [0, 1],
          outputRange: [0.92, 1.28],
        }),
      },
    ],
    opacity: v.interpolate({
      inputRange: [0, 0.7, 1],
      outputRange: [0.22, 0.12, 0],
    }),
  });

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      <View style={styles.backgroundContainer}>
        <ImageBackground
          source={require("../assets/bg_main_screen.jpg")}
          style={{ width: windowWidth, height: windowHeight }}
          resizeMode="cover"
        >
          <View style={styles.overlay} />
        </ImageBackground>
      </View>

      <MysticParticles />

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.responsiveContent}>
          {/* ÜST HUD */}
          <View style={styles.topHud}>
            <View style={styles.hudLeft}>
              <Pressable
                onPress={() => router.push("/convert" as any)}
                style={({ pressed }) => [
                  styles.convertTrigger,
                  { opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <HudPill
                  icon="gem"
                  value={String(progress.coins)}
                  color="#00D2FF"
                />
              </Pressable>
              <Pressable
                onPress={() => router.push("/convert" as any)}
                style={({ pressed }) => [
                  styles.convertTrigger,
                  { opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <HudPill
                  icon="w"
                  value={String(progress.safir)}
                  color="#A29BFE"
                />
                <View style={styles.plusBadge}>
                  <Text style={styles.plusText}>+</Text>
                </View>
              </Pressable>
            </View>

            <View style={styles.hudRight}>
              <Pressable onPress={() => router.push("/streak" as any)}>
                <HudPill
                  icon="fire"
                  value={String(profile.streak)}
                  color="#FF9F43"
                />
              </Pressable>
              <Pressable
                style={styles.iconCircle}
                onPress={() => router.push("/store" as any)}
              >
                <Text style={styles.iconText}>🛒</Text>
              </Pressable>
            </View>
          </View>

          {/* MERKEZİ İÇERİK */}
          <View style={styles.centerContent}>
            <View style={styles.titleGroup}>
              <Text style={styles.titleSmall}>WORD</Text>
              <Text style={styles.titleLarge}>MENTOR</Text>
              <View
                style={[
                  styles.rankBadge,
                  { backgroundColor: profile.lang.color },
                ]}
              >
                <Text style={styles.rankText}>
                  {profile.lang.rank.toUpperCase()}
                </Text>
              </View>
            </View>

            <Pressable onPress={handlePlay}>
              {({ pressed }) => (
                <View style={styles.globeStack}>
                  <Animated.View
                    pointerEvents="none"
                    style={[styles.rippleRing, rippleStyle(ripple1)]}
                  />
                  <Animated.View
                    pointerEvents="none"
                    style={[styles.rippleRing, rippleStyle(ripple2)]}
                  />
                  <View
                    style={[styles.globeWrap, pressed && styles.globePressed]}
                  >
                    <View style={styles.globeInner}>
                      <Text style={styles.globeLevelNum}>
                        {currentLevelToPlay}
                      </Text>
                      <Text style={styles.globeLevelLabel}>LESSON</Text>
                    </View>
                    <View style={styles.orbitRing} />
                  </View>
                </View>
              )}
            </Pressable>
          </View>

          {/* ALT NAVİGASYON */}
          <View style={styles.bottomSection}>
            <Pressable
              style={({ pressed }) => [
                styles.playBtn,
                pressed && styles.playBtnPressed,
              ]}
              onPress={handlePlay}
            >
              <Text style={styles.playBtnText}>START LEARNING</Text>
            </Pressable>

            <View style={styles.navBar}>
              <Pressable
                style={styles.navItem}
                onPress={() => router.push("/discovery" as any)}
              >
                <Text style={styles.navIcon}>🗺️</Text>
                <Text style={styles.navLabel}>MAP</Text>
              </Pressable>

              <Pressable
                style={styles.navItem}
                onPress={() => router.push("/leaderboard" as any)}
              >
                <Text style={styles.navIcon}>🏆</Text>
                <Text style={styles.navLabel}>RANKINGS</Text>
              </Pressable>

              <Pressable
                style={styles.navItem}
                onPress={() => router.push("/profile" as any)}
              >
                <Text style={styles.navIcon}>👤</Text>
                <Text style={styles.navLabel}>PROFILE</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

// --- Alt Bileşenler (HudPill vb.) ---
function HudPill({
  icon,
  value,
  color,
}: {
  icon: "gem" | "w" | "fire";
  value: string;
  color: string;
}) {
  const emoji = icon === "gem" ? "💎" : icon === "w" ? "🅦" : "🔥";
  return (
    <View style={styles.pill}>
      <Text style={styles.pillEmoji}>{emoji}</Text>
      <Text style={[styles.pillValue as TextStyle, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  backgroundContainer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: -1,
    backgroundColor: "#020617",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(2, 6, 23, 0.4)",
  },
  safeArea: { flex: 1 },
  responsiveContent: {
    flex: 1,
    alignSelf: "center",
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    paddingTop: Platform.OS === "android" ? 45 : 15,
  },
  topHud: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    alignItems: "center",
  },
  hudLeft: { flexDirection: "row", gap: 8 },
  hudRight: { flexDirection: "row", gap: 8, alignItems: "center" },
  convertTrigger: { position: "relative" },
  plusBadge: {
    position: "absolute",
    right: -4,
    top: -4,
    backgroundColor: "#6366F1",
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#1E293B",
  },
  plusText: { color: "#FFF", fontSize: 10, fontWeight: "900" },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(15, 23, 42, 0.8)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  pillEmoji: { fontSize: 14, marginRight: 5 },
  pillValue: { fontSize: 14, fontWeight: "900" },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(15, 23, 42, 0.8)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  iconText: { fontSize: 18 },
  centerContent: { flex: 1, alignItems: "center", justifyContent: "center" },
  titleGroup: { alignItems: "center", marginBottom: 30 },
  titleSmall: {
    fontSize: 18,
    color: "#94A3B8",
    fontWeight: "800",
    letterSpacing: 6,
  },
  titleLarge: {
    fontSize: 48,
    color: "#FFF",
    fontWeight: "900",
    letterSpacing: 2,
    marginTop: -5,
  },
  rankBadge: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 10,
  },
  rankText: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  globeStack: {
    width: 220,
    height: 220,
    alignItems: "center",
    justifyContent: "center",
  },
  rippleRing: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 1.5,
    borderColor: "rgba(99, 102, 241, 0.55)",
    backgroundColor: "rgba(99, 102, 241, 0.08)",
  },
  globeWrap: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  globePressed: { transform: [{ scale: 0.95 }] },
  globeInner: { alignItems: "center" },
  globeLevelNum: { fontSize: 60, fontWeight: "900", color: "#FFF" },
  globeLevelLabel: {
    fontSize: 14,
    fontWeight: "800",
    color: "#6366F1",
    letterSpacing: 4,
    marginTop: 2,
  },
  orbitRing: {
    position: "absolute",
    width: "115%",
    height: "115%",
    borderRadius: 200,
    borderWidth: 1,
    borderColor: "rgba(99, 102, 241, 0.2)",
    borderStyle: "dashed",
  },
  bottomSection: {
    paddingBottom: Platform.OS === "ios" ? 40 : 30,
    width: "100%",
    alignItems: "center",
    gap: 25,
  },
  playBtn: {
    backgroundColor: "#6366F1",
    width: "85%",
    paddingVertical: 18,
    borderRadius: 15,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  playBtnPressed: { transform: [{ scale: 0.98 }], opacity: 0.9 },
  playBtnText: {
    fontSize: 20,
    fontWeight: "900",
    color: "#FFF",
    letterSpacing: 1,
  },
  navBar: {
    flexDirection: "row",
    width: "100%",
    justifyContent: "space-around",
    paddingHorizontal: 20,
  },
  navItem: { alignItems: "center", gap: 5, minWidth: 70 },
  navIcon: { fontSize: 26 },
  navLabel: {
    color: "#94A3B8",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
});
