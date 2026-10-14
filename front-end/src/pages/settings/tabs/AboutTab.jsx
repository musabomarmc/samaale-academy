import { Info, ExternalLink, Shield, FileText, HelpCircle, Mail, Clock, CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useT } from "../../../i18n/online.js";

const AboutTab = () => {
    const t = useT();
    const aboutSections = [
        {
            id: 'terms',
            icon: FileText,
            title: t("Terms of Use"),
            description: t("Read our terms and conditions"),
            link: '/terms-of-use',
            color: 'blue',
            badge: t("Updated 2026")
        },
        {
            id: 'privacy',
            icon: Shield,
            title: t("Privacy Policy"),
            description: t("Learn how we handle your data"),
            link: '/privacy-policy',
            color: 'purple',
            badge: t("Updated 2026")
        },
        {
            id: 'help',
            icon: HelpCircle,
            title: t("Help & Support"),
            description: t("Get assistance with your account"),
            link: '/need-help',
            color: 'green',
            badge: t("Available 24/7")
        },
        {
            id: 'contact',
            icon: Mail,
            title: t("Contact Us"),
            description: t("Reach out to our team"),
            link: '/contact',
            color: 'orange',
            badge: t("Response in 24h")
        }
    ];

    const getColorClasses = (color) => {
        const colors = {
            blue: {
                bg: 'bg-blue-50 dark:bg-blue-900/20',
                icon: 'text-blue-600 dark:text-blue-400',
                hover: 'hover:bg-blue-100 dark:hover:bg-blue-900/30',
                border: 'border-blue-200 dark:border-blue-800'
            },
            purple: {
                bg: 'bg-purple-50 dark:bg-purple-900/20',
                icon: 'text-purple-600 dark:text-purple-400',
                hover: 'hover:bg-purple-100 dark:hover:bg-purple-900/30',
                border: 'border-purple-200 dark:border-purple-800'
            },
            green: {
                bg: 'bg-green-50 dark:bg-green-900/20',
                icon: 'text-green-600 dark:text-green-400',
                hover: 'hover:bg-green-100 dark:hover:bg-green-900/30',
                border: 'border-green-200 dark:border-green-800'
            },
            orange: {
                bg: 'bg-orange-50 dark:bg-orange-900/20',
                icon: 'text-orange-600 dark:text-orange-400',
                hover: 'hover:bg-orange-100 dark:hover:bg-orange-900/30',
                border: 'border-orange-200 dark:border-orange-800'
            }
        };
        return colors[color] || colors.blue;
    };

    return (
        <div className="max-w-2xl mx-auto">
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center space-x-3 mb-2">
                    <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                        <Info size={20} className="text-blue-600 dark:text-blue-400" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{t("About")}</h2>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 ml-12">{t("Important information about our platform and services")}</p>
            </div>

            {/* Version Info */}
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 rounded-xl p-4 mb-6 border border-gray-200 dark:border-gray-600">
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                            <Clock size={18} className="text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">{t("Version 2.4.1")}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{t("Last updated: January 2026")}</p>
                        </div>
                    </div>
                    <div className="flex items-center space-x-1 text-xs text-green-600 dark:text-green-400">
                        <CheckCircle size={12} />
                        <span>{t("Stable")}</span>
                    </div>
                </div>
            </div>

            {/* About Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {aboutSections.map((section) => {
                    const colors = getColorClasses(section.color);
                    const Icon = section.icon;
                    
                    return (
                        <Link 
                            key={section.id}
                            to={section.link}
                            className="block group"
                        >
                            <div className={`p-5 rounded-xl border ${colors.border} ${colors.bg} ${colors.hover} transition-all duration-200 hover:shadow-md hover:scale-[1.02]`}>
                                <div className="flex items-start justify-between">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center space-x-2 mb-1">
                                            <Icon size={16} className={colors.icon} />
                                            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                                                {section.title}
                                            </h3>
                                        </div>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            {section.description}
                                        </p>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        {section.badge && (
                                            <span className="hidden sm:inline-block text-[10px] px-2 py-0.5 bg-white/50 dark:bg-gray-700/50 rounded-full text-gray-600 dark:text-gray-400">
                                                {section.badge}
                                            </span>
                                        )}
                                        <ExternalLink size={14} className={`${colors.icon} opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex-shrink-0`} />
                                    </div>
                                </div>
                            </div>
                        </Link>
                    );
                })}
            </div>

            {/* Footer Info */}
            <div className="mt-8 p-4 bg-yellow-50 dark:bg-yellow-900/10 rounded-lg border border-yellow-200 dark:border-yellow-800/30">
                <div className="flex items-start space-x-3">
                    <Info size={16} className="text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                        <p className="font-medium text-gray-700 dark:text-gray-300">{t("Important Notice")}</p>
                        <p className="mt-0.5">{t("By using this platform, you agree to our Terms of Use and Privacy Policy. We are committed to protecting your data and privacy.")}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AboutTab;