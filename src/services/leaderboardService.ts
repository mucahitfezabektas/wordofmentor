import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';

export const leaderboardService = {
    /**
     * Kullanıcının skorunu günceller.
     * Giriş yapılmamışsa işlem yapmaz.
     */
    updateScore: async (level: number, displayName?: string) => {
        const user = auth().currentUser;

        // GÜVENLİK: Kullanıcı yoksa Firestore'a erişmeye çalışma
        if (!user) {
            console.log("Leaderboard Update: No user logged in.");
            return;
        }

        try {
            const userRef = firestore().collection('leaderboard').doc(user.uid);

            // Mevcut dökümanı kontrol et
            const docSnap = await userRef.get();

            // ✅ DÜZELTME: exists bir fonksiyondur, parantez eklenmelidir.
            if (docSnap.exists()) {
                const currentData = docSnap.data();
                // Eğer mevcut level kaydedilenden küçükse veya eşitse gereksiz yazma yapma
                if (currentData && currentData.level >= level) {
                    return;
                }
            }

            await userRef.set({
                uid: user.uid,
                displayName: displayName || user.displayName || user.email?.split('@')[0] || 'Anonymous',
                level: level,
                photoURL: user.photoURL || null,
                updatedAt: firestore.FieldValue.serverTimestamp(),
            }, { merge: true });

            console.log(`Leaderboard updated: Lvl ${level}`);
        } catch (error) {
            console.error("Leaderboard Update Error:", error);
        }
    },

    /**
     * En yüksek seviyeli ilk 20 kişiyi getirir.
     * Giriş yapılmamışsa boş dizi döner.
     */
    getGlobalRankings: async () => {
        if (!auth().currentUser) {
            console.log("Leaderboard Fetch: No user logged in, skipping.");
            return [];
        }

        try {
            const snapshot = await firestore()
                .collection('leaderboard')
                .orderBy('level', 'desc')
                .orderBy('updatedAt', 'asc')
                .limit(20)
                .get();

            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error: any) {
            console.error("Fetch Rankings Error:", error.message);
            return [];
        }
    }
};