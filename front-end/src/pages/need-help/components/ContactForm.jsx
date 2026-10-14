import { FaPhone, FaWhatsapp, FaEnvelope, FaGlobe, FaClock, FaCheckCircle, FaExclamationTriangle, FaArrowRight } from 'react-icons/fa';
import { useT } from "../../../i18n/online.js";

const ContactForm = ({ 
    formData, 
    onChange, 
    onSubmit, 
    isLoading, 
    isSubmitted, 
    error,
    supportData 
}) => {
    const t = useT();
    // Values are sent as the message subject, so they are written for people to read
    const subjects = [
        { value: '', label: t("Select a topic") },
        { value: 'Login issues', label: t("🔐 Login Issues") },
        { value: 'Account management', label: t("👤 Account Management") },
        { value: 'Technical problem', label: t("⚙️ Technical Problems") },
        { value: 'Billing / payment', label: t("💰 Billing/Payment") },
        { value: 'Feature request', label: t("✨ Feature Request") },
        { value: 'Feedback', label: t("💬 Feedback") },
        { value: 'Other', label: t("📝 Other") }
    ];

    const channels = [
        {
            icon: <FaPhone className="text-blue-600 dark:text-blue-400" size={20} />,
            title: t("Phone Support"),
            value: supportData.phone,
            detail: supportData.hours,
            bg: 'bg-blue-50 dark:bg-blue-900/20',
            hover: 'hover:bg-blue-100 dark:hover:bg-blue-900/30'
        },
        {
            icon: <FaWhatsapp className="text-green-600 dark:text-green-400" size={20} />,
            title: t("WhatsApp"),
            value: supportData.whatsapp,
            detail: t("Fastest way to reach us"),
            bg: 'bg-green-50 dark:bg-green-900/20',
            hover: 'hover:bg-green-100 dark:hover:bg-green-900/30'
        },
        {
            icon: <FaEnvelope className="text-red-600 dark:text-red-400" size={20} />,
            title: t("Email"),
            value: supportData.email,
            detail: t("Response within 24 hours"),
            bg: 'bg-red-50 dark:bg-red-900/20',
            hover: 'hover:bg-red-100 dark:hover:bg-red-900/30'
        },
        {
            icon: <FaGlobe className="text-purple-600 dark:text-purple-400" size={20} />,
            title: t("Knowledge Base"),
            value: supportData.knowledgeBase,
            detail: t("Self-help resources"),
            bg: 'bg-purple-50 dark:bg-purple-900/20',
            hover: 'hover:bg-purple-100 dark:hover:bg-purple-900/30'
        }
    ];

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Form */}
            <div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">{t("Send us a Message")}</h3>
                <form onSubmit={onSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="contact-email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">{t("Email Address")} <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="email"
                            id="contact-email"
                            name="email"
                            value={formData.email}
                            onChange={onChange}
                            placeholder={t("your@email.com")}
                            className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
                            required
                        />
                    </div>

                    <div>
                        <label htmlFor="contact-subject" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">{t("Subject")} <span className="text-red-500">*</span>
                        </label>
                        <select
                            id="contact-subject"
                            name="subject"
                            value={formData.subject}
                            onChange={onChange}
                            className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all"
                            required
                        >
                            {subjects.map((subj) => (
                                <option key={subj.value} value={subj.value}>
                                    {t(subj.label)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="contact-message" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">{t("Message")} <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            id="contact-message"
                            name="message"
                            value={formData.message}
                            onChange={onChange}
                            rows="4"
                            placeholder={t("Describe your issue in detail...")}
                            className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
                            required
                        ></textarea>
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div className="bg-red-50 dark:bg-red-900/20 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg text-sm flex items-start space-x-2">
                            <FaExclamationTriangle className="mt-0.5 flex-shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Success Message */}
                    {isSubmitted && (
                        <div className="bg-green-50 dark:bg-green-900/20 border border-green-400 dark:border-green-700 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg text-sm flex items-start space-x-2">
                            <FaCheckCircle className="mt-0.5 flex-shrink-0" />
                            <span>{t("Your message has been sent successfully! We'll get back to you within 24 hours.")}</span>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 rounded-lg transition-all hover:shadow-md font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                    >
                        {isLoading ? (
                            <span className="flex items-center">
                                <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                </svg>{t("Sending...")}</span>
                        ) : (
                            <span className="flex items-center">{t("Send Message")}<FaArrowRight className="ml-2" size={14} />
                            </span>
                        )}
                    </button>
                </form>
            </div>

            {/* Support Channels */}
            <div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">{t("Other Ways to Reach Us")}</h3>
                <div className="space-y-3">
                    {channels.map((channel, index) => (
                        <div 
                            key={index} 
                            className={`${channel.bg} ${channel.hover} rounded-xl p-4 flex items-start space-x-3 hover:shadow-md transition-all cursor-pointer group border border-transparent hover:border-gray-200 dark:hover:border-gray-600`}
                        >
                            <div className="mt-1 p-2 bg-white dark:bg-gray-800 rounded-lg shadow-sm group-hover:scale-110 transition-transform">
                                {channel.icon}
                            </div>
                            <div className="flex-1">
                                <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                    {t(channel.title)}
                                </p>
                                <p className="font-semibold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                                    {channel.value}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center mt-0.5">
                                    <FaClock className="mr-1" size={10} />
                                    {t(channel.detail)}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Response Times */}
                <div className="mt-6 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800/30 rounded-xl p-4">
                    <h4 className="font-semibold text-gray-900 dark:text-white flex items-center">
                        <FaExclamationTriangle className="text-yellow-600 dark:text-yellow-400 mr-2" />{t("Response Times")}</h4>
                    <ul className="text-sm text-gray-700 dark:text-gray-300 mt-2 space-y-1.5">
                        <li className="flex items-center justify-between py-1 border-b border-yellow-100 dark:border-yellow-800/30">
                            <span>{t("📧 Email")}</span>
                            <span className="font-medium">{t("24 hours")}</span>
                        </li>
                        <li className="flex items-center justify-between py-1 border-b border-yellow-100 dark:border-yellow-800/30">
                            <span>{t("📞 Phone")}</span>
                            <span className="font-medium text-green-600 dark:text-green-400">{t("Immediate")}</span>
                        </li>
                        <li className="flex items-center justify-between py-1 border-b border-yellow-100 dark:border-yellow-800/30">
                            <span>{t("💬 WhatsApp")}</span>
                            <span className="font-medium">{t("1-2 hours")}</span>
                        </li>
                        <li className="flex items-center justify-between py-1">
                            <span>{t("🤖 AI Chat")}</span>
                            <span className="font-medium text-blue-600 dark:text-blue-400">{t("Instant")}</span>
                        </li>
                    </ul>
                </div>

                {/* Trust Badge */}
                <div className="mt-4 flex items-center justify-center space-x-4 text-xs text-gray-500 dark:text-gray-400">
                    <span className="flex items-center">
                        <FaCheckCircle className="text-green-500 mr-1" size={12} />{t("Secure")}</span>
                    <span className="flex items-center">
                        <FaCheckCircle className="text-green-500 mr-1" size={12} />{t("Private")}</span>
                    <span className="flex items-center">
                        <FaCheckCircle className="text-green-500 mr-1" size={12} />{t("24/7 Support")}</span>
                </div>
            </div>
        </div>
    );
};

export default ContactForm;