import { useState } from "react";
import { WithPermission, WithRole, WithAnyRole, WithAnyPermission, WithAllPermissions } from "./components/WithPermission.jsx"
import { useRbac } from "../../context/rbac.context.jsx"
import { useLocation } from 'react-router-dom';
import { useT } from "../../i18n/online.js";

const Home = () => {
    const t = useT();
    const { userRole } = useRbac();
    const location = useLocation();
    const [showSettings, setShowSettings] = useState(location.pathname === "/settings");

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-8">
            <h1>{t('Admin')}</h1>
            <div className="max-w-6xl mx-auto">
                <h1 className="text-4xl font-bold text-center text-gray-800 dark:text-gray-100 mb-12">{t("Role-Based Access Control")}</h1>

                {/* Role-based cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <WithRole role="admin">
                        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl p-6 border-t-4 border-red-500">
                            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{t("Admin")}</h2>
                            <p className="text-gray-600 dark:text-gray-400 mt-2">{t("Full system access")}</p>
                        </div>
                    </WithRole>

                    <WithRole role="employee">
                        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl p-6 border-t-4 border-blue-500">
                            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{t("Employee")}</h2>
                            <p className="text-gray-600 dark:text-gray-400 mt-2">{t("Process orders & tasks")}</p>
                        </div>
                    </WithRole>

                    <WithRole role="customer">
                        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl p-6 border-t-4 border-green-500">
                            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{t("Customer")}</h2>
                            <p className="text-gray-600 dark:text-gray-400 mt-2">{t("Browse & purchase")}</p>
                        </div>
                    </WithRole>
                </div>

                {/* Any Role Example */}
                <WithAnyRole roles={["admin", "employee"]}>
                    <div className="mt-8 bg-gradient-to-r from-purple-500 to-indigo-600 rounded-2xl shadow-xl p-6 text-white">
                        <h3 className="text-2xl font-bold">{t("Staff Dashboard")}</h3>
                        <p>{t("Visible to Admins & Employees only")}</p>
                    </div>
                </WithAnyRole>

                {/* Any Permission Example */}
                <WithAnyPermission resource="Home" actions={['edit', 'delete']}>
                    <div className="mt-8 bg-gradient-to-r from-orange-500 to-amber-600 rounded-2xl shadow-xl p-6 text-white">
                        <h3 className="text-2xl font-bold">{t("Advanced Controls")}</h3>
                        <p>{t("Visible with Edit OR Delete permission")}</p>
                    </div>
                </WithAnyPermission>

                {/* All Permissions Example */}
                <WithAllPermissions resource="Home" actions={['view', 'edit', 'update']}>
                    <div className="mt-8 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-2xl shadow-xl p-6 text-white">
                        <h3 className="text-2xl font-bold">{t("Full Access Panel")}</h3>
                        <p>{t("Requires View, Edit, AND Update permissions")}</p>
                    </div>
                </WithAllPermissions>

                {/* Action Buttons */}
                <div className="mt-8 flex flex-wrap gap-4 justify-center">
                    <WithPermission resource="Home" action="view">
                        <button className="px-6 py-2.5 bg-gray-600 text-white rounded-xl">{t("View")}</button>
                    </WithPermission>

                    <WithPermission resource="Home" action="edit">
                        <button className="px-6 py-2.5 bg-blue-600 text-white rounded-xl">{t("Edit")}</button>
                    </WithPermission>

                    <WithPermission resource="Home" action="update">
                        <button className="px-6 py-2.5 bg-green-600 text-white rounded-xl">{t("Update")}</button>
                    </WithPermission>

                    <WithPermission resource="Home" action="delete">
                        <button className="px-6 py-2.5 bg-red-600 text-white rounded-xl">{t("Delete")}</button>
                    </WithPermission>
                </div>

                {/* Footer */}
                <div className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400 border-t dark:border-gray-800 pt-4">
                    <p>{t("Current Role:")} <span className="font-semibold text-gray-700 dark:text-gray-300">{userRole || t("Not Logged In")}</span></p>
                    <p className="mt-1">{t("Components: WithPermission, WithRole, WithAnyRole, WithAnyPermission, WithAllPermissions")}</p>
                </div>
            </div>
            {showSettings && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{t("Settings")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">{t("This is where you can manage your application settings and preferences.")}</p>

                        {/* Settings content */}
                        <div className="space-y-4 mb-6">
                            <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700">
                                <span className="text-sm text-gray-700 dark:text-gray-300">{t("Theme")}</span>
                                <select className="text-sm px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                                    <option>{t("Light")}</option>
                                    <option>{t("Dark")}</option>
                                    <option>{t("System")}</option>
                                </select>
                            </div>
                            <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700">
                                <span className="text-sm text-gray-700 dark:text-gray-300">{t("Language")}</span>
                                <select className="text-sm px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                                    <option>{t("English")}</option>
                                    <option>{t("Arabic")}</option>
                                    <option>{t("French")}</option>
                                </select>
                            </div>
                            <div className="flex items-center justify-between py-2">
                                <span className="text-sm text-gray-700 dark:text-gray-300">{t("Notifications")}</span>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" className="sr-only peer" />
                                    <div className="w-11 h-6 bg-gray-200 peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                                </label>
                            </div>
                        </div>

                        <div className="flex space-x-3">
                            <button
                                onClick={() => setShowSettings(false)}
                                className="flex-1 px-4 py-2.5 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors duration-200 font-medium"
                            >{t("Cancel")}</button>
                            <button
                                onClick={() => {
                                    // Save settings logic here
                                    setShowSettings(false);
                                }}
                                className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 font-medium"
                            >{t("Save Settings")}</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Home;