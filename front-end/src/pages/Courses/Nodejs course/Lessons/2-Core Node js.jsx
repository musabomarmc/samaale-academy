
import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/nodejs.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);
const CoreNodejs = () => {
    return (
        <div id="core-nodejs" className="max-w-5xl mx-auto p-4 md:p-6 space-y-8">
            {/* Header Section */}
            <header className="border-b border-gray-200 dark:border-gray-800 pb-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold text-xl shadow-inner">
                        ⚙️
                    </div>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{L("Core Node.js")}</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{L("Built-in modules · fs · path · http · events · streams · crypto & more")}</p>
                    </div>
                </div>
            </header>

            {/* Introduction Section */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">{L(
                        "<0/>What You'll Learn",
                        [<span className="w-2 h-2 rounded-full bg-purple-500"></span>]
                    )}</h2>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{L(
                    "Node.js comes with many built-in modules. You can use them without installing anything with npm."
                )}</p>
                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2.5 font-mono text-xs text-purple-700 dark:text-purple-400 border border-gray-200 dark:border-gray-800">
                    <code>const fs = require("fs");</code>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mt-2">{L("You'll learn the important built-in APIs:")}</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {[
                        'fs — files',
                        'path — file paths',
                        'os — operating system',
                        'http — HTTP servers',
                        'events — event system',
                        'url',
                        'crypto',
                        'stream',
                        'buffer',
                        'timers'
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

            {/* 1. fs — Files */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-purple-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        1
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("fs — Files")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L(
                                "The <0>fs</0> (File System) module lets Node.js work with files and folders.",
                                [
                                    <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-purple-600 dark:text-purple-400">fs</code>
                                ]
                            )}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("You can:")}</p>
                        <ul className="list-disc pl-6 space-y-1 text-sm text-gray-600 dark:text-gray-300">
                            <li>{L("Read files")}</li>
                            <li>{L("Write files")}</li>
                            <li>{L("Create files")}</li>
                            <li>{L("Delete files")}</li>
                            <li>{L("Rename files")}</li>
                        </ul>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const fs = require("fs");\n\nfs.writeFileSync("hello.txt", "Hello Node.js!");`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("This creates <0>hello.txt</0>.", [
                                <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-purple-600 dark:text-purple-400">hello.txt</code>
                            ])}</p>
                        <div className="bg-purple-50/50 dark:bg-purple-950/20 border-l-4 border-purple-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-purple-800 dark:text-purple-300">{L(
                                    "<0>📌 Summary:</0> fs = work with files and folders.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. path — File Paths */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-purple-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        2
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("path — File Paths")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L(
                                "The <0>path</0> module helps you safely work with file and directory paths.",
                                [
                                    <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-purple-600 dark:text-purple-400">path</code>
                                ]
                            )}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const path = require("path");\n\nconst filePath = path.join("users", "data.txt");\n\nconsole.log(filePath);`}
                            </code>
                        </div>
                        <div className="bg-purple-50/50 dark:bg-purple-950/20 border-l-4 border-purple-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-purple-800 dark:text-purple-300">{L(
                                    "<0>📌 Summary:</0> path = create and work with file paths.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. os — Operating System */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-purple-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        3
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("os — Operating System")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L(
                                "The <0>os</0> module provides information about the computer's operating system.",
                                [
                                    <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-purple-600 dark:text-purple-400">os</code>
                                ]
                            )}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const os = require("os");\n\nconsole.log(os.platform());\nconsole.log(os.cpus());\nconsole.log(os.totalmem());`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("You can get information such as:")}</p>
                        <ul className="list-disc pl-6 space-y-1 text-sm text-gray-600 dark:text-gray-300">
                            <li>{L("Operating system")}</li>
                            <li>{L("CPU information")}</li>
                            <li>{L("Memory")}</li>
                            <li>{L("Home directory")}</li>
                        </ul>
                        <div className="bg-purple-50/50 dark:bg-purple-950/20 border-l-4 border-purple-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-purple-800 dark:text-purple-300">{L(
                                    "<0>📌 Summary:</0> os = get information about the computer/operating system.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4. http — HTTP Servers */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-purple-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        4
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("http — HTTP Servers")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("The <0>http</0> module allows you to create web servers.", [
                                <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-purple-600 dark:text-purple-400">http</code>
                            ])}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const http = require("http");\n\nconst server = http.createServer((req, res) => {\n  res.end("Hello from Node.js!");\n});\n\nserver.listen(3000);`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Then visit: <0>http://localhost:3000</0>", [
                                <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-purple-600 dark:text-purple-400">http://localhost:3000</code>
                            ])}</p>
                        <div className="bg-purple-50/50 dark:bg-purple-950/20 border-l-4 border-purple-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-purple-800 dark:text-purple-300">{L(
                                    "<0>📌 Summary:</0> http = create HTTP servers and handle requests/responses.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5. events — Event System */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-purple-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        5
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("events — Event System")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L(
                                "Node.js has an event-driven architecture. The <0>events</0> module allows you to create and listen for custom events.",
                                [
                                    <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-purple-600 dark:text-purple-400">events</code>
                                ]
                            )}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const EventEmitter = require("events");\n\nconst emitter = new EventEmitter();\n\nemitter.on("hello", () => {\n  console.log("Hello!");\n});\n\nemitter.emit("hello");`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Output: <0>Hello!</0>", [
                                <span className="font-mono text-purple-600 dark:text-purple-400">Hello!</span>
                            ])}</p>
                        <div className="bg-purple-50/50 dark:bg-purple-950/20 border-l-4 border-purple-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-purple-800 dark:text-purple-300">{L(
                                    "<0>📌 Summary:</0> events = create and handle events.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 6. url — URLs */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-purple-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        6
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("url — URLs")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("The <0>url</0> module helps you work with URLs.", [
                                <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-purple-600 dark:text-purple-400">url</code>
                            ])}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const { URL } = require("url");\n\nconst website = new URL("https://example.com/users?id=10");\n\nconsole.log(website.hostname);\nconsole.log(website.pathname);\nconsole.log(website.searchParams.get("id"));`}
                            </code>
                        </div>
                        <div className="bg-purple-50/50 dark:bg-purple-950/20 border-l-4 border-purple-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-purple-800 dark:text-purple-300">{L(
                                    "<0>📌 Summary:</0> url = parse and work with URLs and query parameters.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 7. crypto — Cryptography */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-purple-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        7
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("crypto — Cryptography")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L(
                                "The <0>crypto</0> module provides tools for security and cryptographic operations.",
                                [
                                    <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-purple-600 dark:text-purple-400">crypto</code>
                                ]
                            )}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("It can be used for things like:")}</p>
                        <ul className="list-disc pl-6 space-y-1 text-sm text-gray-600 dark:text-gray-300">
                            <li>{L("Hashing")}</li>
                            <li>{L("Encryption-related operations")}</li>
                            <li>{L("Generating random values")}</li>
                            <li>{L("Digital signatures")}</li>
                        </ul>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const crypto = require("crypto");\n\nconst hash = crypto\n  .createHash("sha256")\n  .update("hello")\n  .digest("hex");\n\nconsole.log(hash);`}
                            </code>
                        </div>
                        <div className="bg-purple-50/50 dark:bg-purple-950/20 border-l-4 border-purple-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-purple-800 dark:text-purple-300">{L(
                                    "<0>📌 Summary:</0> crypto = security, hashing, encryption-related operations, and random values.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 8. stream — Data Streams */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-purple-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        8
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("stream — Data Streams")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L(
                            "Streams allow you to process data piece by piece instead of loading everything into memory at once."
                        )}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("They are useful for:")}</p>
                        <ul className="list-disc pl-6 space-y-1 text-sm text-gray-600 dark:text-gray-300">
                            <li>{L("Large files")}</li>
                            <li>{L("Video/audio")}</li>
                            <li>{L("Network data")}</li>
                            <li>{L("HTTP requests")}</li>
                        </ul>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const fs = require("fs");\n\nconst stream = fs.createReadStream("large-file.txt");\n\nstream.on("data", (chunk) => {\n  console.log(chunk);\n});`}
                            </code>
                        </div>
                        <div className="bg-purple-50/50 dark:bg-purple-950/20 border-l-4 border-purple-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-purple-800 dark:text-purple-300">{L(
                                    "<0>📌 Summary:</0> stream = process data gradually, piece by piece.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 9. buffer — Binary Data */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-purple-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        9
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("buffer — Binary Data")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("A <0>Buffer</0> is used to work with binary data.", [
                                <code className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-purple-600 dark:text-purple-400">Buffer</code>
                            ])}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Node.js commonly uses buffers when dealing with:")}</p>
                        <ul className="list-disc pl-6 space-y-1 text-sm text-gray-600 dark:text-gray-300">
                            <li>{L("Files")}</li>
                            <li>{L("Network data")}</li>
                            <li>{L("Streams")}</li>
                            <li>{L("Images")}</li>
                            <li>{L("Videos")}</li>
                        </ul>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const buffer = Buffer.from("Hello");\n\nconsole.log(buffer);\nconsole.log(buffer.toString());`}
                            </code>
                        </div>
                        <div className="bg-purple-50/50 dark:bg-purple-950/20 border-l-4 border-purple-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-purple-800 dark:text-purple-300">{L(
                                    "<0>📌 Summary:</0> Buffer = work with raw binary data.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 10. timers — Time-Based Operations */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-purple-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        10
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("timers — Time-Based Operations")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("Node.js provides timers for running code after a delay or repeatedly.")}</p>

                        <h4 className="text-base font-semibold text-gray-800 dark:text-white mt-3">{L("setTimeout")}</h4>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{L("Runs once after a delay:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`setTimeout(() => {\n  console.log("Hello");\n}, 2000);`}
                            </code>
                        </div>

                        <h4 className="text-base font-semibold text-gray-800 dark:text-white mt-3">{L("setInterval")}</h4>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{L("Runs repeatedly:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`setInterval(() => {\n  console.log("Running...");\n}, 1000);`}
                            </code>
                        </div>

                        <div className="bg-purple-50/50 dark:bg-purple-950/20 border-l-4 border-purple-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-purple-800 dark:text-purple-300">{L(
                                    "<0>📌 Summary:</0> Timers = run code after a delay or repeatedly.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default CoreNodejs;