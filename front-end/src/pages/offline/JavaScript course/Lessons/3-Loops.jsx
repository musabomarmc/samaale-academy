import { 
    FaTimesCircle, 
    FaInfoCircle, 
    FaLightbulb,
    FaArrowRight,
    FaRedo,
    FaPlay,
    FaStepForward
} from 'react-icons/fa';
import { MdOutlineLoop, MdOutlineRepeat, MdOutlinePlayArrow } from 'react-icons/md';
import { 
    IoLogoJavascript 
} from 'react-icons/io5';

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/javascript.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const Loops = () => {
    return (
        <div id="javascript-loops" className="max-w-5xl mx-auto p-4 md:p-6 space-y-8">
            {/* Header Section */}
            <header className="border-b border-gray-200 dark:border-gray-800 pb-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-yellow-600 text-white flex items-center justify-center text-2xl shadow-lg shadow-yellow-500/30">
                        <IoLogoJavascript />
                    </div>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{L("Loops in JavaScript")}</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{L("for · while · do...while · Loop Control")}</p>
                    </div>
                </div>
            </header>

            {/* Introduction Section */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <div className="flex-1">
                        <p className="text-base text-gray-600 dark:text-gray-300 leading-relaxed flex items-start gap-2">
                            <FaRedo className="text-yellow-500 mt-1 shrink-0" />
                            <span>{L("A loop repeats code again and again.")}</span>
                        </p>
                    </div>
                </div>
            </section>

            {/* 1. for Loop */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        1
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>for Loop", [<MdOutlineLoop className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L(
                                "Use <0>for</0> when you know how many times you want to repeat something.",
                                [
                                    <span className="font-mono bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-yellow-600 dark:text-yellow-400 font-bold">for</span>
                                ]
                            )}</p>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-purple-600 dark:text-purple-400">for</span> (<span className="text-blue-600 dark:text-blue-400">let</span> i = <span className="text-yellow-600 dark:text-yellow-400">1</span>; i &lt;= <span className="text-yellow-600 dark:text-yellow-400">5</span>; i++) {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(i);<br />
                                {`}`}
                            </code>
                        </div>

                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-3">{L("Output:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 font-mono text-sm text-emerald-600 dark:text-emerald-400 border border-gray-200 dark:border-gray-700">
                            <code>
                                1<br />
                                2<br />
                                3<br />
                                4<br />
                                5
                            </code>
                        </div>

                        <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30 mt-4">
                            <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">{L(
                                    "<0/>The 3 parts of a for loop:",
                                    [<FaInfoCircle className="text-blue-500" />]
                                )}</h4>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                <code className="text-gray-800 dark:text-gray-200">
                                    <span className="text-purple-600 dark:text-purple-400">for</span> (<span className="text-blue-600 dark:text-blue-400">let</span> i = <span className="text-yellow-600 dark:text-yellow-400">1</span>; i &lt;= <span className="text-yellow-600 dark:text-yellow-400">5</span>; i++)
                                </code>
                            </div>
                            <div className="grid md:grid-cols-3 gap-3 mt-2">
                                <div className="bg-emerald-50 dark:bg-emerald-950/20 p-2 rounded-lg border border-emerald-200 dark:border-emerald-800/30">
                                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{L("Start")}</p>
                                    <code className="text-xs font-mono text-gray-700 dark:text-gray-300">let i = 1</code>
                                </div>
                                <div className="bg-purple-50 dark:bg-purple-950/20 p-2 rounded-lg border border-purple-200 dark:border-purple-800/30">
                                    <p className="text-xs font-semibold text-purple-600 dark:text-purple-400">{L("Condition")}</p>
                                    <code className="text-xs font-mono text-gray-700 dark:text-gray-300">i &lt;= 5</code>
                                </div>
                                <div className="bg-blue-50 dark:bg-blue-950/20 p-2 rounded-lg border border-blue-200 dark:border-blue-800/30">
                                    <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">{L("Increase")}</p>
                                    <code className="text-xs font-mono text-gray-700 dark:text-gray-300">i++</code>
                                </div>
                            </div>
                            <div className="bg-yellow-50 dark:bg-yellow-950/20 p-2 rounded-lg mt-2">
                                <p className="text-xs text-yellow-700 dark:text-yellow-300 flex items-start gap-1">
                                    <FaArrowRight className="text-yellow-500 shrink-0 mt-0.5" />
                                    <span>{L(
                                            "<0>Think:</0> Start → Check → Run → Increase → Repeat",
                                            [__c => <span className="font-semibold">{__c}</span>]
                                        )}</span>
                                </p>
                            </div>
                        </div>

                        <div className="bg-emerald-50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                                <FaLightbulb className="text-emerald-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Tip:</0> Use <1>for</1> when you know exactly how many times to loop (e.g., arrays, counting).",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <span className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded text-emerald-700 dark:text-emerald-400 font-bold">for</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. while Loop */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        2
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>while Loop", [<MdOutlineRepeat className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L(
                                "Use <0>while</0> when you want to repeat code while a condition is true.",
                                [
                                    <span className="font-mono bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-yellow-600 dark:text-yellow-400 font-bold">while</span>
                                ]
                            )}</p>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-blue-600 dark:text-blue-400">let</span> i = <span className="text-yellow-600 dark:text-yellow-400">1</span>;<br /><br />
                                <span className="text-purple-600 dark:text-purple-400">while</span> (i &lt;= <span className="text-yellow-600 dark:text-yellow-400">5</span>) {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(i);<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;i++;<br />
                                {`}`}
                            </code>
                        </div>

                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-3">{L("Output:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 font-mono text-sm text-emerald-600 dark:text-emerald-400 border border-gray-200 dark:border-gray-700">
                            <code>
                                1<br />
                                2<br />
                                3<br />
                                4<br />
                                5
                            </code>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaArrowRight className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Think:</0> While this condition is true, keep running.",
                                        [__c => <span className="font-semibold">{__c}</span>]
                                    )}</span>
                            </p>
                        </div>

                        <div className="bg-rose-50 dark:bg-rose-950/20 border-l-4 border-rose-500 p-4 rounded-r-xl mt-3">
                            <p className="text-sm text-rose-800 dark:text-rose-300 flex items-start gap-2">
                                <FaTimesCircle className="text-rose-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>⚠️ Warning:</0> You need to eventually make the condition <1>false</1>, or you'll create an <2>infinite loop</2> that never stops!",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            __c => <span className="font-bold">{__c}</span>,
                                            __c => <span className="font-bold">{__c}</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>

                        <div className="bg-emerald-50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-4 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                                <FaLightbulb className="text-emerald-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Tip:</0> Use <1>while</1> when you don't know how many times to loop (e.g., user input, reading files).",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <span className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded text-emerald-700 dark:text-emerald-400 font-bold">while</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. do...while Loop */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        3
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L(
                                "<0/>do...while Loop",
                                [<MdOutlinePlayArrow className="text-yellow-500" />]
                            )}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L(
                                "<0>do...while</0> is similar to while, but there is one important difference:",
                                [
                                    <span className="font-mono bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-yellow-600 dark:text-yellow-400 font-bold">do...while</span>
                                ]
                            )}</p>

                        <div className="bg-purple-50 dark:bg-purple-950/20 p-4 rounded-xl border border-purple-200 dark:border-purple-800/30 mt-3">
                            <p className="text-sm text-purple-800 dark:text-purple-300 flex items-start gap-2">
                                <FaInfoCircle className="text-purple-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "The code runs <0>at least once</0>, even if the condition is false.",
                                        [__c => <span className="font-bold">{__c}</span>]
                                    )}</span>
                            </p>
                        </div>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-blue-600 dark:text-blue-400">let</span> i = <span className="text-yellow-600 dark:text-yellow-400">10</span>;<br /><br />
                                <span className="text-purple-600 dark:text-purple-400">do</span> {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(i);<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;i++;<br />
                                {`}`} <span className="text-purple-600 dark:text-purple-400">while</span> (i &lt;= <span className="text-yellow-600 dark:text-yellow-400">5</span>);
                            </code>
                        </div>

                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-3">{L("Output:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 font-mono text-sm text-emerald-600 dark:text-emerald-400 border border-gray-200 dark:border-gray-700">
                            <code>10</code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Even though <0>i <= 5</0> is <1>false</1>, the loop still runs once!", [
                                <span className="font-mono bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded text-yellow-600 dark:text-yellow-400">i &lt;= 5</span>,
                                __c => <span className="text-purple-600 dark:text-purple-400 font-bold">{__c}</span>
                            ])}</p>

                        <div className="grid md:grid-cols-2 gap-4 mt-4">
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">{L("<0/>while", [<FaPlay className="text-blue-500" />])}</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L(
                                        "Checks condition <0>first</0>, then runs.",
                                        [__c => <span className="font-bold">{__c}</span>]
                                    )}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        while (condition) {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;run code<br />
                                        {`}`}
                                    </code>
                                </div>
                            </div>
                            <div className="bg-purple-50 dark:bg-purple-950/20 p-4 rounded-xl border border-purple-200 dark:border-purple-800/30">
                                <h4 className="text-sm font-bold text-purple-600 dark:text-purple-400 flex items-center gap-2">{L("<0/>do...while", [<FaStepForward className="text-purple-500" />])}</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L(
                                        "Runs code <0>first</0>, then checks condition.",
                                        [__c => <span className="font-bold">{__c}</span>]
                                    )}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        do {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;run code<br />
                                        {`}`} while (condition)
                                    </code>
                                </div>
                            </div>
                        </div>

                        <div className="bg-emerald-50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                                <FaLightbulb className="text-emerald-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>When to use do...while:</0> Use when you need the code to run at least once, like asking for user input or showing a menu.",
                                        [__c => <span className="font-semibold">{__c}</span>]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Loops;