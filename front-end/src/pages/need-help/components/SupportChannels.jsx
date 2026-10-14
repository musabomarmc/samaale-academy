import { 
    FaPhone, 
    FaWhatsapp, 
    FaEnvelope, 
    FaGlobe, 
    FaClock, 
    FaHeadset,
    FaComments
} from 'react-icons/fa';
import { useT } from "../../../i18n/online.js";

const SupportChannels = ({ supportData, channels = [] }) => {
    const t = useT();
    // Default channels if none provided
    const defaultChannels = [
        {
            id: 'phone',
            icon: <FaPhone className="text-blue-600 dark:text-blue-400" size={22} />,
            title: t("Phone Support"),
            value: supportData?.phone,
            detail: supportData?.hours,
            availability: t("Available"),
            bg: 'bg-blue-50 dark:bg-blue-900/20',
            hover: 'hover:bg-blue-100 dark:hover:bg-blue-900/30',
            border: 'border-blue-200 dark:border-blue-800'
        },
        {
            id: 'whatsapp',
            icon: <FaWhatsapp className="text-green-600 dark:text-green-400" size={22} />,
            title: t("WhatsApp"),
            value: supportData?.whatsapp,
            detail: t("Fastest way to reach us"),
            availability: t("Available"),
            bg: 'bg-green-50 dark:bg-green-900/20',
            hover: 'hover:bg-green-100 dark:hover:bg-green-900/30',
            border: 'border-green-200 dark:border-green-800'
        },
        {
            id: 'email',
            icon: <FaEnvelope className="text-red-600 dark:text-red-400" size={22} />,
            title: t("Email Support"),
            value: supportData?.email,
            detail: t("Response within 24 hours"),
            availability: t("Available"),
            bg: 'bg-red-50 dark:bg-red-900/20',
            hover: 'hover:bg-red-100 dark:hover:bg-red-900/30',
            border: 'border-red-200 dark:border-red-800'
        },
        {
            id: 'knowledge-base',
            icon: <FaGlobe className="text-cyan-600 dark:text-cyan-400" size={22} />,
            title: t("Knowledge Base"),
            value: supportData?.knowledgeBase,
            detail: t("Self-help resources"),
            availability: t("Available 24/7"),
            bg: 'bg-cyan-50 dark:bg-cyan-900/20',
            hover: 'hover:bg-cyan-100 dark:hover:bg-cyan-900/30',
            border: 'border-cyan-200 dark:border-cyan-800'
        }
    ];

    const displayChannels = channels.length > 0 ? channels : defaultChannels;

    // Get availability badge color
    const getAvailabilityColor = (availability) => {
        if (availability.toLowerCase().includes('24/7')) {
            return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400';
        }
        if (availability.toLowerCase().includes('available')) {
            return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400';
        }
        return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400';
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center space-x-3 mb-4">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <FaHeadset className="text-blue-600 dark:text-blue-400" size={20} />
                </div>
                <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{t("Support Channels")}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{t("Choose your preferred way to get in touch with us")}</p>
                </div>
            </div>

            {/* Channels Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {displayChannels.map((channel) => (
                    <div
                        key={channel.id}
                        className={`${channel.bg} ${channel.hover} border ${channel.border} rounded-xl p-5 transition-all duration-300 hover:shadow-lg hover:scale-[1.02] cursor-pointer group`}
                    >
                        <div className="flex flex-col items-start space-y-3">
                            {/* Icon */}
                            <div className="p-3 bg-white dark:bg-gray-800 rounded-xl shadow-sm group-hover:shadow-md transition-all group-hover:scale-110">
                                {channel.icon}
                            </div>
                            
                            {/* Content */}
                            <div className="flex-1 w-full">
                                <h4 className="font-semibold text-gray-900 dark:text-white text-sm">
                                    {t(channel.title)}
                                </h4>
                                <p className="text-gray-700 dark:text-gray-300 font-medium text-sm mt-0.5 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                                    {channel.value}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center mt-1">
                                    <FaClock className="mr-1" size={10} />
                                    {t(channel.detail)}
                                </p>
                            </div>

                            {/* Availability Badge */}
                            {channel.availability && (
                                <div className="w-full mt-2">
                                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${getAvailabilityColor(channel.availability)}`}>
                                        {channel.availability}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {/* Quick Contact Section */}
            <div className="mt-6 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-700 border border-gray-200 dark:border-gray-700 rounded-xl p-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center space-x-3">
                        <div className="p-2 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
                            <FaHeadset className="text-blue-600 dark:text-blue-400" size={20} />
                        </div>
                        <div>
                            <h4 className="font-semibold text-gray-900 dark:text-white">{t("Need immediate assistance?")}</h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400">{t("Our support team is here to help you 24/7")}</p>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-all hover:shadow-md text-sm font-medium flex items-center">
                            <FaComments className="mr-2" size={14} />{t("Live Chat")}</button>
                        <button className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-all hover:shadow-md text-sm font-medium flex items-center">
                            <FaWhatsapp className="mr-2" size={14} />{t("WhatsApp")}</button>
                    </div>
                </div>
            </div>

            {/* Support Hours */}
            <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div className="flex items-center space-x-4">
                        <span className="text-gray-600 dark:text-gray-400">
                            <FaClock className="inline mr-1" size={14} />{t("Support Hours:")}</span>
                        <span className="text-gray-700 dark:text-gray-300 font-medium">
                            {supportData?.hours}
                        </span>
                    </div>
                    <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                        <span className="text-green-600 dark:text-green-400 text-xs font-medium">{t("All channels available")}</span>
                    </div>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="text-center p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                    <p className="text-xl font-bold text-blue-600 dark:text-blue-400">8</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{t("Channels")}</p>
                </div>
                <div className="text-center p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                    <p className="text-xl font-bold text-green-600 dark:text-green-400">24/7</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{t("Availability")}</p>
                </div>
                <div className="text-center p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                    <p className="text-xl font-bold text-purple-600 dark:text-purple-400">&lt; 1h</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{t("Response Time")}</p>
                </div>
                <div className="text-center p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                    <p className="text-xl font-bold text-yellow-600 dark:text-yellow-400">4.9⭐</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{t("Satisfaction")}</p>
                </div>
            </div>
        </div>
    );
};

export default SupportChannels;