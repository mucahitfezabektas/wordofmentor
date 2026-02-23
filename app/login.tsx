import { router } from "expo-router";
import React, { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    ImageBackground,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    TouchableWithoutFeedback,
    View,
} from "react-native";
import { authService } from "../src/services/authService";
import { useGameStore } from "../src/store/gameStore";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const syncWithCloud = useGameStore((s) => s.syncWithCloud);

  const handleAuth = async () => {
    if (!email || !password)
      return Alert.alert("Hata", "Lütfen tüm alanları doldurun.");

    setLoading(true);
    try {
      if (isLogin) await authService.signIn(email, password);
      else await authService.signUp(email, password);

      await syncWithCloud();
      router.replace("/");
    } catch (e: any) {
      // Firebase hata mesajlarını Türkçeleştirme örneği
      let errorMsg = "Bir hata oluştu.";
      if (e.code === "auth/user-not-found") errorMsg = "Kullanıcı bulunamadı.";
      else if (e.code === "auth/wrong-password") errorMsg = "Hatalı şifre.";

      Alert.alert("Başarısız", e.message || errorMsg);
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
      router.replace("/");
    } catch (e: any) {
      if (e.code !== "-1") Alert.alert("Bağlantı Hatası", "Giriş yapılamadı.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ImageBackground
          source={require("../assets/bg_main_screen.jpg")}
          style={styles.container}
          blurRadius={15}
        >
          <View style={styles.overlay} />
          <SafeAreaView style={styles.safe}>
            <View style={styles.content}>
              <Text style={styles.title}>
                {isLogin ? "Welcome Back" : "Create Account"}
              </Text>
              <Text style={styles.subtitle}>
                Unlock your potential with WordMentor
              </Text>

              <View style={styles.socialRow}>
                <Pressable
                  style={[styles.socialBtn, { backgroundColor: "#FFF" }]}
                  onPress={() => handleSocialLogin("google")}
                >
                  <Text style={styles.socialIcon}>G</Text>
                </Pressable>
                {Platform.OS === "ios" && (
                  <Pressable
                    style={[styles.socialBtn, { backgroundColor: "#000" }]}
                    onPress={() => handleSocialLogin("apple")}
                  >
                    <Text style={[styles.socialIcon, { color: "#FFF" }]}>
                      
                    </Text>
                  </Pressable>
                )}
              </View>

              <View style={styles.divider}>
                <View style={styles.line} />
                <Text style={styles.dividerText}>OR</Text>
                <View style={styles.line} />
              </View>

              <TextInput
                placeholder="Email"
                placeholderTextColor="#94A3B8"
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
              <TextInput
                placeholder="Password"
                placeholderTextColor="#94A3B8"
                style={styles.input}
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />

              <Pressable
                style={styles.mainBtn}
                onPress={handleAuth}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.btnText}>
                    {isLogin ? "LOGIN" : "SIGN UP"}
                  </Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => setIsLogin(!isLogin)}
                style={styles.switchBtn}
              >
                <Text style={styles.switchText}>
                  {isLogin
                    ? "Don't have an account? Sign Up"
                    : "Already have an account? Login"}
                </Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </ImageBackground>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center" },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(2, 6, 23, 0.8)",
  },
  safe: { flex: 1, justifyContent: "center", paddingHorizontal: 30 },
  content: {
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    padding: 30,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  title: {
    color: "#FFF",
    fontSize: 28,
    fontWeight: "900",
    textAlign: "center",
  },
  subtitle: {
    color: "#94A3B8",
    textAlign: "center",
    marginBottom: 30,
    fontSize: 14,
  },
  socialRow: { flexDirection: "row", gap: 15, marginBottom: 25 },
  socialBtn: {
    flex: 1,
    height: 55,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  socialIcon: { fontSize: 22, fontWeight: "bold" },
  divider: { flexDirection: "row", alignItems: "center", marginBottom: 25 },
  line: { flex: 1, height: 1, backgroundColor: "rgba(148, 163, 184, 0.3)" },
  dividerText: { color: "#94A3B8", paddingHorizontal: 10, fontSize: 12 },
  input: {
    backgroundColor: "rgba(2, 6, 23, 0.5)",
    borderRadius: 16,
    padding: 16,
    color: "#FFF",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.2)",
  },
  mainBtn: {
    backgroundColor: "#6366F1",
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 10,
  },
  btnText: { color: "#FFF", fontWeight: "900", letterSpacing: 1 },
  switchBtn: { marginTop: 20 },
  switchText: {
    color: "#94A3B8",
    textAlign: "center",
    fontSize: 13,
    textDecorationLine: "underline",
  },
});
