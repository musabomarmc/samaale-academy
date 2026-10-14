import { FaCalculator, FaClipboardList, FaCloudSun, FaBrain, FaRocket, FaGraduationCap, FaTools, FaProjectDiagram } from 'react-icons/fa';
import { 
    IoLogoJavascript 
} from 'react-icons/io5';

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/javascript.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const Projects = () => {
    return (
        <div id="javascript-projects" className="max-w-5xl mx-auto p-4 md:p-6 space-y-8">
            {/* Header Section */}
            <header className="border-b border-gray-200 dark:border-gray-800 pb-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-yellow-600 text-white flex items-center justify-center text-2xl shadow-lg shadow-yellow-500/30">
                        <IoLogoJavascript />
                    </div>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{L("JavaScript Projects")}</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{L("Calculator · To-do List · Weather App · Quiz App · Real-World Project")}</p>
                    </div>
                </div>
            </header>

            {/* Introduction Section */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <div className="flex-1">
                        <p className="text-base text-gray-600 dark:text-gray-300 leading-relaxed flex items-start gap-2">
                            <FaProjectDiagram className="text-yellow-500 mt-1 shrink-0" />
                            <span>{L(
                                "Build real-world applications to practice and master JavaScript concepts."
                            )}</span>
                        </p>
                    </div>
                </div>
            </section>

            {/* 1. Calculator */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow hover:border-blue-400 dark:hover:border-blue-700">
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center text-2xl shadow-sm shrink-0">
                        <FaCalculator />
                    </div>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("1. Calculator<0>Beginner</0>", [
                                __c => <span className="text-xs bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-full border border-blue-200 dark:border-blue-800/50 font-normal">{__c}</span>
                            ])}</h3>
                        <div className="mt-2 space-y-2">
                            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{L(
                                    "<0>Importance / Purpose:</0> Practice basic JavaScript logic, functions, operators, DOM, and events.",
                                    [
                                        __c => <span className="font-semibold text-blue-600 dark:text-blue-400">{__c}</span>
                                    ]
                                )}</p>
                            <div className="flex flex-wrap gap-2 mt-2">
                                {['Logic', 'Functions', 'Operators', 'DOM', 'Events'].map((tag) => (
                                    <span key={tag} className="text-xs bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 px-2.5 py-1 rounded-full border border-blue-200 dark:border-blue-800/30">
                                        {L.v(tag)}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. To-do List */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow hover:border-emerald-400 dark:hover:border-emerald-700">
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-2xl shadow-sm shrink-0">
                        <FaClipboardList />
                    </div>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("2. To-do List<0>Beginner</0>", [
                                __c => <span className="text-xs bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/50 font-normal">{__c}</span>
                            ])}</h3>
                        <div className="mt-2 space-y-2">
                            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{L(
                                    "<0>Importance / Purpose:</0> Practice arrays, objects, DOM manipulation, events, and storing data.",
                                    [
                                        __c => <span className="font-semibold text-emerald-600 dark:text-emerald-400">{__c}</span>
                                    ]
                                )}</p>
                            <div className="flex flex-wrap gap-2 mt-2">
                                {['Arrays', 'Objects', 'DOM Manipulation', 'Events', 'Data Storage'].map((tag) => (
                                    <span key={tag} className="text-xs bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800/30">
                                        {L.v(tag)}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. Weather App */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow hover:border-amber-400 dark:hover:border-amber-700">
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center text-2xl shadow-sm shrink-0">
                        <FaCloudSun />
                    </div>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("3. Weather App<0>Intermediate</0>", [
                                __c => <span className="text-xs bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800/50 font-normal">{__c}</span>
                            ])}</h3>
                        <div className="mt-2 space-y-2">
                            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{L(
                                    "<0>Importance / Purpose:</0> Practice APIs, fetch(), async/await, JSON, and handling real external data.",
                                    [
                                        __c => <span className="font-semibold text-amber-600 dark:text-amber-400">{__c}</span>
                                    ]
                                )}</p>
                            <div className="flex flex-wrap gap-2 mt-2">
                                {['APIs', 'fetch()', 'async/await', 'JSON', 'External Data'].map((tag) => (
                                    <span key={tag} className="text-xs bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 px-2.5 py-1 rounded-full border border-amber-200 dark:border-amber-800/30">
                                        {L.v(tag)}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4. Quiz App */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow hover:border-purple-400 dark:hover:border-purple-700">
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center text-2xl shadow-sm shrink-0">
                        <FaBrain />
                    </div>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("4. Quiz App<0>Intermediate</0>", [
                                __c => <span className="text-xs bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded-full border border-purple-200 dark:border-purple-800/50 font-normal">{__c}</span>
                            ])}</h3>
                        <div className="mt-2 space-y-2">
                            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{L(
                                    "<0>Importance / Purpose:</0> Practice functions, arrays, objects, loops, DOM, events, and application logic.",
                                    [
                                        __c => <span className="font-semibold text-purple-600 dark:text-purple-400">{__c}</span>
                                    ]
                                )}</p>
                            <div className="flex flex-wrap gap-2 mt-2">
                                {['Functions', 'Arrays', 'Objects', 'Loops', 'DOM', 'Events', 'Logic'].map((tag) => (
                                    <span key={tag} className="text-xs bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 px-2.5 py-1 rounded-full border border-purple-200 dark:border-purple-800/30">
                                        {L.v(tag)}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5. Larger Real-World Project */}
            <section className="bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-950/20 dark:to-orange-950/20 rounded-2xl p-6 border-2 border-yellow-400 dark:border-yellow-700 shadow-lg hover:shadow-xl transition-shadow">
                <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-yellow-500 to-orange-500 text-white flex items-center justify-center text-3xl shadow-lg shadow-yellow-500/30 shrink-0">
                        <FaRocket />
                    </div>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("5. Larger Real-World Project<0>Advanced</0><1>⭐ Capstone</1>", [
                                __c => <span className="text-xs bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-300 px-2 py-0.5 rounded-full border border-yellow-200 dark:border-yellow-800/50 font-normal">{__c}</span>,
                                __c => <span className="text-xs bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300 px-2 py-0.5 rounded-full border border-orange-200 dark:border-orange-800/50 font-normal">{__c}</span>
                            ])}</h3>
                        <div className="mt-2 space-y-2">
                            <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{L(
                                    "<0>Importance / Purpose:</0> Combine everything you've learned into a complete application and learn how JavaScript is used in real projects.",
                                    [
                                        __c => <span className="font-semibold text-yellow-600 dark:text-yellow-400">{__c}</span>
                                    ]
                                )}</p>
                            <div className="flex flex-wrap gap-2 mt-2">
                                {['Everything Combined', 'Real-World', 'Complete App', 'Production Skills'].map((tag) => (
                                    <span key={tag} className="text-xs bg-yellow-50 dark:bg-yellow-950/30 text-yellow-700 dark:text-yellow-300 px-2.5 py-1 rounded-full border border-yellow-200 dark:border-yellow-800/30">
                                        {L.v(tag)}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Project Progression */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">{L(
                        "<0/>Learning Progression",
                        [<FaGraduationCap className="text-yellow-500" />]
                    )}</h3>
                <div className="relative">
                    <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gradient-to-b from-blue-400 via-emerald-400 via-amber-400 via-purple-400 to-yellow-400"></div>
                    <div className="space-y-6 pl-10">
                        <div className="relative">
                            <div className="absolute -left-8 top-1 w-4 h-4 rounded-full bg-blue-500 ring-4 ring-blue-200 dark:ring-blue-900/30"></div>
                            <div>
                                <p className="text-sm font-semibold text-blue-600 dark:text-blue-400">{L("Step 1: Calculator")}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{L("Build foundational logic skills")}</p>
                            </div>
                        </div>
                        <div className="relative">
                            <div className="absolute -left-8 top-1 w-4 h-4 rounded-full bg-emerald-500 ring-4 ring-emerald-200 dark:ring-emerald-900/30"></div>
                            <div>
                                <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">{L("Step 2: To-do List")}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{L("Learn data management & DOM")}</p>
                            </div>
                        </div>
                        <div className="relative">
                            <div className="absolute -left-8 top-1 w-4 h-4 rounded-full bg-amber-500 ring-4 ring-amber-200 dark:ring-amber-900/30"></div>
                            <div>
                                <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">{L("Step 3: Weather App")}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{L("Master APIs & async operations")}</p>
                            </div>
                        </div>
                        <div className="relative">
                            <div className="absolute -left-8 top-1 w-4 h-4 rounded-full bg-purple-500 ring-4 ring-purple-200 dark:ring-purple-900/30"></div>
                            <div>
                                <p className="text-sm font-semibold text-purple-600 dark:text-purple-400">{L("Step 4: Quiz App")}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{L("Combine logic & interactivity")}</p>
                            </div>
                        </div>
                        <div className="relative">
                            <div className="absolute -left-8 top-1 w-4 h-4 rounded-full bg-yellow-500 ring-4 ring-yellow-200 dark:ring-yellow-900/30"></div>
                            <div>
                                <p className="text-sm font-semibold text-yellow-600 dark:text-yellow-400">{L("Step 5: Real-World Project")}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{L("Build a complete application")}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Skills Summary */}
            <section className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 rounded-2xl p-6 border border-blue-200 dark:border-blue-800/50 shadow-sm">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">{L("<0/>Skills You'll Build", [<FaTools className="text-blue-500" />])}</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                        { skill: 'JavaScript Logic', color: 'blue' },
                        { skill: 'DOM Manipulation', color: 'emerald' },
                        { skill: 'Events', color: 'amber' },
                        { skill: 'API Integration', color: 'purple' },
                        { skill: 'Async/Await', color: 'rose' },
                        { skill: 'Data Management', color: 'teal' },
                        { skill: 'UI/UX', color: 'indigo' },
                        { skill: 'Problem Solving', color: 'yellow' }
                    ].map(({ skill, color }) => (
                        <div key={skill} className={`bg-${color}-50 dark:bg-${color}-950/30 p-3 rounded-xl border border-${color}-200 dark:border-${color}-800/30 text-center`}>
                            <p className={`text-xs font-semibold text-${color}-700 dark:text-${color}-300`}>{L.v(skill)}</p>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
};

export default Projects;