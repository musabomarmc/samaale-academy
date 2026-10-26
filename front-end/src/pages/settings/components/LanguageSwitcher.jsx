import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { chooseLanguage } from '../../../i18n/index.js';
import { useT } from "../../../i18n/online.js";

// Language data configuration
const languages = [
    {
        code: 'en',
        name: 'English',
        flag: (
            <svg className="w-5 h-5 rounded-full object-cover" viewBox="0 0 640 480">
                <path fill="#012169" d="M0 0h640v480H0z" />
                <path fill="#FFF" d="m75 0 245 180L565 0h75v45L395 240l245 195v45h-75L320 300 75 480H0v-45l245-195L0 45V0h75z" />
                <path fill="#C8102E" d="m424 281 216 159v40L370 281h54zm-208 0 216 159h-54L162 281h54zM0 440l216-159h54L16 480H0v-40zM0 0l216 159h-54L0 40V0zm370 159L586 0h54L424 159h-54z" />
                <path fill="#FFF" d="M240 0h160v480H240zM0 160h640v160H0z" />
                <path fill="#C8102E" d="M272 0h96v480h-96zM0 192h640v96H0z" />
            </svg>
        ),
    },
    {
        code: 'so',
        name: 'Somali',
        flag: (
            <svg className="w-5 h-5 rounded-full object-cover" viewBox="0 0 640 480">
                <path fill="#4189DD" d="M0 0h640v480H0z" />
                <polygon fill="#FFF" points="320,112 349,202 444,202 367,258 396,348 320,292 244,348 273,258 196,202 291,202" />
            </svg>
        ),
    },
];

function LanguageSwitcher() {
    const t = useT();
    const { i18n } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    const currentLanguageCode = i18n.language || 'en';
    const currentLanguage = languages.find((lang) => lang.code === currentLanguageCode) || languages[0];

    const changeLanguage = (code) => {
        chooseLanguage(code);
        setIsOpen(false);
    };

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="w-full relative inline-block text-left" ref={dropdownRef}>
            {/* Dropdown Toggle Button */}
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 font-medium text-sm hover:bg-gray-200/80 dark:hover:bg-gray-700/80 transition-all duration-200 shadow-sm border border-gray-200/50 dark:border-gray-700/50 focus:outline-none"
                aria-haspopup="true"
                aria-expanded={isOpen}
            >
                <span className="flex items-center shrink-0">{currentLanguage.flag}</span>
                <span>{currentLanguage.name}</span>
                <svg
                    className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
                <div className="rounded-xl bg-white dark:bg-gray-800 shadow-lg border border-gray-100 dark:border-gray-700 p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                    {languages.map((lang) => {
                        const isSelected = currentLanguageCode === lang.code;
                        return (
                            <button
                                key={lang.code}
                                onClick={() => changeLanguage(lang.code)}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${isSelected
                                        ? 'bg-blue-600 text-white shadow-sm'
                                        : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700/60'
                                    }`}
                            >
                                <div className="flex items-center gap-2.5">
                                    <span className="flex items-center shrink-0">{lang.flag}</span>
                                    <span>{t(lang.name)}</span>
                                </div>
                                {isSelected && (
                                    <svg className="w-4 h-4 text-white shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                                    </svg>
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default LanguageSwitcher;