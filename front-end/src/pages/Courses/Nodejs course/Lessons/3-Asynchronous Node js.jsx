
import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/nodejs.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);
const AsynchronousNodejs = () => {
    return (
        <div id="async-nodejs" className="max-w-5xl mx-auto p-4 md:p-6 space-y-8">
            {/* Header Section */}
            <header className="border-b border-gray-200 dark:border-gray-800 pb-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xl shadow-inner">
                        🔄
                    </div>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{L("Asynchronous Node.js")}</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{L("Event loop · Promises · async/await · Non-blocking I/O · Streams")}</p>
                    </div>
                </div>
            </header>

            {/* Introduction Section */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">{L(
                        "<0/>Introduction",
                        [<span className="w-2 h-2 rounded-full bg-blue-500"></span>]
                    )}</h2>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{L(
                    "This is one of the most important concepts in Node.js. Node.js is designed to handle many tasks efficiently without waiting for every operation to finish before moving on."
                )}</p>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{L("We'll learn:")}</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {[
                        'Event loop',
                        'Call stack',
                        'Callback queue',
                        'Promises',
                        'async/await',
                        'Non-blocking I/O',
                        'Error handling',
                        'Concurrency',
                        'Streams'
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

            {/* 1. Event Loop */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-blue-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        1
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Event Loop")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L(
                            "The event loop is one of the key parts of how Node.js handles asynchronous operations."
                        )}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`console.log("Start");\n\nsetTimeout(() => {\n  console.log("Timer finished");\n}, 2000);\n\nconsole.log("End");`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Output:")}</p>
                        <div className="bg-gray-900 dark:bg-gray-950 rounded-lg p-3 font-mono text-sm text-blue-400 border border-gray-700">
                            <code>
                                Start<br />
                                End<br />
                                Timer finished
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Node.js doesn't stop and wait for the 2-second timer.")}</p>
                        <div className="bg-blue-50/50 dark:bg-blue-950/20 border-l-4 border-blue-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-blue-800 dark:text-blue-300">{L(
                                    "<0>📌 Summary:</0> The event loop allows Node.js to handle asynchronous tasks without blocking the main JavaScript execution.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. Call Stack */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-blue-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        2
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Call Stack")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L(
                            "The call stack keeps track of the JavaScript functions currently being executed."
                        )}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`function hello() {\n  console.log("Hello");\n}\n\nhello();`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("The basic flow is:")}</p>
                        <div className="bg-gray-50 dark:bg-gray-900/70 rounded-xl p-4 border border-gray-200 dark:border-gray-700 mt-2">
                            <div className="flex flex-col items-center gap-1 text-sm font-mono text-gray-700 dark:text-gray-300">
                                <span className="bg-gray-200 dark:bg-gray-700 px-4 py-1 rounded">hello()</span>
                                <span className="text-gray-400">↓</span>
                                <span className="bg-gray-200 dark:bg-gray-700 px-4 py-1 rounded">Call Stack</span>
                                <span className="text-gray-400">↓</span>
                                <span className="bg-gray-200 dark:bg-gray-700 px-4 py-1 rounded">Execute</span>
                                <span className="text-gray-400">↓</span>
                                <span className="bg-gray-200 dark:bg-gray-700 px-4 py-1 rounded">Remove from Stack</span>
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L(
                            "JavaScript normally executes code one operation at a time on the call stack."
                        )}</p>
                        <div className="bg-blue-50/50 dark:bg-blue-950/20 border-l-4 border-blue-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-blue-800 dark:text-blue-300">{L(
                                    "<0>📌 Summary:</0> The call stack keeps track of what JavaScript is currently executing.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. Callback Queue */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-blue-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        3
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Callback Queue")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L(
                            "When an asynchronous operation finishes, its callback can be placed into a queue to wait until JavaScript is ready to execute it."
                        )}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`console.log("A");\n\nsetTimeout(() => {\n  console.log("B");\n}, 0);\n\nconsole.log("C");`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Output:")}</p>
                        <div className="bg-gray-900 dark:bg-gray-950 rounded-lg p-3 font-mono text-sm text-blue-400 border border-gray-700">
                            <code>
                                A<br />
                                C<br />
                                B
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L(
                            "Even with 0 milliseconds, the callback doesn't immediately jump into the call stack."
                        )}</p>
                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-2">{L("Simplified flow:")}</p>
                        <div className="bg-gray-50 dark:bg-gray-900/70 rounded-xl p-4 border border-gray-200 dark:border-gray-700 mt-2">
                            <div className="flex flex-col items-center gap-1 text-sm font-mono text-gray-700 dark:text-gray-300">
                                <span className="bg-gray-200 dark:bg-gray-700 px-4 py-1 rounded">Call Stack</span>
                                <span className="text-gray-400">↓</span>
                                <span className="bg-gray-200 dark:bg-gray-700 px-4 py-1 rounded">Async operation</span>
                                <span className="text-gray-400">↓</span>
                                <span className="bg-gray-200 dark:bg-gray-700 px-4 py-1 rounded">Callback Queue</span>
                                <span className="text-gray-400">↓</span>
                                <span className="bg-gray-200 dark:bg-gray-700 px-4 py-1 rounded">Event Loop</span>
                                <span className="text-gray-400">↓</span>
                                <span className="bg-gray-200 dark:bg-gray-700 px-4 py-1 rounded">Call Stack</span>
                            </div>
                        </div>
                        <div className="bg-blue-50/50 dark:bg-blue-950/20 border-l-4 border-blue-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-blue-800 dark:text-blue-300">{L(
                                    "<0>📌 Summary:</0> The callback queue holds callbacks waiting to be executed.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4. Promises */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-blue-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        4
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Promises")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L(
                                "A <0>Promise</0> represents the eventual result of an asynchronous operation.",
                                [
                                    <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-blue-600 dark:text-blue-400">Promise</code>
                                ]
                            )}</p>
                        <div className="bg-gray-50 dark:bg-gray-900/70 rounded-xl p-4 border border-gray-200 dark:border-gray-700 mt-2">
                            <div className="flex flex-col items-center gap-1 text-sm font-mono text-gray-700 dark:text-gray-300">
                                <span className="bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 px-4 py-1 rounded">Pending</span>
                                <span className="text-gray-400">↓</span>
                                <div className="flex gap-4">
                                    <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 px-4 py-1 rounded">Fulfilled</span>
                                    <span className="text-gray-400">OR</span>
                                    <span className="bg-rose-100 dark:bg-rose-900/30 text-rose-800 dark:text-rose-300 px-4 py-1 rounded">Rejected</span>
                                </div>
                            </div>
                        </div>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const promise = new Promise((resolve) => {\n  setTimeout(() => {\n    resolve("Done!");\n  }, 1000);\n});\n\npromise.then((result) => {\n  console.log(result);\n});`}
                            </code>
                        </div>
                        <div className="bg-blue-50/50 dark:bg-blue-950/20 border-l-4 border-blue-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-blue-800 dark:text-blue-300">{L(
                                    "<0>📌 Summary:</0> A Promise represents a value that may become available in the future.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5. async/await */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-blue-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        5
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("async/await")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("<0>async/await</0> provides a cleaner way to work with Promises.", [
                                <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-blue-600 dark:text-blue-400">async/await</code>
                            ])}</p>
                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-2">{L("Instead of:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`getUser()\n  .then(user => {\n    console.log(user);\n  });`}
                            </code>
                        </div>
                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-2">{L("You can write:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`async function main() {\n  const user = await getUser();\n  console.log(user);\n}`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L(
                                "<0>await</0> waits for the Promise inside the async function, without blocking the entire Node.js process.",
                                [
                                    <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-blue-600 dark:text-blue-400">await</code>
                                ]
                            )}</p>
                        <div className="bg-blue-50/50 dark:bg-blue-950/20 border-l-4 border-blue-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-blue-800 dark:text-blue-300">{L(
                                    "<0>📌 Summary:</0> async/await makes asynchronous Promise-based code easier to read and write.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 6. Non-Blocking I/O */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-blue-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        6
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Non-Blocking I/O")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("I/O means input/output operations such as:")}</p>
                        <ul className="list-disc pl-6 space-y-1 text-sm text-gray-600 dark:text-gray-300">
                            <li>{L("Reading files")}</li>
                            <li>{L("Database requests")}</li>
                            <li>{L("Network requests")}</li>
                            <li>{L("HTTP requests")}</li>
                        </ul>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Node.js can start an I/O operation and continue doing other work.")}</p>
                        <div className="bg-gray-50 dark:bg-gray-900/70 rounded-xl p-4 border border-gray-200 dark:border-gray-700 mt-2">
                            <div className="grid grid-cols-1 gap-1 text-sm font-mono text-gray-700 dark:text-gray-300">
                                <div className="flex items-center gap-2">
                                    <span className="bg-blue-100 dark:bg-blue-900/30 px-3 py-1 rounded">Request A</span>
                                    <span className="text-gray-400">↓</span>
                                    <span className="bg-blue-100 dark:bg-blue-900/30 px-3 py-1 rounded">Database</span>
                                    <span className="text-gray-400">─────────→</span>
                                    <span className="bg-blue-100 dark:bg-blue-900/30 px-3 py-1 rounded">Result</span>
                                </div>
                                <div className="flex items-center gap-2 ml-16">
                                    <span className="bg-indigo-100 dark:bg-indigo-900/30 px-3 py-1 rounded">Request B</span>
                                    <span className="text-gray-400">→</span>
                                    <span className="bg-indigo-100 dark:bg-indigo-900/30 px-3 py-1 rounded">Process</span>
                                </div>
                                <div className="flex items-center gap-2 ml-16">
                                    <span className="bg-indigo-100 dark:bg-indigo-900/30 px-3 py-1 rounded">Request C</span>
                                    <span className="text-gray-400">→</span>
                                    <span className="bg-indigo-100 dark:bg-indigo-900/30 px-3 py-1 rounded">Process</span>
                                </div>
                            </div>
                        </div>
                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-2">{L("Instead of:")}</p>
                        <div className="bg-gray-50 dark:bg-gray-900/70 rounded-xl p-4 border border-gray-200 dark:border-gray-700 mt-1">
                            <div className="flex flex-col gap-1 text-sm font-mono text-gray-700 dark:text-gray-300">
                                <span className="bg-gray-200 dark:bg-gray-700 px-3 py-1 rounded">Request A → WAIT → Result → Request B</span>
                            </div>
                        </div>
                        <div className="bg-blue-50/50 dark:bg-blue-950/20 border-l-4 border-blue-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-blue-800 dark:text-blue-300">{L(
                                    "<0>📌 Summary:</0> Non-blocking I/O allows Node.js to continue working while waiting for slow I/O operations.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 7. Error Handling */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-blue-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        7
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Error Handling")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("Errors can happen during asynchronous operations.")}</p>
                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-2">{L("With Promises:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`getUser()\n  .then(user => {\n    console.log(user);\n  })\n  .catch(error => {\n    console.error(error);\n  });`}
                            </code>
                        </div>
                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-2">{L("With async/await:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`async function main() {\n  try {\n    const user = await getUser();\n    console.log(user);\n  } catch (error) {\n    console.error(error);\n  }\n}`}
                            </code>
                        </div>
                        <div className="bg-blue-50/50 dark:bg-blue-950/20 border-l-4 border-blue-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-blue-800 dark:text-blue-300">{L(
                                    "<0>📌 Summary:</0> Use <1>.catch()</1> with Promises or <2>try/catch</2> with async/await to handle errors.",
                                    [
                                        __c => <span className="font-semibold">{__c}</span>,
                                        <code className="font-mono bg-blue-100 dark:bg-blue-900/50 px-1.5 py-0.5 rounded">.catch()</code>,
                                        <code className="font-mono bg-blue-100 dark:bg-blue-900/50 px-1.5 py-0.5 rounded">try/catch</code>
                                    ]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 8. Concurrency */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-blue-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        8
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Concurrency")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L(
                            "Concurrency means multiple tasks can make progress during the same period."
                        )}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const user = getUser();\nconst products = getProducts();`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Both operations can be running while Node.js handles other work.")}</p>
                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-2">{L("With Promises, you can wait for multiple operations:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const [user, products] = await Promise.all([\n  getUser(),\n  getProducts()\n]);`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L(
                            "This can be faster than waiting for each operation separately when they don't depend on each other."
                        )}</p>
                        <div className="bg-blue-50/50 dark:bg-blue-950/20 border-l-4 border-blue-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-blue-800 dark:text-blue-300">{L(
                                    "<0>📌 Summary:</0> Concurrency allows multiple asynchronous operations to make progress without unnecessarily waiting for one another.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 9. Streams */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-blue-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        9
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Streams")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L(
                            "Streams process data piece by piece instead of loading everything into memory at once."
                        )}</p>
                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-2">{L("For example, reading a large file:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const fs = require("fs");\n\nconst stream = fs.createReadStream("large-file.txt");\n\nstream.on("data", (chunk) => {\n  console.log(chunk);\n});`}
                            </code>
                        </div>
                        <div className="grid md:grid-cols-2 gap-4 mt-3">
                            <div className="bg-rose-50 dark:bg-rose-950/20 p-4 rounded-xl border border-rose-200 dark:border-rose-800/30">
                                <p className="text-sm font-semibold text-rose-700 dark:text-rose-400">{L("Instead of:")}</p>
                                <div className="flex flex-col items-center gap-1 text-xs font-mono text-gray-700 dark:text-gray-300 mt-2">
                                    <span className="bg-gray-200 dark:bg-gray-700 px-3 py-1 rounded">Large File</span>
                                    <span className="text-gray-400">↓</span>
                                    <span className="bg-rose-200 dark:bg-rose-900/30 px-3 py-1 rounded">Load EVERYTHING</span>
                                    <span className="text-gray-400">↓</span>
                                    <span className="bg-gray-200 dark:bg-gray-700 px-3 py-1 rounded">Process</span>
                                </div>
                            </div>
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">{L("A stream does:")}</p>
                                <div className="flex flex-col items-center gap-1 text-xs font-mono text-gray-700 dark:text-gray-300 mt-2">
                                    <span className="bg-gray-200 dark:bg-gray-700 px-3 py-1 rounded">Large File</span>
                                    <span className="text-gray-400">↓</span>
                                    <div className="flex items-center gap-2">
                                        <span className="bg-blue-200 dark:bg-blue-900/30 px-2 py-1 rounded">Chunk</span>
                                        <span className="text-gray-400">→</span>
                                        <span className="bg-blue-200 dark:bg-blue-900/30 px-2 py-1 rounded">Process</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="bg-blue-200 dark:bg-blue-900/30 px-2 py-1 rounded">Chunk</span>
                                        <span className="text-gray-400">→</span>
                                        <span className="bg-blue-200 dark:bg-blue-900/30 px-2 py-1 rounded">Process</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="bg-blue-200 dark:bg-blue-900/30 px-2 py-1 rounded">Chunk</span>
                                        <span className="text-gray-400">→</span>
                                        <span className="bg-blue-200 dark:bg-blue-900/30 px-2 py-1 rounded">Process</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Streams are especially useful for:")}</p>
                        <ul className="list-disc pl-6 space-y-1 text-sm text-gray-600 dark:text-gray-300">
                            <li>{L("Large files")}</li>
                            <li>{L("Videos")}</li>
                            <li>{L("Audio")}</li>
                            <li>{L("HTTP requests")}</li>
                            <li>{L("Network data")}</li>
                        </ul>
                        <div className="bg-blue-50/50 dark:bg-blue-950/20 border-l-4 border-blue-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-blue-800 dark:text-blue-300">{L(
                                    "<0>📌 Summary:</0> Streams allow large amounts of data to be processed piece by piece.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default AsynchronousNodejs;