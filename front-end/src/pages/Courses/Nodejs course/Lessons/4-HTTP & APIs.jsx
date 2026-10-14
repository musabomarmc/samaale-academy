
import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/nodejs.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);
const HTTPAndAPIs = () => {
    return (
        <div id="http-apis" className="max-w-5xl mx-auto p-4 md:p-6 space-y-8">
            {/* Header Section */}
            <header className="border-b border-gray-200 dark:border-gray-800 pb-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-pink-100 dark:bg-pink-950/60 text-pink-600 dark:text-pink-400 flex items-center justify-center font-bold text-xl shadow-inner">
                        🌐
                    </div>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{L("HTTP & APIs")}</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{L("Requests · Responses · REST APIs · Express.js · Middleware")}</p>
                    </div>
                </div>
            </header>

            {/* Introduction Section */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">{L(
                        "<0/>Introduction",
                        [<span className="w-2 h-2 rounded-full bg-pink-500"></span>]
                    )}</h2>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{L(
                    "This section teaches you how the web actually communicates with servers. We'll first build HTTP servers using Node.js built-in modules, then make things easier with Express.js."
                )}</p>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{L("We'll learn:")}</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {[
                        'HTTP requests & responses',
                        'HTTP methods',
                        'Status codes',
                        'Headers',
                        'JSON',
                        'REST APIs',
                        'Routing',
                        'Middleware',
                        'Error handling',
                        'Request validation',
                        'Express.js'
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

            {/* 1. HTTP Requests & Responses */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-pink-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        1
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("HTTP Requests & Responses")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("HTTP is a protocol used for communication between clients and servers.")}</p>
                        <div className="grid md:grid-cols-2 gap-4 mt-3">
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">{L("A client sends a request:")}</p>
                                <div className="flex flex-col items-center gap-1 text-sm font-mono text-gray-700 dark:text-gray-300 mt-2">
                                    <span className="bg-blue-100 dark:bg-blue-900/30 px-4 py-1 rounded">Client</span>
                                    <span className="text-gray-400">↓</span>
                                    <span className="bg-blue-200 dark:bg-blue-900/50 px-4 py-1 rounded">HTTP Request</span>
                                    <span className="text-gray-400">↓</span>
                                    <span className="bg-blue-100 dark:bg-blue-900/30 px-4 py-1 rounded">Server</span>
                                </div>
                            </div>
                            <div className="bg-pink-50 dark:bg-pink-950/20 p-4 rounded-xl border border-pink-200 dark:border-pink-800/30">
                                <p className="text-sm font-semibold text-pink-700 dark:text-pink-400">{L("The server sends a response:")}</p>
                                <div className="flex flex-col items-center gap-1 text-sm font-mono text-gray-700 dark:text-gray-300 mt-2">
                                    <span className="bg-pink-100 dark:bg-pink-900/30 px-4 py-1 rounded">Server</span>
                                    <span className="text-gray-400">↓</span>
                                    <span className="bg-pink-200 dark:bg-pink-900/50 px-4 py-1 rounded">HTTP Response</span>
                                    <span className="text-gray-400">↓</span>
                                    <span className="bg-pink-100 dark:bg-pink-900/30 px-4 py-1 rounded">Client</span>
                                </div>
                            </div>
                        </div>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`GET /users\nServer:\n200 OK\n[\n  { "name": "Ali" }\n]`}
                            </code>
                        </div>
                        <div className="bg-pink-50/50 dark:bg-pink-950/20 border-l-4 border-pink-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-pink-800 dark:text-pink-300">{L(
                                    "<0>📌 Summary:</0> Request = client asks for something. Response = server sends something back.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. HTTP Methods */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-pink-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        2
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("HTTP Methods")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("HTTP methods describe what you want to do.")}</p>
                        <div className="overflow-x-auto mt-3">
                            <table className="w-full text-sm border-collapse">
                                <thead>
                                    <tr className="bg-gray-100 dark:bg-gray-800">
                                        <th className="border border-gray-200 dark:border-gray-700 px-4 py-2 text-left text-gray-700 dark:text-gray-300">{L("Method")}</th>
                                        <th className="border border-gray-200 dark:border-gray-700 px-4 py-2 text-left text-gray-700 dark:text-gray-300">{L("Purpose")}</th>
                                    </tr>
                                </thead>
                                <tbody className="text-gray-600 dark:text-gray-300">
                                    <tr><td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-pink-600 dark:text-pink-400">GET</td><td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("Get data")}</td></tr>
                                    <tr><td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-blue-600 dark:text-blue-400">POST</td><td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("Create data")}</td></tr>
                                    <tr><td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-amber-600 dark:text-amber-400">PUT</td><td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("Replace/update data")}</td></tr>
                                    <tr><td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-purple-600 dark:text-purple-400">PATCH</td><td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("Partially update data")}</td></tr>
                                    <tr><td className="border border-gray-200 dark:border-gray-700 px-4 py-2 font-mono text-rose-600 dark:text-rose-400">DELETE</td><td className="border border-gray-200 dark:border-gray-700 px-4 py-2">{L("Delete data")}</td></tr>
                                </tbody>
                            </table>
                        </div>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-3 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`GET    /users\nPOST   /users\nPUT    /users/1\nPATCH  /users/1\nDELETE /users/1`}
                            </code>
                        </div>
                        <div className="bg-pink-50/50 dark:bg-pink-950/20 border-l-4 border-pink-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-pink-800 dark:text-pink-300">{L(
                                    "<0>📌 Summary:</0> HTTP methods tell the server what action you want to perform.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. Status Codes */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-pink-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        3
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Status Codes")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("The server uses status codes to tell the client what happened.")}</p>
                        <div className="grid md:grid-cols-3 gap-3 mt-3">
                            <div className="bg-pink-50 dark:bg-pink-950/20 p-3 rounded-xl border border-pink-200 dark:border-pink-800/30">
                                <p className="text-sm font-semibold text-pink-700 dark:text-pink-400">{L("2xx → Success")}</p>
                                <ul className="text-xs text-gray-600 dark:text-gray-300 mt-1 space-y-1">
                                    <li>{L("<0>200</0> → OK", [<span className="font-mono">200</span>])}</li>
                                    <li>{L("<0>201</0> → Created", [<span className="font-mono">201</span>])}</li>
                                    <li>{L("<0>204</0> → No Content", [<span className="font-mono">204</span>])}</li>
                                </ul>
                            </div>
                            <div className="bg-amber-50 dark:bg-amber-950/20 p-3 rounded-xl border border-amber-200 dark:border-amber-800/30">
                                <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">{L("4xx → Client error")}</p>
                                <ul className="text-xs text-gray-600 dark:text-gray-300 mt-1 space-y-1">
                                    <li>{L("<0>400</0> → Bad Request", [<span className="font-mono">400</span>])}</li>
                                    <li>{L("<0>401</0> → Unauthorized", [<span className="font-mono">401</span>])}</li>
                                    <li>{L("<0>403</0> → Forbidden", [<span className="font-mono">403</span>])}</li>
                                    <li>{L("<0>404</0> → Not Found", [<span className="font-mono">404</span>])}</li>
                                </ul>
                            </div>
                            <div className="bg-rose-50 dark:bg-rose-950/20 p-3 rounded-xl border border-rose-200 dark:border-rose-800/30">
                                <p className="text-sm font-semibold text-rose-700 dark:text-rose-400">{L("5xx → Server error")}</p>
                                <ul className="text-xs text-gray-600 dark:text-gray-300 mt-1 space-y-1">
                                    <li>{L(
                                            "<0>500</0> → Internal Server Error",
                                            [<span className="font-mono">500</span>]
                                        )}</li>
                                </ul>
                            </div>
                        </div>
                        <div className="bg-pink-50/50 dark:bg-pink-950/20 border-l-4 border-pink-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-pink-800 dark:text-pink-300">{L(
                                    "<0>📌 Summary:</0> Status codes tell the client whether a request succeeded or failed.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4. Headers */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-pink-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        4
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Headers")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("Headers contain additional information about a request or response.")}</p>
                        <div className="grid md:grid-cols-2 gap-3 mt-3">
                            <div className="bg-blue-50 dark:bg-blue-950/20 p-3 rounded-xl border border-blue-200 dark:border-blue-800/30">
                                <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">{L("Example request:")}</p>
                                <code className="block mt-1 text-xs font-mono text-gray-700 dark:text-gray-300">
                                    Content-Type: application/json<br />
                                    Authorization: Bearer token
                                </code>
                            </div>
                            <div className="bg-pink-50 dark:bg-pink-950/20 p-3 rounded-xl border border-pink-200 dark:border-pink-800/30">
                                <p className="text-sm font-semibold text-pink-700 dark:text-pink-400">{L("Example response:")}</p>
                                <code className="block mt-1 text-xs font-mono text-gray-700 dark:text-gray-300">
                                    Content-Type: application/json
                                </code>
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Headers can describe:")}</p>
                        <ul className="list-disc pl-6 space-y-1 text-sm text-gray-600 dark:text-gray-300">
                            <li>{L("Content type")}</li>
                            <li>{L("Authentication")}</li>
                            <li>{L("Caching")}</li>
                            <li>{L("Cookies")}</li>
                            <li>{L("Other request/response information")}</li>
                        </ul>
                        <div className="bg-pink-50/50 dark:bg-pink-950/20 border-l-4 border-pink-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-pink-800 dark:text-pink-300">{L(
                                    "<0>📌 Summary:</0> Headers provide extra information about HTTP requests and responses.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5. JSON */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-pink-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        5
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("JSON")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L(
                                "JSON stands for <0>JavaScript Object Notation</0>. It's commonly used to send data between clients and servers.",
                                [
                                    __c => <span className="font-semibold text-pink-600 dark:text-pink-400">{__c}</span>
                                ]
                            )}</p>
                        <div className="grid md:grid-cols-2 gap-3 mt-3">
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 border border-gray-200 dark:border-gray-800">
                                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">{L("Object")}</p>
                                <code className="text-xs font-mono text-gray-700 dark:text-gray-300">
                                    {`{\n  "name": "Ali",\n  "age": 20\n}`}
                                </code>
                            </div>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 border border-gray-200 dark:border-gray-800">
                                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">{L("Array")}</p>
                                <code className="text-xs font-mono text-gray-700 dark:text-gray-300">
                                    {`[\n  { "name": "Ali" },\n  { "name": "Sara" }\n]`}
                                </code>
                            </div>
                        </div>
                        <div className="bg-pink-50/50 dark:bg-pink-950/20 border-l-4 border-pink-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-pink-800 dark:text-pink-300">{L(
                                    "<0>📌 Summary:</0> JSON is a common format for sending structured data through APIs.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 6. REST APIs */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-pink-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        6
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("REST APIs")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L(
                            "A REST API provides a structured way for applications to communicate over HTTP."
                        )}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`GET    /users       → Get users\nGET    /users/1     → Get one user\nPOST   /users       → Create user\nPUT    /users/1     → Update user\nDELETE /users/1     → Delete user`}
                            </code>
                        </div>
                        <div className="bg-gray-50 dark:bg-gray-900/70 rounded-xl p-4 border border-gray-200 dark:border-gray-700 mt-2">
                            <div className="flex flex-col items-center gap-1 text-sm font-mono text-gray-700 dark:text-gray-300">
                                <span className="bg-blue-100 dark:bg-blue-900/30 px-4 py-1 rounded">Website</span>
                                <span className="text-gray-400">↓</span>
                                <span className="bg-pink-100 dark:bg-pink-900/30 px-4 py-1 rounded">REST API</span>
                                <span className="text-gray-400">↓</span>
                                <span className="bg-indigo-100 dark:bg-indigo-900/30 px-4 py-1 rounded">Node.js Server</span>
                                <span className="text-gray-400">↓</span>
                                <span className="bg-purple-100 dark:bg-purple-900/30 px-4 py-1 rounded">Database</span>
                            </div>
                        </div>
                        <div className="bg-pink-50/50 dark:bg-pink-950/20 border-l-4 border-pink-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-pink-800 dark:text-pink-300">{L(
                                    "<0>📌 Summary:</0> REST APIs use HTTP to allow applications to communicate with resources such as users, products, and orders.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 7. Routing */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-pink-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        7
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Routing")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L(
                            "Routing determines what happens when a particular URL and HTTP method are requested."
                        )}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const http = require("http");\n\nconst server = http.createServer((req, res) => {\n  if (req.method === "GET" && req.url === "/users") {\n    res.end("Users");\n  }\n});\n\nserver.listen(3000);`}
                            </code>
                        </div>
                        <div className="bg-pink-50/50 dark:bg-pink-950/20 border-l-4 border-pink-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-pink-800 dark:text-pink-300">{L(
                                    "<0>📌 Summary:</0> Routing connects HTTP requests to the code that should handle them.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 8. Middleware */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-pink-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        8
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Middleware")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("Middleware is code that runs between the request and the final response.")}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("It can be used for:")}</p>
                        <ul className="list-disc pl-6 space-y-1 text-sm text-gray-600 dark:text-gray-300">
                            <li>{L("Logging")}</li>
                            <li>{L("Authentication")}</li>
                            <li>{L("Validation")}</li>
                            <li>{L("Parsing data")}</li>
                            <li>{L("Security")}</li>
                        </ul>
                        <div className="bg-gray-50 dark:bg-gray-900/70 rounded-xl p-4 border border-gray-200 dark:border-gray-700 mt-2">
                            <div className="flex flex-col items-center gap-1 text-sm font-mono text-gray-700 dark:text-gray-300">
                                <span className="bg-blue-100 dark:bg-blue-900/30 px-4 py-1 rounded">Request</span>
                                <span className="text-gray-400">↓</span>
                                <span className="bg-purple-100 dark:bg-purple-900/30 px-4 py-1 rounded">Middleware</span>
                                <span className="text-gray-400">↓</span>
                                <span className="bg-purple-100 dark:bg-purple-900/30 px-4 py-1 rounded">Middleware</span>
                                <span className="text-gray-400">↓</span>
                                <span className="bg-pink-100 dark:bg-pink-900/30 px-4 py-1 rounded">Route Handler</span>
                                <span className="text-gray-400">↓</span>
                                <span className="bg-green-100 dark:bg-green-900/30 px-4 py-1 rounded">Response</span>
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Express makes middleware especially easy to use.")}</p>
                        <div className="bg-pink-50/50 dark:bg-pink-950/20 border-l-4 border-pink-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-pink-800 dark:text-pink-300">{L(
                                    "<0>📌 Summary:</0> Middleware processes a request before it reaches the final route handler.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 9. Error Handling */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-pink-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        9
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Error Handling")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("Things can go wrong:")}</p>
                        <ul className="list-disc pl-6 space-y-1 text-sm text-gray-600 dark:text-gray-300">
                            <li>{L("Invalid data")}</li>
                            <li>{L("Missing resources")}</li>
                            <li>{L("Database errors")}</li>
                            <li>{L("Server errors")}</li>
                            <li>{L("Unauthorized requests")}</li>
                        </ul>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("A good API should return useful status codes and messages.")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`{\n  "error": "User not found"\n}\n\n404 Not Found`}
                            </code>
                        </div>
                        <div className="bg-pink-50/50 dark:bg-pink-950/20 border-l-4 border-pink-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-pink-800 dark:text-pink-300">{L(
                                    "<0>📌 Summary:</0> Error handling allows your API to respond properly when something goes wrong.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 10. Request Validation */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-pink-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        10
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Request Validation")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("Validation checks whether incoming data is valid before processing it.")}</p>
                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-2">{L("For example, a user registration request might require:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`{\n  "name": "Ali",\n  "email": "ali@example.com",\n  "age": 20\n}`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("You might check:")}</p>
                        <ul className="list-disc pl-6 space-y-1 text-sm text-gray-600 dark:text-gray-300">
                            <li>{L("<0>name</0> → required", [<span className="font-mono">name</span>])}</li>
                            <li>{L("<0>email</0> → valid email", [<span className="font-mono">email</span>])}</li>
                            <li>{L("<0>age</0> → number", [<span className="font-mono">age</span>])}</li>
                        </ul>
                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-2">{L("Invalid request:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`{\n  "name": "",\n  "email": "hello"\n}`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Could return: <0>400 Bad Request</0>", [
                                <span className="font-mono text-rose-600 dark:text-rose-400">400 Bad Request</span>
                            ])}</p>
                        <div className="bg-pink-50/50 dark:bg-pink-950/20 border-l-4 border-pink-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-pink-800 dark:text-pink-300">{L(
                                    "<0>📌 Summary:</0> Request validation makes sure incoming data is correct and safe to process.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 11. Express.js */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-pink-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        11
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Express.js")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L(
                            "After learning HTTP from scratch, we'll use Express.js to make server development easier."
                        )}</p>
                        <div className="grid md:grid-cols-2 gap-4 mt-3">
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 border border-gray-200 dark:border-gray-800">
                                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">{L("Without Express")}</p>
                                <code className="text-xs font-mono text-gray-700 dark:text-gray-300">
                                    {`const http = require("http");\n\nconst server = http.createServer((req, res) => {\n  if (req.method === "GET" && req.url === "/users") {\n    res.end("Users");\n  }\n});\n\nserver.listen(3000);`}
                                </code>
                            </div>
                            <div className="bg-pink-50 dark:bg-pink-950/20 rounded-lg p-3 border border-pink-200 dark:border-pink-800/30">
                                <p className="text-xs font-semibold text-pink-600 dark:text-pink-400 uppercase tracking-wider mb-1">{L("With Express")}</p>
                                <code className="text-xs font-mono text-gray-700 dark:text-gray-300">
                                    {`const express = require("express");\n\nconst app = express();\n\napp.get("/users", (req, res) => {\n  res.json([\n    { name: "Ali" }\n  ]);\n});\n\napp.listen(3000);`}
                                </code>
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Express provides convenient features for:")}</p>
                        <ul className="list-disc pl-6 space-y-1 text-sm text-gray-600 dark:text-gray-300">
                            <li>{L("Routing")}</li>
                            <li>{L("Middleware")}</li>
                            <li>{L("Request handling")}</li>
                            <li>{L("Responses")}</li>
                            <li>{L("Error handling")}</li>
                            <li>{L("Building APIs")}</li>
                        </ul>
                        <div className="bg-pink-50/50 dark:bg-pink-950/20 border-l-4 border-pink-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-pink-800 dark:text-pink-300">{L(
                                    "<0>📌 Summary:</0> Express.js is a Node.js web framework that makes building servers and APIs much easier.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default HTTPAndAPIs;