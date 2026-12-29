// Interface strings for the shell. Add a language only once its strings are reviewed.
export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
]

export const SPEECH_LOCALE = { en: 'en-IN', hi: 'hi-IN' }

export const MODES = [
  { id: 'student', en: 'Student', hi: 'विद्यार्थी', hintEn: 'Assignments, notes and letters', hintHi: 'असाइनमेंट, नोट्स और पत्र' },
  { id: 'citizen', en: 'Citizen', hi: 'नागरिक', hintEn: 'Bills, notices and forms', hintHi: 'बिल, सूचनाएँ और फ़ॉर्म' },
  { id: 'business', en: 'Business', hi: 'व्यापार', hintEn: 'Sales, expenses and messages', hintHi: 'बिक्री, ख़र्च और संदेश' },
]

export const STRINGS = {
  en: {
    home: 'Home', assistant: 'Assistant', documents: 'Documents', tasks: 'Tasks', business: 'Business',
    history: 'History', settings: 'Settings', more: 'More', hello: 'Namaste', guest: 'Guest',
    welcome: 'Your language. Your voice. Your digital world.',
  },
  hi: {
    home: 'होम', assistant: 'सहायक', documents: 'दस्तावेज़', tasks: 'कार्य', business: 'व्यापार',
    history: 'इतिहास', settings: 'सेटिंग्स', more: 'और', hello: 'नमस्ते', guest: 'अतिथि',
    welcome: 'आपकी भाषा। आपकी आवाज़। आपकी डिजिटल दुनिया।',
  },
}
