import { FaTimesCircle, FaLightbulb, FaCode, FaArrowRight, FaBox, FaBoxOpen, FaFileExport, FaFileImport, FaQuoteRight, FaQuoteLeft, FaLayerGroup } from 'react-icons/fa';
import { MdOutlineDataArray, MdOutlinePerson, MdOutlineViewModule } from 'react-icons/md';
import { 
    IoLogoJavascript 
} from 'react-icons/io5';

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/javascript.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const ModernJavaScript = () => {
    return (
        <div id="modern-javascript" className="max-w-5xl mx-auto p-4 md:p-6 space-y-8">
            {/* Header Section */}
            <header className="border-b border-gray-200 dark:border-gray-800 pb-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-yellow-600 text-white flex items-center justify-center text-2xl shadow-lg shadow-yellow-500/30">
                        <IoLogoJavascript />
                    </div>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{L("Modern JavaScript")}</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{L("Destructuring · Spread & Rest · Template Literals · Modules")}</p>
                    </div>
                </div>
            </header>

            {/* Introduction Section */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <div className="flex-1">
                        <p className="text-base text-gray-600 dark:text-gray-300 leading-relaxed flex items-start gap-2">
                            <FaCode className="text-yellow-500 mt-1 shrink-0" />
                            <span>{L(
                                    "Modern JavaScript means the newer features added to JavaScript, especially from <0>ES6 (2015)</0> onward.",
                                    [
                                        __c => <span className="font-semibold text-yellow-600 dark:text-yellow-400">{__c}</span>
                                    ]
                                )}</span>
                        </p>
                        <p className="text-base text-gray-600 dark:text-gray-300 leading-relaxed mt-2 flex items-start gap-2">
                            <FaArrowRight className="text-yellow-500 mt-1 shrink-0" />
                            <span>{L("We'll focus on the four topics you listed.")}</span>
                        </p>
                    </div>
                </div>
            </section>

            {/* 1. Destructuring */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        1
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Destructuring", [<MdOutlineDataArray className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L(
                            "Destructuring lets you take values out of arrays or objects and put them into variables easily."
                        )}</p>

                        {/* Array Destructuring */}
                        <div className="mt-4">
                            <h4 className="text-base font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">{L(
                                    "<0/>Array Destructuring",
                                    [<MdOutlineDataArray className="text-blue-500" />]
                                )}</h4>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                <code className="text-gray-800 dark:text-gray-200">
                                    <span className="text-purple-600 dark:text-purple-400">const</span> fruits = [<span className="text-green-600 dark:text-green-400">"Apple"</span>, <span className="text-green-600 dark:text-green-400">"Banana"</span>, <span className="text-green-600 dark:text-green-400">"Mango"</span>];<br /><br />
                                    <span className="text-purple-600 dark:text-purple-400">const</span> [first, second, third] = fruits;<br /><br />
                                    <span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(first);  <span className="text-gray-500">// Apple</span><br />
                                    <span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(second); <span className="text-gray-500">// Banana</span>
                                </code>
                            </div>

                            <div className="bg-rose-50 dark:bg-rose-950/20 p-4 rounded-xl border border-rose-200 dark:border-rose-800/30 mt-2">
                                <p className="text-sm font-semibold text-rose-700 dark:text-rose-400 flex items-center gap-2">{L(
                                        "<0/>Without destructuring:",
                                        [<FaTimesCircle className="text-rose-500" />]
                                    )}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-purple-600 dark:text-purple-400">const</span> first = fruits[<span className="text-yellow-600 dark:text-yellow-400">0</span>];<br />
                                        <span className="text-purple-600 dark:text-purple-400">const</span> second = fruits[<span className="text-yellow-600 dark:text-yellow-400">1</span>];
                                    </code>
                                </div>
                            </div>
                        </div>

                        {/* Object Destructuring */}
                        <div className="mt-4">
                            <h4 className="text-base font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">{L(
                                    "<0/>Object Destructuring",
                                    [<MdOutlinePerson className="text-emerald-500" />]
                                )}</h4>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                <code className="text-gray-800 dark:text-gray-200">
                                    <span className="text-purple-600 dark:text-purple-400">const</span> person = {`{`}<br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">name</span>: <span className="text-green-600 dark:text-green-400">"Ahmed"</span>,<br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">age</span>: <span className="text-yellow-600 dark:text-yellow-400">20</span><br />
                                    {`}`};<br /><br />
                                    <span className="text-purple-600 dark:text-purple-400">const</span>{" { name, age } = person;"}<br /><br />
                                    <span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(name); <span className="text-gray-500">// Ahmed</span><br />
                                    <span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(age);  <span className="text-gray-500">// 20</span>
                                </code>
                            </div>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaLightbulb className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Remember:</0> Destructuring = take values out easily.",
                                        [__c => <span className="font-semibold">{__c}</span>]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. Spread & Rest */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        2
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Spread & Rest", [<FaBoxOpen className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("They both use <0>...</0>, but they do different jobs.", [
                                <span className="font-mono bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded text-yellow-600 dark:text-yellow-400 font-bold">...</span>
                            ])}</p>

                        <div className="grid md:grid-cols-2 gap-4 mt-3">
                            {/* Spread */}
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <h4 className="text-lg font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">{L("<0/>Spread ...", [<FaBoxOpen className="text-blue-500" />])}</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300">{L("Spread opens/unpacks values.")}</p>

                                <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mt-2">{L("Array:")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-purple-600 dark:text-purple-400">const</span> numbers1 = [<span className="text-yellow-600 dark:text-yellow-400">1</span>, <span className="text-yellow-600 dark:text-yellow-400">2</span>, <span className="text-yellow-600 dark:text-yellow-400">3</span>];<br />
                                        <span className="text-purple-600 dark:text-purple-400">const</span> numbers2 = [<span className="text-yellow-600 dark:text-yellow-400">...</span>numbers1, <span className="text-yellow-600 dark:text-yellow-400">4</span>, <span className="text-yellow-600 dark:text-yellow-400">5</span>];<br /><br />
                                        <span className="text-gray-500">// [1, 2, 3, 4, 5]</span>
                                    </code>
                                </div>

                                <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mt-2">{L("Object:")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-purple-600 dark:text-purple-400">const</span> person = {`{`} name: <span className="text-green-600 dark:text-green-400">"Ahmed"</span>, age: <span className="text-yellow-600 dark:text-yellow-400">20</span> {`}`};<br />
                                        <span className="text-purple-600 dark:text-purple-400">const</span> updatedPerson = {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">...</span>person,<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;age: <span className="text-yellow-600 dark:text-yellow-400">21</span><br />
                                        {`}`};
                                    </code>
                                </div>
                            </div>

                            {/* Rest */}
                            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/30">
                                <h4 className="text-lg font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">{L("<0/>Rest ...", [<FaBox className="text-emerald-500" />])}</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300">{L("Rest collects multiple values into one array.")}</p>

                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">add</span>(<span className="text-yellow-600 dark:text-yellow-400">...</span>numbers) {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;console.log(numbers);<br />
                                        {`}`}<br /><br />
                                        <span className="text-blue-600 dark:text-blue-400">add</span>(<span className="text-yellow-600 dark:text-yellow-400">10</span>, <span className="text-yellow-600 dark:text-yellow-400">20</span>, <span className="text-yellow-600 dark:text-yellow-400">30</span>);<br />
                                        <span className="text-gray-500">// [10, 20, 30]</span>
                                    </code>
                                </div>

                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-purple-600 dark:text-purple-400">const</span> [first, <span className="text-yellow-600 dark:text-yellow-400">...</span>others] = [<span className="text-yellow-600 dark:text-yellow-400">1</span>, <span className="text-yellow-600 dark:text-yellow-400">2</span>, <span className="text-yellow-600 dark:text-yellow-400">3</span>, <span className="text-yellow-600 dark:text-yellow-400">4</span>];<br /><br />
                                        <span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(first);  <span className="text-gray-500">// 1</span><br />
                                        <span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(others); <span className="text-gray-500">// [2, 3, 4]</span>
                                    </code>
                                </div>
                            </div>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaLightbulb className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Easy way to remember:</0><1/><2>... Spread</2> → unpack<3/><4>... Rest</4> → collect",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 text-sm font-bold">... Spread</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 text-sm font-bold">... Rest</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. Template Literals */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        3
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Template Literals", [<FaQuoteRight className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L(
                                "Template literals make it easier to create strings and insert variables. Use backticks <0>`</0> instead of quotes.",
                                [
                                    <span className="font-mono bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded text-yellow-600 dark:text-yellow-400 font-bold">`</span>
                                ]
                            )}</p>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-purple-600 dark:text-purple-400">const</span> name = <span className="text-green-600 dark:text-green-400">"Ahmed"</span>;<br />
                                <span className="text-purple-600 dark:text-purple-400">const</span> age = <span className="text-yellow-600 dark:text-yellow-400">20</span>;<br /><br />
                                <span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">{`\`My name is \${name} and I am \${age} years old.\``}</span>);
                            </code>
                        </div>

                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-3">{L("Output:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 font-mono text-sm text-emerald-600 dark:text-emerald-400 border border-gray-200 dark:border-gray-700">
                            <code>My name is Ahmed and I am 20 years old.</code>
                        </div>

                        <div className="bg-rose-50 dark:bg-rose-950/20 p-4 rounded-xl border border-rose-200 dark:border-rose-800/30 mt-4">
                            <p className="text-sm font-semibold text-rose-700 dark:text-rose-400 flex items-center gap-2">{L(
                                    "<0/>Without template literals:",
                                    [<FaTimesCircle className="text-rose-500" />]
                                )}</p>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                <code className="text-gray-800 dark:text-gray-200">
                                    console.log(<span className="text-green-600 dark:text-green-400">"My name is "</span> + name + <span className="text-green-600 dark:text-green-400">" and I am "</span> + age + <span className="text-green-600 dark:text-green-400">" years old."</span>);
                                </code>
                            </div>
                        </div>

                        <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30 mt-4">
                            <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">{L("<0/>Multi-line strings", [<FaQuoteLeft className="text-blue-500" />])}</h4>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                <code className="text-gray-800 dark:text-gray-200">
                                    <span className="text-purple-600 dark:text-purple-400">const</span> message = <span className="text-green-600 dark:text-green-400">`</span><br />
                                    <span className="text-green-600 dark:text-green-400">&nbsp;&nbsp;Hello Ahmed,</span><br />
                                    <span className="text-green-600 dark:text-green-400">&nbsp;&nbsp;Welcome to JavaScript!</span><br />
                                    <span className="text-green-600 dark:text-green-400">`</span>;
                                </code>
                            </div>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaLightbulb className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Remember:</0> <1>Hello ${name}</1> = put a variable directly inside a string.",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">{`Hello \${name}`}</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4. Modules */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        4
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Modules", [<MdOutlineViewModule className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("Modules allow you to split JavaScript into separate files.")}</p>

                        <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30 mt-3">
                            <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400">{L("Project Structure:")}</h4>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                <code className="text-gray-800 dark:text-gray-200">
                                    project/<br />
                                    ├── main.js<br />
                                    └── math.js
                                </code>
                            </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4 mt-4">
                            {/* math.js */}
                            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/30">
                                <h4 className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">{L("<0/>math.js (export)", [<FaFileExport className="text-emerald-500" />])}</h4>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-purple-600 dark:text-purple-400">export</span> <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">add</span>(a, b) {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">return</span> a + b;<br />
                                        {`}`}
                                    </code>
                                </div>
                            </div>

                            {/* main.js */}
                            <div className="bg-purple-50 dark:bg-purple-950/20 p-4 rounded-xl border border-purple-200 dark:border-purple-800/30">
                                <h4 className="text-sm font-bold text-purple-600 dark:text-purple-400 flex items-center gap-2">{L("<0/>main.js (import)", [<FaFileImport className="text-purple-500" />])}</h4>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-purple-600 dark:text-purple-400">import</span> {`{ add }`} <span className="text-purple-600 dark:text-purple-400">from</span> <span className="text-green-600 dark:text-green-400">"./math.js"</span>;<br /><br />
                                        <span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-blue-600 dark:text-blue-400">add</span>(<span className="text-yellow-600 dark:text-yellow-400">5</span>, <span className="text-yellow-600 dark:text-yellow-400">3</span>));<br />
                                        <span className="text-gray-500">// 8</span>
                                    </code>
                                </div>
                            </div>
                        </div>

                        <div className="mt-4">
                            <h4 className="text-base font-bold text-gray-800 dark:text-white">{L("Export & Import")}</h4>
                            <div className="grid md:grid-cols-2 gap-3 mt-2">
                                <div className="bg-blue-50 dark:bg-blue-950/20 p-3 rounded-lg border border-blue-200 dark:border-blue-800/30">
                                    <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1">{L("<0/> export", [<FaFileExport className="text-blue-500" />])}</p>
                                    <p className="text-xs text-gray-600 dark:text-gray-300">{L("Makes something available to other files:")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            <span className="text-purple-600 dark:text-purple-400">export</span> <span className="text-purple-600 dark:text-purple-400">const</span> name = <span className="text-green-600 dark:text-green-400">"Ahmed"</span>;
                                        </code>
                                    </div>
                                </div>
                                <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-lg border border-emerald-200 dark:border-emerald-800/30">
                                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">{L("<0/> import", [<FaFileImport className="text-emerald-500" />])}</p>
                                    <p className="text-xs text-gray-600 dark:text-gray-300">{L("Brings it into another file:")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            <span className="text-purple-600 dark:text-purple-400">import</span> {`{ name }`} <span className="text-purple-600 dark:text-purple-400">from</span> <span className="text-green-600 dark:text-green-400">"./user.js"</span>;
                                        </code>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="mt-4">
                            <h4 className="text-base font-bold text-amber-600 dark:text-amber-400 flex items-center gap-2">{L("<0/>Default Export", [<FaLayerGroup className="text-amber-500" />])}</h4>
                            <p className="text-sm text-gray-600 dark:text-gray-300">{L("You can also have a default export:")}</p>
                            <div className="grid md:grid-cols-2 gap-3 mt-2">
                                <div className="bg-amber-50 dark:bg-amber-950/20 p-3 rounded-lg border border-amber-200 dark:border-amber-800/30">
                                    <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">{L("Export (greet.js)")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            <span className="text-purple-600 dark:text-purple-400">export default</span> <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">greet</span>() {`{`}<br />
                                            &nbsp;&nbsp;&nbsp;&nbsp;console.log(<span className="text-green-600 dark:text-green-400">"Hello!"</span>);<br />
                                            {`}`}
                                        </code>
                                    </div>
                                </div>
                                <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-lg border border-emerald-200 dark:border-emerald-800/30">
                                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{L("Import (main.js)")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            <span className="text-purple-600 dark:text-purple-400">import</span> greet <span className="text-purple-600 dark:text-purple-400">from</span> <span className="text-green-600 dark:text-green-400">"./greet.js"</span>;<br /><br />
                                            greet();
                                        </code>
                                    </div>
                                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">{L("Notice that the default import doesn't need <0>{}</0>.", [
                                            <span className="font-mono bg-gray-200 dark:bg-gray-700 px-1 py-0.5 rounded text-purple-600 dark:text-purple-400">{ `{}` }</span>
                                        ])}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaLightbulb className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Key Point:</0> Use <1>export</1> to share code, <2>import</2> to use it. Default exports don't need <3>{}</3>.",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">export</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">import</span>,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">{ `{}` }</span>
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

export default ModernJavaScript;