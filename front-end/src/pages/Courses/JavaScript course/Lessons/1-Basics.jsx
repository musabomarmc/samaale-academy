import { FaCheckCircle, FaTimesCircle, FaInfoCircle, FaLightbulb, FaCode, FaDatabase, FaCalculator, FaFont } from 'react-icons/fa';
import {
    MdOutlineRule,
    MdOutlineDataUsage,
    MdOutlineNumbers
} from 'react-icons/md';
import {
    IoLogoJavascript
} from 'react-icons/io5';

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/javascript.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const Basics = () => {
    return (
        <div id="javascript-basics" className="max-w-5xl mx-auto p-4 md:p-6 space-y-8">
            {/* Header Section */}
            <header className="border-b border-gray-200 dark:border-gray-800 pb-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-yellow-600 text-white flex items-center justify-center text-2xl shadow-lg shadow-yellow-500/30">
                        <IoLogoJavascript />
                    </div>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{L("JavaScript Basics")}</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{L("Variables · Data Types · Operators · Strings & Numbers")}</p>
                    </div>
                </div>
            </header>

            {/* 1. What is JavaScript? */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        1
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>What is JavaScript?", [<FaCode className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L(
                            "JavaScript is a programming language used to make websites interactive and dynamic."
                        )}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">console.log("Hello World");</code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-3 flex items-center gap-2">{L("<0/><1>console.log()</1> displays something in the console.", [
                                <FaInfoCircle className="text-yellow-500" />,
                                <code className="font-mono bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-yellow-600 dark:text-yellow-400 text-sm">console.log()</code>
                            ])}</p>
                    </div>
                </div>
            </section>

            {/* 2. Variables: let and const */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        2
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white">{L("Variables: let and const")}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("A variable is a name that stores a value.")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-blue-600 dark:text-blue-400">let</span> age = <span className="text-yellow-600 dark:text-yellow-400">20</span>;<br />
                                <span className="text-purple-600 dark:text-purple-400">const</span> name = <span className="text-green-600 dark:text-green-400">"Ahmed"</span>;
                            </code>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4 mt-4">
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <h4 className="text-lg font-bold text-blue-600 dark:text-blue-400">{L("let")}</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L("Use it when the value can change:")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">let</span> age = <span className="text-yellow-600 dark:text-yellow-400">20</span>;<br />
                                        age = <span className="text-yellow-600 dark:text-yellow-400">21</span>;
                                    </code>
                                </div>
                            </div>
                            <div className="bg-purple-50 dark:bg-purple-950/20 p-4 rounded-xl border border-purple-200 dark:border-purple-800/30">
                                <h4 className="text-lg font-bold text-purple-600 dark:text-purple-400">{L("const")}</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L("Use it when you don't want to reassign:")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-purple-600 dark:text-purple-400">const</span> country = <span className="text-green-600 dark:text-green-400">"Somalia"</span>;<br />
                                        <span className="text-red-600 dark:text-red-400">// country = "Kenya"; // Error</span>
                                    </code>
                                </div>
                            </div>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 font-semibold flex items-center gap-2">{L("<0/>Rule of thumb", [<FaLightbulb className="text-yellow-500" />])}</p>
                            <div className="mt-1 space-y-1 text-sm">
                                <p>{L("<0>let</0> → value <1>may</1> change", [
                                        <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">let</span>,
                                        __c => <span className="font-semibold">{__c}</span>
                                    ])}</p>
                                <p>{L("<0>const</0> → value should <1>not</1> be reassigned", [
                                        <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">const</span>,
                                        __c => <span className="font-semibold">{__c}</span>
                                    ])}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. Rules for Naming Variables */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        3
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L(
                                "<0/>Rules for Naming Variables",
                                [<MdOutlineRule className="text-yellow-500" />]
                            )}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("This is important. Remember these rules:")}</p>

                        <div className="space-y-3 mt-3">
                            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/30">
                                <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-2">{L(
                                        "<0/>Rule 1: Can contain letters, numbers, _, and $",
                                        [<FaCheckCircle className="text-emerald-500" />]
                                    )}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">let</span> userName;<br />
                                        <span className="text-blue-600 dark:text-blue-400">let</span> user_name;<br />
                                        <span className="text-blue-600 dark:text-blue-400">let</span> user123;<br />
                                        <span className="text-blue-600 dark:text-blue-400">let</span> $price;
                                    </code>
                                </div>
                            </div>

                            <div className="bg-rose-50 dark:bg-rose-950/20 p-4 rounded-xl border border-rose-200 dark:border-rose-800/30">
                                <p className="text-sm font-semibold text-rose-700 dark:text-rose-400 flex items-center gap-2">{L(
                                        "<0/>Rule 2: Cannot start with a number",
                                        [<FaTimesCircle className="text-rose-500" />]
                                    )}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-red-600 dark:text-red-400">// ❌</span> <span className="text-blue-600 dark:text-blue-400">let</span> <span className="text-red-600 dark:text-red-400">123user</span>;<br />
                                        <span className="text-green-600 dark:text-green-400">// ✅</span> <span className="text-blue-600 dark:text-blue-400">let</span> user123;
                                    </code>
                                </div>
                            </div>

                            <div className="bg-rose-50 dark:bg-rose-950/20 p-4 rounded-xl border border-rose-200 dark:border-rose-800/30">
                                <p className="text-sm font-semibold text-rose-700 dark:text-rose-400 flex items-center gap-2">{L(
                                        "<0/>Rule 3: Cannot contain spaces",
                                        [<FaTimesCircle className="text-rose-500" />]
                                    )}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-red-600 dark:text-red-400">// ❌</span> <span className="text-blue-600 dark:text-blue-400">let</span> <span className="text-red-600 dark:text-red-400">first name</span>;<br />
                                        <span className="text-green-600 dark:text-green-400">// ✅</span> <span className="text-blue-600 dark:text-blue-400">let</span> firstName;
                                    </code>
                                </div>
                            </div>

                            <div className="bg-rose-50 dark:bg-rose-950/20 p-4 rounded-xl border border-rose-200 dark:border-rose-800/30">
                                <p className="text-sm font-semibold text-rose-700 dark:text-rose-400 flex items-center gap-2">{L(
                                        "<0/>Rule 4: Cannot use JavaScript reserved words",
                                        [<FaTimesCircle className="text-rose-500" />]
                                    )}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-red-600 dark:text-red-400">// ❌</span> <span className="text-blue-600 dark:text-blue-400">let</span> <span className="text-red-600 dark:text-red-400">let</span>;<br />
                                        <span className="text-red-600 dark:text-red-400">// ❌</span> <span className="text-blue-600 dark:text-blue-400">let</span> <span className="text-red-600 dark:text-red-400">const</span>;<br />
                                        <span className="text-red-600 dark:text-red-400">// ❌</span> <span className="text-blue-600 dark:text-blue-400">let</span> <span className="text-red-600 dark:text-red-400">if</span>;<br />
                                        <span className="text-red-600 dark:text-red-400">// ❌</span> <span className="text-blue-600 dark:text-blue-400">let</span> <span className="text-red-600 dark:text-red-400">function</span>;
                                    </code>
                                </div>
                            </div>

                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <p className="text-sm font-semibold text-blue-700 dark:text-blue-400 flex items-center gap-2">{L(
                                        "<0/>Rule 5: JavaScript is case-sensitive",
                                        [<FaCheckCircle className="text-blue-500" />]
                                    )}</p>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L("These are different variables:")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">let</span> age = <span className="text-yellow-600 dark:text-yellow-400">20</span>;<br />
                                        <span className="text-blue-600 dark:text-blue-400">let</span> Age = <span className="text-yellow-600 dark:text-yellow-400">30</span>;<br />
                                        <span className="text-blue-600 dark:text-blue-400">let</span> AGE = <span className="text-yellow-600 dark:text-yellow-400">40</span>;
                                    </code>
                                </div>
                            </div>
                        </div>

                        <div className="bg-gradient-to-r from-yellow-50 to-amber-50 dark:from-yellow-950/20 dark:to-amber-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm font-semibold text-yellow-800 dark:text-yellow-300 flex items-center gap-2">{L("<0/>Naming convention", [<FaLightbulb className="text-yellow-500" />])}</p>
                            <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">{L("JavaScript commonly uses <0>camelCase</0>:", [
                                    <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">camelCase</span>
                                ])}</p>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                <code className="text-gray-800 dark:text-gray-200">
                                    <span className="text-blue-600 dark:text-blue-400">let</span> firstName = <span className="text-green-600 dark:text-green-400">"Ahmed"</span>;<br />
                                    <span className="text-blue-600 dark:text-blue-400">let</span> userAge = <span className="text-yellow-600 dark:text-yellow-400">20</span>;<br />
                                    <span className="text-blue-600 dark:text-blue-400">let</span> totalPrice = <span className="text-yellow-600 dark:text-yellow-400">100</span>;
                                </code>
                            </div>
                            <div className="grid md:grid-cols-2 gap-3 mt-3">
                                <div className="bg-rose-50 dark:bg-rose-950/20 rounded-lg p-3 border border-rose-200 dark:border-rose-800/30">
                                    <p className="text-sm font-semibold text-rose-700 dark:text-rose-400 flex items-center gap-2">{L("<0/>Avoid unclear names", [<FaTimesCircle className="text-rose-500" />])}</p>
                                    <code className="text-rose-700 dark:text-rose-400 font-mono text-sm">let x = 20;</code>
                                </div>
                                <div className="bg-emerald-50 dark:bg-emerald-950/20 rounded-lg p-3 border border-emerald-200 dark:border-emerald-800/30">
                                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-2">{L("<0/>Prefer clear names", [<FaCheckCircle className="text-emerald-500" />])}</p>
                                    <code className="text-emerald-700 dark:text-emerald-400 font-mono text-sm">let userAge = 20;</code>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4. Data Types */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        4
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Data Types", [<MdOutlineDataUsage className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("A data type tells us what kind of value we have.")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-blue-600 dark:text-blue-400">let</span> name = <span className="text-green-600 dark:text-green-400">"Ahmed"</span>;     <span className="text-gray-500">// String</span><br />
                                <span className="text-blue-600 dark:text-blue-400">let</span> age = <span className="text-yellow-600 dark:text-yellow-400">20</span>;           <span className="text-gray-500">// Number</span><br />
                                <span className="text-blue-600 dark:text-blue-400">let</span> isStudent = <span className="text-purple-600 dark:text-purple-400">true</span>;   <span className="text-gray-500">// Boolean</span><br />
                                <span className="text-blue-600 dark:text-blue-400">let</span> result = <span className="text-amber-600 dark:text-amber-400">null</span>;      <span className="text-gray-500">// Null</span><br />
                                <span className="text-blue-600 dark:text-blue-400">let</span> address;           <span className="text-gray-500">// Undefined</span>
                            </code>
                        </div>
                        <div className="overflow-x-auto mt-4">
                            <table className="w-full text-sm border-collapse">
                                <thead>
                                    <tr className="bg-gray-100 dark:bg-gray-800">
                                        <th className="border border-gray-200 dark:border-gray-700 px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-semibold">{L("Type")}</th>
                                        <th className="border border-gray-200 dark:border-gray-700 px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-semibold">{L("Example")}</th>
                                        <th className="border border-gray-200 dark:border-gray-700 px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-semibold">{L("Description")}</th>
                                    </tr>
                                </thead>
                                <tbody className="text-gray-600 dark:text-gray-300">
                                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-2">
                                            <FaFont className="text-emerald-500" /> String
                                        </td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2"><code className="text-green-600 dark:text-green-400">"Ahmed"</code></td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("Text data")}</td>
                                    </tr>
                                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-blue-600 dark:text-blue-400 font-semibold flex items-center gap-2">
                                            <MdOutlineNumbers className="text-blue-500" /> Number
                                        </td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2"><code className="text-yellow-600 dark:text-yellow-400">20</code></td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("Numeric values")}</td>
                                    </tr>
                                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-purple-600 dark:text-purple-400 font-semibold flex items-center gap-2">
                                            <FaCheckCircle className="text-purple-500" /> Boolean
                                        </td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2"><code className="text-purple-600 dark:text-purple-400">true</code></td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("true or false")}</td>
                                    </tr>
                                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-2">
                                            <FaTimesCircle className="text-amber-500" /> Null
                                        </td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2"><code className="text-amber-600 dark:text-amber-400">null</code></td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("No value")}</td>
                                    </tr>
                                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-2">
                                            <FaInfoCircle className="text-rose-500" /> Undefined
                                        </td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2"><code className="text-rose-600 dark:text-rose-400">undefined</code></td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("Not assigned yet")}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaInfoCircle className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Note:</0> <1>null</1> means \"no value\" while <2>undefined</2> means \"value not assigned yet\".",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">null</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">undefined</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5. Operators */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        5
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Operators", [<FaCalculator className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("Operators allow us to perform actions with values.")}</p>

                        <div className="grid md:grid-cols-2 gap-4 mt-3">
                            {/* Arithmetic Operators */}
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <h4 className="text-lg font-bold text-blue-600 dark:text-blue-400">{L("Arithmetic Operators")}</h4>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{L("Perform mathematical operations")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-yellow-600 dark:text-yellow-400">10</span> + <span className="text-yellow-600 dark:text-yellow-400">5</span>  <span className="text-gray-500">// 15 (Addition)</span><br />
                                        <span className="text-yellow-600 dark:text-yellow-400">10</span> - <span className="text-yellow-600 dark:text-yellow-400">5</span>  <span className="text-gray-500">// 5 (Subtraction)</span><br />
                                        <span className="text-yellow-600 dark:text-yellow-400">10</span> * <span className="text-yellow-600 dark:text-yellow-400">5</span>  <span className="text-gray-500">// 50 (Multiplication)</span><br />
                                        <span className="text-yellow-600 dark:text-yellow-400">10</span> / <span className="text-yellow-600 dark:text-yellow-400">5</span>  <span className="text-gray-500">// 2 (Division)</span><br />
                                        <span className="text-yellow-600 dark:text-yellow-400">10</span> % <span className="text-yellow-600 dark:text-yellow-400">3</span>  <span className="text-gray-500">// 1 (Modulus - Remainder)</span><br />
                                        <span className="text-yellow-600 dark:text-yellow-400">2</span> ** <span className="text-yellow-600 dark:text-yellow-400">3</span>  <span className="text-gray-500">// 8 (Exponentiation)</span>
                                    </code>
                                </div>
                            </div>

                            {/* Assignment Operators */}
                            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/30">
                                <h4 className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{L("Assignment Operators")}</h4>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{L("Assign values to variables")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">let</span> x = <span className="text-yellow-600 dark:text-yellow-400">10</span>;    <span className="text-gray-500">// Assignment</span><br />
                                        x += <span className="text-yellow-600 dark:text-yellow-400">5</span>;     <span className="text-gray-500">// x = x + 5 (15)</span><br />
                                        x -= <span className="text-yellow-600 dark:text-yellow-400">3</span>;     <span className="text-gray-500">// x = x - 3 (12)</span><br />
                                        x *= <span className="text-yellow-600 dark:text-yellow-400">2</span>;     <span className="text-gray-500">// x = x * 2 (24)</span><br />
                                        x /= <span className="text-yellow-600 dark:text-yellow-400">4</span>;     <span className="text-gray-500">// x = x / 4 (6)</span><br />
                                        x %= <span className="text-yellow-600 dark:text-yellow-400">2</span>;     <span className="text-gray-500">// x = x % 2 (0)</span>
                                    </code>
                                </div>
                            </div>

                            {/* Comparison Operators */}
                            <div className="bg-purple-50 dark:bg-purple-950/20 p-4 rounded-xl border border-purple-200 dark:border-purple-800/30">
                                <h4 className="text-lg font-bold text-purple-600 dark:text-purple-400">{L("Comparison Operators")}</h4>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{L("Compare values (return true or false)")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-yellow-600 dark:text-yellow-400">10</span> &gt; <span className="text-yellow-600 dark:text-yellow-400">5</span>      <span className="text-gray-500">// true (Greater than)</span><br />
                                        <span className="text-yellow-600 dark:text-yellow-400">10</span> &lt; <span className="text-yellow-600 dark:text-yellow-400">5</span>      <span className="text-gray-500">// false (Less than)</span><br />
                                        <span className="text-yellow-600 dark:text-yellow-400">10</span> &gt;= <span className="text-yellow-600 dark:text-yellow-400">10</span>    <span className="text-gray-500">// true (Greater than or equal)</span><br />
                                        <span className="text-yellow-600 dark:text-yellow-400">10</span> &lt;= <span className="text-yellow-600 dark:text-yellow-400">8</span>    <span className="text-gray-500">// false (Less than or equal)</span><br />
                                        <span className="text-yellow-600 dark:text-yellow-400">10</span> <span className="text-purple-600 dark:text-purple-400">===</span> <span className="text-yellow-600 dark:text-yellow-400">10</span>   <span className="text-gray-500">// true (Equal value & type)</span><br />
                                        <span className="text-yellow-600 dark:text-yellow-400">10</span> <span className="text-purple-600 dark:text-purple-400">!==</span> <span className="text-yellow-600 dark:text-yellow-400">5</span>    <span className="text-gray-500">// true (Not equal)</span>
                                    </code>
                                </div>
                            </div>

                            {/* Logical Operators */}
                            <div className="bg-amber-50 dark:bg-amber-950/20 p-4 rounded-xl border border-amber-200 dark:border-amber-800/30">
                                <h4 className="text-lg font-bold text-amber-600 dark:text-amber-400">{L("Logical Operators")}</h4>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{L("Combine conditions")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-purple-600 dark:text-purple-400">true</span> <span className="text-amber-600 dark:text-amber-400">&amp;&amp;</span> <span className="text-purple-600 dark:text-purple-400">true</span>   <span className="text-gray-500">// true (AND - both true)</span><br />
                                        <span className="text-purple-600 dark:text-purple-400">true</span> <span className="text-amber-600 dark:text-amber-400">&amp;&amp;</span> <span className="text-purple-600 dark:text-purple-400">false</span>  <span className="text-gray-500">// false</span><br />
                                        <span className="text-purple-600 dark:text-purple-400">true</span> <span className="text-amber-600 dark:text-amber-400">||</span> <span className="text-purple-600 dark:text-purple-400">false</span>   <span className="text-gray-500">// true (OR - at least one true)</span><br />
                                        <span className="text-purple-600 dark:text-purple-400">false</span> <span className="text-amber-600 dark:text-amber-400">||</span> <span className="text-purple-600 dark:text-purple-400">false</span>  <span className="text-gray-500">// false</span><br />
                                        <span className="text-amber-600 dark:text-amber-400">!</span><span className="text-purple-600 dark:text-purple-400">true</span>          <span className="text-gray-500">// false (NOT - reverses)</span><br />
                                        <span className="text-amber-600 dark:text-amber-400">!</span><span className="text-purple-600 dark:text-purple-400">false</span>         <span className="text-gray-500">// true</span>
                                    </code>
                                </div>
                            </div>

                            {/* Increment/Decrement Operators */}
                            <div className="bg-rose-50 dark:bg-rose-950/20 p-4 rounded-xl border border-rose-200 dark:border-rose-800/30">
                                <h4 className="text-lg font-bold text-rose-600 dark:text-rose-400">{L("Increment/Decrement")}</h4>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{L("Increase or decrease by 1")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">let</span> count = <span className="text-yellow-600 dark:text-yellow-400">5</span>;<br />
                                        count++;    <span className="text-gray-500">// count = 6 (Post-increment)</span><br />
                                        ++count;    <span className="text-gray-500">// count = 7 (Pre-increment)</span><br />
                                        count--;    <span className="text-gray-500">// count = 6 (Post-decrement)</span><br />
                                        --count;    <span className="text-gray-500">// count = 5 (Pre-decrement)</span>
                                    </code>
                                </div>
                            </div>

                            {/* String Operators */}
                            <div className="bg-teal-50 dark:bg-teal-950/20 p-4 rounded-xl border border-teal-200 dark:border-teal-800/30">
                                <h4 className="text-lg font-bold text-teal-600 dark:text-teal-400">{L("String Operators")}</h4>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{L("Work with text")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">let</span> firstName = <span className="text-green-600 dark:text-green-400">"Ahmed"</span>;<br />
                                        <span className="text-blue-600 dark:text-blue-400">let</span> lastName = <span className="text-green-600 dark:text-green-400">"Ali"</span>;<br />
                                        firstName + <span className="text-green-600 dark:text-green-400">" "</span> + lastName  <span className="text-gray-500">// "Ahmed Ali" (Concatenation)</span><br />
                                        firstName += <span className="text-green-600 dark:text-green-400">" " </span>+ lastName; <span className="text-gray-500">// "Ahmed Ali"</span>
                                    </code>
                                </div>
                            </div>
                        </div>

                        {/* Summary Table */}
                        <div className="mt-4 overflow-x-auto">
                            <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-2 flex items-center gap-2">{L("<0/>Operator Summary", [<FaInfoCircle className="text-yellow-500" />])}</h4>
                            <table className="w-full text-sm border-collapse">
                                <thead>
                                    <tr className="bg-gray-100 dark:bg-gray-800">
                                        <th className="border border-gray-200 dark:border-gray-700 px-4 py-2 text-left text-gray-700 dark:text-gray-300 font-semibold">{L("Type")}</th>
                                        <th className="border border-gray-200 dark:border-gray-700 px-4 py-2 text-left text-gray-700 dark:text-gray-300 font-semibold">{L("Operators")}</th>
                                        <th className="border border-gray-200 dark:border-gray-700 px-4 py-2 text-left text-gray-700 dark:text-gray-300 font-semibold">{L("Description")}</th>
                                    </tr>
                                </thead>
                                <tbody className="text-gray-600 dark:text-gray-300">
                                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-semibold text-blue-600 dark:text-blue-400">{L("Arithmetic")}</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-xs">+ - * / % **</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("Math operations")}</td>
                                    </tr>
                                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-semibold text-emerald-600 dark:text-emerald-400">{L("Assignment")}</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-xs">= += -= *= /= %=</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("Assign values")}</td>
                                    </tr>
                                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-semibold text-purple-600 dark:text-purple-400">{L("Comparison")}</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-xs">&gt; &lt; &gt;= &lt;= === !==</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("Compare values")}</td>
                                    </tr>
                                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-semibold text-amber-600 dark:text-amber-400">{L("Logical")}</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-xs">&amp;&amp; || !</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("Combine conditions")}</td>
                                    </tr>
                                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-semibold text-rose-600 dark:text-rose-400">{L("Increment/Decrement")}</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-xs">++ --</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("Add or subtract 1")}</td>
                                    </tr>
                                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-semibold text-teal-600 dark:text-teal-400">{L("String")}</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-xs">+ +=</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("Join strings")}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaInfoCircle className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Note:</0><1>===</1>checks both value and type,<2>!==</2>means \"not equal to\".<3>==</3>and<4>!=</4>are older versions that don't check type — avoid them!",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold mx-1">===</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold mx-1">!==</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold mx-1">==</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold mx-1">!=</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 6. Strings & Numbers */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        6
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Strings & Numbers", [<FaDatabase className="text-yellow-500" />])}</h3>

                        <div className="grid md:grid-cols-2 gap-4 mt-3">
                            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/30">
                                <h4 className="text-lg font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">{L("<0/>String = text", [<FaFont className="text-emerald-500" />])}</h4>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">let</span> name = <span className="text-green-600 dark:text-green-400">"Ahmed"</span>;
                                    </code>
                                </div>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Join strings:")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">let</span> firstName = <span className="text-green-600 dark:text-green-400">"Ahmed"</span>;<br />
                                        <span className="text-blue-600 dark:text-blue-400">let</span> lastName = <span className="text-green-600 dark:text-green-400">"Ali"</span>;<br /><br />
                                        <span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(firstName + <span className="text-green-600 dark:text-green-400">" "</span> + lastName);
                                    </code>
                                </div>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Output:")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 font-mono text-sm text-emerald-600 dark:text-emerald-400 border border-gray-200 dark:border-gray-700">
                                    Ahmed Ali
                                </div>
                            </div>

                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <h4 className="text-lg font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">{L(
                                        "<0/>Number = numeric value",
                                        [<MdOutlineNumbers className="text-blue-500" />]
                                    )}</h4>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">let</span> age = <span className="text-yellow-600 dark:text-yellow-400">20</span>;<br />
                                        <span className="text-blue-600 dark:text-blue-400">let</span> price = <span className="text-yellow-600 dark:text-yellow-400">50</span>;<br /><br />
                                        <span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(age + <span className="text-yellow-600 dark:text-yellow-400">5</span>);   <span className="text-gray-500">// 25</span><br />
                                        <span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(price * <span className="text-yellow-600 dark:text-yellow-400">2</span>); <span className="text-gray-500">// 100</span>
                                    </code>
                                </div>
                            </div>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaInfoCircle className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Note:</0> Use <1>+</1> to join strings and <2>+</2> to add numbers. Be careful with mixed types!",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">+</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">+</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Basics;