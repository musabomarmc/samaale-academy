import { createContext, useContext, useState, useEffect } from 'react';

const themeContext = createContext();

const systemPrefersDark = () => window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;

// theme: the user's choice ("light" | "dark" | "system")
// resolvedTheme: what is actually shown ("light" | "dark")
export const ThemeProvider = ({ children }) => {
    const [theme, setTheme] = useState(() => {
        try {
            return localStorage.getItem('theme') || 'dark'; // Default to dark
        } catch {
            return 'dark';
        }
    });
    const [systemDark, setSystemDark] = useState(systemPrefersDark);

    // Follow the device setting live while "system" is chosen
    useEffect(() => {
        const media = window.matchMedia?.("(prefers-color-scheme: dark)");
        if (!media) return;
        const onChange = (e) => setSystemDark(e.matches);
        media.addEventListener("change", onChange);
        return () => media.removeEventListener("change", onChange);
    }, []);

    const resolvedTheme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;

    useEffect(() => {
        const root = window.document.documentElement;
        root.classList.remove('light', 'dark');
        root.classList.add(resolvedTheme);
        root.style.colorScheme = resolvedTheme;
        try {
            localStorage.setItem('theme', theme);
        } catch {
            // Storage can be unavailable (private mode); the theme still applies for this visit
        }
    }, [theme, resolvedTheme]);

    const toggleTheme = () => {
        setTheme(resolvedTheme === 'light' ? 'dark' : 'light');
    };

    const value = {
        theme,
        resolvedTheme,
        setTheme,
        toggleTheme,
    };

    return <themeContext.Provider value={value}>{children}</themeContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => {
    const context = useContext(themeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};
