import auth from "@react-native-firebase/auth";
import { router, useFocusEffect } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  ImageBackground,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { authService } from "../src/services/authService";
import { useGameStore } from "../src/store/gameStore";

const CONTENT_MAX_WIDTH = 520;

export default function ProfileScreen() {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  // ✅ Store bağlantıları
  const isLoaded = useGameStore((s) => s.isLoaded);
  const load = useGameStore((s) => s.load);
  const progress = useGameStore((s) => s.progress);
  const getDerivedProfile = useGameStore((s) => s.getDerivedProfile);
  const resetProgress = useGameStore((s) => s.resetProgress);
  const syncWithCloud = useGameStore((s) => s.syncWithCloud);

  // ✅ Auth State
  const [user, setUser] = useState(auth().currentUser);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [loading, setLoading] = useState(false);

  // ✅ Modal States
  const [showInfo, setShowInfo] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // ✅ Profil verileri (Store'daki yeni mantığa göre çekiliyor)
  const profile = useMemo(() => getDerivedProfile(), [progress]);

  // Animasyonlar
  const translateY = useRef(new Animated.Value(18)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.985)).current;
  const infoOpacity = useRef(new Animated.Value(0)).current;
  const infoScale = useRef(new Animated.Value(0.9)).current;

  // ✅ Auth Listener
  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged((u) => {
      setUser(u);
    });
    return unsubscribe;
  }, []);

  const handleAuthAction = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please fill in all fields.");
      return;
    }
    setLoading(true);
    try {
      if (isLoginMode) {
        await authService.signIn(email, password);
      } else {
        await authService.signUp(email, password);
      }
      await syncWithCloud();
    } catch (error: any) {
      Alert.alert("Authentication Failed", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider: "google" | "apple") => {
    setLoading(true);
    try {
      if (provider === "google") await authService.signInWithGoogle();
      else await authService.signInWithApple();
      await syncWithCloud();
    } catch (error: any) {
      if (error.code !== "-1") Alert.alert("Hata", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    try {
      await authService.signOut();
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetAction = async () => {
    closePopup();
    await resetProgress();
  };

  // ✅ Dinamik Mastery Kartları
  const masteryDisplay = useMemo(
    () => [
      {
        label: "Vocabulary",
        progress: profile.mastery.vocabulary,
        color: "#6366F1",
        icon: "📚",
        subtext: `${profile.wordsLearned} total words mastered`,
      },
      {
        label: "Learning Journey",
        progress: profile.mastery.journey,
        color: "#10B981",
        icon: "⏳",
        subtext: `Active for ${profile.memberDays} days`,
      },
      {
        label: "Focus Time",
        progress: profile.mastery.focus,
        color: "#F59E0B",
        icon: "⏱️",
        subtext: `${profile.playTimeStr} invested in learning`,
      },
    ],
    [profile],
  );

  const openPopup = (type: "info" | "reset" | "logout") => {
    if (type === "info") setShowInfo(true);
    else if (type === "reset") setShowResetConfirm(true);
    else setShowLogoutConfirm(true);

    infoOpacity.setValue(0);
    infoScale.setValue(0.9);
    Animated.parallel([
      Animated.timing(infoOpacity, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.spring(infoScale, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closePopup = () => {
    Animated.parallel([
      Animated.timing(infoOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(infoScale, {
        toValue: 0.9,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setShowInfo(false);
      setShowResetConfirm(false);
      setShowLogoutConfirm(false);
    });
  };

  const handleClose = useCallback(() => {
    if (showInfo || showResetConfirm || showLogoutConfirm) {
      closePopup();
      return;
    }
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 18,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (router.canGoBack()) router.back();
      else router.replace("/");
    });
  }, [showInfo, showResetConfirm, showLogoutConfirm]);

  useFocusEffect(
    useCallback(() => {
      if (!isLoaded) load();
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: 420,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 420,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 420,
          useNativeDriver: true,
        }),
      ]).start();
      return () => {
        translateY.setValue(18);
        opacity.setValue(0);
      };
    }, [isLoaded]),
  );

  return (
    <View style={styles.container}>
      <ImageBackground
        source={require("../assets/bg_main_screen.jpg")}
        style={[
          StyleSheet.absoluteFillObject,
          { width: windowWidth, height: windowHeight },
        ]}
        imageStyle={{ resizeMode: "cover" }}
        blurRadius={22}
      >
        <View style={styles.bgOverlay} />
      </ImageBackground>

      <SafeAreaView style={styles.safe}>
        <View style={styles.topBar}>
          <Pressable
            onPress={() => openPopup("info")}
            style={styles.iconBtn}
            hitSlop={16}
          >
            <Text style={styles.iconEmoji}>ℹ️</Text>
          </Pressable>
          <Pressable onPress={handleClose} style={styles.iconBtn} hitSlop={16}>
            <Text style={styles.closeIcon}>✕</Text>
          </Pressable>
        </View>

        {(showInfo || showResetConfirm || showLogoutConfirm) && (
          <View style={[StyleSheet.absoluteFill, { zIndex: 1000 }]}>
            <Pressable style={styles.infoBackdrop} onPress={closePopup}>
              <Animated.View
                style={[
                  styles.infoCard,
                  { opacity: infoOpacity, transform: [{ scale: infoScale }] },
                ]}
              >
                <Pressable
                  onPress={(e) => e.stopPropagation()}
                  style={{ width: "100%" }}
                >
                  <Text
                    style={[
                      styles.infoTitle,
                      (showResetConfirm || showLogoutConfirm) && {
                        color: "#EF4444",
                      },
                    ]}
                  >
                    {showResetConfirm
                      ? "⚠️ RESET"
                      : showLogoutConfirm
                        ? "🚪 LOGOUT"
                        : "JOURNEY DETAILS"}
                  </Text>

                  {showLogoutConfirm ? (
                    <Text style={styles.resetWarningText}>
                      Are you sure you want to log out? Your progress is safely
                      synced to the cloud.
                    </Text>
                  ) : showResetConfirm ? (
                    <Text style={styles.resetWarningText}>
                      All your mastery and streaks will be permanently deleted.
                      This cannot be undone!
                    </Text>
                  ) : (
                    <View style={{ marginBottom: 10 }}>
                      <InfoLine
                        label="Status"
                        value={`${profile.lang.code} · ${profile.lang.rank}`}
                      />
                      <InfoLine
                        label="Knowledge Base"
                        value={`${profile.wordsLearned} Words`}
                      />
                      <InfoLine
                        label="Consistency"
                        value={`${profile.streak} Days Streak`}
                      />
                      <InfoLine
                        label="Time Invested"
                        value={profile.playTimeStr}
                      />
                      <InfoLine
                        label="Fellow Explorer"
                        value={`${profile.memberDays} Days`}
                      />
                    </View>
                  )}

                  <View style={styles.popupFooter}>
                    <Pressable onPress={closePopup} style={styles.cancelBtn}>
                      <Text style={styles.cancelBtnText}>BACK</Text>
                    </Pressable>
                    {showLogoutConfirm ? (
                      <Pressable
                        onPress={() => {
                          closePopup();
                          handleSignOut();
                        }}
                        style={styles.dangerConfirmBtn}
                      >
                        <Text style={styles.infoOkText}>LOGOUT</Text>
                      </Pressable>
                    ) : showResetConfirm ? (
                      <Pressable
                        onPress={handleResetAction}
                        style={styles.dangerConfirmBtn}
                      >
                        <Text style={styles.infoOkText}>RESET ALL</Text>
                      </Pressable>
                    ) : (
                      <Pressable onPress={closePopup} style={styles.infoOkBtn}>
                        <Text style={styles.infoOkText}>KEEP GOING</Text>
                      </Pressable>
                    )}
                  </View>
                </Pressable>
              </Animated.View>
            </Pressable>
          </View>
        )}

        <Animated.View
          style={[
            styles.content,
            { opacity, transform: [{ translateY }, { scale }] },
          ]}
        >
          <View style={styles.header}>
            <View style={styles.avatarWrap}>
              <View
                style={[
                  styles.avatarCircle,
                  { borderColor: profile.lang.color },
                ]}
              >
                <Text style={styles.avatarIcon}>🎓</Text>
              </View>
              <View
                style={[
                  styles.levelBadge,
                  { backgroundColor: profile.lang.color },
                ]}
              >
                <Text style={styles.levelBadgeText}>{profile.lang.code}</Text>
              </View>
            </View>
            <Text style={styles.username}>
              {user
                ? user.displayName || user.email?.split("@")[0]
                : "Explorer"}
            </Text>
            <Text style={[styles.userTag, { color: profile.lang.color }]}>
              {profile.lang.rank.toUpperCase()} MENTORING
            </Text>
          </View>

          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.card}>
              {!user ? (
                <View>
                  <Text style={styles.cardTitle}>SYNC YOUR JOURNEY</Text>
                  <View style={styles.socialRow}>
                    <Pressable
                      style={[styles.socialBtn, { backgroundColor: "#FFF" }]}
                      onPress={() => handleSocialLogin("google")}
                    >
                      <Text style={[styles.socialIconText, { color: "#000" }]}>
                        G
                      </Text>
                    </Pressable>
                    {Platform.OS === "ios" && (
                      <Pressable
                        style={[styles.socialBtn, { backgroundColor: "#000" }]}
                        onPress={() => handleSocialLogin("apple")}
                      >
                        <Text
                          style={[styles.socialIconText, { color: "#FFF" }]}
                        >
                          
                        </Text>
                      </Pressable>
                    )}
                  </View>
                  <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>OR</Text>
                    <View style={styles.dividerLine} />
                  </View>
                  <TextInput
                    placeholder="Email"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                  />
                  <TextInput
                    placeholder="Password"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                  />
                  <Pressable
                    onPress={handleAuthAction}
                    disabled={loading}
                    style={[styles.authBtn, loading && { opacity: 0.7 }]}
                  >
                    {loading ? (
                      <ActivityIndicator color="#FFF" />
                    ) : (
                      <Text style={styles.authBtnText}>
                        {isLoginMode ? "SIGN IN" : "START JOURNEY"}
                      </Text>
                    )}
                  </Pressable>
                  <Pressable
                    onPress={() => setIsLoginMode(!isLoginMode)}
                    style={{ marginTop: 14 }}
                  >
                    <Text style={styles.switchText}>
                      {isLoginMode
                        ? "New explorer? Register"
                        : "Member already? Login"}
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.loggedInRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.loggedInLabel}>PROTECTED BY CLOUD</Text>
                    <Text style={styles.loggedInEmail} numberOfLines={1}>
                      {user.email}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => openPopup("logout")}
                    style={styles.signOutBtn}
                  >
                    <Text style={styles.signOutBtnText}>LOGOUT</Text>
                  </Pressable>
                </View>
              )}
            </View>

            {/* ✅ Yeni Stat Pills */}
            <View style={styles.statsRow}>
              <StatPill label="WORDS" value={profile.wordsLearned} />
              <StatPill label="TIME" value={profile.playTimeStr} />
              <StatPill label="DAYS" value={profile.memberDays} suffix="d" />
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>MY MASTERY LEVELS</Text>
              <View style={styles.masteryGrid}>
                {masteryDisplay.map((m) => (
                  <View key={m.label} style={styles.masteryItem}>
                    <View style={styles.masteryTop}>
                      <Text style={styles.masteryIcon}>{m.icon}</Text>
                      <View style={{ flex: 1 }}>
                        <View
                          style={{
                            flexDirection: "row",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <Text style={styles.masteryLabel}>{m.label}</Text>
                          <Text style={styles.masteryPercent}>
                            {Math.round(m.progress)}%
                          </Text>
                        </View>
                        <Text style={styles.masterySubtext}>{m.subtext}</Text>
                      </View>
                    </View>
                    <View style={styles.progressBg}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${m.progress}%`, backgroundColor: m.color },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
            </View>

            <View style={[styles.card, styles.dangerCard]}>
              <Text style={styles.dangerTitle}>DANGER ZONE</Text>
              <Text style={styles.dangerDesc}>
                Resetting will delete all vocabulary progress, streaks, and
                member history.
              </Text>
              <Pressable
                style={({ pressed }) => [
                  styles.resetBtn,
                  pressed && styles.resetBtnPressed,
                ]}
                onPress={() => openPopup("reset")}
              >
                <Text style={styles.resetBtnText}>DELETE ALL DATA</Text>
              </Pressable>
            </View>
            <View style={{ height: 40 }} />
          </ScrollView>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

// Yardımcı Alt Bileşenler
function InfoLine({ label, value }: { label: string; value: any }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function StatPill({ label, value, suffix }: any) {
  return (
    <View style={styles.statPill}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
        {suffix && <Text style={styles.statSuffix}> {suffix}</Text>}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#020617" },
  bgOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(2, 6, 23, 0.85)",
  },
  safe: {
    flex: 1,
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: "center",
    width: "100%",
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 10,
    paddingHorizontal: 24,
    zIndex: 10,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(30, 41, 59, 0.7)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.2)",
  },
  iconEmoji: { fontSize: 18 },
  closeIcon: { color: "#94A3B8", fontSize: 22, fontWeight: "900" },
  infoBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(2, 6, 23, 0.9)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  infoCard: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: "#1e293b",
    borderRadius: 32,
    padding: 28,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.2)",
  },
  infoTitle: {
    color: "#FFF",
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: 1.5,
    textAlign: "center",
    marginBottom: 24,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  infoLabel: { color: "#94A3B8", fontSize: 14, fontWeight: "800" },
  infoValue: { color: "#FFF", fontSize: 15, fontWeight: "900" },
  popupFooter: { flexDirection: "row", gap: 14, marginTop: 20 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
  },
  cancelBtnText: { color: "#94A3B8", fontWeight: "900", fontSize: 14 },
  infoOkBtn: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 18,
    backgroundColor: "#6366F1",
    alignItems: "center",
  },
  dangerConfirmBtn: {
    flex: 1.5,
    paddingVertical: 15,
    borderRadius: 18,
    backgroundColor: "#EF4444",
    alignItems: "center",
  },
  infoOkText: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 1,
  },
  resetWarningText: {
    color: "#CBD5E1",
    textAlign: "center",
    lineHeight: 24,
    fontSize: 15,
    marginBottom: 24,
  },
  content: { flex: 1 },
  header: { alignItems: "center", marginTop: 10 },
  avatarWrap: { position: "relative" },
  avatarCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  avatarIcon: { fontSize: 48 },
  levelBadge: {
    position: "absolute",
    bottom: -4,
    right: -4,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: "#0f172a",
  },
  levelBadgeText: { color: "#FFF", fontWeight: "900", fontSize: 13 },
  username: { color: "#FFF", fontSize: 26, fontWeight: "900", marginTop: 16 },
  userTag: {
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1.8,
    marginTop: 8,
  },
  scroll: { paddingTop: 24, paddingBottom: 40, gap: 18, paddingHorizontal: 24 },
  statsRow: { flexDirection: "row", gap: 12 },
  statPill: {
    flex: 1,
    backgroundColor: "rgba(30, 41, 59, 0.5)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.15)",
    borderRadius: 24,
    paddingVertical: 18,
    paddingHorizontal: 10,
    alignItems: "center",
  },
  statLabel: {
    color: "#94A3B8",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  statValue: { color: "#FFF", fontSize: 18, fontWeight: "900" },
  statSuffix: { color: "#E2E8F0", fontSize: 12, fontWeight: "800" },
  card: {
    backgroundColor: "rgba(30, 41, 59, 0.5)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.15)",
    borderRadius: 28,
    padding: 24,
  },
  cardTitle: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 2,
    textAlign: "center",
    marginBottom: 20,
  },
  socialRow: {
    flexDirection: "row",
    gap: 14,
    justifyContent: "center",
    marginBottom: 20,
  },
  socialBtn: {
    flex: 1,
    height: 52,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  socialIconText: { fontSize: 20, fontWeight: "900" },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    opacity: 0.4,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: "#94A3B8" },
  dividerText: {
    color: "#94A3B8",
    paddingHorizontal: 12,
    fontSize: 11,
    fontWeight: "900",
  },
  input: {
    backgroundColor: "rgba(2, 6, 23, 0.5)",
    borderRadius: 16,
    padding: 16,
    color: "#FFF",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.15)",
  },
  authBtn: {
    backgroundColor: "#6366F1",
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 8,
  },
  authBtnText: {
    color: "#FFF",
    fontWeight: "900",
    letterSpacing: 1,
    fontSize: 14,
  },
  switchText: {
    color: "#94A3B8",
    textAlign: "center",
    fontSize: 13,
    fontWeight: "700",
    textDecorationLine: "underline",
  },
  loggedInRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  loggedInLabel: {
    color: "#94A3B8",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  loggedInEmail: {
    color: "#10B981",
    fontSize: 15,
    fontWeight: "800",
    marginTop: 6,
  },
  signOutBtn: {
    backgroundColor: "rgba(239, 68, 68, 0.12)",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.25)",
  },
  signOutBtnText: { color: "#EF4444", fontSize: 12, fontWeight: "900" },
  masteryGrid: { gap: 16 },
  masteryItem: {
    backgroundColor: "rgba(2, 6, 23, 0.25)",
    borderRadius: 22,
    padding: 16,
  },
  masteryTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  masteryIcon: { fontSize: 24 },
  masteryLabel: { color: "#E2E8F0", fontSize: 15, fontWeight: "900" },
  masteryPercent: { color: "#FFF", fontSize: 14, fontWeight: "900" },
  masterySubtext: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },
  progressBg: {
    marginTop: 14,
    height: 12,
    borderRadius: 12,
    backgroundColor: "rgba(148, 163, 184, 0.12)",
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 12 },
  dangerCard: {
    borderColor: "rgba(239, 68, 68, 0.3)",
    backgroundColor: "rgba(239, 68, 68, 0.06)",
  },
  dangerTitle: {
    color: "#EF4444",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 2,
    textAlign: "center",
    marginBottom: 10,
  },
  dangerDesc: {
    color: "#94A3B8",
    fontSize: 12,
    textAlign: "center",
    marginBottom: 22,
    fontWeight: "600",
  },
  resetBtn: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    borderWidth: 1,
    borderColor: "#EF4444",
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: "center",
  },
  resetBtnPressed: {
    backgroundColor: "rgba(239, 68, 68, 0.25)",
    transform: [{ scale: 0.98 }],
  },
  resetBtnText: {
    color: "#EF4444",
    fontWeight: "900",
    fontSize: 13,
    letterSpacing: 1.2,
  },
});
