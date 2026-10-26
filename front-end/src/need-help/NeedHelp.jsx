import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import QuickActionCards from './components/QuickActionCards';
import FAQSection from './components/FAQSection';
import CommonIssues from './components/CommonIssues';
import ContactForm from './components/ContactForm';
import SupportChannels from './components/SupportChannels';
import { faqData, issuesData, supportData } from './data/index';
import { useT } from "../i18n/online.js";

const NeedHelp = () => {
    const t = useT();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('faq');
    const [expandedFaq, setExpandedFaq] = useState(null);
    const [formData, setFormData] = useState({
        email: '',
        subject: '',
        message: ''
    });
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        setError('');
    };

    const toggleFaq = (id) => {
        setExpandedFaq(expandedFaq === id ? null : id);
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        setError('');
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        if (!formData.email || !formData.subject || !formData.message) {
            setError(t("Please fill in all fields"));
            setIsLoading(false);
            return;
        }

        try {
            await new Promise(resolve => setTimeout(resolve, 1500));
            setIsSubmitted(true);
            setIsLoading(false);
            setTimeout(() => {
                setIsSubmitted(false);
                setFormData({ email: '', subject: '', message: '' });
            }, 3000);
        } catch {
            setError(t("Failed to send message. Please try again."));
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 py-8">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="mb-8">
                    <button
                        onClick={() => navigate(-1)}
                        className="inline-flex items-center text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-all duration-300 group bg-white dark:bg-gray-800 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg px-4 py-2 border border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-700 shadow-sm hover:shadow-md"
                    >
                        <FaArrowLeft className="mr-2 group-hover:-translate-x-1 transition-transform" />
                        <span className="text-sm font-medium">{t("Back")}</span>
                    </button>
                    <div className="mt-4">
                        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white tracking-tight">{t("Need Help?")}</h1>
                        <p className="text-gray-600 dark:text-gray-400 mt-1 text-sm md:text-base">{t("We're here to assist you with any questions or concerns")}</p>
                    </div>
                </div>

                {/* Quick Action Cards */}
                <QuickActionCards supportData={supportData} />

                {/* Tabs and Content */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg dark:shadow-gray-900/50 border border-gray-200 dark:border-gray-700 overflow-hidden">
                    {/* Tab Navigation */}
                    <div className="border-b border-gray-200 dark:border-gray-700">
                        <nav className="flex overflow-x-auto" aria-label={t("Tabs")}>
                            <button
                                onClick={() => handleTabChange('faq')}
                                className={`
                                    py-4 px-6 text-center border-b-2 font-medium text-sm transition-all duration-200 whitespace-nowrap
                                    ${activeTab === 'faq'
                                        ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                                        : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                                    }
                                    hover:bg-gray-50 dark:hover:bg-gray-750
                                `}
                            >
                                <span className="mr-2">❓</span>{t("FAQ")}</button>
                            <button
                                onClick={() => handleTabChange('issues')}
                                className={`
                                    py-4 px-6 text-center border-b-2 font-medium text-sm transition-all duration-200 whitespace-nowrap
                                    ${activeTab === 'issues'
                                        ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                                        : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                                    }
                                    hover:bg-gray-50 dark:hover:bg-gray-750
                                `}
                            >
                                <span className="mr-2">⚠️</span>{t("Common Issues")}</button>
                            <button
                                onClick={() => handleTabChange('contact')}
                                className={`
                                    py-4 px-6 text-center border-b-2 font-medium text-sm transition-all duration-200 whitespace-nowrap
                                    ${activeTab === 'contact'
                                        ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                                        : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                                    }
                                    hover:bg-gray-50 dark:hover:bg-gray-750
                                `}
                            >
                                <span className="mr-2">💬</span>{t("Contact Us")}</button>
                            <button
                                onClick={() => handleTabChange('channels')}
                                className={`
                                    py-4 px-6 text-center border-b-2 font-medium text-sm transition-all duration-200 whitespace-nowrap
                                    ${activeTab === 'channels'
                                        ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                                        : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                                    }
                                    hover:bg-gray-50 dark:hover:bg-gray-750
                                `}
                            >
                                <span className="mr-2">📞</span>{t("Support Channels")}</button>
                        </nav>
                    </div>

                    {/* Content */}
                    <div className="p-6">
                        {activeTab === 'faq' && (
                            <FAQSection 
                                faqs={faqData} 
                                expandedFaq={expandedFaq} 
                                onToggleFaq={toggleFaq} 
                            />
                        )}
                        
                        {activeTab === 'issues' && (
                            <CommonIssues issues={issuesData} />
                        )}
                        
                        {activeTab === 'contact' && (
                            <ContactForm 
                                formData={formData}
                                onChange={handleFormChange}
                                onSubmit={handleFormSubmit}
                                isLoading={isLoading}
                                isSubmitted={isSubmitted}
                                error={error}
                                supportData={supportData}
                            />
                        )}

                        {activeTab === 'channels' && (
                            <SupportChannels supportData={supportData} />
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="mt-8 text-center">
                    <p className="text-sm text-gray-500 dark:text-gray-400">{t("Need immediate assistance? Call our support team at")}{' '}
                        <span className="text-blue-600 dark:text-blue-400 font-semibold hover:underline cursor-pointer">
                            {supportData.phone}
                        </span>
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">{t("© 2026 Your Company. All rights reserved.")}</p>
                </div>
            </div>
        </div>
    );
};

export default NeedHelp;