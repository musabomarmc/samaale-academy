import { FaCheckCircle, FaInfoCircle, FaLightbulb, FaCode, FaQuestionCircle, FaArrowRight, FaRandom } from 'react-icons/fa';
import { MdOutlineNumbers, MdOutlineSwitchAccount } from 'react-icons/md';
import { 
    IoLogoJavascript 
} from 'react-icons/io5';

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/javascript.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const Logics = () => {
    return (
        <div id="javascript-logic" className="max-w-5xl mx-auto p-4 md:p-6 space-y-8">
            {/* Header Section */}
            <header className="border-b border-gray-200 dark:border-gray-800 pb-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-yellow-600 text-white flex items-center justify-center text-2xl shadow-lg shadow-yellow-500/30">
                        <IoLogoJavascript />
                    </div>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{L("Logic in JavaScript")}</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{L("if/else · Comparison Operators · Logical Operators · switch")}</p>
                    </div>
                </div>
            </header>

            {/* Introduction Section */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <div className="flex-1">
                        <p className="text-base text-gray-600 dark:text-gray-300 leading-relaxed flex items-start gap-2">
                            <FaCode className="text-yellow-500 mt-1 shrink-0" />
                            <span>{L("Logic allows JavaScript to make decisions.")}</span>
                        </p>
                    </div>
                </div>
            </section>

            {/* 1. if / else */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        1
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>if / else", [<FaQuestionCircle className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("Use <0>if</0> when you want JavaScript to check a condition.", [
                                <span className="font-mono bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-yellow-600 dark:text-yellow-400 font-bold">if</span>
                            ])}</p>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-blue-600 dark:text-blue-400">let</span> age = <span className="text-yellow-600 dark:text-yellow-400">20</span>;<br /><br />
                                <span className="text-purple-600 dark:text-purple-400">if</span> (age &gt;= <span className="text-yellow-600 dark:text-yellow-400">18</span>) {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"You are an adult"</span>);<br />
                                {`}`} <span className="text-purple-600 dark:text-purple-400">else</span> {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"You are a minor"</span>);<br />
                                {`}`}
                            </code>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-3">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaArrowRight className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Think:</0> IF this is true → do this | ELSE → do that",
                                        [__c => <span className="font-semibold">{__c}</span>]
                                    )}</span>
                            </p>
                        </div>

                        <p className="text-base text-gray-600 dark:text-gray-300 mt-4 leading-relaxed">{L("You can also use <0>else if</0>:", [
                                <span className="font-mono bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-yellow-600 dark:text-yellow-400 font-bold">else if</span>
                            ])}</p>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-blue-600 dark:text-blue-400">let</span> score = <span className="text-yellow-600 dark:text-yellow-400">75</span>;<br /><br />
                                <span className="text-purple-600 dark:text-purple-400">if</span> (score &gt;= <span className="text-yellow-600 dark:text-yellow-400">90</span>) {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"A"</span>);<br />
                                {`}`} <span className="text-purple-600 dark:text-purple-400">else if</span> (score &gt;= <span className="text-yellow-600 dark:text-yellow-400">60</span>) {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"B"</span>);<br />
                                {`}`} <span className="text-purple-600 dark:text-purple-400">else</span> {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"C"</span>);<br />
                                {`}`}
                            </code>
                        </div>

                        <div className="bg-emerald-50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-4 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                                <FaLightbulb className="text-emerald-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Tip:</0> Use <1>if</1> for one condition, <2>else if</2> for multiple conditions, and <3>else</3> as a fallback when none match.",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <span className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded text-emerald-700 dark:text-emerald-400 font-bold">if</span>,
                                            <span className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded text-emerald-700 dark:text-emerald-400 font-bold">else if</span>,
                                            <span className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded text-emerald-700 dark:text-emerald-400 font-bold">else</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. Comparison Operators */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        2
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L(
                                "<0/>Comparison Operators",
                                [<MdOutlineNumbers className="text-yellow-500" />]
                            )}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("These compare two values and give <0>true</0> or <1>false</1>.", [
                                __c => <span className="text-purple-600 dark:text-purple-400 font-semibold">{__c}</span>,
                                __c => <span className="text-purple-600 dark:text-purple-400 font-semibold">{__c}</span>
                            ])}</p>

                        <div className="overflow-x-auto mt-3">
                            <table className="w-full text-sm border-collapse">
                                <thead>
                                    <tr className="bg-gray-100 dark:bg-gray-800">
                                        <th className="border border-gray-200 dark:border-gray-700 px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-semibold">{L("Operator")}</th>
                                        <th className="border border-gray-200 dark:border-gray-700 px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-semibold">{L("Meaning")}</th>
                                        <th className="border border-gray-200 dark:border-gray-700 px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-semibold">{L("Example")}</th>
                                    </tr>
                                </thead>
                                <tbody className="text-gray-600 dark:text-gray-300">
                                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-emerald-600 dark:text-emerald-400 font-bold">===</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("equal")}</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono">5 === 5 → <span className="text-purple-600 dark:text-purple-400">true</span></td>
                                    </tr>
                                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-rose-600 dark:text-rose-400 font-bold">!==</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("not equal")}</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono">5 !== 3 → <span className="text-purple-600 dark:text-purple-400">true</span></td>
                                    </tr>
                                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-blue-600 dark:text-blue-400 font-bold">&gt;</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("greater than")}</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono">5 &gt; 3 → <span className="text-purple-600 dark:text-purple-400">true</span></td>
                                    </tr>
                                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-blue-600 dark:text-blue-400 font-bold">&lt;</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("less than")}</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono">3 &lt; 5 → <span className="text-purple-600 dark:text-purple-400">true</span></td>
                                    </tr>
                                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-blue-600 dark:text-blue-400 font-bold">&gt;=</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("greater/equal")}</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono">5 &gt;= 5 → <span className="text-purple-600 dark:text-purple-400">true</span></td>
                                    </tr>
                                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-blue-600 dark:text-blue-400 font-bold">&lt;=</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("less/equal")}</td>
                                        <td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono">3 &lt;= 5 → <span className="text-purple-600 dark:text-purple-400">true</span></td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaInfoCircle className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>⭐ Prefer</0> <1>===</1> instead of <2>==</2> when learning JavaScript.",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">===</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">==</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. Logical Operators */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        3
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L(
                                "<0/>Logical Operators: &&, ||, !",
                                [<FaRandom className="text-yellow-500" />]
                            )}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("These are logical operators that combine conditions.")}</p>

                        <div className="grid md:grid-cols-3 gap-4 mt-3">
                            {/* AND */}
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <h4 className="text-lg font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">{L("<0/>AND", [<span className="text-2xl">&amp;&amp;</span>])}</h4>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{L("Both conditions must be true")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">let</span> age = <span className="text-yellow-600 dark:text-yellow-400">20</span>;<br />
                                        <span className="text-blue-600 dark:text-blue-400">let</span> hasID = <span className="text-purple-600 dark:text-purple-400">true</span>;<br /><br />
                                        <span className="text-purple-600 dark:text-purple-400">if</span> (age &gt;= <span className="text-yellow-600 dark:text-yellow-400">18</span> <span className="text-blue-600 dark:text-blue-400">&amp;&amp;</span> hasID) {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"You can enter"</span>);<br />
                                        {`}`}
                                    </code>
                                </div>
                                <div className="bg-blue-50 dark:bg-blue-950/20 p-2 rounded-lg mt-2">
                                    <p className="text-xs text-blue-700 dark:text-blue-300 flex items-start gap-1">
                                        <FaArrowRight className="text-blue-500 shrink-0 mt-0.5" />
                                        <span>{L(
                                                "Think: condition 1 <0>AND</0> condition 2",
                                                [__c => <span className="font-bold">{__c}</span>]
                                            )}</span>
                                    </p>
                                </div>
                            </div>

                            {/* OR */}
                            <div className="bg-purple-50 dark:bg-purple-950/20 p-4 rounded-xl border border-purple-200 dark:border-purple-800/30">
                                <h4 className="text-lg font-bold text-purple-600 dark:text-purple-400 flex items-center gap-2">{L("<0/>OR", [<span className="text-2xl">||</span>])}</h4>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{L("At least one condition must be true")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">let</span> day = <span className="text-green-600 dark:text-green-400">"Saturday"</span>;<br /><br />
                                        <span className="text-purple-600 dark:text-purple-400">if</span> (day === <span className="text-green-600 dark:text-green-400">"Saturday"</span> <span className="text-purple-600 dark:text-purple-400">||</span> day === <span className="text-green-600 dark:text-green-400">"Sunday"</span>) {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"Weekend"</span>);<br />
                                        {`}`}
                                    </code>
                                </div>
                                <div className="bg-purple-50 dark:bg-purple-950/20 p-2 rounded-lg mt-2">
                                    <p className="text-xs text-purple-700 dark:text-purple-300 flex items-start gap-1">
                                        <FaArrowRight className="text-purple-500 shrink-0 mt-0.5" />
                                        <span>{L(
                                                "Think: condition 1 <0>OR</0> condition 2",
                                                [__c => <span className="font-bold">{__c}</span>]
                                            )}</span>
                                    </p>
                                </div>
                            </div>

                            {/* NOT */}
                            <div className="bg-rose-50 dark:bg-rose-950/20 p-4 rounded-xl border border-rose-200 dark:border-rose-800/30">
                                <h4 className="text-lg font-bold text-rose-600 dark:text-rose-400 flex items-center gap-2">{L("<0/>NOT", [<span className="text-2xl">!</span>])}</h4>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{L("Reverses true ↔ false")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">let</span> isRaining = <span className="text-purple-600 dark:text-purple-400">false</span>;<br /><br />
                                        <span className="text-purple-600 dark:text-purple-400">if</span> (<span className="text-rose-600 dark:text-rose-400">!</span>isRaining) {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"Go outside"</span>);<br />
                                        {`}`}
                                    </code>
                                </div>
                                <div className="bg-rose-50 dark:bg-rose-950/20 p-2 rounded-lg mt-2">
                                    <p className="text-xs text-rose-700 dark:text-rose-300 flex items-start gap-1">
                                        <FaArrowRight className="text-rose-500 shrink-0 mt-0.5" />
                                        <span>{L("<0>!false</0> becomes <1>true</1>", [
                                                __c => <span className="font-bold">{__c}</span>,
                                                __c => <span className="font-bold">{__c}</span>
                                            ])}</span>
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaLightbulb className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Pro Tip:</0> Use <1>&&</1> when ALL conditions must be true, <2>||</2> when ANY condition must be true, and <3>!</3> to flip a boolean.",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">&amp;&amp;</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">||</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">!</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4. switch */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        4
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>switch", [<MdOutlineSwitchAccount className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L(
                                "Use <0>switch</0> when you want to check one value against several possible values.",
                                [
                                    <span className="font-mono bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-yellow-600 dark:text-yellow-400 font-bold">switch</span>
                                ]
                            )}</p>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-blue-600 dark:text-blue-400">let</span> day = <span className="text-green-600 dark:text-green-400">"Monday"</span>;<br /><br />
                                <span className="text-purple-600 dark:text-purple-400">switch</span> (day) {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">case</span> <span className="text-green-600 dark:text-green-400">"Monday"</span>:<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"Start of the week"</span>);<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">break</span>;<br /><br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">case</span> <span className="text-green-600 dark:text-green-400">"Friday"</span>:<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"Almost weekend"</span>);<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">break</span>;<br /><br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">case</span> <span className="text-green-600 dark:text-green-400">"Sunday"</span>:<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"Weekend"</span>);<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">break</span>;<br /><br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">default</span>:<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"Normal day"</span>);<br />
                                {`}`}
                            </code>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4 mt-3">
                            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/30">
                                <h4 className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">{L("<0/>Important: break", [<FaCheckCircle className="text-emerald-500" />])}</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L("<0>break</0> tells JavaScript:", [
                                        <span className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded text-emerald-700 dark:text-emerald-400 font-bold">break</span>
                                    ])}</p>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 italic">{L("\"Stop the switch here.\"")}</p>
                            </div>
                            <div className="bg-purple-50 dark:bg-purple-950/20 p-4 rounded-xl border border-purple-200 dark:border-purple-800/30">
                                <h4 className="text-sm font-bold text-purple-600 dark:text-purple-400 flex items-center gap-2">{L("<0/>default", [<FaInfoCircle className="text-purple-500" />])}</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L("<0>default</0> runs when none of the cases match.", [
                                        <span className="font-mono bg-purple-100 dark:bg-purple-900/50 px-2 py-0.5 rounded text-purple-700 dark:text-purple-400 font-bold">default</span>
                                    ])}</p>
                            </div>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaLightbulb className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>When to use switch:</0> Use <1>switch</1> when you have many specific values to check. Use <2>if/else</2> when you have ranges or complex conditions.",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">switch</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">if/else</span>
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

export default Logics;