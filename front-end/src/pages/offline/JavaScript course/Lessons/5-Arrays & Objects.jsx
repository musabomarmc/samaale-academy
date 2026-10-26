import { FaInfoCircle, FaLightbulb, FaCode, FaArrowRight, FaPlus, FaMinus, FaSearch, FaCopy, FaPaste, FaObjectGroup } from 'react-icons/fa';
import { MdOutlineDataArray, MdOutlineFilterList } from 'react-icons/md';
import { 
    IoLogoJavascript 
} from 'react-icons/io5';

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/javascript.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const ArraysObjects = () => {
    return (
        <div id="javascript-arrays-objects" className="max-w-5xl mx-auto p-4 md:p-6 space-y-8">
            {/* Header Section */}
            <header className="border-b border-gray-200 dark:border-gray-800 pb-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-yellow-600 text-white flex items-center justify-center text-2xl shadow-lg shadow-yellow-500/30">
                        <IoLogoJavascript />
                    </div>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{L("Arrays & Objects")}</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{L("Arrays · Methods · Objects · Properties · Key-Value Pairs")}</p>
                    </div>
                </div>
            </header>

            {/* Introduction Section */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <div className="flex-1">
                        <p className="text-base text-gray-600 dark:text-gray-300 leading-relaxed flex items-start gap-2">
                            <FaCode className="text-yellow-500 mt-1 shrink-0" />
                            <span>{L("These are two of the most important things in JavaScript.")}</span>
                        </p>
                    </div>
                </div>
            </section>

            {/* 1. Arrays */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        1
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Arrays", [<MdOutlineDataArray className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("An array stores multiple values in one variable.")}</p>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-blue-600 dark:text-blue-400">let</span> fruits = [<span className="text-green-600 dark:text-green-400">"Apple"</span>, <span className="text-green-600 dark:text-green-400">"Banana"</span>, <span className="text-green-600 dark:text-green-400">"Mango"</span>];
                            </code>
                        </div>

                        <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30 mt-4">
                            <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">{L("<0/>Array Indexing:", [<FaInfoCircle className="text-blue-500" />])}</h4>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                <code className="text-gray-800 dark:text-gray-200">
                                    <span className="text-gray-500">Index:</span>   <span className="text-yellow-600 dark:text-yellow-400">0</span>         <span className="text-yellow-600 dark:text-yellow-400">1</span>          <span className="text-yellow-600 dark:text-yellow-400">2</span><br />
                                    <span className="text-gray-500">Array:</span>   <span className="text-green-600 dark:text-green-400">"Apple"</span>    <span className="text-green-600 dark:text-green-400">"Banana"</span>    <span className="text-green-600 dark:text-green-400">"Mango"</span>
                                </code>
                            </div>
                            <div className="grid md:grid-cols-2 gap-2 mt-2">
                                <div className="bg-emerald-50 dark:bg-emerald-950/20 p-2 rounded-lg border border-emerald-200 dark:border-emerald-800/30">
                                    <code className="text-xs font-mono text-gray-700 dark:text-gray-300">fruits[<span className="text-yellow-600 dark:text-yellow-400">0</span>]</code>
                                    <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">→ <span className="text-green-600 dark:text-green-400">{L("\"Apple\"")}</span></span>
                                </div>
                                <div className="bg-emerald-50 dark:bg-emerald-950/20 p-2 rounded-lg border border-emerald-200 dark:border-emerald-800/30">
                                    <code className="text-xs font-mono text-gray-700 dark:text-gray-300">fruits[<span className="text-yellow-600 dark:text-yellow-400">2</span>]</code>
                                    <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">→ <span className="text-green-600 dark:text-green-400">{L("\"Mango\"")}</span></span>
                                </div>
                            </div>
                        </div>

                        {/* Array Methods - Adding & Removing */}
                        <div className="mt-4">
                            <h4 className="text-base font-bold text-gray-800 dark:text-white flex items-center gap-2">{L("<0/>Adding & Removing", [<FaPlus className="text-yellow-500" />])}</h4>
                            <div className="grid md:grid-cols-2 gap-3 mt-2">
                                <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-lg border border-emerald-200 dark:border-emerald-800/30">
                                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">{L("<0/> push() — add to the end", [<FaPlus className="text-emerald-500" />])}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            fruits.<span className="text-purple-600 dark:text-purple-400">push</span>(<span className="text-green-600 dark:text-green-400">"Orange"</span>);
                                        </code>
                                    </div>
                                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">{L("→ [\"Apple\", \"Banana\", \"Mango\", \"Orange\"]")}</p>
                                </div>
                                <div className="bg-rose-50 dark:bg-rose-950/20 p-3 rounded-lg border border-rose-200 dark:border-rose-800/30">
                                    <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1">{L(
                                            "<0/> pop() — remove from the end",
                                            [<FaMinus className="text-rose-500" />]
                                        )}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            fruits.<span className="text-purple-600 dark:text-purple-400">pop</span>();
                                        </code>
                                    </div>
                                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">{L("→ [\"Apple\", \"Banana\", \"Mango\"]")}</p>
                                </div>
                                <div className="bg-blue-50 dark:bg-blue-950/20 p-3 rounded-lg border border-blue-200 dark:border-blue-800/30">
                                    <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1">{L(
                                            "<0/> unshift() — add to the beginning",
                                            [<FaPlus className="text-blue-500" />]
                                        )}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            fruits.<span className="text-purple-600 dark:text-purple-400">unshift</span>(<span className="text-green-600 dark:text-green-400">"Grape"</span>);
                                        </code>
                                    </div>
                                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">{L("→ [\"Grape\", \"Apple\", \"Banana\", \"Mango\"]")}</p>
                                </div>
                                <div className="bg-purple-50 dark:bg-purple-950/20 p-3 rounded-lg border border-purple-200 dark:border-purple-800/30">
                                    <p className="text-xs font-semibold text-purple-600 dark:text-purple-400 flex items-center gap-1">{L(
                                            "<0/> shift() — remove from the beginning",
                                            [<FaMinus className="text-purple-500" />]
                                        )}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            fruits.<span className="text-purple-600 dark:text-purple-400">shift</span>();
                                        </code>
                                    </div>
                                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">{L("→ [\"Banana\", \"Mango\"]")}</p>
                                </div>
                            </div>
                            <div className="bg-yellow-50 dark:bg-yellow-950/20 p-2 rounded-lg mt-2">
                                <p className="text-xs text-yellow-700 dark:text-yellow-300 flex items-start gap-1">
                                    <FaLightbulb className="text-yellow-500 shrink-0 mt-0.5" />
                                    <span>{L(
                                            "<0>Remember:</0> push → add END | pop → remove END | unshift → add BEGINNING | shift → remove BEGINNING",
                                            [__c => <span className="font-semibold">{__c}</span>]
                                        )}</span>
                                </p>
                            </div>
                        </div>

                        {/* Searching */}
                        <div className="mt-4">
                            <h4 className="text-base font-bold text-gray-800 dark:text-white flex items-center gap-2">{L("<0/>Searching", [<FaSearch className="text-yellow-500" />])}</h4>
                            <div className="grid md:grid-cols-2 gap-3 mt-2">
                                <div className="bg-gray-50 dark:bg-gray-900/50 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                                    <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">{L("includes() — check if exists")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            fruits.<span className="text-purple-600 dark:text-purple-400">includes</span>(<span className="text-green-600 dark:text-green-400">"Apple"</span>);
                                        </code>
                                    </div>
                                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">→ <span className="text-purple-600 dark:text-purple-400">{L("true")}</span></p>
                                </div>
                                <div className="bg-gray-50 dark:bg-gray-900/50 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                                    <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">{L("find() — find first match")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            <span className="text-blue-600 dark:text-blue-400">let</span> numbers = [<span className="text-yellow-600 dark:text-yellow-400">5</span>, <span className="text-yellow-600 dark:text-yellow-400">10</span>, <span className="text-yellow-600 dark:text-yellow-400">15</span>, <span className="text-yellow-600 dark:text-yellow-400">20</span>];<br />
                                            <span className="text-blue-600 dark:text-blue-400">let</span> result = numbers.<span className="text-purple-600 dark:text-purple-400">find</span>(num =&gt; num &gt; <span className="text-yellow-600 dark:text-yellow-400">10</span>);
                                        </code>
                                    </div>
                                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">→ <span className="text-yellow-600 dark:text-yellow-400">15</span></p>
                                </div>
                            </div>
                        </div>

                        {/* Looping */}
                        <div className="mt-4">
                            <h4 className="text-base font-bold text-gray-800 dark:text-white flex items-center gap-2">{L("<0/>Looping", [<FaArrowRight className="text-yellow-500" />])}</h4>
                            <div className="grid md:grid-cols-2 gap-3 mt-2">
                                <div className="bg-blue-50 dark:bg-blue-950/20 p-3 rounded-lg border border-blue-200 dark:border-blue-800/30">
                                    <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">{L("forEach() — do something for each")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            fruits.<span className="text-purple-600 dark:text-purple-400">forEach</span>(fruit =&gt; {`{`}<br />
                                            &nbsp;&nbsp;&nbsp;&nbsp;console.log(fruit);<br />
                                            {`}`});
                                        </code>
                                    </div>
                                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">{L(
                                            "Does <0>not</0> create a new array",
                                            [__c => <span className="font-bold">{__c}</span>]
                                        )}</p>
                                </div>
                                <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-lg border border-emerald-200 dark:border-emerald-800/30">
                                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{L("map() — transform each item")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            <span className="text-blue-600 dark:text-blue-400">let</span> numbers = [<span className="text-yellow-600 dark:text-yellow-400">1</span>, <span className="text-yellow-600 dark:text-yellow-400">2</span>, <span className="text-yellow-600 dark:text-yellow-400">3</span>];<br />
                                            <span className="text-blue-600 dark:text-blue-400">let</span> doubled = numbers.<span className="text-purple-600 dark:text-purple-400">map</span>(num =&gt; num * <span className="text-yellow-600 dark:text-yellow-400">2</span>);
                                        </code>
                                    </div>
                                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">{L("→ [<0/>, <1/>, <2/>] <3>Creates</3> new array", [
                                            <span className="text-yellow-600 dark:text-yellow-400">2</span>,
                                            <span className="text-yellow-600 dark:text-yellow-400">4</span>,
                                            <span className="text-yellow-600 dark:text-yellow-400">6</span>,
                                            __c => <span className="font-bold">{__c}</span>
                                        ])}</p>
                                </div>
                            </div>
                            <div className="bg-yellow-50 dark:bg-yellow-950/20 p-2 rounded-lg mt-2">
                                <p className="text-xs text-yellow-700 dark:text-yellow-300 flex items-start gap-1">
                                    <FaLightbulb className="text-yellow-500 shrink-0 mt-0.5" />
                                    <span>{L(
                                            "<0>Remember:</0> forEach() → do something | map() → transform and create a new array",
                                            [__c => <span className="font-semibold">{__c}</span>]
                                        )}</span>
                                </p>
                            </div>
                        </div>

                        {/* Filtering & Reducing */}
                        <div className="mt-4">
                            <h4 className="text-base font-bold text-gray-800 dark:text-white flex items-center gap-2">{L(
                                    "<0/>Filtering & Reducing",
                                    [<MdOutlineFilterList className="text-yellow-500" />]
                                )}</h4>
                            <div className="grid md:grid-cols-2 gap-3 mt-2">
                                <div className="bg-purple-50 dark:bg-purple-950/20 p-3 rounded-lg border border-purple-200 dark:border-purple-800/30">
                                    <p className="text-xs font-semibold text-purple-600 dark:text-purple-400">{L("filter() — keep matching items")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            <span className="text-blue-600 dark:text-blue-400">let</span> numbers = [<span className="text-yellow-600 dark:text-yellow-400">1</span>, <span className="text-yellow-600 dark:text-yellow-400">2</span>, <span className="text-yellow-600 dark:text-yellow-400">3</span>, <span className="text-yellow-600 dark:text-yellow-400">4</span>, <span className="text-yellow-600 dark:text-yellow-400">5</span>];<br />
                                            <span className="text-blue-600 dark:text-blue-400">let</span> even = numbers.<span className="text-purple-600 dark:text-purple-400">filter</span>(num =&gt; num % <span className="text-yellow-600 dark:text-yellow-400">2</span> === <span className="text-yellow-600 dark:text-yellow-400">0</span>);
                                        </code>
                                    </div>
                                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">→ [<span className="text-yellow-600 dark:text-yellow-400">2</span>, <span className="text-yellow-600 dark:text-yellow-400">4</span>]</p>
                                </div>
                                <div className="bg-amber-50 dark:bg-amber-950/20 p-3 rounded-lg border border-amber-200 dark:border-amber-800/30">
                                    <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">{L("reduce() — combine into one value")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            <span className="text-blue-600 dark:text-blue-400">let</span> numbers = [<span className="text-yellow-600 dark:text-yellow-400">10</span>, <span className="text-yellow-600 dark:text-yellow-400">20</span>, <span className="text-yellow-600 dark:text-yellow-400">30</span>];<br />
                                            <span className="text-blue-600 dark:text-blue-400">let</span> total = numbers.<span className="text-purple-600 dark:text-purple-400">reduce</span>((sum, num) =&gt; {`{`}<br />
                                            &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">return</span> sum + num;<br />
                                            {`}`}, <span className="text-yellow-600 dark:text-yellow-400">0</span>);
                                        </code>
                                    </div>
                                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">{L(
                                            "→ <0/> (many values → one value)",
                                            [<span className="text-yellow-600 dark:text-yellow-400">60</span>]
                                        )}</p>
                                </div>
                            </div>
                        </div>

                        {/* Copying & Changing */}
                        <div className="mt-4">
                            <h4 className="text-base font-bold text-gray-800 dark:text-white flex items-center gap-2">{L("<0/>Copying & Changing Arrays", [<FaCopy className="text-yellow-500" />])}</h4>
                            <div className="grid md:grid-cols-3 gap-3 mt-2">
                                <div className="bg-blue-50 dark:bg-blue-950/20 p-3 rounded-lg border border-blue-200 dark:border-blue-800/30">
                                    <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">{L("slice() — extract part")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            fruits.<span className="text-purple-600 dark:text-purple-400">slice</span>(<span className="text-yellow-600 dark:text-yellow-400">1</span>, <span className="text-yellow-600 dark:text-yellow-400">3</span>)
                                        </code>
                                    </div>
                                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">{L("⚠️ Doesn't change original")}</p>
                                </div>
                                <div className="bg-rose-50 dark:bg-rose-950/20 p-3 rounded-lg border border-rose-200 dark:border-rose-800/30">
                                    <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{L("splice() — add/remove")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            fruits.<span className="text-purple-600 dark:text-purple-400">splice</span>(<span className="text-yellow-600 dark:text-yellow-400">1</span>, <span className="text-yellow-600 dark:text-yellow-400">1</span>)
                                        </code>
                                    </div>
                                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">{L("⚠️ Changes original array")}</p>
                                </div>
                                <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-lg border border-emerald-200 dark:border-emerald-800/30">
                                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{L("sort() — sort items")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            fruits.<span className="text-purple-600 dark:text-purple-400">sort</span>()
                                        </code>
                                    </div>
                                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">{L("→ [\"Apple\", \"Banana\", \"Mango\"]")}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-emerald-50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                                <FaLightbulb className="text-emerald-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Array Methods Summary:</0> Use <1>push/pop</1> for end operations, <2>unshift/shift</2> for beginning, <3>map</3> for transformation, <4>filter</4> for selection, and <5>reduce</5> for combining.",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <span className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded text-emerald-700 dark:text-emerald-400 font-bold">push/pop</span>,
                                            <span className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded text-emerald-700 dark:text-emerald-400 font-bold">unshift/shift</span>,
                                            <span className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded text-emerald-700 dark:text-emerald-400 font-bold">map</span>,
                                            <span className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded text-emerald-700 dark:text-emerald-400 font-bold">filter</span>,
                                            <span className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded text-emerald-700 dark:text-emerald-400 font-bold">reduce</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. Objects */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        2
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Objects", [<FaObjectGroup className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("An object stores information using <0>key-value pairs</0>.", [
                                __c => <span className="font-semibold text-yellow-600 dark:text-yellow-400">{__c}</span>
                            ])}</p>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-blue-600 dark:text-blue-400">let</span> person = {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">name</span>: <span className="text-green-600 dark:text-green-400">"Ahmed"</span>,<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">age</span>: <span className="text-yellow-600 dark:text-yellow-400">20</span>,<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">city</span>: <span className="text-green-600 dark:text-green-400">"Mogadishu"</span><br />
                                {`}`};
                            </code>
                        </div>

                        <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30 mt-4">
                            <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">{L("<0/>Object Structure:", [<FaInfoCircle className="text-blue-500" />])}</h4>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                <code className="text-gray-800 dark:text-gray-200">
                                    <span className="text-blue-600 dark:text-blue-400">person</span><br />
                                    &nbsp;├── <span className="text-yellow-600 dark:text-yellow-400">name</span> → <span className="text-green-600 dark:text-green-400">"Ahmed"</span><br />
                                    &nbsp;├── <span className="text-yellow-600 dark:text-yellow-400">age</span> → <span className="text-yellow-600 dark:text-yellow-400">20</span><br />
                                    &nbsp;└── <span className="text-yellow-600 dark:text-yellow-400">city</span> → <span className="text-green-600 dark:text-green-400">"Mogadishu"</span>
                                </code>
                            </div>
                        </div>

                        {/* Accessing Values */}
                        <div className="mt-4">
                            <h4 className="text-base font-bold text-gray-800 dark:text-white flex items-center gap-2">{L("<0/>Access Values", [<FaSearch className="text-yellow-500" />])}</h4>
                            <div className="grid md:grid-cols-2 gap-3 mt-2">
                                <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-lg border border-emerald-200 dark:border-emerald-800/30">
                                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{L("Dot Notation")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            person.<span className="text-yellow-600 dark:text-yellow-400">name</span><br />
                                            person.<span className="text-yellow-600 dark:text-yellow-400">age</span>
                                        </code>
                                    </div>
                                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">→ <span className="text-green-600 dark:text-green-400">{L("\"Ahmed\"")}</span>, <span className="text-yellow-600 dark:text-yellow-400">20</span></p>
                                </div>
                                <div className="bg-purple-50 dark:bg-purple-950/20 p-3 rounded-lg border border-purple-200 dark:border-purple-800/30">
                                    <p className="text-xs font-semibold text-purple-600 dark:text-purple-400">{L("Bracket Notation")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            person[<span className="text-green-600 dark:text-green-400">"name"</span>]<br />
                                            person[<span className="text-green-600 dark:text-green-400">"age"</span>]
                                        </code>
                                    </div>
                                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">→ <span className="text-green-600 dark:text-green-400">{L("\"Ahmed\"")}</span>, <span className="text-yellow-600 dark:text-yellow-400">20</span></p>
                                </div>
                            </div>
                        </div>

                        {/* Modifying Objects */}
                        <div className="mt-4">
                            <h4 className="text-base font-bold text-gray-800 dark:text-white flex items-center gap-2">{L("<0/>Modify Objects", [<FaPaste className="text-yellow-500" />])}</h4>
                            <div className="grid md:grid-cols-3 gap-3 mt-2">
                                <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-lg border border-emerald-200 dark:border-emerald-800/30">
                                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{L("Change value")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            person.<span className="text-yellow-600 dark:text-yellow-400">age</span> = <span className="text-yellow-600 dark:text-yellow-400">21</span>;
                                        </code>
                                    </div>
                                </div>
                                <div className="bg-blue-50 dark:bg-blue-950/20 p-3 rounded-lg border border-blue-200 dark:border-blue-800/30">
                                    <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">{L("Add property")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            person.<span className="text-yellow-600 dark:text-yellow-400">country</span> = <span className="text-green-600 dark:text-green-400">"Somalia"</span>;
                                        </code>
                                    </div>
                                </div>
                                <div className="bg-rose-50 dark:bg-rose-950/20 p-3 rounded-lg border border-rose-200 dark:border-rose-800/30">
                                    <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{L("Delete property")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            <span className="text-purple-600 dark:text-purple-400">delete</span> person.<span className="text-yellow-600 dark:text-yellow-400">city</span>;
                                        </code>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Object Methods */}
                        <div className="mt-4">
                            <h4 className="text-base font-bold text-gray-800 dark:text-white flex items-center gap-2">{L("<0/>Object Methods", [<FaCode className="text-yellow-500" />])}</h4>
                            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L("An object can also contain functions:")}</p>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                <code className="text-gray-800 dark:text-gray-200">
                                    <span className="text-blue-600 dark:text-blue-400">let</span> person = {`{`}<br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">name</span>: <span className="text-green-600 dark:text-green-400">"Ahmed"</span>,<br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">greet</span>() {`{`}<br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"Hello!"</span>);<br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;{`}`}<br />
                                    {`}`};<br /><br />
                                    person.<span className="text-purple-600 dark:text-purple-400">greet</span>();
                                </code>
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Output:")}</p>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 font-mono text-sm text-emerald-600 dark:text-emerald-400 border border-gray-200 dark:border-gray-700">
                                <code>Hello!</code>
                            </div>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaLightbulb className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Key Point:</0> Objects are great for storing related data. Use <1>dot notation</1> when you know the property name, and <2>bracket notation</2> when the property name is dynamic.",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">dot notation</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">bracket notation</span>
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

export default ArraysObjects;