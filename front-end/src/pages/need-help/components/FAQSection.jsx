import { useState } from 'react';
import { FaChevronDown, FaChevronUp, FaSearch } from 'react-icons/fa';
import { useT } from "../../../i18n/online.js";

const FAQSection = ({ faqs, expandedFaq, onToggleFaq }) => {
    const t = useT();
    const [searchTerm, setSearchTerm] = useState('');

    const filteredFaqs = faqs.filter(faq =>
        faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
        faq.answer.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-4">
            {/* Search Bar */}
            <div className="relative mb-6">
                <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500" />
                <input
                    type="text"
                    placeholder={t("Search FAQs...")}
                    aria-label={t("Search FAQs...")}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
                />
                {searchTerm && (
                    <button
                        onClick={() => setSearchTerm('')}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
                    >
                        ✕
                    </button>
                )}
            </div>

            {/* FAQ Items */}
            <div className="space-y-3">
                {filteredFaqs.length === 0 ? (
                    <div className="text-center py-12">
                        <p className="text-gray-500 dark:text-gray-400">{t("No FAQs found matching your search.")}</p>
                        <button
                            onClick={() => setSearchTerm('')}
                            className="mt-2 text-blue-600 dark:text-blue-400 hover:underline text-sm"
                        >{t("Clear search")}</button>
                    </div>
                ) : (
                    filteredFaqs.map((faq) => (
                        <div 
                            key={faq.id} 
                            className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden transition-all hover:shadow-md"
                        >
                            <button
                                onClick={() => onToggleFaq(faq.id)}
                                className="w-full px-6 py-4 text-left flex justify-between items-center hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors group"
                            >
                                <span className="font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                                    {t(faq.question)}
                                </span>
                                {expandedFaq === faq.id ? (
                                    <FaChevronUp className="text-gray-500 dark:text-gray-400 flex-shrink-0 ml-4 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
                                ) : (
                                    <FaChevronDown className="text-gray-500 dark:text-gray-400 flex-shrink-0 ml-4 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
                                )}
                            </button>
                            {expandedFaq === faq.id && (
                                <div className="px-6 py-4 bg-gray-50 dark:bg-gray-750 border-t border-gray-200 dark:border-gray-700">
                                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                                        {t(faq.answer)}
                                    </p>
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>

            {/* FAQ Counter */}
            <div className="text-xs text-gray-400 dark:text-gray-500 mt-4">{t("Showing {{n}} of {{total}} FAQs", { n: filteredFaqs.length, total: faqs.length })}</div>
        </div>
    );
};

export default FAQSection;