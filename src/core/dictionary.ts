// src/core/dictionary.ts

export interface WordDefinition {
    tr: string;
    en_desc?: string;
    category?: string; // Kelime grubu (Opsiyonel: UI'da ikon göstermek için kullanılabilir)
}

export const DICTIONARY: Record<string, WordDefinition> = {
    // --- INTRODUCTION & A1 (Basit & 3-4 Harfli) ---
    "CAT": { tr: "Kedi", en_desc: "A small domesticated mammal with fur.", category: "Animal" },
    "ACT": { tr: "Eylem / Rol Yapmak", en_desc: "To take action or perform a role." },
    "DOG": { tr: "Köpek", en_desc: "A common animal kept as a pet.", category: "Animal" },
    "SUN": { tr: "Güneş", en_desc: "The star that provides light to Earth.", category: "Nature" },
    "PEN": { tr: "Kalem", en_desc: "An instrument for writing with ink.", category: "Object" },
    "ATE": { tr: "Yedi", en_desc: "Past tense of 'eat'." },
    "EAT": { tr: "Yemek Yemek", en_desc: "To put food into the mouth." },
    "ICE": { tr: "Buz", en_desc: "Frozen water.", category: "Nature" },
    "TEA": { tr: "Çay", en_desc: "A hot drink made from dried leaves.", category: "Food" },
    "SKY": { tr: "Gökyüzü", en_desc: "The atmosphere seen from the earth.", category: "Nature" },
    "BOX": { tr: "Kutu", en_desc: "A container with flat sides.", category: "Object" },
    "CUP": { tr: "Fincan", en_desc: "A small container for drinking.", category: "Food" },
    "FLY": { tr: "Uçmak / Sinek", en_desc: "To move through the air." },
    "RED": { tr: "Kırmızı", en_desc: "The color of blood.", category: "Color" },
    "BED": { tr: "Yatak", en_desc: "A piece of furniture for sleep.", category: "Object" },

    // --- A2 & B1 (Günlük Yaşam & 4-6 Harfli) ---
    "STAR": { tr: "Yıldız", en_desc: "A bright point in the night sky." },
    "FIRE": { tr: "Ateş", en_desc: "Flame and heat from burning." },
    "BLUE": { tr: "Mavi", en_desc: "The color of the ocean.", category: "Color" },
    "TREE": { tr: "Ağaç", en_desc: "A tall plant with a wooden trunk.", category: "Nature" },
    "WIND": { tr: "Rüzgar", en_desc: "Moving air outside." },
    "MILK": { tr: "Süt", en_desc: "White liquid from cows.", category: "Food" },
    "BOOK": { tr: "Kitap", en_desc: "Written work with pages.", category: "Object" },
    "COLD": { tr: "Soğuk", en_desc: "A low temperature." },
    "LIVE": { tr: "Yaşamak", en_desc: "To be alive." },
    "READ": { tr: "Okumak", en_desc: "To look at and understand text." },
    "FAST": { tr: "Hızlı", en_desc: "Moving at great speed." },
    "PLAN": { tr: "Plan", en_desc: "A detailed proposal for doing something." },
    "BREAD": { tr: "Ekmek", en_desc: "Food made from flour and water.", category: "Food" },
    "SMILE": { tr: "Gülümsemek", en_desc: "A happy facial expression." },
    "GLASS": { tr: "Cam / Bardak", en_desc: "A hard, clear material." },
    "HOUSE": { tr: "Ev", en_desc: "A building where people live.", category: "Place" },
    "SCHOOL": { tr: "Okul", en_desc: "A place for learning.", category: "Place" },
    "MARKET": { tr: "Pazar / Market", en_desc: "A place for buying goods.", category: "Place" },
    "FRIEND": { tr: "Arkadaş", en_desc: "A person you know and like." },
    "COFFEE": { tr: "Kahve", en_desc: "A dark hot drink.", category: "Food" },
    "GARDEN": { tr: "Bahçe", en_desc: "An area with grass and flowers.", category: "Place" },
    "FLOWER": { tr: "Çiçek", en_desc: "The colored part of a plant.", category: "Nature" },
    "STREAM": { tr: "Akarsu", en_desc: "A small narrow river." },

    // --- B2 & C1 (Akademik & Karmaşık) ---
    "FUTURE": { tr: "Gelecek", en_desc: "The time yet to come." },
    "JOURNEY": { tr: "Yolculuk", en_desc: "The act of traveling." },
    "SUCCESS": { tr: "Başarı", en_desc: "Achieving a desired goal." },
    "HISTORY": { tr: "Tarih", en_desc: "The study of past events." },
    "ECONOMY": { tr: "Ekonomi", en_desc: "System of trade and industry." },
    "STRATEGY": { tr: "Strateji", en_desc: "A plan of action." },
    "CULTURE": { tr: "Kültür", en_desc: "The customs of a society." },
    "DEVELOP": { tr: "Geliştirmek", en_desc: "To grow or improve." },
    "PROBLEM": { tr: "Problem", en_desc: "A matter to be solved." },
    "COMPUTER": { tr: "Bilgisayar", en_desc: "Electronic machine for data." },
    "LANGUAGE": { tr: "Dil", en_desc: "System of communication." },
    "ACHIEVE": { tr: "Başarmak", en_desc: "To reach a goal." },
    "BELIEVE": { tr: "İnanmak", en_desc: "Accept that something is true." },
    "DISCOVER": { tr: "Keşfetmek", en_desc: "Find something new." },
    "EXPLAIN": { tr: "Açıklamak", en_desc: "Make something clear." },

    // --- C2 & ADVANCED (En Üst Seviye) ---
    "PERSPECTIVE": { tr: "Bakış Açısı", en_desc: "A particular attitude toward something." },
    "COLLABORATE": { tr: "İş Birliği Yapmak", en_desc: "To work together on a task." },
    "CONSISTENCY": { tr: "Tutarlılık", en_desc: "Steadfast adherence to principles." },
    "SUSTAINABLE": { tr: "Sürdürülebilir", en_desc: "Able to be maintained over time." },
    "INTELLIGENCE": { tr: "Zeka", en_desc: "The ability to acquire knowledge." },
    "ARCHITECTURE": { tr: "Mimari", en_desc: "The art of designing buildings." },
    "TRANSFORMATION": { tr: "Dönüşüm", en_desc: "A complete change in form." },
    "PHILOSOPHY": { tr: "Felsefe", en_desc: "The study of fundamental nature." },
    "SIGNIFICANT": { tr: "Anlamlı / Önemli", en_desc: "Great or worthy of attention." },
    "RESILIENCE": { tr: "Dayanıklılık", en_desc: "Capacity to recover from difficulty." },
    "MULTICULTURAL": { tr: "Çok Kültürlü", en_desc: "Relating to several ethnic groups." },
    "RECOGNITION": { tr: "Tanınma / Takdir", en_desc: "Identification or appreciation." },

    // --- GENERAL CATEGORY ---
    "PLANET": { tr: "Gezegen", en_desc: "A celestial body moving in an elliptical orbit round a star.", category: "General" },
    "PLATE": { tr: "Tabak", en_desc: "A flat dish from which food is eaten.", category: "General" },
    "PLANE": { tr: "Uçak", en_desc: "A powered flying vehicle with fixed wings.", category: "General" },
    "PLANT": { tr: "Bitki", en_desc: "A living organism such as trees, shrubs, herbs, grasses.", category: "General" },
    "NEAT": { tr: "Düzenli", en_desc: "Tidy, in good order.", category: "General" },
    "OCEANS": { tr: "Okyanuslar", en_desc: "The whole body of salt water that covers most of Earth.", category: "General" },
    "CANES": { tr: "Bastonlar", en_desc: "Stems of a plant, or sticks used to help walking.", category: "General" },
    "SCENE": { tr: "Sahne / Manzara", en_desc: "The place where some action or event occurs.", category: "General" },
    "CANOE": { tr: "Kano", en_desc: "A light, narrow boat with pointed ends.", category: "General" },
    "CASE": { tr: "Vaka / Kasa", en_desc: "An instance of a particular situation; an example.", category: "General" },
    "TRUE": { tr: "Doğru", en_desc: "In accordance with fact or reality.", category: "General" },
    "FREE": { tr: "Özgür / Ücretsiz", en_desc: "Able to act or be done as one wishes; not costing money.", category: "General" },
    "RANGE": { tr: "Menzil / Seri", en_desc: "The area of variation between upper and lower limits.", category: "General" },
    "DANGER": { tr: "Tehlike", en_desc: "The possibility of suffering harm or injury.", category: "General" },
    "SILVER": { tr: "Gümüş", en_desc: "A precious shiny grayish-white metal.", category: "General" },
    "WINDOW": { tr: "Pencere", en_desc: "An opening in a wall to let in light or air.", category: "General" },
    "STRONG": { tr: "Güçlü", en_desc: "Having the power to move heavy weights.", category: "General" },
    "CAMERA": { tr: "Kamera", en_desc: "A device for recording visual images.", category: "General" },
    "BRIDGE": { tr: "Köprü", en_desc: "A structure carrying a road or path across an obstacle.", category: "General" },
    "PEOPLE": { tr: "İnsanlar", en_desc: "Human beings in general or considered as a collective group.", category: "General" },
    "TRAVEL": { tr: "Seyahat", en_desc: "Make a journey, typically of some length.", category: "General" },
    "WINTER": { tr: "Kış", en_desc: "The coldest season of the year.", category: "General" },
    "SUMMER": { tr: "Yaz", en_desc: "The warmest season of the year.", category: "General" },
    "BOTTLE": { tr: "Şişe", en_desc: "A container, typically made of glass or plastic, with a narrow neck.", category: "General" },
    "SQUARE": { tr: "Kare / Meydan", en_desc: "A plane figure with four equal straight sides.", category: "General" },
    "YELLOW": { tr: "Sarı", en_desc: "A color like that of a lemon or gold.", category: "General" },
    "VILLAGE": { tr: "Köy", en_desc: "A group of houses and associated buildings in a rural area.", category: "General" },
    "WEATHER": { tr: "Hava Durumu", en_desc: "The state of the atmosphere at a place and time.", category: "General" },

    // --- ANIMAL CATEGORY ---
    "TIGER": { tr: "Kaplan", en_desc: "A very large solitary cat with a yellow-brown coat striped with black.", category: "Animal" },
    "DOLPHIN": { tr: "Yunus", en_desc: "A small gregarious toothed whale that typically has a beaklike snout.", category: "Animal" },
    "MONKEY": { tr: "Maymun", en_desc: "A primate typically having a long tail and living in trees.", category: "Animal" },
    "GIRAFFE": { tr: "Zürafa", en_desc: "A large African mammal with a very long neck.", category: "Animal" },
    "PENGUIN": { tr: "Penguen", en_desc: "A flightless seabird of the southern hemisphere.", category: "Animal" },
    "HAMSTER": { tr: "Hamster", en_desc: "A small rodent with a short tail and large cheek pouches.", category: "Animal" },
    "RABBIT": { tr: "Tavşan", en_desc: "A burrowing, gregarious plant-eating mammal with long ears.", category: "Animal" },
    "LEOPARD": { tr: "Leopar", en_desc: "A large solitary cat that has a yellowish-brown or gray coat with black spots.", category: "Animal" },
    "CHICKEN": { tr: "Tavuk", en_desc: "A domestic fowl kept for its eggs or meat.", category: "Animal" },
    "SQUIRREL": { tr: "Sincap", en_desc: "An agile tree-dwelling rodent with a bushy tail.", category: "Animal" },
    "ELEPHANT": { tr: "Fil", en_desc: "A very large herbivorous mammal with a trunk and tusks.", category: "Animal" },
    "OSTRICH": { tr: "Devekuşu", en_desc: "A flightless swift-running African bird.", category: "Animal" },
    "KANGAROO": { tr: "Kanguru", en_desc: "A large plant-eating marsupial with powerful hind legs.", category: "Animal" },
    "BUTTERFLY": { tr: "Kelebek", en_desc: "An insect with two pairs of large, typically brightly colored wings.", category: "Animal" },
    "SCORPION": { tr: "Akrep", en_desc: "A terrestrial arachnid with a venomous sting at the end of its tail.", category: "Animal" },
    "PANTHER": { tr: "Panter", en_desc: "A large black wild cat.", category: "Animal" },
    "LOBSTER": { tr: "Istakoz", en_desc: "A large marine crustacean with a cylindrical body and large claws.", category: "Animal" },
    "CHEETAH": { tr: "Çita", en_desc: "A large slender spotted cat, the fastest animal on land.", category: "Animal" },
    "GORILLA": { tr: "Goril", en_desc: "A powerfully built great ape, the largest living primate.", category: "Animal" },
    "BUFFALO": { tr: "Büffel / Manda", en_desc: "A heavily built wild ox with backswept horns.", category: "Animal" },
    "DINOSAUR": { tr: "Dinozor", en_desc: "A fossil reptile of the Mesozoic era.", category: "Animal" },
    "HYENA": { tr: "Sırtlan", en_desc: "A doglike African mammal with powerful jaws.", category: "Animal" },
    "LIZARD": { tr: "Kertenkele", en_desc: "A reptile that typically has a long body and tail.", category: "Animal" },
    "TURTLE": { tr: "Kaplumbağa", en_desc: "A slow-moving reptile enclosed in a scaly or leathery shell.", category: "Animal" },

    // --- MEAL CATEGORY ---
    "BURGER": { tr: "Burger", en_desc: "A dish consisting of a flat round cake of minced beef, served in a bun.", category: "Meal" },
    "PIZZA": { tr: "Pizza", en_desc: "An Italian dish consisting of a flat round base of dough with various toppings.", category: "Meal" },
    "CHEESE": { tr: "Peynir", en_desc: "A food made from the pressed curds of milk.", category: "Meal" },
    "PASTA": { tr: "Makarna", en_desc: "A dish originally from Italy consisting of dough made from durum wheat.", category: "Meal" },
    "SALAD": { tr: "Salata", en_desc: "A cold dish of various mixtures of raw or cooked vegetables.", category: "Meal" },
    "STEAK": { tr: "Biftek", en_desc: "High-quality beef taken from the hindquarters of the animal.", category: "Meal" },
    "SOUP": { tr: "Çorba", en_desc: "A liquid dish, typically made by boiling meat, fish, or vegetables.", category: "Meal" },
    "OMELET": { tr: "Omlet", en_desc: "A dish of beaten eggs cooked in a frying pan.", category: "Meal" },
    "COOKIE": { tr: "Kurabiye", en_desc: "A small sweet cake, typically round and flat.", category: "Meal" },
    "SORBET": { tr: "Sorbe", en_desc: "A water ice, typically fruit-flavored.", category: "Meal" },
    "BISCUIT": { tr: "Bisküvi", en_desc: "A small baked unleavened cake.", category: "Meal" },
    "BURRITO": { tr: "Burrito", en_desc: "A Mexican dish consisting of a tortilla rolled round a savory filling.", category: "Meal" },
    "LASAGNA": { tr: "Lazanya", en_desc: "Italian pasta in the form of wide strips, baked with layers of meat or vegetables.", category: "Meal" },
    "NOODLE": { tr: "Erişte", en_desc: "A strip, ring, or tube of pasta.", category: "Meal" },
    "PANCAKE": { tr: "Pankek", en_desc: "A thin, flat cake of batter, fried on both sides.", category: "Meal" },
    "RAVIOLI": { tr: "Mantı (İtalyan)", en_desc: "Small pasta envelopes containing minced meat or cheese.", category: "Meal" },
    "SANDWICH": { tr: "Sandviç", en_desc: "An item of food consisting of two pieces of bread with a filling between them.", category: "Meal" },
    "SEAFOOD": { tr: "Deniz Ürünü", en_desc: "Shellfish and sea fish, served as food.", category: "Meal" },
    "DESSERT": { tr: "Tatlı", en_desc: "The sweet course eaten at the end of a meal.", category: "Meal" },
    "YOGURT": { tr: "Yoğurt", en_desc: "A semi-solid sourish food prepared from milk fermented by bacteria.", category: "Meal" },
    "SAUSAGE": { tr: "Sosis", en_desc: "A short cylindrical tube of minced meat and spices.", category: "Meal" },
    "CHILLI": { tr: "Biber / Acı", en_desc: "A small hot-tasting pod of a variety of capsicum.", category: "Meal" },
    "VANILLA": { tr: "Vanilya", en_desc: "A substance obtained from vanilla pods, used for flavoring.", category: "Meal" },
    "SAFFRON": { tr: "Safran", en_desc: "An orange-yellow flavoring made from the dried stigmas of a crocus.", category: "Meal" },
    "WAFFLE": { tr: "Vafıl", en_desc: "A small crisp batter cake, baked in a waffle iron.", category: "Meal" },

    // --- MAP (GEOGRAPHY) CATEGORY ---
    "ISLAND": { tr: "Ada", en_desc: "A piece of land surrounded by water.", category: "Map" },
    "DESERT": { tr: "Çöl", en_desc: "A dry, barren area of land, especially one covered with sand.", category: "Map" },
    "CANYON": { tr: "Kanyon", en_desc: "A deep gorge, typically one with a river flowing through it.", category: "Map" },
    "AFRICA": { tr: "Afrika", en_desc: "The second-largest and second-most-populous continent.", category: "Map" },
    "EUROPE": { tr: "Avrupa", en_desc: "A continent that comprises the westernmost part of Eurasia.", category: "Map" },
    "BRAZIL": { tr: "Brezilya", en_desc: "The largest country in both South America and Latin America.", category: "Map" },
    "MEXICO": { tr: "Meksika", en_desc: "A country in the southern portion of North America.", category: "Map" },
    "FRANCE": { tr: "Fransa", en_desc: "A country in Western Europe.", category: "Map" },
    "VALLEY": { tr: "Vadi", en_desc: "A low area of land between hills or mountains.", category: "Map" },
    "JUNGLE": { tr: "Orman / Balta Girmemiş", en_desc: "An area of land overgrown with dense forest and tangled vegetation.", category: "Map" },
    "AMAZON": { tr: "Amazon", en_desc: "A massive rainforest and river in South America.", category: "Map" },
    "COUNTRY": { tr: "Ülke", en_desc: "A nation with its own government, occupying a particular territory.", category: "Map" },
    "CAPITAL": { tr: "Başkent", en_desc: "The most important city or town of a country or region.", category: "Map" },
    "HARBOR": { tr: "Liman", en_desc: "A sheltered port where ships can take on or discharge cargo.", category: "Map" },
    "GLACIER": { tr: "Buzul", en_desc: "A slowly moving mass or river of ice formed by the accumulation of snow.", category: "Map" },
    "ICEBERG": { tr: "Buzdağı", en_desc: "A large floating mass of ice detached from a glacier.", category: "Map" },
    "PORTUGAL": { tr: "Portekiz", en_desc: "A southern European country on the Iberian Peninsula.", category: "Map" },
    "VOLCANO": { tr: "Volkan", en_desc: "A mountain or hill having a crater through which lava is being erupted.", category: "Map" },
    "HORIZON": { tr: "Ufuk", en_desc: "The line at which the earth's surface and the sky appear to meet.", category: "Map" },
    "AIRPORT": { tr: "Havalimanı", en_desc: "A complex of runways and buildings for the take-off and landing of aircraft.", category: "Map" },
    "HIGHWAY": { tr: "Otoyol", en_desc: "A main road, especially one connecting major towns or cities.", category: "Map" },
    "EQUATOR": { tr: "Ekvator", en_desc: "An imaginary line drawn around the earth equally distant from both poles.", category: "Map" },
    "SAVANNAH": { tr: "Savan", en_desc: "A grassy plain in tropical and subtropical regions.", category: "Map" },
    "PYRAMID": { tr: "Piramit", en_desc: "A monumental structure with a square or triangular base and sloping sides.", category: "Map" },

    // --- SHORT DERIVED WORDS ---
    "ARE": { tr: "-dır/-dir", en_desc: "Present tense of the verb 'to be' for plural subjects.", category: "General" },
    "EAR": { tr: "Kulak", en_desc: "The organ of hearing.", category: "General" },
    "RAT": { tr: "Sıçan", en_desc: "A small rodent.", category: "Animal" },
    "SEA": { tr: "Deniz", en_desc: "The expanse of salt water that covers most of the earth's surface.", category: "Nature" },
    "TEN": { tr: "On", en_desc: "The number 10.", category: "General" },
    "NET": { tr: "Ağ", en_desc: "A structure made of knotted mesh.", category: "General" },
};


/**
 * Kelimenin anlamını döner. 
 * Eğer kelime sözlükte yoksa, harf harf bölerek 'Türetilmiş Kelime' 
 * mantığıyla boş dönmek yerine anlamlı bir hata objesi döndürür.
 */
export const getTranslation = (word: string): WordDefinition => {
    if (!word) return { tr: "Geçersiz kelime" };

    const upperWord = word.trim().toUpperCase();

    // Sözlükte var mı?
    if (DICTIONARY[upperWord]) {
        return DICTIONARY[upperWord];
    }

    // Fallback: Özel jeneratör kelimeleri veya eklenmemiş kelimeler için
    return {
        tr: `${word.toLowerCase()} (Çeviri Bekleniyor)`,
        en_desc: "Definition will be added soon."
    };
};