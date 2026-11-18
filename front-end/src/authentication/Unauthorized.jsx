import { 
    ShieldAlert, 
    ShieldX, 
    Lock, 
    AlertTriangle,
    Home,
    ArrowLeft,
    Mail,
    Phone,
    HelpCircle
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useT } from "../i18n/online.js";

const Unauthorized = () => {
    const t = useT();
    return (
        <div className="min-h-dvh bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
            <div className="max-w-2xl w-full bg-white rounded-2xl shadow-2xl overflow-hidden">
                {/* Decorative Header */}
                <div className="relative h-32 bg-gradient-to-r from-red-500 to-red-600">
                    <div className="absolute inset-0 flex items-center justify-center">
                        <ShieldX className="w-20 h-20 text-white/20" />
                    </div>
                    <div className="absolute -bottom-12 left-1/2 transform -translate-x-1/2">
                        <div className="bg-white p-4 rounded-full shadow-lg">
                            <ShieldAlert className="w-16 h-16 text-red-500" />
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="pt-10 sm:pt-16 pb-5 sm:pb-8 px-5 sm:px-8 text-center">
                    <div className="mb-6">
                        <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center justify-center gap-3">
                            <Lock className="w-8 h-8 text-red-500" />{t("Access Denied")}</h1>
                        <div className="w-24 h-1 bg-red-500 mx-auto rounded-full"></div>
                    </div>

                    <div className="mb-8">
                        <p className="text-gray-600 text-lg mb-2">{t("You don't have permission to access this page.")}</p>
                        <p className="text-gray-500 text-sm flex items-center justify-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-yellow-500" />{t("Please contact your administrator if you think this is a mistake.")}</p>
                    </div>

                    {/* Quick Actions */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                        <Link 
                            to="/" 
                            className="flex items-center justify-center gap-2 px-6 py-3 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors duration-200 text-gray-700 font-medium"
                        >
                            <Home className="w-5 h-5" />{t("Go to Home")}</Link>
                        <button 
                            onClick={() => window.history.back()}
                            className="flex items-center justify-center gap-2 px-6 py-3 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors duration-200 text-gray-700 font-medium"
                        >
                            <ArrowLeft className="w-5 h-5" />{t("Go Back")}</button>
                    </div>

                    {/* Error Code */}
                    <div className="text-sm text-gray-400 mb-6">
                        <span className="font-mono bg-gray-100 px-3 py-1 rounded">{t("Error 403: Unauthorized Access")}</span>
                    </div>

                    {/* Contact Support */}
                    <div className="border-t border-gray-200 pt-6 flex flex-col sm:flex-row items-center justify-center gap-4 text-sm text-gray-500">
                        <div className="flex items-center gap-2">
                            <Mail className="w-4 h-4" />
                            <span>{t("support@company.com")}</span>
                        </div>
                        <div className="hidden sm:block w-px h-4 bg-gray-300"></div>
                        <div className="flex items-center gap-2">
                            <Phone className="w-4 h-4" />
                            <span>+1 (555) 123-4567</span>
                        </div>
                        <div className="hidden sm:block w-px h-4 bg-gray-300"></div>
                        <Link 
                            to="/need-help" 
                            className="flex items-center gap-2 text-blue-500 hover:text-blue-600 transition-colors"
                        >
                            <HelpCircle className="w-4 h-4" />
                            <span>{t("Get Help")}</span>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Unauthorized;