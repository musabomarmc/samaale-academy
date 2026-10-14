import { FaLifeRing, FaHeadset, FaWhatsapp, FaEnvelope } from 'react-icons/fa';
import { useT } from "../../../i18n/online.js";

const QuickActionCards = ({ supportData }) => {
    const t = useT();
    const cards = [
        {
            icon: <FaLifeRing className="text-blue-600 dark:text-blue-400" size={24} />,
            bg: 'bg-blue-100 dark:bg-blue-900/30',
            hoverBg: 'hover:bg-blue-50 dark:hover:bg-blue-900/20',
            label: t("Quick Support"),
            value: 'Chat with us',
            border: 'border-blue-200 dark:border-blue-800'
        },
        {
            icon: <FaHeadset className="text-green-600 dark:text-green-400" size={24} />,
            bg: 'bg-green-100 dark:bg-green-900/30',
            hoverBg: 'hover:bg-green-50 dark:hover:bg-green-900/20',
            label: t("Call us"),
            value: supportData.phone,
            border: 'border-green-200 dark:border-green-800'
        },
        {
            icon: <FaWhatsapp className="text-purple-600 dark:text-purple-400" size={24} />,
            bg: 'bg-purple-100 dark:bg-purple-900/30',
            hoverBg: 'hover:bg-purple-50 dark:hover:bg-purple-900/20',
            label: t("WhatsApp"),
            value: supportData.whatsapp,
            border: 'border-purple-200 dark:border-purple-800'
        },
        {
            icon: <FaEnvelope className="text-red-600 dark:text-red-400" size={24} />,
            bg: 'bg-red-100 dark:bg-red-900/30',
            hoverBg: 'hover:bg-red-50 dark:hover:bg-red-900/20',
            label: t("Email us"),
            value: supportData.email,
            border: 'border-red-200 dark:border-red-800'
        }
    ];

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {cards.map((card, index) => (
                <div 
                    key={index}
                    className={`${card.bg} ${card.hoverBg} border ${card.border} rounded-xl p-4 shadow-sm hover:shadow-lg transition-all duration-300 hover:scale-[1.02] cursor-pointer group`}
                >
                    <div className="flex items-center space-x-3">
                        <div className="p-3 rounded-full bg-white dark:bg-gray-800 shadow-sm group-hover:scale-110 transition-transform">
                            {card.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                {t(card.label)}
                            </p>
                            <p className="font-semibold text-gray-900 dark:text-white text-sm truncate">
                                {card.value}
                            </p>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default QuickActionCards;