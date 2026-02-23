import { appleAuth } from '@invertase/react-native-apple-authentication';
import auth from '@react-native-firebase/auth';
// import { GoogleSignin } from '@react-native-google-signin/google-signin'; // İleride aktif edecekseniz
import { Platform } from 'react-native';

export const authService = {
  // E-posta ile Kayıt
  signUp: async (email: string, pass: string) => {
    return auth().createUserWithEmailAndPassword(email, pass);
  },

  // E-posta ile Giriş
  signIn: async (email: string, pass: string) => {
    return auth().signInWithEmailAndPassword(email, pass);
  },

  // Google ile Giriş
  signInWithGoogle: async () => {
    try {
      // await GoogleSignin.hasPlayServices();
      // const response = await GoogleSignin.signIn();
      // const idToken = response.data?.idToken;
      // if (!idToken) throw new Error("Google ID Token alınamadı.");
      // const googleCredential = auth.GoogleAuthProvider.credential(idToken);
      // return auth().signInWithCredential(googleCredential);
      console.warn("Google Sign-In henüz yapılandırılmadı.");
    } catch (error) {
      console.error("Google Sign-In Error:", error);
      throw error;
    }
  },

  // Apple ile Giriş (iOS)
  signInWithApple: async () => {
    if (Platform.OS !== 'ios') {
      throw new Error("Apple Sign-In sadece iOS cihazlarda kullanılabilir.");
    }
    if (!appleAuth.isSupported) {
      alert("Apple Sign-In bu cihazda desteklenmiyor.");
      return;
    }
    try {
      const appleAuthRequestResponse = await appleAuth.performRequest({
        requestedOperation: appleAuth.Operation.LOGIN,
        requestedScopes: [appleAuth.Scope.EMAIL, appleAuth.Scope.FULL_NAME],
      });

      const { identityToken, nonce } = appleAuthRequestResponse;
      if (!identityToken) throw new Error("Apple Identity Token bulunamadı.");

      const appleCredential = auth.AppleAuthProvider.credential(identityToken, nonce);
      return auth().signInWithCredential(appleCredential);
    } catch (error) {
      console.error("Apple Sign-In Error:", error);
      throw error;
    }
  },

  // ✅ Çıkış Yapma (Düzeltildi)
  signOut: async () => {
    try {
      // Firebase oturumunu kapat
      await auth().signOut();

      // Eğer Google SDK kullanılıyorsa onun da çıkış yapması gerekir:
      // await GoogleSignin.signOut(); 

      console.log("Firebase oturumu kapatıldı.");
    } catch (error) {
      console.error("Sign-Out Error:", error);
      throw error;
    }
  }
};