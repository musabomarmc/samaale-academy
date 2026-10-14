import {
    FaCheckCircle,
    FaTimesCircle,
    FaInfoCircle,
    FaLightbulb,
    FaArrowRight,
    FaBox,
    FaCube
} from 'react-icons/fa';
import { PiFunctionBold } from "react-icons/pi";
import { MdOutlineFunctions, MdOutlineDataUsage, MdOutlineStorage } from 'react-icons/md';
import {
    IoLogoJavascript
} from 'react-icons/io5';

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/javascript.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const Functions = () => {
    return (
        <div id="javascript-functions" className="max-w-5xl mx-auto p-4 md:p-6 space-y-8">
            {/* Header Section */}
            <header className="border-b border-gray-200 dark:border-gray-800 pb-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-yellow-600 text-white flex items-center justify-center text-2xl shadow-lg shadow-yellow-500/30">
                        <IoLogoJavascript />
                    </div>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{L("Functions in JavaScript")}</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{L(
                            "Regular Functions · Expressions · Arrow Functions · Parameters · Return Values"
                        )}</p>
                    </div>
                </div>
            </header>

            {/* Introduction Section */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <div className="flex-1">
                        <p className="text-base text-gray-600 dark:text-gray-300 leading-relaxed flex items-start gap-2">
                            <PiFunctionBold className="text-yellow-500 mt-1 shrink-0" />
                            <span>{L("A function is a reusable block of code.")}</span>
                        </p>
                        <p className="text-base text-gray-600 dark:text-gray-300 leading-relaxed mt-2 flex items-start gap-2">
                            <FaArrowRight className="text-yellow-500 mt-1 shrink-0" />
                            <span>{L(
                                "Instead of writing the same code again and again, you put it inside a function and call it when needed."
                            )}</span>
                        </p>
                    </div>
                </div>
            </section>

            {/* 1. Regular Function */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        1
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L(
                                "<0/>Regular Function",
                                [<MdOutlineFunctions className="text-yellow-500" />]
                            )}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("The basic way to create a function.")}</p>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">greet</span>() {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"Hello!"</span>);<br />
                                {`}`}<br /><br />
                                <span className="text-blue-600 dark:text-blue-400">greet</span>();
                            </code>
                        </div>

                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-3">{L("Output:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 font-mono text-sm text-emerald-600 dark:text-emerald-400 border border-gray-200 dark:border-gray-700">
                            <code>Hello!</code>
                        </div>

                        <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30 mt-4">
                            <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">{L("<0/>Function Breakdown:", [<FaInfoCircle className="text-blue-500" />])}</h4>
                            <div className="grid md:grid-cols-4 gap-2 mt-2">
                                <div className="bg-purple-50 dark:bg-purple-950/20 p-2 rounded-lg border border-purple-200 dark:border-purple-800/30">
                                    <p className="text-xs font-semibold text-purple-600 dark:text-purple-400">{L("Keyword")}</p>
                                    <code className="text-xs font-mono text-gray-700 dark:text-gray-300">function</code>
                                </div>
                                <div className="bg-blue-50 dark:bg-blue-950/20 p-2 rounded-lg border border-blue-200 dark:border-blue-800/30">
                                    <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">{L("Name")}</p>
                                    <code className="text-xs font-mono text-gray-700 dark:text-gray-300">greet</code>
                                </div>
                                <div className="bg-yellow-50 dark:bg-yellow-950/20 p-2 rounded-lg border border-yellow-200 dark:border-yellow-800/30">
                                    <p className="text-xs font-semibold text-yellow-600 dark:text-yellow-400">{L("Parameters")}</p>
                                    <code className="text-xs font-mono text-gray-700 dark:text-gray-300">()</code>
                                </div>
                                <div className="bg-emerald-50 dark:bg-emerald-950/20 p-2 rounded-lg border border-emerald-200 dark:border-emerald-800/30">
                                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{L("Body")}</p>
                                    <code className="text-xs font-mono text-gray-700 dark:text-gray-300">{`{ }`}</code>
                                </div>
                            </div>
                            <div className="bg-yellow-50 dark:bg-yellow-950/20 p-2 rounded-lg mt-2">
                                <p className="text-xs text-yellow-700 dark:text-yellow-300 flex items-start gap-1">
                                    <FaArrowRight className="text-yellow-500 shrink-0 mt-0.5" />
                                    <span>{L("<0>Call:</0> <1>greet()</1> → runs the function", [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400">greet()</span>
                                        ])}</span>
                                </p>
                            </div>
                        </div>

                        <div className="bg-emerald-50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                                <FaLightbulb className="text-emerald-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Note:</0> A function must be <1>called</1> to run. Just defining it doesn't execute the code.",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            __c => <span className="font-bold">{__c}</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. Function Expression */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        2
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Function Expression", [<FaBox className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("A function can also be stored inside a variable.")}</p>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-blue-600 dark:text-blue-400">const</span> greet = <span className="text-purple-600 dark:text-purple-400">function</span>() {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"Hello!"</span>);<br />
                                {`}`};<br /><br />
                                <span className="text-blue-600 dark:text-blue-400">greet</span>();
                            </code>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4 mt-4">
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">{L("<0/>Regular Function", [<FaCheckCircle className="text-blue-500" />])}</h4>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">greet</span>() {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;console.log("Hello!");<br />
                                        {`}`}
                                    </code>
                                </div>
                            </div>
                            <div className="bg-purple-50 dark:bg-purple-950/20 p-4 rounded-xl border border-purple-200 dark:border-purple-800/30">
                                <h4 className="text-sm font-bold text-purple-600 dark:text-purple-400 flex items-center gap-2">{L("<0/>Function Expression", [<FaCheckCircle className="text-purple-500" />])}</h4>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">const</span> greet = <span className="text-purple-600 dark:text-purple-400">function</span>() {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;console.log("Hello!");<br />
                                        {`}`};
                                    </code>
                                </div>
                            </div>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaInfoCircle className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Difference:</0> The main difference is the way we create them. Both can perform the same basic job.",
                                        [__c => <span className="font-semibold">{__c}</span>]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. Arrow Function */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        3
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Arrow Function", [<FaArrowRight className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("Arrow functions are a shorter way to write functions.")}</p>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-blue-600 dark:text-blue-400">const</span> greet = () =&gt; {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"Hello!"</span>);<br />
                                {`}`};<br /><br />
                                <span className="text-blue-600 dark:text-blue-400">greet</span>();
                            </code>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4 mt-4">
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400">{L("Regular Function")}</h4>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">greet</span>() {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;console.log("Hello!");<br />
                                        {`}`}
                                    </code>
                                </div>
                            </div>
                            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/30">
                                <h4 className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{L("Arrow Function")}</h4>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">const</span> greet = () =&gt; {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;console.log("Hello!");<br />
                                        {`}`};
                                    </code>
                                </div>
                            </div>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaLightbulb className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Note:</0> Both can perform the same basic job. Arrow functions are shorter and popular in modern JavaScript.",
                                        [__c => <span className="font-semibold">{__c}</span>]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4. Parameters */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        4
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Parameters", [<MdOutlineDataUsage className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("Parameters allow us to give information to a function.")}</p>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">greet</span>(<span className="text-yellow-600 dark:text-yellow-400">name</span>) {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"Hello "</span> + name);<br />
                                {`}`}<br /><br />
                                <span className="text-blue-600 dark:text-blue-400">greet</span>(<span className="text-green-600 dark:text-green-400">"Ahmed"</span>);<br />
                                <span className="text-blue-600 dark:text-blue-400">greet</span>(<span className="text-green-600 dark:text-green-400">"Ali"</span>);
                            </code>
                        </div>

                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-3">{L("Output:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 font-mono text-sm text-emerald-600 dark:text-emerald-400 border border-gray-200 dark:border-gray-700">
                            <code>
                                Hello Ahmed<br />
                                Hello Ali
                            </code>
                        </div>

                        <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30 mt-4">
                            <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">{L("<0/>Parameter vs Argument:", [<FaInfoCircle className="text-blue-500" />])}</h4>
                            <div className="grid md:grid-cols-2 gap-3 mt-2">
                                <div className="bg-purple-50 dark:bg-purple-950/20 p-3 rounded-lg border border-purple-200 dark:border-purple-800/30">
                                    <p className="text-xs font-semibold text-purple-600 dark:text-purple-400">{L("Parameter = Placeholder")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">greet</span>(<span className="text-yellow-600 dark:text-yellow-400 font-bold">name</span>)
                                        </code>
                                    </div>
                                </div>
                                <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-lg border border-emerald-200 dark:border-emerald-800/30">
                                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{L("Argument = Actual Value")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            <span className="text-blue-600 dark:text-blue-400">greet</span>(<span className="text-green-600 dark:text-green-400 font-bold">"Ahmed"</span>)
                                        </code>
                                    </div>
                                </div>
                            </div>
                            <div className="bg-yellow-50 dark:bg-yellow-950/20 p-2 rounded-lg mt-2">
                                <p className="text-xs text-yellow-700 dark:text-yellow-300 flex items-start gap-1">
                                    <FaArrowRight className="text-yellow-500 shrink-0 mt-0.5" />
                                    <span>{L(
                                            "<0>Think:</0> Parameter = placeholder | Argument = actual value",
                                            [__c => <span className="font-semibold">{__c}</span>]
                                        )}</span>
                                </p>
                            </div>
                        </div>

                        <h4 className="text-base font-semibold text-gray-800 dark:text-white mt-4 flex items-center gap-2">{L("<0/>Multiple Parameters", [<FaCube className="text-yellow-500" />])}</h4>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">add</span>(<span className="text-yellow-600 dark:text-yellow-400">a</span>, <span className="text-yellow-600 dark:text-yellow-400">b</span>) {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(a + b);<br />
                                {`}`}<br /><br />
                                <span className="text-blue-600 dark:text-blue-400">add</span>(<span className="text-yellow-600 dark:text-yellow-400">10</span>, <span className="text-yellow-600 dark:text-yellow-400">5</span>);
                            </code>
                        </div>
                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-2">{L("Output:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 font-mono text-sm text-emerald-600 dark:text-emerald-400 border border-gray-200 dark:border-gray-700">
                            <code>15</code>
                        </div>

                        <div className="bg-emerald-50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                                <FaLightbulb className="text-emerald-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Tip:</0> You can use as many parameters as needed, separated by commas.",
                                        [__c => <span className="font-semibold">{__c}</span>]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5. Return Values */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        5
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Return Values", [<MdOutlineStorage className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("<0>return</0> sends a value back out of the function.", [
                                <span className="font-mono bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-yellow-600 dark:text-yellow-400 font-bold">return</span>
                            ])}</p>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">add</span>(<span className="text-yellow-600 dark:text-yellow-400">a</span>, <span className="text-yellow-600 dark:text-yellow-400">b</span>) {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">return</span> a + b;<br />
                                {`}`}<br /><br />
                                <span className="text-blue-600 dark:text-blue-400">let</span> result = <span className="text-blue-600 dark:text-blue-400">add</span>(<span className="text-yellow-600 dark:text-yellow-400">10</span>, <span className="text-yellow-600 dark:text-yellow-400">5</span>);<br /><br />
                                <span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(result);
                            </code>
                        </div>

                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-3">{L("Output:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 font-mono text-sm text-emerald-600 dark:text-emerald-400 border border-gray-200 dark:border-gray-700">
                            <code>15</code>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4 mt-4">
                            <div className="bg-rose-50 dark:bg-rose-950/20 p-4 rounded-xl border border-rose-200 dark:border-rose-800/30">
                                <h4 className="text-sm font-bold text-rose-600 dark:text-rose-400 flex items-center gap-2">{L("<0/>Without return", [<FaTimesCircle className="text-rose-500" />])}</h4>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">add</span>(a, b) {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;console.log(a + b);<br />
                                        {`}`}
                                    </code>
                                </div>
                                <p className="text-xs text-gray-600 dark:text-gray-300 mt-2">{L(
                                        "The function <0>prints</0> the answer.",
                                        [__c => <span className="font-bold">{__c}</span>]
                                    )}</p>
                            </div>
                            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/30">
                                <h4 className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">{L("<0/>With return", [<FaCheckCircle className="text-emerald-500" />])}</h4>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">add</span>(a, b) {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">return</span> a + b;<br />
                                        {`}`}
                                    </code>
                                </div>
                                <p className="text-xs text-gray-600 dark:text-gray-300 mt-2">{L(
                                        "The function <0>gives</0> the answer back to use.",
                                        [__c => <span className="font-bold">{__c}</span>]
                                    )}</p>
                            </div>
                        </div>

                        <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30 mt-4">
                            <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">{L(
                                    "<0/>Using the returned value:",
                                    [<FaArrowRight className="text-blue-500" />]
                                )}</h4>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                <code className="text-gray-800 dark:text-gray-200">
                                    <span className="text-blue-600 dark:text-blue-400">let</span> result = <span className="text-blue-600 dark:text-blue-400">add</span>(<span className="text-yellow-600 dark:text-yellow-400">10</span>, <span className="text-yellow-600 dark:text-yellow-400">5</span>);<br />
                                    <span className="text-blue-600 dark:text-blue-400">let</span> biggerResult = result * <span className="text-yellow-600 dark:text-yellow-400">2</span>;<br /><br />
                                    <span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(biggerResult);
                                </code>
                            </div>
                            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-2">{L("Output:")}</p>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 font-mono text-sm text-emerald-600 dark:text-emerald-400 border border-gray-200 dark:border-gray-700">
                                <code>30</code>
                            </div>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaLightbulb className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Key Point:</0> Use <1>return</1> when you want to store or use the result elsewhere. Without return, the function just does its job but doesn't give anything back.",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">return</span>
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

export default Functions;