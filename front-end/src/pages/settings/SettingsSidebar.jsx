import { Settings, User, Info, MonitorSmartphone } from 'lucide-react';
import { useT, tr } from "../../i18n/online.js";

const MENU = [
    {
        id: 'general',
        get label() { return tr("General"); },
        Icon: Settings
    },
    {
        id: 'profile',
        get label() { return tr("Profile"); },
        Icon: User
    },
    {
        id: 'devices',
        get label() { return tr("Devices"); },
        Icon: MonitorSmartphone
    },
    {
        id: 'about',
        get label() { return tr("About"); },
        Icon: Info
    },
];

// Horizontal tabs on phones, a vertical menu from tablet size up
const SettingsSidebar = ({ activeTab, onTabChange }) => {
    const t = useT();

    return (
        <nav aria-label={t("Settings sections")} className="w-full md:w-52 flex md:flex-col gap-1 p-1 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 overflow-x-auto scrollbar-none">
            {MENU.map(({ id, label, Icon }) => {
                const active = activeTab === id;
                return (
                    <button
                        key={id}
                        type="button"
                        aria-current={active ? "page" : undefined}
                        onClick={() => onTabChange(id)}
                        className={`flex-1 md:flex-none flex items-center justify-center md:justify-start gap-2.5 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition ${
                            active
                                ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200'
                        }`}
                    >
                        <Icon size={18} /> {t(label)}
                    </button>
                );
            })}
        </nav>
    );
};

export default SettingsSidebar;
