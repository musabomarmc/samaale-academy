
import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/nodejs.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);
const NodejsFundamentals = () => {
    return (
        <div id="nodejs-fundamentals" className="max-w-5xl mx-auto p-4 md:p-6 space-y-8">
            {/* Header Section */}
            <header className="border-b border-gray-200 dark:border-gray-800 pb-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xl shadow-inner">
                        🟢
                    </div>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{L("Node.js Guide")}</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{L("Complete guide · runtime · modules · npm · best practices")}</p>
                    </div>
                </div>
            </header>

            {/* Prerequisites Section */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">{L(
                        "<0/>Prerequisites",
                        [<span className="w-2 h-2 rounded-full bg-emerald-500"></span>]
                    )}</h2>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{L("Before diving into Node.js, ensure you're comfortable with:")}</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {[
                        'HTML/CSS basics',
                        'JavaScript fundamentals',
                        'Variables & data types',
                        'Functions',
                        'Arrays & objects',
                        'Loops',
                        'map, filter, reduce',
                        'Destructuring',
                        'Spread / rest',
                        'Promises',
                        'async/await',
                        'Modules (ES / CommonJS)'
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

            {/* Fundamentals Topics Grid */}
            <section className="space-y-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">{L("<0/>Node.js Fundamentals", [<span className="text-emerald-500">⚡</span>])}</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {[
                        'What Node.js is',
                        'How it works',
                        'Installing',
                        'Running JS',
                        'Browser vs Node',
                        'console',
                        'process',
                        'CLI arguments',
                        'Env variables',
                        'CommonJS',
                        'ES modules',
                        'npm',
                        'package.json',
                        'Installing packages',
                        'node_modules',
                        'package-lock.json',
                        'dependencies & devDependencies'
                    ].map((item) => (
                        <span
                            key={item}
                            className="text-xs bg-gray-100 dark:bg-gray-800 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300"
                        >
                            {L.v(item)}
                        </span>
                    ))}
                </div>
            </section>

            {/* 1. What is Node.js? */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        1
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("What is Node.js?")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("JavaScript was originally designed to run inside a web browser.")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2.5 font-mono text-xs text-emerald-700 dark:text-emerald-400 border border-gray-200 dark:border-gray-800 mt-2">
                            <code>console.log("Hello");</code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">{L(
                                "Node.js allows JavaScript to run outside the browser.<0/><1>JavaScript → Node.js → Computer / Server</1>",
                                [
                                    <br />,
                                    __c => <span className="font-medium text-emerald-600 dark:text-emerald-400">{__c}</span>
                                ]
                            )}</p>
                        <div className="bg-gray-50 dark:bg-gray-900/70 rounded-xl p-4 border border-gray-200 dark:border-gray-700 mt-3">
                            <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">{L("Node.js can be used to build:")}</p>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-1 text-sm text-gray-600 dark:text-gray-300 mt-1">
                                {['Web servers', 'REST APIs', 'Backend apps', 'CLI programs', 'Automation scripts', 'Real-time apps', 'Microservices'].map((item) => (
                                    <span key={item} className="flex items-center gap-1">
                                        <span className="w-1 h-1 rounded-full bg-emerald-500"></span>
                                        {L.v(item)}
                                    </span>
                                ))}
                            </div>
                        </div>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300">{L(
                                    "<0>📌 Summary:</0> Node.js is a runtime environment that allows JavaScript to run outside the browser.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. How Does Node.js Work? */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        2
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("How Does Node.js Work?")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{L("Node.js uses Google's V8 engine to execute JavaScript.")}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L("Key feature: <0>asynchronous, non-blocking I/O</0>", [
                                <span className="font-mono bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded text-emerald-600 dark:text-emerald-400">asynchronous, non-blocking I/O</span>
                            ])}</p>
                        <div className="bg-gray-50 dark:bg-gray-900/70 p-4 rounded-xl border border-gray-200 dark:border-gray-700 mt-2">
                            <p className="text-sm text-gray-600 dark:text-gray-300">{L("While Node.js waits for a database response, it can work on other tasks:")}</p>
                            <div className="grid grid-cols-2 gap-1 font-mono text-xs mt-2">
                                <span>Request A → Database ────→ Result</span>
                                <span>Request B → Process</span>
                                <span>Request C → Process</span>
                                <span>Request D → Process</span>
                            </div>
                        </div>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300">{L(
                                    "<0>📌 Summary:</0> Node.js can continue doing other work while waiting for I/O operations.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. Installing Node.js */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        3
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Installing Node.js")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{L("Install Node.js on your computer. After installation, verify:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 flex flex-wrap gap-4 text-sm font-mono border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300"><span className="text-gray-500">$</span> node --version</code>
                            <code className="text-gray-700 dark:text-gray-300"><span className="text-gray-500">$</span> npm --version</code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("If both show version numbers, they are installed correctly.")}</p>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300">{L(
                                    "<0>📌 Summary:</0> <1>node --version</1> checks Node.js, <2>npm --version</2> checks npm.",
                                    [
                                        __c => <span className="font-semibold">{__c}</span>,
                                        <code className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-1.5 py-0.5 rounded">node --version</code>,
                                        <code className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-1.5 py-0.5 rounded">npm --version</code>
                                    ]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4. Running JavaScript with Node */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        4
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Running JavaScript with Node")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{L("Create <0>app.js</0>:", [
                                <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-emerald-600 dark:text-emerald-400">app.js</code>
                            ])}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">console.log("Hello, Node.js!");</code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Run it:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300"><span className="text-gray-500">$</span> node app.js</code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Output: <0>Hello, Node.js!</0>", [
                                <span className="font-mono text-emerald-600 dark:text-emerald-400">Hello, Node.js!</span>
                            ])}</p>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300">{L(
                                    "<0>📌 Summary:</0> Use <1>node filename.js</1> to run JavaScript with Node.js.",
                                    [
                                        __c => <span className="font-semibold">{__c}</span>,
                                        <code className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-1.5 py-0.5 rounded">node filename.js</code>
                                    ]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5. Browser JS vs Node.js */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        5
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Browser JS vs Node.js")}</h3>
                        <div className="grid md:grid-cols-2 gap-4 text-sm mt-2">
                            <div className="bg-gray-50 dark:bg-gray-900/60 p-3 rounded-xl border border-gray-200 dark:border-gray-700">
                                <span className="font-semibold text-gray-700 dark:text-gray-200">{L("Browser APIs")}</span>
                                <ul className="list-disc list-inside text-gray-600 dark:text-gray-300 mt-1">
                                    <li>{L("window")}</li>
                                    <li>{L("document")}</li>
                                    <li>{L("localStorage")}</li>
                                </ul>
                            </div>
                            <div className="bg-gray-50 dark:bg-gray-900/60 p-3 rounded-xl border border-gray-200 dark:border-gray-700">
                                <span className="font-semibold text-gray-700 dark:text-gray-200">{L("Node.js APIs")}</span>
                                <ul className="list-disc list-inside text-gray-600 dark:text-gray-300 mt-1">
                                    <li>{L("fs")}</li>
                                    <li>{L("http")}</li>
                                    <li>{L("path")}</li>
                                    <li>{L("crypto")}</li>
                                    <li>{L("process")}</li>
                                </ul>
                            </div>
                        </div>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const fs = require("fs");\nfs.writeFileSync("hello.txt", "Hello from Node.js!");`}
                            </code>
                        </div>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300">{L(
                                    "<0>📌 Summary:</0> Browser JavaScript works with webpages, Node.js provides server, file, and networking APIs.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 6. console */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        6
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("console")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{L("<0>console</0> is used to display information in the terminal.", [
                                <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-emerald-600 dark:text-emerald-400">console</code>
                            ])}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800 space-y-1">
                            <code className="text-gray-700 dark:text-gray-300 block">console.log("Hello");</code>
                            <code className="text-gray-700 dark:text-gray-300 block">console.error("Error!");</code>
                            <code className="text-gray-700 dark:text-gray-300 block">console.warn("Warning!");</code>
                        </div>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300">{L(
                                    "<0>📌 Summary:</0> console is mainly used for printing information and debugging.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 7. process */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        7
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("process")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{L(
                                "<0>process</0> is a Node.js global object that provides information about the running program.",
                                [
                                    <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-emerald-600 dark:text-emerald-400">process</code>
                                ]
                            )}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300 block">console.log(process.version);</code>
                            <code className="text-gray-700 dark:text-gray-300 block mt-1">console.log(process.platform);</code>
                        </div>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300">{L(
                                    "<0>📌 Summary:</0> process gives your program information about its environment and execution.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 8. Command-Line Arguments */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        8
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Command-Line Arguments")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{L("Pass information from the terminal using <0>process.argv</0>", [
                                <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-emerald-600 dark:text-emerald-400">process.argv</code>
                            ])}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const name = process.argv[2];\nconsole.log(\`Hello \${name}\`);`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Run: <0>node app.js Ali</0> → Output: <1>Hello Ali</1>", [
                                <code className="font-mono bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded">node app.js Ali</code>,
                                <span className="font-mono text-emerald-600 dark:text-emerald-400">Hello Ali</span>
                            ])}</p>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300">{L(
                                    "<0>📌 Summary:</0> process.argv contains values passed from the command line.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 9. Environment Variables */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        9
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Environment Variables")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{L("Store configuration outside your code. Example: <0>PORT=3000</0>", [
                                <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-emerald-600 dark:text-emerald-400">PORT=3000</code>
                            ])}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300 block">console.log(process.env.PORT);</code>
                            <code className="text-gray-700 dark:text-gray-300 block mt-1">const port = process.env.PORT || 3000;</code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Common: port numbers, API keys, database URLs.")}</p>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300">{L(
                                    "<0>📌 Summary:</0> process.env is used to access environment variables.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 10. CommonJS Modules */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        10
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("CommonJS Modules")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{L("Uses <0>require()</0> and <1>module.exports</1>", [
                                <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-emerald-600 dark:text-emerald-400">require()</code>,
                                <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-emerald-600 dark:text-emerald-400">module.exports</code>
                            ])}</p>
                        <div className="grid md:grid-cols-2 gap-3 text-sm mt-2">
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 border border-gray-200 dark:border-gray-800">
                                <p className="font-semibold text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-1">{L("math.js")}</p>
                                <code className="text-gray-700 dark:text-gray-300 text-xs font-mono">{`function add(a, b) { return a + b; }\nmodule.exports = add;`}</code>
                            </div>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 border border-gray-200 dark:border-gray-800">
                                <p className="font-semibold text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-1">{L("app.js")}</p>
                                <code className="text-gray-700 dark:text-gray-300 text-xs font-mono">{`const add = require("./math");\nconsole.log(add(2, 3));`}</code>
                            </div>
                        </div>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300">{L(
                                    "<0>📌 Summary:</0> CommonJS uses <1>require()</1> to import and <2>module.exports</2> to export.",
                                    [
                                        __c => <span className="font-semibold">{__c}</span>,
                                        <code className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-1.5 py-0.5 rounded">require()</code>,
                                        <code className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-1.5 py-0.5 rounded">module.exports</code>
                                    ]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 11. ES Modules */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        11
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("ES Modules")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{L("Modern JavaScript modules using <0>import</0> / <1>export</1>", [
                                <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-emerald-600 dark:text-emerald-400">import</code>,
                                <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-emerald-600 dark:text-emerald-400">export</code>
                            ])}</p>
                        <div className="grid md:grid-cols-2 gap-3 text-sm mt-2">
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 border border-gray-200 dark:border-gray-800">
                                <p className="font-semibold text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-1">{L("math.js")}</p>
                                <code className="text-gray-700 dark:text-gray-300 text-xs font-mono">{`export function add(a, b) {\n  return a + b;\n}`}</code>
                            </div>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 border border-gray-200 dark:border-gray-800">
                                <p className="font-semibold text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-1">{L("app.js")}</p>
                                <code className="text-gray-700 dark:text-gray-300 text-xs font-mono">{`import { add } from "./math.js";\nconsole.log(add(2, 3));`}</code>
                            </div>
                        </div>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300">{L(
                                    "<0>📌 Summary:</0> ES Modules use <1>import</1> and <2>export</2> to share code.",
                                    [
                                        __c => <span className="font-semibold">{__c}</span>,
                                        <code className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-1.5 py-0.5 rounded">import</code>,
                                        <code className="font-mono bg-emerald-100 dark:bg-emerald-900/50 px-1.5 py-0.5 rounded">export</code>
                                    ]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 12. npm */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        12
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("What is npm?")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{L(
                            "npm is the package manager for Node.js. It allows you to install, remove, update and manage dependencies."
                        )}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">npm install express</code>
                        </div>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300">{L(
                                    "<0>📌 Summary:</0> npm helps you install and manage packages for your Node.js projects.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 13. package.json */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        13
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("package.json")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{L("Contains project metadata, scripts, and dependencies.")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800 overflow-x-auto">
                            <code className="text-gray-700 dark:text-gray-300 text-xs">
                                {`{
  "name": "my-app",
  "version": "1.0.0",
  "scripts": { "start": "node app.js" },
  "dependencies": { "express": "^5.0.0" }
}`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Create one with: <0>npm init -y</0>", [
                                <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-emerald-600 dark:text-emerald-400">npm init -y</code>
                            ])}</p>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300">{L(
                                    "<0>📌 Summary:</0> package.json describes your project and its dependencies.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 14. Installing Packages */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        14
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Installing Packages")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{L(
                                "Install a package: <0>npm install express</0> (short: <1>npm i express</1>)",
                                [
                                    <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-emerald-600 dark:text-emerald-400">npm install express</code>,
                                    <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-emerald-600 dark:text-emerald-400">npm i express</code>
                                ]
                            )}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{L("Development only: <0>npm install --save-dev nodemon</0>", [
                                <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-emerald-600 dark:text-emerald-400">npm install --save-dev nodemon</code>
                            ])}</p>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300">{L(
                                    "<0>📌 Summary:</0> npm install downloads packages and records them in package.json.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 15. node_modules */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        15
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("node_modules")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{L("Folder where npm stores installed packages and their dependencies.")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300 text-xs">
                                {`my-project/
├── app.js
├── package.json
├── package-lock.json
└── node_modules/`}
                            </code>
                        </div>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300">{L(
                                    "<0>📌 Summary:</0> node_modules stores the installed packages for your project.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 16. package-lock.json */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        16
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("package-lock.json")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{L(
                            "Records exact versions of installed packages and their dependencies, ensuring consistent installs across environments."
                        )}</p>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300">{L(
                                    "<0>📌 Summary:</0> package-lock.json locks exact dependency versions.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 17. Dependencies vs DevDependencies */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        17
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Dependencies & DevDependencies")}</h3>
                        <div className="grid md:grid-cols-2 gap-4 text-sm mt-2">
                            <div className="bg-gray-50 dark:bg-gray-900/60 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
                                <span className="font-semibold text-emerald-600 dark:text-emerald-400">{L("dependencies")}</span>
                                <p className="text-gray-600 dark:text-gray-300 text-xs mt-1">{L("Needed when the application runs.")}</p>
                                <code className="block mt-1 font-mono text-xs text-gray-700 dark:text-gray-300">npm install express</code>
                                <code className="block mt-1 font-mono text-xs text-gray-700 dark:text-gray-300">{`"dependencies": { "express": "^5.0.0" }`}</code>
                            </div>
                            <div className="bg-gray-50 dark:bg-gray-900/60 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
                                <span className="font-semibold text-indigo-600 dark:text-indigo-400">{L("devDependencies")}</span>
                                <p className="text-gray-600 dark:text-gray-300 text-xs mt-1">{L("Needed during development / testing.")}</p>
                                <code className="block mt-1 font-mono text-xs text-gray-700 dark:text-gray-300">npm install --save-dev nodemon</code>
                                <code className="block mt-1 font-mono text-xs text-gray-700 dark:text-gray-300">{`"devDependencies": { "nodemon": "^3.0.0" }`}</code>
                            </div>
                        </div>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-emerald-800 dark:text-emerald-300">{L(
                                    "<0>📌 Summary:</0> dependencies = needed by the application. devDependencies = mainly needed during development.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default NodejsFundamentals;