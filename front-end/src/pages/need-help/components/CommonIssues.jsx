import { FaRobot, FaLightbulb, FaArrowRight } from 'react-icons/fa';
import { useT } from "../../../i18n/online.js";
const CommonIssues = ({ issues }) => {
    const t = useT();
    return (
        <div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {issues.map((issue, index) => (
                    <div 
                        key={index} 
                        className="border border-gray-200 dark:border-gray-700 rounded-xl p-5 hover:shadow-lg transition-all duration-300 hover:scale-[1.02] bg-white dark:bg-gray-800 group"
                    >
                        <div className="flex items-start space-x-3">
                            <div className="mt-1 p-2 bg-gray-100 dark:bg-gray-700 rounded-lg group-hover:scale-110 transition-transform">
                                {issue.icon}
                            </div>
                            <div className="flex-1">
                                <h4 className="font-semibold text-gray-900 dark:text-white mb-1">
                                    {t(issue.title)}
                                </h4>
                                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                                    {t(issue.description)}
                                </p>
                                <button className="mt-2 text-blue-600 dark:text-blue-400 text-sm font-medium hover:underline inline-flex items-center group-hover:translate-x-1 transition-transform">{t("Learn more")}<FaArrowRight className="ml-1" size={12} />
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* AI Assistant Card */}
            <div className="mt-6 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-700 border border-blue-200 dark:border-blue-800/30 rounded-xl p-6 transition-all hover:shadow-lg">
                <div className="flex items-start space-x-4">
                    <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-full shadow-md">
                        <FaRobot className="text-blue-600 dark:text-blue-400" size={24} />
                    </div>
                    <div className="flex-1">
                        <h4 className="font-semibold text-gray-900 dark:text-white flex items-center">
                            <FaLightbulb className="text-yellow-500 mr-2" size={16} />{t("AI-Powered Help")}</h4>
                        <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">{t("Can't find what you're looking for? Try our AI chatbot for instant answers to your questions.")}</p>
                        <button className="mt-3 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg transition-all hover:shadow-md text-sm font-medium inline-flex items-center group">
                            <FaRobot className="mr-2 group-hover:rotate-12 transition-transform" size={16} />{t("Chat with AI Assistant")}</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CommonIssues;