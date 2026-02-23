import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Animated,
  ImageBackground,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { CATEGORY_DEFINITIONS, WORLDS } from "../src/core/levels";
import { useGameStore } from "../src/store/gameStore";

type TabType = "MAIN" | "COLLECTIONS";

export default function DiscoveryScreen() {
  const { width: windowWidth } = useWindowDimensions();
  const [activeTab, setActiveTab] = useState<TabType>("MAIN");

  const progress = useGameStore((s) => s.progress);
  const isLoaded = useGameStore((s) => s.isLoaded);
  const load = useGameStore((s) => s.load);
  const getDerivedDiscoveryMeta = useGameStore(
    (s) => s.getDerivedDiscoveryMeta,
  );
  const getCategoryDiscoveryMeta = useGameStore(
    (s) => s.getCategoryDiscoveryMeta,
  );

  const scrollRef = useRef<ScrollView>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const scrollY = useRef(new Animated.Value(0)).current;

  const mainLevel = progress.categoryMaxLevels?.["MAIN"] ?? 1;

  useFocusEffect(
    useCallback(() => {
      if (!isLoaded) load();
      Animated.timing(opacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }).start();

      if (activeTab === "MAIN") {
        const currentWorldIdx = WORLDS.findIndex(
          (w) => mainLevel >= w.startLevel && mainLevel <= w.endLevel,
        );
        if (currentWorldIdx > 0) {
          setTimeout(() => {
            scrollRef.current?.scrollTo({
              y: currentWorldIdx * 210,
              animated: true,
            });
          }, 500);
        }
      }
    }, [isLoaded, activeTab, mainLevel]),
  );

  // ✅ İstatistik Barı İçin Dinamik Veri Hesaplama
  const headerMeta = useMemo(() => {
    if (activeTab === "MAIN") {
      return {
        ...getDerivedDiscoveryMeta(WORLDS),
        label1: "Completion",
        label2: "Worlds",
        label3: "Lessons",
        val3: (mainLevel - 1).toString(),
      };
    } else {
      // Özel temalar için kümülatif veri toplama
      const allCatMetas = CATEGORY_DEFINITIONS.map((cat) =>
        getCategoryDiscoveryMeta(cat.id),
      );
      const totalLevels = allCatMetas.reduce(
        (acc, curr) => acc + curr.totalLevels,
        0,
      );
      const solvedLevels = allCatMetas.reduce(
        (acc, curr) => acc + curr.completedCount,
        0,
      );
      const unlockedCount = CATEGORY_DEFINITIONS.filter(
        (c) => mainLevel >= c.unlockLevel,
      ).length;

      return {
        overallPercent:
          totalLevels > 0 ? (solvedLevels / totalLevels) * 100 : 0,
        unlockedWorlds: unlockedCount,
        totalWorlds: CATEGORY_DEFINITIONS.length,
        label1: "Total Progress",
        label2: "Themes",
        label3: "Solved",
        val3: solvedLevels.toString(),
      };
    }
  }, [getDerivedDiscoveryMeta, getCategoryDiscoveryMeta, activeTab, mainLevel]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <ImageBackground
        source={require("../assets/bg_main_screen.jpg")}
        style={StyleSheet.absoluteFillObject}
        blurRadius={25}
      >
        <View style={styles.darkOverlay} />
      </ImageBackground>

      <SafeAreaView style={styles.safe}>
        <Animated.View style={[styles.header, { opacity }]}>
          <View style={styles.headerTop}>
            <Pressable onPress={() => router.back()} style={styles.iconCircle}>
              <Text style={styles.backIcon}>✕</Text>
            </Pressable>

            <View style={styles.tabContainer}>
              <Pressable
                onPress={() => setActiveTab("MAIN")}
                style={[styles.tab, activeTab === "MAIN" && styles.activeTab]}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === "MAIN" && styles.activeTabText,
                  ]}
                >
                  MASTERY
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setActiveTab("COLLECTIONS")}
                style={[
                  styles.tab,
                  activeTab === "COLLECTIONS" && styles.activeTab,
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === "COLLECTIONS" && styles.activeTabText,
                  ]}
                >
                  COLLECTIONS
                </Text>
              </Pressable>
            </View>
          </View>

          <Text style={styles.mainTitle}>
            {activeTab === "MAIN" ? "Path of Mastery" : "Special Themes"}
          </Text>

          <View style={styles.statsBar}>
            <QuickStat
              label={headerMeta.label1}
              value={`${Math.round(headerMeta.overallPercent)}%`}
              color="#6366F1"
            />
            <QuickStat
              label={headerMeta.label2}
              value={`${headerMeta.unlockedWorlds}/${headerMeta.totalWorlds}`}
              color="#10B981"
            />
            <QuickStat
              label={headerMeta.label3}
              value={headerMeta.val3}
              color="#F59E0B"
            />
          </View>
        </Animated.View>

        <Animated.ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true },
          )}
        >
          {activeTab === "MAIN"
            ? WORLDS.map((world, idx) => {
                const isUnlocked = mainLevel >= world.startLevel;
                const isCurrent =
                  mainLevel >= world.startLevel && mainLevel <= world.endLevel;
                const totalInWorld = world.endLevel - world.startLevel + 1;
                const completedInWorld = Math.min(
                  totalInWorld,
                  Math.max(0, mainLevel - world.startLevel),
                );
                const percent = (completedInWorld / totalInWorld) * 100;

                return (
                  <WorldCard
                    key={`world-${idx}`}
                    title={world.name}
                    image={world.image}
                    isUnlocked={isUnlocked}
                    isCurrent={isCurrent}
                    percent={percent}
                    metaText={isUnlocked ? `Chapter ${idx + 1}` : "Locked"}
                    unlockText={`UNLOCKS AT LEVEL ${world.startLevel}`}
                    onPress={() =>
                      router.replace({
                        pathname: `/level/${isCurrent ? mainLevel : world.startLevel}`,
                        params: { progType: "MAIN" },
                      } as any)
                    }
                  />
                );
              })
            : CATEGORY_DEFINITIONS.map((cat, idx) => {
                const catMeta = getCategoryDiscoveryMeta(cat.id);
                const isUnlocked = mainLevel >= cat.unlockLevel;

                return (
                  <WorldCard
                    key={`cat-${idx}`}
                    title={cat.name}
                    image={cat.img}
                    isUnlocked={isUnlocked}
                    isCurrent={false}
                    percent={catMeta.percent}
                    metaText={
                      isUnlocked
                        ? `${catMeta.completedCount} / ${catMeta.totalLevels} SOLVED`
                        : "Locked"
                    }
                    unlockText={`UNLOCKS AT LEVEL ${cat.unlockLevel}`}
                    onPress={() =>
                      router.replace({
                        pathname: `/level/${catMeta.currentLevel}`,
                        params: { progType: "CATEGORY", category: cat.id },
                      } as any)
                    }
                  />
                );
              })}
          <View style={{ height: 120 }} />
        </Animated.ScrollView>

        {activeTab === "MAIN" && (
          <View style={styles.bottomFade}>
            <Pressable
              style={({ pressed }) => [
                styles.ctaButton,
                pressed && styles.ctaPressed,
              ]}
              onPress={() =>
                router.replace({
                  pathname: `/level/${mainLevel}`,
                  params: { progType: "MAIN" },
                } as any)
              }
            >
              <Text style={styles.ctaText}>RESUME ADVENTURE</Text>
            </Pressable>
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

// --- Yardımcı Bileşenler ---

function QuickStat({ label, value, color }: any) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
    </View>
  );
}

function WorldCard({
  title,
  image,
  isUnlocked,
  isCurrent,
  percent,
  metaText,
  unlockText,
  onPress,
}: any) {
  const scale = useRef(new Animated.Value(1)).current;
  const handlePressIn = () =>
    Animated.spring(scale, { toValue: 0.96, useNativeDriver: true }).start();
  const handlePressOut = () =>
    Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();

  return (
    <Animated.View style={[styles.cardWrapper, { transform: [{ scale }] }]}>
      <Pressable
        onPress={onPress}
        disabled={!isUnlocked}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <ImageBackground
          source={image}
          style={styles.worldImage}
          imageStyle={{ borderRadius: 30 }}
        >
          <View
            style={[
              styles.cardBlur,
              !isUnlocked && styles.lockedBlur,
              isCurrent && styles.currentBorder,
            ]}
          >
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.worldName}>{title}</Text>
                <Text style={styles.worldMeta}>{metaText}</Text>
              </View>
              {isUnlocked && (
                <View style={styles.miniProgressContainer}>
                  <Text style={styles.miniPercent}>{Math.round(percent)}%</Text>
                </View>
              )}
            </View>
            <View style={styles.cardFooter}>
              {isUnlocked ? (
                <View style={styles.progressTrack}>
                  <View
                    style={[styles.progressFill, { width: `${percent}%` }]}
                  />
                </View>
              ) : (
                <View style={styles.lockBadge}>
                  <Text style={styles.lockText}>🔒 {unlockText}</Text>
                </View>
              )}
            </View>
          </View>
        </ImageBackground>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#020617" },
  darkOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(2, 6, 23, 0.85)",
  },
  safe: { flex: 1 },
  header: { paddingHorizontal: 24, paddingTop: 20 },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  iconCircle: {
    width: 45,
    height: 45,
    borderRadius: 23,
    backgroundColor: "rgba(255,255,255,0.08)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  backIcon: { color: "#FFF", fontSize: 18, fontWeight: "300" },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 20,
    padding: 4,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  tab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16 },
  activeTab: { backgroundColor: "rgba(99, 102, 241, 0.2)" },
  tabText: { color: "rgba(255,255,255,0.4)", fontSize: 10, fontWeight: "800" },
  activeTabText: { color: "#818cf8" },
  mainTitle: {
    color: "#FFF",
    fontSize: 30,
    fontWeight: "900",
    marginTop: 20,
    letterSpacing: -0.5,
  },
  statsBar: {
    flexDirection: "row",
    marginTop: 20,
    backgroundColor: "rgba(255,255,255,0.03)",
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  statBox: { flex: 1, alignItems: "center" },
  statLabel: {
    color: "#64748b",
    fontSize: 9,
    fontWeight: "800",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  statValue: { fontSize: 16, fontWeight: "900" },
  scrollContent: { paddingHorizontal: 24, paddingTop: 20 },
  cardWrapper: {
    marginBottom: 18,
    borderRadius: 30,
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
  },
  worldImage: { height: 180, width: "100%", overflow: "hidden" },
  cardBlur: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.3)",
    padding: 20,
    justifyContent: "space-between",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  currentBorder: {
    borderWidth: 2,
    borderColor: "#6366F1",
    borderRadius: 30,
    backgroundColor: "rgba(99, 102, 241, 0.08)",
  },
  lockedBlur: { backgroundColor: "rgba(2, 6, 23, 0.95)", borderRadius: 30 },
  worldName: { color: "#FFF", fontSize: 22, fontWeight: "900" },
  worldMeta: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  miniProgressContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  miniPercent: { color: "#FFF", fontSize: 10, fontWeight: "900" },
  cardFooter: { marginTop: 10 },
  progressTrack: {
    height: 6,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: "#10B981" },
  lockBadge: { flexDirection: "row", alignItems: "center" },
  lockText: {
    color: "#94a3b8",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  bottomFade: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 120,
    paddingHorizontal: 24,
    justifyContent: "center",
  },
  ctaButton: {
    backgroundColor: "#6366F1",
    height: 65,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#6366F1",
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 8,
  },
  ctaPressed: { transform: [{ scale: 0.98 }], backgroundColor: "#4f46e5" },
  ctaText: { color: "#FFF", fontSize: 16, fontWeight: "900", letterSpacing: 1 },
});
