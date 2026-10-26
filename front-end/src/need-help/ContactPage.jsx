import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import ContactForm from './components/ContactForm';
import { supportData } from './data/index';
import { useApi } from '../context/api.context.jsx';
import { useT, languageHeaders } from "../i18n/online.js";

const ContactPage = () => {
    const t = useT();
    const navigate = useNavigate();
    const { user } = useApi();
    const [formData, setFormData] = useState({
        email: user?.email || '',
        subject: '',
        message: ''
    });
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        // Validation
        if (!formData.email || !formData.subject || !formData.message) {
            setError(t("Please fill in all fields"));
            setIsLoading(false);
            return;
        }

        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json', ...languageHeaders() },
                body: JSON.stringify(formData)
            });
            const data = await response.json().catch(() => ({}));

            if (response.ok) {
                setIsSubmitted(true);
                setTimeout(() => {
                    setIsSubmitted(false);
                    setFormData((prev) => ({ email: prev.email, subject: '', message: '' }));
                }, 4000);
            } else {
                setError(t(data.message || "Failed to send message. Please try again."));
            }
        } catch {
            setError(t("Could not reach the server. Check your connection, or contact us on WhatsApp."));
        } finally {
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
                        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white tracking-tight">{t("Contact Support")}</h1>
                        <p className="text-gray-600 dark:text-gray-400 mt-1 text-sm md:text-base">{t("We're here to help you with any questions or concerns")}</p>
                    </div>
                </div>

                {/* Contact Form */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg dark:shadow-gray-900/50 border border-gray-200 dark:border-gray-700 overflow-hidden p-6">
                    <ContactForm
                        formData={formData}
                        onChange={handleChange}
                        onSubmit={handleSubmit}
                        isLoading={isLoading}
                        isSubmitted={isSubmitted}
                        error={error}
                        supportData={supportData}
                    />
                </div>
            </div>
        </div>
    );
};

export default ContactPage;