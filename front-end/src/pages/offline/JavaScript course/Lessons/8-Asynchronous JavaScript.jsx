import { FaInfoCircle, FaLightbulb, FaClock, FaSync, FaExclamationTriangle } from 'react-icons/fa';
import { MdOutlinePending, MdOutlineCheckCircle, MdOutlineError, MdOutlineSync, MdOutlineApi } from 'react-icons/md';
import { 
    IoLogoJavascript 
} from 'react-icons/io5';

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/javascript.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const AsynchronousJavaScript = () => {
    return (
        <div id="async-javascript" className="max-w-5xl mx-auto p-4 md:p-6 space-y-8">
            {/* Header Section */}
            <header className="border-b border-gray-200 dark:border-gray-800 pb-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-yellow-600 text-white flex items-center justify-center text-2xl shadow-lg shadow-yellow-500/30">
                        <IoLogoJavascript />
                    </div>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{L("Asynchronous JavaScript")}</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{L("Callbacks · Promises · async/await · APIs · fetch()")}</p>
                    </div>
                </div>
            </header>

            {/* Introduction Section */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <div className="flex-1">
                        <p className="text-base text-gray-600 dark:text-gray-300 leading-relaxed flex items-start gap-2">
                            <FaClock className="text-yellow-500 mt-1 shrink-0" />
                            <span>{L(
                                "Asynchronous JavaScript lets JavaScript start a task that takes time—like getting data from a server—without freezing the rest of the program."
                            )}</span>
                        </p>
                    </div>
                </div>
                <div className="mt-4">
                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 font-mono text-sm border border-gray-200 dark:border-gray-700">
                        <code className="text-gray-800 dark:text-gray-200">
                            <span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"Start"</span>);<br /><br />
                            <span className="text-purple-600 dark:text-purple-400">setTimeout</span>(() =&gt; {`{`}<br />
                            &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"Finished"</span>);<br />
                            {`}`}, <span className="text-yellow-600 dark:text-yellow-400">2000</span>);<br /><br />
                            <span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"End"</span>);
                        </code>
                    </div>
                    <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-3">{L("Output:")}</p>
                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 font-mono text-sm text-emerald-600 dark:text-emerald-400 border border-gray-200 dark:border-gray-700">
                        <code>
                            Start<br />
                            End<br />
                            Finished
                        </code>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-2 flex items-start gap-2">
                        <FaInfoCircle className="text-yellow-500 mt-0.5 shrink-0" />
                        <span>{L("The 2-second task happens asynchronously.")}</span>
                    </p>
                </div>
            </section>

            {/* 1. Callbacks */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        1
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Callbacks", [<FaSync className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L(
                            "A callback is a function passed into another function to be executed later."
                        )}</p>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">greet</span>(name, callback) {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"Hello "</span> + name);<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;callback();<br />
                                {`}`}<br /><br />
                                <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">done</span>() {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"Done!"</span>);<br />
                                {`}`}<br /><br />
                                <span className="text-blue-600 dark:text-blue-400">greet</span>(<span className="text-green-600 dark:text-green-400">"Ali"</span>, done);
                            </code>
                        </div>

                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-3">{L("Output:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 font-mono text-sm text-emerald-600 dark:text-emerald-400 border border-gray-200 dark:border-gray-700">
                            <code>
                                Hello Ali<br />
                                Done!
                            </code>
                        </div>

                        <div className="mt-4">
                            <h4 className="text-base font-bold text-blue-600 dark:text-blue-400">{L("Common asynchronous callback")}</h4>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                <code className="text-gray-800 dark:text-gray-200">
                                    <span className="text-purple-600 dark:text-purple-400">setTimeout</span>(() =&gt; {`{`}<br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(<span className="text-green-600 dark:text-green-400">"Hello after 2 seconds"</span>);<br />
                                    {`}`}, <span className="text-yellow-600 dark:text-yellow-400">2000</span>);
                                </code>
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L("The function inside setTimeout is a callback.")}</p>
                        </div>

                        <div className="bg-rose-50 dark:bg-rose-950/20 border-l-4 border-rose-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-rose-800 dark:text-rose-300 flex items-start gap-2">
                                <FaExclamationTriangle className="text-rose-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Callback problem:</0> When many asynchronous operations are nested, code can become difficult to read:<1>doSomething(() => { doSomethingElse(() => { doAnotherThing(() => { // ... }); });});</1><2>This is sometimes called \"callback hell\".</2>",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                                <code className="text-gray-800 dark:text-gray-200">
                                                    doSomething(() =&gt; {`{`}<br />
                                                    &nbsp;&nbsp;doSomethingElse(() =&gt; {`{`}<br />
                                                    &nbsp;&nbsp;&nbsp;&nbsp;doAnotherThing(() =&gt; {`{`}<br />
                                                    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;{`// ...`}<br />
                                                    &nbsp;&nbsp;&nbsp;&nbsp;{`}`});<br />
                                                    &nbsp;&nbsp;{`}`});<br />
                                                    {`}`});
                                                </code>
                                            </div>,
                                            __c => <span className="text-sm font-semibold text-rose-600 dark:text-rose-400">{__c}</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. Promises */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        2
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Promises", [<MdOutlinePending className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("A Promise represents a value that will be available later.")}</p>

                        <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30 mt-3">
                            <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400">{L("A Promise has three states:")}</h4>
                            <div className="grid md:grid-cols-3 gap-3 mt-2">
                                <div className="bg-yellow-50 dark:bg-yellow-950/20 p-3 rounded-lg border border-yellow-200 dark:border-yellow-800/30 text-center">
                                    <MdOutlinePending className="text-yellow-500 text-2xl mx-auto" />
                                    <p className="text-xs font-semibold text-yellow-700 dark:text-yellow-300">{L("pending")}</p>
                                    <p className="text-xs text-gray-600 dark:text-gray-300">{L("Still waiting")}</p>
                                </div>
                                <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-lg border border-emerald-200 dark:border-emerald-800/30 text-center">
                                    <MdOutlineCheckCircle className="text-emerald-500 text-2xl mx-auto" />
                                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">{L("fulfilled")}</p>
                                    <p className="text-xs text-gray-600 dark:text-gray-300">{L("Successfully completed")}</p>
                                </div>
                                <div className="bg-rose-50 dark:bg-rose-950/20 p-3 rounded-lg border border-rose-200 dark:border-rose-800/30 text-center">
                                    <MdOutlineError className="text-rose-500 text-2xl mx-auto" />
                                    <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">{L("rejected")}</p>
                                    <p className="text-xs text-gray-600 dark:text-gray-300">{L("Failed")}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-700">
                            <code className="text-gray-800 dark:text-gray-200">
                                <span className="text-blue-600 dark:text-blue-400">const</span> promise = <span className="text-blue-600 dark:text-blue-400">new</span> <span className="text-purple-600 dark:text-purple-400">Promise</span>((resolve, reject) =&gt; {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-blue-600 dark:text-blue-400">let</span> success = <span className="text-purple-600 dark:text-purple-400">true</span>;<br /><br />
                                &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">if</span> (success) {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">resolve</span>(<span className="text-green-600 dark:text-green-400">"Success!"</span>);<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;{`}`} <span className="text-purple-600 dark:text-purple-400">else</span> {`{`}<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">reject</span>(<span className="text-green-600 dark:text-green-400">"Something went wrong"</span>);<br />
                                &nbsp;&nbsp;&nbsp;&nbsp;{`}`}<br />
                                {`}`});
                            </code>
                        </div>

                        <div className="mt-4">
                            <div className="grid md:grid-cols-3 gap-3">
                                <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-lg border border-emerald-200 dark:border-emerald-800/30">
                                    <h4 className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{L(".then()")}</h4>
                                    <p className="text-xs text-gray-600 dark:text-gray-300">{L("Runs when the Promise succeeds:")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            promise.<span className="text-purple-600 dark:text-purple-400">then</span>((result) =&gt; {`{`}<br />
                                            &nbsp;&nbsp;console.log(result);<br />
                                            {`}`});
                                        </code>
                                    </div>
                                </div>
                                <div className="bg-rose-50 dark:bg-rose-950/20 p-3 rounded-lg border border-rose-200 dark:border-rose-800/30">
                                    <h4 className="text-sm font-bold text-rose-600 dark:text-rose-400">{L(".catch()")}</h4>
                                    <p className="text-xs text-gray-600 dark:text-gray-300">{L("Handles an error:")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            promise.<span className="text-purple-600 dark:text-purple-400">catch</span>((error) =&gt; {`{`}<br />
                                            &nbsp;&nbsp;console.log(error);<br />
                                            {`}`});
                                        </code>
                                    </div>
                                </div>
                                <div className="bg-purple-50 dark:bg-purple-950/20 p-3 rounded-lg border border-purple-200 dark:border-purple-800/30">
                                    <h4 className="text-sm font-bold text-purple-600 dark:text-purple-400">{L(".finally()")}</h4>
                                    <p className="text-xs text-gray-600 dark:text-gray-300">{L("Runs whether it succeeds or fails:")}</p>
                                    <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2 mt-1 font-mono text-xs border border-gray-200 dark:border-gray-700">
                                        <code className="text-gray-800 dark:text-gray-200">
                                            promise.<span className="text-purple-600 dark:text-purple-400">finally</span>(() =&gt; {`{`}<br />
                                            &nbsp;&nbsp;console.log(<span className="text-green-600 dark:text-green-400">"Finished"</span>);<br />
                                            {`}`});
                                        </code>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaLightbulb className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Remember:</0><1/><2>then</2> → success<3/><4>catch</4> → error<5/><6>finally</6> → always runs",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">then</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">catch</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">finally</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. async/await */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        3
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>async / await", [<MdOutlineSync className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("async/await is a cleaner way to work with Promises.")}</p>

                        <div className="grid md:grid-cols-2 gap-4 mt-3">
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400">{L("async")}</h4>
                                <p className="text-xs text-gray-600 dark:text-gray-300">{L("An async function automatically returns a Promise:")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-purple-600 dark:text-purple-400">async</span> <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">greet</span>() {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">return</span> <span className="text-green-600 dark:text-green-400">"Hello"</span>;<br />
                                        {`}`}
                                    </code>
                                </div>
                            </div>
                            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/30">
                                <h4 className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{L("await")}</h4>
                                <p className="text-xs text-gray-600 dark:text-gray-300">{L("await waits for a Promise to finish:")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-purple-600 dark:text-purple-400">async</span> <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">getData</span>() {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-blue-600 dark:text-blue-400">const</span> result = <span className="text-purple-600 dark:text-purple-400">await</span> promise;<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;console.log(result);<br />
                                        {`}`}
                                    </code>
                                </div>
                            </div>
                        </div>

                        <div className="mt-4">
                            <h4 className="text-base font-bold text-rose-600 dark:text-rose-400">{L("Handling errors with try/catch")}</h4>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                <code className="text-gray-800 dark:text-gray-200">
                                    <span className="text-purple-600 dark:text-purple-400">async</span> <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">getData</span>() {`{`}<br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">try</span> {`{`}<br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-blue-600 dark:text-blue-400">const</span> result = <span className="text-purple-600 dark:text-purple-400">await</span> promise;<br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(result);<br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;{`}`} <span className="text-purple-600 dark:text-purple-400">catch</span> (error) {`{`}<br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">console</span>.<span className="text-purple-600 dark:text-purple-400">log</span>(error);<br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;{`}`}<br />
                                    {`}`}
                                </code>
                            </div>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaLightbulb className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>A useful mental model:</0><1/><2>Promise</2> → the future result<3/><4>async</4> → this function uses asynchronous operations<5/><6>await</6> → wait for this Promise<7/><8>try/catch</8> → handle errors",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">Promise</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">async</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">await</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">try/catch</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4. APIs / fetch() */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow-500 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        4
                    </span>
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>APIs / fetch()", [<MdOutlineApi className="text-yellow-500" />])}</h3>
                        <p className="text-base text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L("An API allows one program to communicate with another program.")}</p>

                        <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30 mt-3">
                            <div className="flex flex-col items-center gap-1 text-sm font-mono text-gray-700 dark:text-gray-300">
                                <span className="bg-blue-100 dark:bg-blue-900/30 px-4 py-1 rounded">Your website</span>
                                <span className="text-gray-400">→</span>
                                <span className="bg-emerald-100 dark:bg-emerald-900/30 px-4 py-1 rounded">API</span>
                                <span className="text-gray-400">→</span>
                                <span className="bg-purple-100 dark:bg-purple-900/30 px-4 py-1 rounded">Server</span>
                                <span className="text-gray-400">↓</span>
                                <span className="bg-emerald-100 dark:bg-emerald-900/30 px-4 py-1 rounded">Data</span>
                            </div>
                        </div>

                        <div className="mt-4">
                            <h4 className="text-base font-bold text-gray-800 dark:text-white">{L("A common API response is JSON:")}</h4>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                <code className="text-gray-800 dark:text-gray-200">
                                    {`{`}<br />
                                    &nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">"name"</span>: <span className="text-green-600 dark:text-green-400">"Ali"</span>,<br />
                                    &nbsp;&nbsp;<span className="text-yellow-600 dark:text-yellow-400">"age"</span>: <span className="text-yellow-600 dark:text-yellow-400">20</span><br />
                                    {`}`}
                                </code>
                            </div>
                        </div>

                        <div className="mt-4">
                            <h4 className="text-base font-bold text-blue-600 dark:text-blue-400">{L("fetch()")}</h4>
                            <p className="text-sm text-gray-600 dark:text-gray-300">{L("fetch() is used to request data from a URL. It returns a Promise.")}</p>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                <code className="text-gray-800 dark:text-gray-200">
                                    <span className="text-blue-600 dark:text-blue-400">fetch</span>(<span className="text-green-600 dark:text-green-400">"https://example.com/data"</span>)
                                </code>
                            </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4 mt-4">
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400">{L("Using .then()")}</h4>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-blue-600 dark:text-blue-400">fetch</span>(<span className="text-green-600 dark:text-green-400">"https://example.com/data"</span>)<br />
                                        &nbsp;&nbsp;.<span className="text-purple-600 dark:text-purple-400">then</span>(response =&gt; response.<span className="text-purple-600 dark:text-purple-400">json</span>())<br />
                                        &nbsp;&nbsp;.<span className="text-purple-600 dark:text-purple-400">then</span>(data =&gt; {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;console.log(data);<br />
                                        &nbsp;&nbsp;{`}`})<br />
                                        &nbsp;&nbsp;.<span className="text-purple-600 dark:text-purple-400">catch</span>(error =&gt; {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;console.log(error);<br />
                                        &nbsp;&nbsp;{`}`});
                                    </code>
                                </div>
                                <p className="text-xs text-gray-600 dark:text-gray-300 mt-2">{L("Notice: <0>response.json()</0> also returns a Promise.", [
                                        <span className="font-mono bg-gray-200 dark:bg-gray-700 px-1 py-0.5 rounded text-purple-600 dark:text-purple-400">response.json()</span>
                                    ])}</p>
                            </div>

                            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/30">
                                <h4 className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{L("Using async/await")}</h4>
                                <p className="text-xs text-gray-600 dark:text-gray-300">{L("This is often easier to read:")}</p>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                    <code className="text-gray-800 dark:text-gray-200">
                                        <span className="text-purple-600 dark:text-purple-400">async</span> <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">getUsers</span>() {`{`}<br />
                                        &nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">try</span> {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-blue-600 dark:text-blue-400">const</span> response = <span className="text-purple-600 dark:text-purple-400">await</span> <span className="text-blue-600 dark:text-blue-400">fetch</span>(<span className="text-green-600 dark:text-green-400">"https://example.com/users"</span>);<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-blue-600 dark:text-blue-400">const</span> data = <span className="text-purple-600 dark:text-purple-400">await</span> response.<span className="text-purple-600 dark:text-purple-400">json</span>();<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;console.log(data);<br />
                                        &nbsp;&nbsp;{`}`} <span className="text-purple-600 dark:text-purple-400">catch</span> (error) {`{`}<br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;console.log(error);<br />
                                        &nbsp;&nbsp;{`}`}<br />
                                        {`}`}<br /><br />
                                        <span className="text-blue-600 dark:text-blue-400">getUsers</span>();
                                    </code>
                                </div>
                            </div>
                        </div>

                        <div className="mt-4">
                            <h4 className="text-base font-bold text-rose-600 dark:text-rose-400">{L("Checking HTTP errors")}</h4>
                            <p className="text-sm text-gray-600 dark:text-gray-300">{L(
                                "Important: fetch() doesn't automatically reject the Promise for HTTP errors like 404 or 500."
                            )}</p>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-700">
                                <code className="text-gray-800 dark:text-gray-200">
                                    <span className="text-purple-600 dark:text-purple-400">async</span> <span className="text-purple-600 dark:text-purple-400">function</span> <span className="text-blue-600 dark:text-blue-400">getUsers</span>() {`{`}<br />
                                    &nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">try</span> {`{`}<br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-blue-600 dark:text-blue-400">const</span> response = <span className="text-purple-600 dark:text-purple-400">await</span> <span className="text-blue-600 dark:text-blue-400">fetch</span>(<span className="text-green-600 dark:text-green-400">"https://example.com/users"</span>);<br /><br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">if</span> (<span className="text-rose-600 dark:text-rose-400">!</span>response.<span className="text-purple-600 dark:text-purple-400">ok</span>) {`{`}<br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-600 dark:text-purple-400">throw</span> <span className="text-blue-600 dark:text-blue-400">new</span> <span className="text-blue-600 dark:text-blue-400">Error</span>(<span className="text-green-600 dark:text-green-400">"Request failed"</span>);<br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;{`}`}<br /><br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-blue-600 dark:text-blue-400">const</span> data = <span className="text-purple-600 dark:text-purple-400">await</span> response.<span className="text-purple-600 dark:text-purple-400">json</span>();<br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;console.log(data);<br />
                                    &nbsp;&nbsp;{`}`} <span className="text-purple-600 dark:text-purple-400">catch</span> (error) {`{`}<br />
                                    &nbsp;&nbsp;&nbsp;&nbsp;console.log(error);<br />
                                    &nbsp;&nbsp;{`}`}<br />
                                    {`}`}
                                </code>
                            </div>
                        </div>

                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-xl mt-4">
                            <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
                                <FaLightbulb className="text-yellow-500 mt-0.5 shrink-0" />
                                <span>{L(
                                        "<0>Remember this:</0><1/><2>Callback</2> = \"run this later\"<3/><4>Promise</4> = \"I'll give you the result later\"<5/><6>async/await</6> = \"write asynchronous code in a cleaner way\"<7/><8>API</8> = \"communication between programs\"<9/><10>fetch()</10> = \"request data from an API\"",
                                        [
                                            __c => <span className="font-semibold">{__c}</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">Callback</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">Promise</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">async/await</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">API</span>,
                                            <br />,
                                            <span className="font-mono bg-yellow-100 dark:bg-yellow-900/50 px-2 py-0.5 rounded text-yellow-700 dark:text-yellow-400 font-bold">fetch()</span>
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

export default AsynchronousJavaScript;