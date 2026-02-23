// app/leaderboard.tsx
import auth, { FirebaseAuthTypes } from "@react-native-firebase/auth";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ImageBackground,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { leaderboardService } from "../src/services/leaderboardService";
import { useGameStore } from "../src/store/gameStore";

export default function LeaderboardScreen() {
  const [rankings, setRankings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const authInstance = auth();
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(
    authInstance.currentUser,
  );

  // Store'dan ana hikaye ilerlemesini alalım (Kendi sıramızı görmek için)
  const progress = useGameStore((s) => s.progress);
  const mainLevel = progress.categoryMaxLevels?.["MAIN"] || 1;

  useEffect(() => {
    const unsubscribe = authInstance.onAuthStateChanged((u) => {
      setUser(u);
      if (u) {
        fetchRankings();
      } else {
        setLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const fetchRankings = async () => {
    setLoading(true);
    try {
      const data = await leaderboardService.getGlobalRankings();
      setRankings(data);
    } catch (error) {
      console.error("Leaderboard fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  const { myRankIndex } = useMemo(() => {
    const index = rankings.findIndex((r) => r.uid === user?.uid);
    return {
      myRankIndex: index,
    };
  }, [rankings, user]);

  const renderItem = ({ item, index }: { item: any; index: number }) => {
    const isMe = item.uid === user?.uid;
    const rank = index + 1;
    const isTop3 = rank <= 3;

    return (
      <View
        style={[
          styles.rankItem,
          isMe && styles.myRankItem,
          rank === 1 && styles.rank1,
          rank === 2 && styles.rank2,
          rank === 3 && styles.rank3,
        ]}
      >
        <View style={styles.rankLeft}>
          <Text style={[styles.rankNumber, isTop3 && styles.top3Emoji]}>
            {rank === 1
              ? "🥇"
              : rank === 2
                ? "🥈"
                : rank === 3
                  ? "🥉"
                  : `#${rank}`}
          </Text>
          <View style={{ flexShrink: 1 }}>
            <Text
              style={[styles.userName, isMe && styles.myUserName]}
              numberOfLines={1}
            >
              {item.displayName || "Anonymous Explorer"}
            </Text>
            {isMe && <Text style={styles.youBadge}>YOU</Text>}
          </View>
        </View>

        <View style={styles.scoreContainer}>
          <Text style={styles.levelLabel}>MASTERY</Text>
          <Text style={styles.levelValue}>{item.level}</Text>
        </View>
      </View>
    );
  };

  // ✅ Giriş Yapmamış Kullanıcı Ekranı
  if (!user && !loading) {
    return (
      <View style={styles.container}>
        <ImageBackground
          source={require("../assets/bg_main_screen.jpg")}
          style={StyleSheet.absoluteFillObject}
          blurRadius={20}
        >
          <View style={styles.overlay} />
        </ImageBackground>

        <SafeAreaView style={styles.authContainer}>
          <View style={styles.authContent}>
            <View style={styles.lockCircle}>
              <Text style={styles.lockEmoji}>🔒</Text>
            </View>

            <Text style={styles.authTitle}>RANKINGS LOCKED</Text>
            <Text style={styles.authDesc}>
              Compete with learners worldwide! Sign in to see your global
              standing and track your progress on the Path of Mastery.
            </Text>

            <Pressable
              style={({ pressed }) => [
                styles.signInBtn,
                pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
              ]}
              onPress={() => router.push("/profile")}
            >
              <Text style={styles.signInBtnText}>SIGN IN TO UNLOCK</Text>
            </Pressable>

            <Pressable
              onPress={() => router.back()}
              style={styles.backLinkContainer}
            >
              <Text style={styles.backLink}>Go Back</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ImageBackground
        source={require("../assets/bg_main_screen.jpg")}
        style={StyleSheet.absoluteFillObject}
        blurRadius={20}
      >
        <View style={styles.overlay} />
      </ImageBackground>

      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backBtn}
            hitSlop={15}
          >
            <Text style={styles.backText}>✕</Text>
          </Pressable>
          <Text style={styles.title}>GLOBAL RANKINGS</Text>
          <View style={{ width: 40 }} />
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#6366F1" />
            <Text style={styles.loadingText}>Fetching Legends...</Text>
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            <FlatList
              data={rankings}
              keyExtractor={(item) => item.uid}
              renderItem={renderItem}
              contentContainerStyle={styles.list}
              showsVerticalScrollIndicator={false}
              refreshing={loading}
              onRefresh={fetchRankings}
              ListEmptyComponent={
                <Text style={styles.emptyText}>
                  No rankings found yet. Be the first to reach the top!
                </Text>
              }
            />

            {/* Sabit Kullanıcı Çubuğu: Eğer kullanıcı listede aşağılardaysa görünür */}
            {myRankIndex > 5 && (
              <View style={styles.myStickyBar}>
                <View style={styles.stickyLeft}>
                  <Text style={styles.stickyRank}>#{myRankIndex + 1}</Text>
                  <Text style={styles.stickyName} numberOfLines={1}>
                    {user?.displayName || "You"}
                  </Text>
                </View>
                <Text style={styles.stickyLevel}>Lvl {mainLevel}</Text>
              </View>
            )}
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#020617" },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(2, 6, 23, 0.85)",
  },
  safe: { flex: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  authContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  authContent: { width: "100%", paddingHorizontal: 40, alignItems: "center" },
  lockCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "rgba(99, 102, 241, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 30,
    borderWidth: 1,
    borderColor: "rgba(99, 102, 241, 0.2)",
  },
  lockEmoji: { fontSize: 48 },
  authTitle: {
    color: "#FFF",
    fontSize: 26,
    fontWeight: "900",
    letterSpacing: 2,
    textAlign: "center",
  },
  authDesc: {
    color: "#94A3B8",
    textAlign: "center",
    marginTop: 16,
    lineHeight: 24,
    fontSize: 15,
    fontWeight: "500",
  },
  signInBtn: {
    backgroundColor: "#6366F1",
    width: "100%",
    paddingVertical: 18,
    borderRadius: 22,
    marginTop: 40,
    elevation: 8,
    alignItems: "center",
    shadowColor: "#6366F1",
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  signInBtnText: {
    color: "#FFF",
    fontWeight: "900",
    fontSize: 16,
    letterSpacing: 1.5,
  },
  backLinkContainer: { marginTop: 25, padding: 10 },
  backLink: {
    color: "#64748B",
    fontWeight: "700",
    textDecorationLine: "underline",
    fontSize: 15,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  backText: { color: "#94A3B8", fontSize: 24, fontWeight: "bold" },
  title: { color: "#FFF", fontSize: 18, fontWeight: "900", letterSpacing: 2 },
  loadingText: { color: "#6366F1", marginTop: 10, fontWeight: "700" },
  list: { padding: 20, paddingBottom: 120 },
  rankItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(30, 41, 59, 0.4)",
    padding: 16,
    borderRadius: 24,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.1)",
  },
  myRankItem: {
    backgroundColor: "rgba(99, 102, 241, 0.15)",
    borderColor: "rgba(99, 102, 241, 0.5)",
    borderWidth: 2,
  },
  rank1: {
    borderColor: "#FACC15",
    backgroundColor: "rgba(250, 204, 21, 0.15)",
  },
  rank2: {
    borderColor: "#CBD5E1",
    backgroundColor: "rgba(203, 213, 225, 0.08)",
  },
  rank3: {
    borderColor: "#FB923C",
    backgroundColor: "rgba(251, 146, 60, 0.08)",
  },
  rankLeft: { flexDirection: "row", alignItems: "center", gap: 15, flex: 1 },
  rankNumber: {
    fontSize: 16,
    fontWeight: "900",
    color: "#64748B",
    width: 40,
    textAlign: "center",
  },
  top3Emoji: { fontSize: 24 },
  userName: { color: "#E2E8F0", fontSize: 16, fontWeight: "700" },
  myUserName: { color: "#FFF" },
  youBadge: { color: "#6366F1", fontSize: 10, fontWeight: "900", marginTop: 2 },
  scoreContainer: { alignItems: "center", minWidth: 70 },
  levelLabel: {
    color: "#64748B",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1,
  },
  levelValue: { color: "#6366F1", fontSize: 18, fontWeight: "900" },
  emptyText: {
    color: "#94A3B8",
    textAlign: "center",
    marginTop: 50,
    fontSize: 16,
  },
  myStickyBar: {
    position: "absolute",
    bottom: 30,
    left: 20,
    right: 20,
    backgroundColor: "#6366F1",
    flexDirection: "row",
    padding: 18,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "space-between",
    elevation: 10,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 15,
  },
  stickyLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  stickyRank: { color: "#FFF", fontWeight: "900", fontSize: 18 },
  stickyName: {
    color: "#FFF",
    fontWeight: "700",
    fontSize: 16,
    marginLeft: 15,
    flex: 1,
  },
  stickyLevel: {
    color: "#FFF",
    fontWeight: "900",
    fontSize: 16,
    backgroundColor: "rgba(0,0,0,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
});
