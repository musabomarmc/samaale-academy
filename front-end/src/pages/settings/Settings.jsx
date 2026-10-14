import { useState } from 'react';
import SettingsSidebar from './SettingsSidebar';
import GeneralTab from './tabs/GeneralTab';
import ProfileTab from './tabs/ProfileTab';
import AboutTab from './tabs/AboutTab';
import DevicesTab from './tabs/DevicesTab';
import { useT } from "../../i18n/online.js";

const TABS = { general: GeneralTab, profile: ProfileTab, devices: DevicesTab, about: AboutTab };

const Settings = ({ initialTab = 'general' }) => {
    const t = useT();
    const [activeTab, setActiveTab] = useState(initialTab);
    const Tab = TABS[activeTab] || GeneralTab;

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
            <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-6">{t("Settings")}</h1>
            <div className="flex flex-col md:flex-row gap-6 items-start">
                <SettingsSidebar activeTab={activeTab} onTabChange={setActiveTab} />
                <div className="flex-1 min-w-0 w-full rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 p-5 sm:p-8">
                    <Tab />
                </div>
            </div>
        </div>
    );
};

export default Settings;
