
import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/nodejs.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);
const Roadmap = () => {
    return (
        <div id="nodejs-roadmap" className="max-w-5xl mx-auto p-4 md:p-6 space-y-8">
            {/* Header Section */}
            <header className="border-b border-gray-200 dark:border-gray-800 pb-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold text-xl shadow-inner">
                        🗺️
                    </div>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{L("Node.js Roadmap")}</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{L("Authentication · Security · Testing · Advanced · Deployment · Projects")}</p>
                    </div>
                </div>
            </header>

            {/* Authentication & Authorization */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">{L(
                        "<0/>Authentication & Authorization",
                        [<span className="w-2 h-2 rounded-full bg-amber-500"></span>]
                    )}</h2>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{L("We'll build:")}</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {[
                        'Registration',
                        'Login',
                        'Password hashing',
                        'Sessions',
                        'Cookies',
                        'JWT',
                        'Access tokens',
                        'Refresh tokens',
                        'Roles',
                        'Permissions',
                        'Protected routes'
                    ].map((item) => (
                        <span
                            key={item}
                            className="text-xs bg-gray-100 dark:bg-gray-700/60 text-gray-700 dark:text-gray-300 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700"
                        >
                            {L.v(item)}
                        </span>
                    ))}
                </div>
            </section>

            {/* Production Node.js */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">{L(
                        "<0/>Production Node.js",
                        [<span className="w-2 h-2 rounded-full bg-amber-500"></span>]
                    )}</h2>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{L("We'll cover:")}</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {[
                        'Project architecture',
                        'Environment configuration',
                        'Logging',
                        'Error handling',
                        'Security',
                        'Rate limiting',
                        'CORS',
                        'Input validation',
                        'Database optimization',
                        'Caching',
                        'Redis',
                        'Background jobs',
                        'Queues'
                    ].map((item) => (
                        <span
                            key={item}
                            className="text-xs bg-gray-100 dark:bg-gray-700/60 text-gray-700 dark:text-gray-300 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700"
                        >
                            {L.v(item)}
                        </span>
                    ))}
                </div>
            </section>

            {/* Testing */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">{L(
                        "<0/>Testing",
                        [<span className="w-2 h-2 rounded-full bg-amber-500"></span>]
                    )}</h2>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{L("You'll learn:")}</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {[
                        'Unit tests',
                        'Integration tests',
                        'API tests',
                        'Mocking',
                        'Test-driven development'
                    ].map((item) => (
                        <span
                            key={item}
                            className="text-xs bg-gray-100 dark:bg-gray-700/60 text-gray-700 dark:text-gray-300 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700"
                        >
                            {L.v(item)}
                        </span>
                    ))}
                </div>
            </section>

            {/* Advanced Node.js */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">{L(
                        "<0/>Advanced Node.js",
                        [<span className="w-2 h-2 rounded-full bg-amber-500"></span>]
                    )}</h2>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{L("We'll go deeper into:")}</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {[
                        'Streams',
                        'Worker threads',
                        'Child processes',
                        'Clustering',
                        'WebSockets',
                        'Real-time applications',
                        'Performance',
                        'Memory management',
                        'Profiling',
                        'Scaling'
                    ].map((item) => (
                        <span
                            key={item}
                            className="text-xs bg-gray-100 dark:bg-gray-700/60 text-gray-700 dark:text-gray-300 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700"
                        >
                            {L.v(item)}
                        </span>
                    ))}
                </div>
            </section>

            {/* Deployment */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">{L(
                        "<0/>Deployment",
                        [<span className="w-2 h-2 rounded-full bg-amber-500"></span>]
                    )}</h2>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{L("We'll take applications to production:")}</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {[
                        'Linux',
                        'Environment variables',
                        'Docker',
                        'Reverse proxies',
                        'Process management',
                        'Cloud deployment',
                        'CI/CD',
                        'HTTPS',
                        'Monitoring'
                    ].map((item) => (
                        <span
                            key={item}
                            className="text-xs bg-gray-100 dark:bg-gray-700/60 text-gray-700 dark:text-gray-300 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700"
                        >
                            {L.v(item)}
                        </span>
                    ))}
                </div>
            </section>

            {/* Real Projects */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">{L(
                        "<0/>Real Projects",
                        [<span className="w-2 h-2 rounded-full bg-amber-500"></span>]
                    )}</h2>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{L("We'll build progressively harder projects:")}</p>
                <div className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
                    <p>{L("<0>Project 1:</0> CLI application", [
                            __c => <span className="font-semibold text-amber-600 dark:text-amber-400">{__c}</span>
                        ])}</p>
                    <p>{L("<0>Project 2:</0> File-management application", [
                            __c => <span className="font-semibold text-amber-600 dark:text-amber-400">{__c}</span>
                        ])}</p>
                    <p>{L("<0>Project 3:</0> REST API", [
                            __c => <span className="font-semibold text-amber-600 dark:text-amber-400">{__c}</span>
                        ])}</p>
                    <p>{L("<0>Project 4:</0> Blog API + PostgreSQL", [
                            __c => <span className="font-semibold text-amber-600 dark:text-amber-400">{__c}</span>
                        ])}</p>
                    <p>{L("<0>Project 5:</0> Authentication system", [
                            __c => <span className="font-semibold text-amber-600 dark:text-amber-400">{__c}</span>
                        ])}</p>
                    <p>{L("<0>Project 6:</0> E-commerce backend", [
                            __c => <span className="font-semibold text-amber-600 dark:text-amber-400">{__c}</span>
                        ])}</p>
                    <p>{L("<0>Project 7:</0> Real-time chat application", [
                            __c => <span className="font-semibold text-amber-600 dark:text-amber-400">{__c}</span>
                        ])}</p>
                    <p>{L("<0>Project 8:</0> Production-ready full-stack backend", [
                            __c => <span className="font-semibold text-amber-600 dark:text-amber-400">{__c}</span>
                        ])}</p>
                </div>
            </section>
        </div>
    );
};

export default Roadmap;