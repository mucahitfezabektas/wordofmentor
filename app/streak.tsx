// app/streak.tsx
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useMemo, useRef } from "react";
import {
  Animated,
  FlatList,
  ImageBackground,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useGameStore } from "../src/store/gameStore";

export default function StreakScreen() {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const { progress, load, getDerivedProfile } = useGameStore();
  const flatListRef = useRef<FlatList>(null);

  const profile = getDerivedProfile();
  const streak = profile.streak;

  // ✅ DÜZELTME 1: Eğer bestStreak 0 veya undefined ise, en azından current streak'i göster.
  const bestStreak = Math.max(profile.bestStreak || 0, streak);
  const completedDays = progress.completedDays || [];

  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  // Takvim Verisini Oluştur (Son 28 Gün)
  const calendarData = useMemo(() => {
    const data = [];
    const dayLabels = ["S", "M", "T", "W", "T", "F", "S"];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 27; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      d.setHours(0, 0, 0, 0);

      // ✅ Tarihi 'YYYY-MM-DD' formatında kesin olarak al
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const dateString = `${yyyy}-${mm}-${dd}`;

      data.push({
        id: i.toString(),
        label: dayLabels[d.getDay()],
        isToday: i === 0,
        // ✅ DÜZELTME 2: Sadece bu dizi içinde o tarih var mı diye bak. Arada boşluk olsa bile öncekiler yanar.
        shouldBurn: completedDays.includes(dateString),
        dateNum: d.getDate(),
        monthName: d.toLocaleString("en-US", { month: "short" }),
      });
    }
    return data;
  }, [streak, completedDays]);

  // Sayfa Açılış Animasyonları
  useFocusEffect(
    useCallback(() => {
      load();
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 6,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start();

      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 2000,
            useNativeDriver: true,
          }),
          Animated.timing(glowAnim, {
            toValue: 0,
            duration: 2000,
            useNativeDriver: true,
          }),
        ]),
      ).start();

      return () => {
        scaleAnim.setValue(0.85);
        opacityAnim.setValue(0);
      };
    }, [load]),
  );

  const renderDay = ({ item }: { item: any }) => (
    <View style={styles.dayCol}>
      <Text style={[styles.monthTag, item.isToday && { color: "#F97316" }]}>
        {item.isToday || item.dateNum === 1 ? item.monthName : ""}
      </Text>
      <View
        style={[
          styles.dayCircle,
          item.shouldBurn && styles.dayCirclePast,
          item.isToday && styles.dayCircleToday,
        ]}
      >
        {item.shouldBurn ? (
          <Text style={styles.dayFireIcon}>🔥</Text>
        ) : (
          <Text style={styles.dayDateInside}>{item.dateNum}</Text>
        )}
      </View>
      <Text style={[styles.dayLabel, item.isToday && styles.activeDayLabel]}>
        {item.label}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ImageBackground
        source={require("../assets/bg_main_screen.jpg")}
        style={[
          StyleSheet.absoluteFillObject,
          { width: windowWidth, height: windowHeight },
        ]}
        imageStyle={{ resizeMode: "cover" }}
        blurRadius={12}
      >
        <View style={styles.overlay} />
      </ImageBackground>

      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={15}
            style={({ pressed }) => [
              styles.backBtn,
              pressed && { opacity: 0.7 },
            ]}
          >
            <Text style={styles.backText}>✕</Text>
          </Pressable>
        </View>

        <Animated.View
          style={[
            styles.content,
            { opacity: opacityAnim, transform: [{ scale: scaleAnim }] },
          ]}
        >
          <View style={styles.fireWrapper}>
            <Animated.View
              style={[
                styles.fireGlow,
                {
                  opacity: glowAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.3, 0.6],
                  }),
                  transform: [
                    {
                      scale: glowAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 1.3],
                      }),
                    },
                  ],
                },
              ]}
            />
            <Text style={styles.fireEmoji}>🔥</Text>
          </View>

          <View style={styles.textGroup}>
            <Text style={styles.streakNumber}>{streak}</Text>
            <Text style={styles.streakText}>DAY STREAK!</Text>
          </View>

          <View style={styles.bestBadge}>
            <Text style={styles.bestBadgeText}>
              🏆 PERSONAL BEST: {bestStreak} DAYS
            </Text>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>STREAK HISTORY</Text>
            <Text style={styles.infoDesc}>
              Every fire icon below represents a successful learning day. Keep
              consistency to beat your record!
            </Text>
          </View>

          <View style={styles.scrollWrapper}>
            <FlatList
              ref={flatListRef}
              data={calendarData}
              renderItem={renderDay}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.scrollContainer}
              initialScrollIndex={27}
              getItemLayout={(data, index) => ({
                length: 62,
                offset: 62 * index,
                index,
              })}
              onScrollToIndexFailed={(info) => {
                const wait = new Promise((resolve) => setTimeout(resolve, 500));
                wait.then(() => {
                  flatListRef.current?.scrollToIndex({
                    index: info.index,
                    animated: true,
                  });
                });
              }}
            />
          </View>
        </Animated.View>

        <View style={styles.footer}>
          <Pressable
            style={({ pressed }) => [
              styles.continueBtn,
              pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 },
            ]}
            onPress={() => router.replace("/home")}
          >
            <Text style={styles.continueBtnText}>CONTINUE JOURNEY</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#020617" },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(2, 6, 23, 0.88)",
  },
  safe: { flex: 1 },
  header: {
    width: "100%",
    paddingHorizontal: 25,
    paddingTop: 10,
    alignItems: "flex-end",
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.08)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  backText: { color: "#94A3B8", fontSize: 16, fontWeight: "bold" },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 20,
  },
  fireWrapper: {
    width: 140,
    height: 140,
    justifyContent: "center",
    alignItems: "center",
  },
  fireGlow: {
    position: "absolute",
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(249, 115, 22, 0.5)",
    shadowColor: "#F97316",
    shadowRadius: 40,
    shadowOpacity: 1,
    elevation: 20,
  },
  fireEmoji: { fontSize: 90, zIndex: 2 },
  textGroup: { alignItems: "center", marginTop: 10 },
  streakNumber: {
    fontSize: 86,
    fontWeight: "900",
    color: "#FFF",
    lineHeight: 90,
  },
  streakText: {
    fontSize: 18,
    fontWeight: "900",
    color: "#F97316",
    letterSpacing: 4,
  },
  bestBadge: {
    backgroundColor: "rgba(99, 102, 241, 0.2)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 15,
    borderWidth: 1,
    borderColor: "#6366F1",
  },
  bestBadgeText: { color: "#A5B4FC", fontWeight: "900", fontSize: 12 },
  infoCard: {
    backgroundColor: "rgba(15, 23, 42, 0.5)",
    padding: 20,
    borderRadius: 24,
    width: "88%",
    marginTop: 20,
    borderWidth: 1,
    borderColor: "rgba(249, 115, 22, 0.15)",
  },
  infoTitle: {
    color: "#F97316",
    fontSize: 13,
    fontWeight: "900",
    textAlign: "center",
    letterSpacing: 2,
    marginBottom: 5,
  },
  infoDesc: {
    color: "#94A3B8",
    textAlign: "center",
    lineHeight: 18,
    fontWeight: "600",
    fontSize: 12,
  },
  scrollWrapper: { height: 150, marginTop: 20, width: "100%" },
  scrollContainer: { paddingHorizontal: 25, alignItems: "center", gap: 12 },
  dayCol: { alignItems: "center", width: 50 },
  monthTag: {
    fontSize: 10,
    fontWeight: "900",
    color: "#475569",
    marginBottom: 5,
    height: 14,
    textTransform: "uppercase",
  },
  dayCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.03)",
    borderWidth: 1.5,
    borderColor: "rgba(148, 163, 184, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  dayCircleToday: {
    backgroundColor: "#F97316",
    borderColor: "#FB923C",
    elevation: 10,
    shadowColor: "#F97316",
    shadowOpacity: 0.5,
    shadowRadius: 10,
  },
  dayCirclePast: {
    backgroundColor: "rgba(249, 115, 22, 0.25)",
    borderColor: "rgba(249, 115, 22, 0.5)",
  },
  dayFireIcon: { fontSize: 18 },
  dayDateInside: { color: "#94A3B8", fontSize: 14, fontWeight: "bold" },
  dayLabel: {
    color: "#475569",
    fontSize: 12,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  activeDayLabel: { color: "#F97316" },
  footer: {
    width: "100%",
    paddingHorizontal: 30,
    paddingBottom: Platform.OS === "ios" ? 40 : 20,
  },
  continueBtn: {
    backgroundColor: "#6366F1",
    paddingVertical: 18,
    borderRadius: 18,
    alignItems: "center",
    elevation: 8,
    borderBottomWidth: 4,
    borderBottomColor: "#4F46E5",
  },
  continueBtnText: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
});
