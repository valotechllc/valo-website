// id (= audio/l/<id>.mp3 and audio/w/<id>.mp3), letter, name, word, meaning, picture
const LETTERS = [
  ["alif", "ا", "Alif", "أَسَد", "lion", "🦁"],
  ["baa", "ب", "Baa", "بَطَّة", "duck", "🦆"],
  ["taa", "ت", "Taa", "تُفَّاح", "apples", "🍎"],
  ["thaa", "ث", "Thaa", "ثُعْبَان", "snake", "🐍"],
  ["jeem", "ج", "Jeem", "جَمَل", "camel", "🐪"],
  ["hhaa", "ح", "Ḥaa", "حُوت", "whale", "🐳"],
  ["khaa", "خ", "Khaa", "خُبْز", "bread", "🍞"],
  ["daal", "د", "Daal", "دِيك", "rooster", "🐓"],
  ["dhaal", "ذ", "Dhaal", "ذُرَة", "corn", "🌽"],
  ["raa", "ر", "Raa", "رِيشَة", "feather", "🪶"],
  ["zaay", "ز", "Zaay", "زَرَافَة", "giraffe", "🦒"],
  ["seen", "س", "Seen", "سَمَكَة", "fish", "🐟"],
  ["sheen", "ش", "Sheen", "شَمْس", "sun", "☀️"],
  ["saad", "ص", "Ṣaad", "صَقْر", "falcon", "🦅"],
  ["daad", "ض", "Ḍaad", "ضِفْدَع", "frog", "🐸"],
  ["ttaa", "ط", "Ṭaa", "طَاوُوس", "peacock", "🦚"],
  ["zhaa", "ظ", "Ẓaa", "ظِلّ", "shadow", "👤"],
  ["ayn", "ع", "ʿAyn", "عِنَب", "grapes", "🍇"],
  ["ghayn", "غ", "Ghayn", "غَزَال", "gazelle", "🦌"],
  ["faa", "ف", "Faa", "فَرَاشَة", "butterfly", "🦋"],
  ["qaaf", "ق", "Qaaf", "قَمَر", "moon", "🌙"],
  ["kaaf", "ك", "Kaaf", "كِتَاب", "book", "📘"],
  ["laam", "ل", "Laam", "لَيْمُون", "lemon", "🍋"],
  ["meem", "م", "Meem", "مَوْزَة", "banana", "🍌"],
  ["noon", "ن", "Noon", "نَمِر", "tiger", "🐯"],
  ["haa", "ه", "Haa", "هَاتِف", "phone", "📱"],
  ["waaw", "و", "Waaw", "وَرْدَة", "rose", "🌹"],
  ["yaa", "ي", "Yaa", "يَاسَمِين", "jasmine", "🌼"]
].map(([id,ch,name,word,en,pic],i)=>({id,ch,name,word,en,pic,i,bed:i>>2}));
const BEDS = Array.from({length:7},(_,b)=>LETTERS.slice(b*4,b*4+4));
// These six never join to the letter after them.
const NOJOIN = new Set(['alif','daal','dhaal','raa','zaay','waaw']);
// Sound alike to a beginner: kept apart until the child is doing well.
const ALIKE = [['taa','ttaa'],['haa','hhaa','khaa'],['seen','saad','thaa','sheen'],['daal','daad'],['dhaal','zhaa','zaay'],['qaaf','kaaf'],['ayn','alif','ghayn']];
const MARKS = [['\u064e','a','Fatha: a small line above. Say a short "a", as in "bat".'],['\u0650','i','Kasra: a small line below. Say a short "i", as in "bit".'],['\u064f','u','Damma: a tiny waaw above. Say a short "u", as in "put".']];
const MARKBASE = [['ب','b'],['ت','t'],['س','s'],['م','m'],['ن','n'],['ل','l'],['ك','k'],['ف','f']];
const SURAS = {1:['Al-Fatihah','We thank Allah, who is kind and merciful, and ask Him to guide us on the straight path.'],
112:['Al-Ikhlas','Allah is One. He was not born, He has no children, and nothing is like Him.'],
113:['Al-Falaq','We ask Allah to keep us safe from harm, from the dark night and from envy.'],
114:['An-Nas','We ask Allah, the Lord of all people, to keep us safe from bad whispers.'],
108:['Al-Kawthar','Allah gave the Prophet ﷺ great good, so pray and sacrifice for Allah alone.'],
103:['Al-ʿAsr','People are losing out, except those who believe, do good, and help each other be true and patient.'],
110:['An-Nasr','When Allah’s help comes and many people enter His religion, praise Him and ask His forgiveness.'],
106:['Quraysh','Allah gave Quraysh food and safety, so they should worship the Lord of the House.'],
105:['Al-Fil','Allah stopped the army that came with the elephant.'],
109:['Al-Kafirun','We worship only Allah. To you your religion, and to me mine.']};
const FACES = ['🦋','🌻','🐝','🐢','🦜','🐬','🦒','🐪','🌙','🍉','🐇','🦔'];
// [surah, ayah, position of the word in the ayah, meaning]. The word itself is read from quran.js.
const QWORDS = [[1, 2, 0, "All praise"], [1, 2, 2, "Lord of"], [1, 2, 3, "the worlds"], [1, 3, 0, "the Most Gracious"], [1, 3, 1, "the Most Merciful"], [1, 4, 0, "Master of"], [1, 4, 1, "the Day of"], [1, 4, 2, "the Judgment"], [1, 5, 1, "we worship"], [1, 5, 3, "we ask for help"], [1, 6, 0, "Guide us"], [1, 6, 1, "the path"], [1, 6, 2, "the straight one"], [112, 1, 0, "Say"], [112, 1, 1, "He"], [112, 1, 3, "One"], [113, 1, 1, "I seek protection"], [113, 1, 3, "the daybreak"], [113, 2, 1, "the evil of"], [113, 5, 2, "someone who envies"], [114, 1, 3, "the people"], [114, 2, 0, "King of"], [114, 3, 0, "God of"], [114, 5, 3, "the chests (hearts) of"], [108, 2, 0, "So pray"], [103, 1, 0, "By time"], [103, 2, 1, "the human being"], [103, 2, 3, "loss"], [103, 3, 6, "to the truth"], [103, 3, 8, "to patience"], [110, 1, 1, "comes"], [110, 1, 2, "the help of"], [106, 3, 3, "the House"], [105, 1, 6, "the elephant"]];
