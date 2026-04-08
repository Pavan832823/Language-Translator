export const LANGUAGES = [
  { code: 'eng_Latn', name: 'English', native: 'English', flag: '🇬🇧' },
  { code: 'hin_Deva', name: 'Hindi', native: 'हिंदी', flag: '🇮🇳' },
  { code: 'tel_Telu', name: 'Telugu', native: 'తెలుగు', flag: '🇮🇳' },
  { code: 'tam_Taml', name: 'Tamil', native: 'தமிழ்', flag: '🇮🇳' },
  { code: 'kan_Knda', name: 'Kannada', native: 'ಕನ್ನಡ', flag: '🇮🇳' },
  { code: 'mal_Mlym', name: 'Malayalam', native: 'മലയാളം', flag: '🇮🇳' },
  { code: 'ben_Beng', name: 'Bengali', native: 'বাংলা', flag: '🇮🇳' },
  { code: 'mar_Deva', name: 'Marathi', native: 'मराठी', flag: '🇮🇳' },
  { code: 'guj_Gujr', name: 'Gujarati', native: 'ગુજરાતી', flag: '🇮🇳' },
  { code: 'pan_Guru', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
  { code: 'ory_Orya', name: 'Odia', native: 'ଓଡ଼ିଆ', flag: '🇮🇳' },
  { code: 'urd_Arab', name: 'Urdu', native: 'اردو', flag: '🇮🇳' },
  { code: 'asm_Beng', name: 'Assamese', native: 'অসমীয়া', flag: '🇮🇳' },
  { code: 'san_Deva', name: 'Sanskrit', native: 'संस्कृतम्', flag: '🇮🇳' },
  { code: 'kok_Deva', name: 'Konkani', native: 'कोंकणी', flag: '🇮🇳' },
  { code: 'snd_Arab', name: 'Sindhi', native: 'سنڌي', flag: '🇮🇳' },
  { code: 'kas_Arab', name: 'Kashmiri', native: 'کٲشُر', flag: '🇮🇳' },
  { code: 'mni_Mtei', name: 'Manipuri', native: 'ꯃꯤꯇꯩꯂꯣꯟ', flag: '🇮🇳' },
  { code: 'sat_Olck', name: 'Santali', native: 'ᱥᱟᱱᱛᱟᱲᱤ', flag: '🇮🇳' },
  { code: 'brx_Deva', name: 'Bodo', native: 'बड़ो', flag: '🇮🇳' },
  { code: 'doi_Deva', name: 'Dogri', native: 'डोगरी', flag: '🇮🇳' },
  { code: 'mai_Deva', name: 'Maithili', native: 'मैथिली', flag: '🇮🇳' },
  { code: 'npi_Deva', name: 'Nepali', native: 'नेपाली', flag: '🇮🇳' },
]

export const LANGUAGE_MAP = Object.fromEntries(
  LANGUAGES.map(lang => [lang.code, lang])
)

export function getLanguageName(code) {
  return LANGUAGE_MAP[code]?.name || code
}

export function getLanguageNative(code) {
  return LANGUAGE_MAP[code]?.native || code
}
