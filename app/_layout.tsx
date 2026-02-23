// app/_layout.tsx
import auth from "@react-native-firebase/auth";
import { Stack } from "expo-router";
import { useEffect } from "react";
import { Platform, StatusBar } from "react-native";
import { useGameStore } from "../src/store/gameStore";

export default function RootLayout() {
  const syncWithCloud = useGameStore((state) => state.syncWithCloud);
  const load = useGameStore((state) => state.load);

  useEffect(() => {
    // Uygulama başladığında yerel verileri yükle
    load();

    // Firebase Auth dinleyicisi: Kullanıcı login olduğunda bulut verileriyle senkronize et
    const unsubscribe = auth().onAuthStateChanged(async (user) => {
      if (user) {
        try {
          await syncWithCloud();
        } catch (error) {
          console.error("Layout Cloud Sync Error:", error);
        }
      }
    });

    return unsubscribe;
  }, []);

  return (
    <>
      {/* Koyu tema için status bar yapılandırması */}
      <StatusBar barStyle="light-content" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: Platform.OS === "android" ? "fade_from_bottom" : "default",
          contentStyle: { backgroundColor: "#020617" }, // Uygulama genel arka plan rengi
        }}
      >
        {/* Ana Ekranlar */}
        <Stack.Screen name="index" />
        <Stack.Screen name="home" options={{ animation: "fade" }} />

        {/* Auth Ekranları */}
        <Stack.Screen
          name="login"
          options={{ presentation: "modal", animation: "slide_from_bottom" }}
        />

        {/* Oyun Akışı */}
        <Stack.Screen
          name="level/[levelId]"
          options={{ animation: "slide_from_right" }}
        />

        {/* Başarı ve Geçiş Ekranları */}
        <Stack.Screen
          name="level-complete"
          options={{ presentation: "transparentModal", animation: "fade" }}
        />
        <Stack.Screen name="location-cleared" options={{ animation: "fade" }} />

        {/* Kullanıcı ve Mağaza Ekranları */}
        <Stack.Screen name="profile" options={{ presentation: "modal" }} />
        <Stack.Screen name="discovery" options={{ presentation: "modal" }} />
        <Stack.Screen name="store" options={{ presentation: "modal" }} />
        <Stack.Screen name="convert" options={{ presentation: "modal" }} />

        {/* Liderlik Tablosu vb. eklenirse buraya gelebilir */}
        <Stack.Screen name="leaderboard" options={{ presentation: "modal" }} />
      </Stack>
    </>
  );
}
