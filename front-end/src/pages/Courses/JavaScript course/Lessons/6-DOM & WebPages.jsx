import { FaCheckCircle, FaTimesCircle, FaLightbulb, FaArrowRight, FaMousePointer, FaKeyboard, FaWindowMaximize, FaPlus, FaMinus, FaEdit, FaPalette, FaFileCode, FaBolt, FaHashtag, FaTag, FaHtml5 } from 'react-icons/fa';
import { FaWpforms } from "react-icons/fa6";
import { MdOutlineTextFields, MdOutlineEvent, MdOutlineTouchApp, MdOutlineViewModule } from 'react-icons/md';
import {
    IoLogoJavascript
} from 'react-icons/io5';

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/javascript.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const DOMAndWebPages = () => {
    return (
        <div id="dom-web-pages" className="max-w-5xl mx-auto p-4 md:p-6 space-y-8">
            {/* Header Section */}
            <header className="border-b border-gray-200 dark:border-gray-800 pb-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-yellow-600 text-white flex items-center justify-center text-2xl shadow-lg shadow-yellow-500/30">
                        <IoLogoJavascript />
                    </div>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{L("DOM & Web Pages")}</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{L("Selecting Elements · Events · Forms · Creating Elements · Event Bubbling")}</p>
                    </div>
                </div>
            </header>

            {/* Introduction Section */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-lg hover:shadow-xl shadow-teal-500/30 transition-shadow ">
                <div className="flex items-start gap-3">
                    <div className="flex-1">
                        <p className="text-base text-gray-600 dark:text-gray-300 leading-relaxed flex items-start gap-2">
                            <FaFileCode className="text-yellow-500 mt-1 shrink-0" />
                            <span className="inline-block px-6 py-4 font-medium text-base leading-relaxed">{L(
                                    "<0>DOM</0> <1>(Document Object Model)</1> is a programming interface that allows JavaScript to <2>interact with</2>, <3>modify</3>, and <4>manipulate</4> HTML elements on a web page.",
                                    [
                                        __c => <strong className="font-bold text-black dark:text-white">{__c}</strong>,
                                        __c => <span className='text-black dark:text-white'>{__c}</span>,
                                        __c => <span className="text-yellow-300 font-semibold">{__c}</span>,
                                        __c => <span className="text-green-300 font-semibold">{__c}</span>,
                                        __c => <span className="text-pink-300 font-semibold">{__c}</span>
                                    ]
                                )}</span>
                        </p>
                    </div>
                </div>
            </section>

            {/* 1. Selecting HTML Elements */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-lg hover:shadow-xl shadow-teal-500/30 transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        1
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Selecting HTML Elements", [<FaHashtag className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("There are 5 main ways you should know:")}</p>

                        <div className="space-y-3 mt-3">
                            {/* ① getElementById */}
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <div className="flex items-center gap-2">
                                    <span className="text-lg font-bold text-blue-600 dark:text-blue-400">①</span>
                                    <h4 className="text-base font-bold text-blue-600 dark:text-blue-400">{L("getElementById()")}</h4>
                                </div>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L("Selects one element by its id.")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">const</span> title = document.<span className="text-purple-600 dark:text-purple-400">getElementById</span>(<span className="text-green-600 dark:text-green-400">"title"</span>);
                                    </code>
                                </div>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-gray-500">{`// HTML: <h1 id="title">Hello</h1>`}</span>
                                    </code>
                                </div>
                            </div>

                            {/* ② getElementsByClassName */}
                            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/30">
                                <div className="flex items-center gap-2">
                                    <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">②</span>
                                    <h4 className="text-base font-bold text-emerald-600 dark:text-emerald-400">{L("getElementsByClassName()")}</h4>
                                </div>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L(
                                        "Selects elements by their class name. Returns an <0>HTMLCollection</0>.",
                                        [
                                            <span className="font-mono bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded text-emerald-600 dark:text-emerald-400">HTMLCollection</span>
                                        ]
                                    )}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">const</span> boxes = document.<span className="text-purple-600 dark:text-purple-400">getElementsByClassName</span>(<span className="text-green-600 dark:text-green-400">"box"</span>);
                                    </code>
                                </div>
                            </div>

                            {/* ③ getElementsByTagName */}
                            <div className="bg-purple-50 dark:bg-purple-950/20 p-4 rounded-xl border border-purple-200 dark:border-purple-800/30">
                                <div className="flex items-center gap-2">
                                    <span className="text-lg font-bold text-purple-600 dark:text-purple-400">③</span>
                                    <h4 className="text-base font-bold text-purple-600 dark:text-purple-400">{L("getElementsByTagName()")}</h4>
                                </div>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L("Selects elements by their HTML tag. Returns an <0>HTMLCollection</0>.", [
                                        <span className="font-mono bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded text-purple-600 dark:text-purple-400">HTMLCollection</span>
                                    ])}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">const</span> paragraphs = document.<span className="text-purple-600 dark:text-purple-400">getElementsByTagName</span>(<span className="text-green-600 dark:text-green-400">"p"</span>);
                                    </code>
                                </div>
                            </div>

                            {/* ④ querySelector */}
                            <div className="bg-amber-50 dark:bg-amber-950/20 p-4 rounded-xl border border-amber-200 dark:border-amber-800/30">
                                <div className="flex items-center gap-2">
                                    <span className="text-lg font-bold text-amber-600 dark:text-amber-400">④</span>
                                    <h4 className="text-base font-bold text-amber-600 dark:text-amber-400">{L("querySelector()")}</h4>
                                </div>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L(
                                    "Selects the first matching element using a CSS selector. This is very flexible."
                                )}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">const</span> title = document.<span className="text-purple-600 dark:text-purple-400">querySelector</span>(<span className="text-green-600 dark:text-green-400">"#title"</span>);<br />
                                        <span className="text-blue-600 dark:text-blue-400">const</span> box = document.<span className="text-purple-600 dark:text-purple-400">querySelector</span>(<span className="text-green-600 dark:text-green-400">".box"</span>);<br />
                                        <span className="text-blue-600 dark:text-blue-400">const</span> paragraph = document.<span className="text-purple-600 dark:text-purple-400">querySelector</span>(<span className="text-green-600 dark:text-green-400">"p"</span>);
                                    </code>
                                </div>
                            </div>

                            {/* ⑤ querySelectorAll */}
                            <div className="bg-rose-50 dark:bg-rose-950/20 p-4 rounded-xl border border-rose-200 dark:border-rose-800/30">
                                <div className="flex items-center gap-2">
                                    <span className="text-lg font-bold text-rose-600 dark:text-rose-400">⑤</span>
                                    <h4 className="text-base font-bold text-rose-600 dark:text-rose-400">{L("querySelectorAll()")}</h4>
                                </div>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L("Selects all matching elements. Returns a <0>NodeList</0>.", [
                                        <span className="font-mono bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded text-rose-600 dark:text-rose-400">NodeList</span>
                                    ])}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">const</span> boxes = document.<span className="text-purple-600 dark:text-purple-400">querySelectorAll</span>(<span className="text-green-600 dark:text-green-400">".box"</span>);
                                    </code>
                                </div>
                            </div>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaLightbulb className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Remember:</0><1/><2>getElementById()</2> → one ID<3/><4>getElementsByClassName()</4> → class(es)<5/><6>getElementsByTagName()</6> → tag(s)<7/><8>querySelector()</8> → first CSS match<9/><10>querySelectorAll()</10> → all CSS matches",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 text-xs">getElementById()</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 text-xs">getElementsByClassName()</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 text-xs">getElementsByTagName()</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 text-xs">querySelector()</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 text-xs">querySelectorAll()</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>

                        <div className="bg-emerald-50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-4 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                                <FaCheckCircle className="text-emerald-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Most important in modern JavaScript:</0> <1>querySelector()</1> and <2>querySelectorAll()</2>.",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <span className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded text-emerald-700 dark:text-emerald-400 font-bold">querySelector()</span>,
                                            <span className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded text-emerald-700 dark:text-emerald-400 font-bold">querySelectorAll()</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. Changing Text & HTML */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-lg hover:shadow-xl shadow-pink-500/30 transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        2
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L(
                                "<0/>Changing Text & HTML",
                                [<MdOutlineTextFields className="text-yellow-500" />]
                            )}</h3>

                        <div className="grid md:grid-cols-2 gap-4 mt-3">
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <h4 className="text-base font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">{L("<0/>textContent", [<FaEdit className="text-blue-500" />])}</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L("Changes text only:")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        title.<span className="text-purple-600 dark:text-purple-400">textContent</span> = <span className="text-green-600 dark:text-green-400">"Welcome!"</span>;
                                    </code>
                                </div>
                            </div>
                            <div className="bg-amber-50 dark:bg-amber-950/20 p-4 rounded-xl border border-amber-200 dark:border-amber-800/30">
                                <h4 className="text-base font-bold text-amber-600 dark:text-amber-400 flex items-center gap-2">{L("<0/>innerHTML", [<FaHtml5 className="text-amber-500" />])}</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L("Changes HTML content:")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        title.<span className="text-purple-600 dark:text-purple-400">innerHTML</span> = <span className="text-green-600 dark:text-green-400">"&lt;span&gt;Hello&lt;/span&gt;"</span>;
                                    </code>
                                </div>
                                <div className="bg-rose-50 dark:bg-rose-950/20 border-l-4 border-rose-500 p-2 rounded-r-xl mt-2">
                                    <p className="text-xs text-rose-700 dark:text-rose-300 flex items-start gap-1">
                                        <FaTimesCircle className="text-rose-500 shrink-0 mt-0.5" />
                                        <span>{L(
                                                "<0>⚠️ Warning:</0> Don't put untrusted user input into innerHTML, because it can create security problems.",
                                                [__c => <span className="font-semibold">{__c}</span>]
                                            )}</span>
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. Changing Styles */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-lg hover:shadow-xl shadow-emerald-500/30 transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        3
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Changing Styles", [<FaPalette className="text-yellow-500" />])}</h3>

                        <div className="grid md:grid-cols-2 gap-4 mt-3">
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <h4 className="text-base font-bold text-blue-600 dark:text-blue-400">{L("Direct Styles")}</h4>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        title.<span className="text-purple-600 dark:text-purple-400">style</span>.<span className="text-yellow-600 dark:text-yellow-400">color</span> = <span className="text-green-600 dark:text-green-400">"red"</span>;<br />
                                        title.<span className="text-purple-600 dark:text-purple-400">style</span>.<span className="text-yellow-600 dark:text-yellow-400">fontSize</span> = <span className="text-green-600 dark:text-green-400">"30px"</span>;
                                    </code>
                                </div>
                            </div>
                            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/30">
                                <h4 className="text-base font-bold text-emerald-600 dark:text-emerald-400">{L("Classes — usually better")}</h4>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        title.<span className="text-purple-600 dark:text-purple-400">classList</span>.<span className="text-yellow-600 dark:text-yellow-400">add</span>(<span className="text-green-600 dark:text-green-400">"active"</span>);<br />
                                        title.<span className="text-purple-600 dark:text-purple-400">classList</span>.<span className="text-yellow-600 dark:text-yellow-400">remove</span>(<span className="text-green-600 dark:text-green-400">"active"</span>);<br />
                                        title.<span className="text-purple-600 dark:text-purple-400">classList</span>.<span className="text-yellow-600 dark:text-yellow-400">toggle</span>(<span className="text-green-600 dark:text-green-400">"active"</span>);<br />
                                        title.<span className="text-purple-600 dark:text-purple-400">classList</span>.<span className="text-yellow-600 dark:text-yellow-400">contains</span>(<span className="text-green-600 dark:text-green-400">"active"</span>);
                                    </code>
                                </div>
                            </div>
                        </div>

                        <div className="mt-3">
                            <h4 className="text-base font-bold text-gray-800 dark:text-white">{L("Attributes")}</h4>
                            <div className="grid md:grid-cols-2 gap-3 mt-2">
                                <div className="bg-gray-50 dark:bg-gray-900/50 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                                    <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">{L("Set attribute")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            image.<span className="text-purple-600 dark:text-purple-400">setAttribute</span>(<span className="text-green-600 dark:text-green-400">"src"</span>, <span className="text-green-600 dark:text-green-400">"photo.jpg"</span>);
                                        </code>
                                    </div>
                                </div>
                                <div className="bg-gray-50 dark:bg-gray-900/50 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                                    <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">{L("Get attribute")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            image.<span className="text-purple-600 dark:text-purple-400">getAttribute</span>(<span className="text-green-600 dark:text-green-400">"src"</span>);
                                        </code>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4. Events */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-lg hover:shadow-xl shadow-yellow-500/30 transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        4
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Events", [<MdOutlineEvent className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L(
                            "An event is something that happens on a webpage. There are many events you should know:"
                        )}</p>

                        <div className="grid md:grid-cols-2 gap-4 mt-3">
                            {/* Mouse Events */}
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <h4 className="text-base font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">{L("<0/>🖱️ Mouse Events", [<FaMousePointer className="text-blue-500" />])}</h4>
                                <div className="flex flex-wrap gap-1 mt-2">
                                    {['click', 'dblclick', 'mousedown', 'mouseup', 'mousemove', 'mouseenter', 'mouseleave', 'mouseover', 'mouseout'].map((event) => (
                                        <span key={event} className="text-xs bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800/50 font-mono">
                                            {event}
                                        </span>
                                    ))}
                                </div>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        button.<span className="text-purple-600 dark:text-purple-400">addEventListener</span>(<span className="text-green-600 dark:text-green-400">"click"</span>, () =&gt; {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;console.log(<span className="text-green-600 dark:text-green-400">"Clicked!"</span>);<br />
                                        {`}`});
                                    </code>
                                </div>
                            </div>

                            {/* Keyboard Events */}
                            <div className="bg-purple-50 dark:bg-purple-950/20 p-4 rounded-xl border border-purple-200 dark:border-purple-800/30">
                                <h4 className="text-base font-bold text-purple-600 dark:text-purple-400 flex items-center gap-2">{L("<0/>⌨️ Keyboard Events", [<FaKeyboard className="text-purple-500" />])}</h4>
                                <div className="flex gap-2 mt-2">
                                    <span className="text-xs bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded border border-purple-200 dark:border-purple-800/50 font-mono">keydown</span>
                                    <span className="text-xs bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded border border-purple-200 dark:border-purple-800/50 font-mono">keyup</span>
                                </div>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        document.<span className="text-purple-600 dark:text-purple-400">addEventListener</span>(<span className="text-green-600 dark:text-green-400">"keydown"</span>, (event) =&gt; {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;console.log(event.<span className="text-yellow-600 dark:text-yellow-400">key</span>);<br />
                                        {`}`});
                                    </code>
                                </div>
                            </div>

                            {/* Form Events */}
                            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/30">
                                <h4 className="text-base font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">{L("<0/>📝 Form/Input Events", [<FaWpforms className="text-emerald-500" />])}</h4>
                                <div className="flex flex-wrap gap-1 mt-2">
                                    {['input', 'change', 'submit', 'focus', 'blur'].map((event) => (
                                        <span key={event} className="text-xs bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800/50 font-mono">
                                            {event}
                                        </span>
                                    ))}
                                </div>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        input.<span className="text-purple-600 dark:text-purple-400">addEventListener</span>(<span className="text-green-600 dark:text-green-400">"input"</span>, () =&gt; {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;console.log(input.<span className="text-yellow-600 dark:text-yellow-400">value</span>);<br />
                                        {`}`});
                                    </code>
                                </div>
                            </div>

                            {/* Window Events */}
                            <div className="bg-amber-50 dark:bg-amber-950/20 p-4 rounded-xl border border-amber-200 dark:border-amber-800/30">
                                <h4 className="text-base font-bold text-amber-600 dark:text-amber-400 flex items-center gap-2">{L(
                                        "<0/>🌐 Page/Window Events",
                                        [<FaWindowMaximize className="text-amber-500" />]
                                    )}</h4>
                                <div className="flex flex-wrap gap-1 mt-2">
                                    {['load', 'DOMContentLoaded', 'resize', 'scroll'].map((event) => (
                                        <span key={event} className="text-xs bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800/50 font-mono">
                                            {event}
                                        </span>
                                    ))}
                                </div>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        window.<span className="text-purple-600 dark:text-purple-400">addEventListener</span>(<span className="text-green-600 dark:text-green-400">"resize"</span>, () =&gt; {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;console.log(<span className="text-green-600 dark:text-green-400">"Window resized"</span>);<br />
                                        {`}`});
                                    </code>
                                </div>
                            </div>

                            {/* Touch Events */}
                            <div className="col-span-full bg-rose-50 dark:bg-rose-950/20 p-4 rounded-xl border border-rose-200 dark:border-rose-800/30">
                                <h4 className="text-base font-bold text-rose-600 dark:text-rose-400 flex items-center gap-2">{L("<0/>📱 Touch Events", [<MdOutlineTouchApp className="text-rose-500" />])}</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L("Useful when working with touch devices.")}</p>
                                <div className="flex gap-2 mt-2">
                                    {['touchstart', 'touchmove', 'touchend'].map((event) => (
                                        <span key={event} className="text-xs bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 px-2 py-0.5 rounded border border-rose-200 dark:border-rose-800/50 font-mono">
                                            {event}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5. Event Object */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-lg hover:shadow-xl shadow-blue-500/30 transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        5
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Event Object", [<FaBolt className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("Events give you information about what happened.")}</p>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                button.<span className="text-purple-600 dark:text-purple-400">addEventListener</span>(<span className="text-green-600 dark:text-green-400">"click"</span>, (<span className="text-yellow-600 dark:text-yellow-400">event</span>) =&gt; {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;console.log(<span className="text-yellow-600 dark:text-yellow-400">event</span>);<br />
                                {`}`});
                            </code>
                        </div>

                        <div className="grid md:grid-cols-3 gap-3 mt-3">
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-3 rounded-lg border border-blue-200 dark:border-blue-800/30">
                                <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">{L("event.target")}</p>
                                <p className="text-xs text-gray-600 dark:text-gray-300">{L("The element that triggered the event")}</p>
                            </div>
                            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-lg border border-emerald-200 dark:border-emerald-800/30">
                                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{L("event.type")}</p>
                                <p className="text-xs text-gray-600 dark:text-gray-300">{L("The type of event (e.g., \"click\")")}</p>
                            </div>
                            <div className="bg-purple-50 dark:bg-purple-950/20 p-3 rounded-lg border border-purple-200 dark:border-purple-800/30">
                                <p className="text-xs font-semibold text-purple-600 dark:text-purple-400">{L("event.key")}</p>
                                <p className="text-xs text-gray-600 dark:text-gray-300">{L("The key pressed (for keyboard events)")}</p>
                            </div>
                        </div>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                input.<span className="text-purple-600 dark:text-purple-400">addEventListener</span>(<span className="text-green-600 dark:text-green-400">"keydown"</span>, (event) =&gt; {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;console.log(event.<span className="text-yellow-600 dark:text-yellow-400">key</span>);<br />
                                {`}`});
                            </code>
                        </div>
                    </div>
                </div>
            </section>

            {/* 6. Buttons */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-lg hover:shadow-xl shadow-lime-500/30 transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        6
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Buttons", [<FaTag className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("A button commonly uses the <0>click</0> event:", [
                                <span className="font-mono bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded text-yellow-600 dark:text-yellow-400 font-bold">click</span>
                            ])}</p>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-blue-600 dark:text-blue-400">const</span> button = document.<span className="text-purple-600 dark:text-purple-400">querySelector</span>(<span className="text-green-600 dark:text-green-400">"#btn"</span>);<br /><br />
                                button.<span className="text-purple-600 dark:text-purple-400">addEventListener</span>(<span className="text-green-600 dark:text-green-400">"click"</span>, () =&gt; {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;console.log(<span className="text-green-600 dark:text-green-400">"Button clicked!"</span>);<br />
                                {`}`});
                            </code>
                        </div>

                        <div className="grid md:grid-cols-2 gap-3 mt-3">
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-3 rounded-lg border border-blue-200 dark:border-blue-800/30">
                                <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">{L("Change button text")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        button.<span className="text-purple-600 dark:text-purple-400">textContent</span> = <span className="text-green-600 dark:text-green-400">"Done"</span>;
                                    </code>
                                </div>
                            </div>
                            <div className="bg-purple-50 dark:bg-purple-950/20 p-3 rounded-lg border border-purple-200 dark:border-purple-800/30">
                                <p className="text-xs font-semibold text-purple-600 dark:text-purple-400">{L("Disable button")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        button.<span className="text-purple-600 dark:text-purple-400">disabled</span> = <span className="text-purple-600 dark:text-purple-400">true</span>;
                                    </code>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 7. Forms */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-lg hover:shadow-xl shadow-amber-500/30 transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        7
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Forms", [<FaWpforms className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("Important form concepts:")}</p>

                        <div className="space-y-3 mt-3">
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400">{L("submit")}</h4>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        form.<span className="text-purple-600 dark:text-purple-400">addEventListener</span>(<span className="text-green-600 dark:text-green-400">"submit"</span>, (event) =&gt; {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;event.<span className="text-purple-600 dark:text-purple-400">preventDefault</span>();<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;console.log(<span className="text-green-600 dark:text-green-400">"Form submitted"</span>);<br />
                                        {`}`});
                                    </code>
                                </div>
                            </div>

                            <div className="grid md:grid-cols-2 gap-3">
                                <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-lg border border-emerald-200 dark:border-emerald-800/30">
                                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{L("Get input value")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            <span className="text-blue-600 dark:text-blue-400">const</span> name = input.<span className="text-purple-600 dark:text-purple-400">value</span>;
                                        </code>
                                    </div>
                                </div>
                                <div className="bg-rose-50 dark:bg-rose-950/20 p-3 rounded-lg border border-rose-200 dark:border-rose-800/30">
                                    <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{L("Check/validate input")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            <span className="text-purple-600 dark:text-purple-400">if</span> (input.<span className="text-purple-600 dark:text-purple-400">value</span> === <span className="text-green-600 dark:text-green-400">""</span>) {`{`}<br />
                                            &nbsp;&nbsp;&nbsp;&nbsp;console.log(<span className="text-green-600 dark:text-green-400">"Please enter your name"</span>);<br />
                                            {`}`}
                                        </code>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 8. Creating & Removing Elements */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-lg hover:shadow-xl shadow-cyan-500/30 transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        8
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L(
                                "<0/>Creating & Removing Elements",
                                [<FaPlus className="text-yellow-500" />]
                            )}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("This is also part of DOM manipulation.")}</p>

                        <div className="grid md:grid-cols-3 gap-4 mt-3">
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">{L("<0/>Create", [<FaPlus className="text-blue-500" />])}</h4>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">const</span> paragraph = document.<span className="text-purple-600 dark:text-purple-400">createElement</span>(<span className="text-green-600 dark:text-green-400">"p"</span>);<br />
                                        paragraph.<span className="text-purple-600 dark:text-purple-400">textContent</span> = <span className="text-green-600 dark:text-green-400">"Hello!"</span>;
                                    </code>
                                </div>
                            </div>
                            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/30">
                                <h4 className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">{L("<0/>Add to page", [<FaPlus className="text-emerald-500" />])}</h4>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        document.body.<span className="text-purple-600 dark:text-purple-400">appendChild</span>(paragraph);
                                    </code>
                                </div>
                            </div>
                            <div className="bg-rose-50 dark:bg-rose-950/20 p-4 rounded-xl border border-rose-200 dark:border-rose-800/30">
                                <h4 className="text-sm font-bold text-rose-600 dark:text-rose-400 flex items-center gap-2">{L("<0/>Remove", [<FaMinus className="text-rose-500" />])}</h4>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        paragraph.<span className="text-purple-600 dark:text-purple-400">remove</span>();
                                    </code>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 9. Event Bubbling & Delegation */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-lg hover:shadow-xl shadow-rose-500/30 transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        9
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L(
                                "<0/>Event Bubbling & Delegation",
                                [<MdOutlineViewModule className="text-yellow-500" />]
                            )}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("These are important once you understand basic events.")}</p>

                        <div className="grid md:grid-cols-2 gap-4 mt-3">
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">{L("<0/>Event Bubbling", [<FaArrowRight className="text-blue-500" />])}</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L("An event can move from a child element toward its parents.")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-gray-500">{`// Click on child → event moves up to parent`}</span>
                                    </code>
                                </div>
                            </div>
                            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/30">
                                <h4 className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">{L("<0/>Event Delegation", [<FaCheckCircle className="text-emerald-500" />])}</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L(
                                    "Instead of putting an event listener on every child, put one on their parent."
                                )}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        list.<span className="text-purple-600 dark:text-purple-400">addEventListener</span>(<span className="text-green-600 dark:text-green-400">"click"</span>, (event) =&gt; {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">if</span> (event.<span className="text-purple-600 dark:text-purple-400">target</span>.<span className="text-purple-600 dark:text-purple-400">matches</span>(<span className="text-green-600 dark:text-green-400">"li"</span>)) {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;console.log(event.<span className="text-purple-600 dark:text-purple-400">target</span>.<span className="text-purple-600 dark:text-purple-400">textContent</span>);<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;{`}`}<br />
                                        {`}`});
                                    </code>
                                </div>
                            </div>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaLightbulb className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Why use event delegation?</0> It's more efficient — you only need one event listener instead of many. Great for dynamic content!",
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

export default DOMAndWebPages;