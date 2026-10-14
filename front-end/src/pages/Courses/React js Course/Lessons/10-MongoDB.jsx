
import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/reactjs.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);
// Reusable Download Card Component
const DownloadCard = ({ title, description, link, tag }) => (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                {L.v(title)}
            </h3>
            <span className="self-start sm:self-auto text-xs font-mono font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 rounded-md border border-emerald-200 dark:border-emerald-800">
                {tag}
            </span>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">{L.v(description)}</p>
        <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-3 border border-gray-200 dark:border-gray-800 flex items-center justify-between gap-4">
            <code className="text-xs font-mono text-gray-700 dark:text-gray-300 truncate">{link}</code>
            <a
                href={link}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 text-xs font-medium text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 hover:underline"
            >{L("Open Link ↗")}</a>
        </div>
    </div>
);

// Reusable Database Concept Card Component
const ConceptCard = ({ title, sub, text, sample, colorClass }) => (
    <div className="bg-white dark:bg-gray-800/60 rounded-xl p-4 border border-gray-200 dark:border-gray-700/80 flex flex-col justify-between space-y-3">
        <div>
            <div className="flex items-center justify-between">
                <h4 className="font-semibold text-gray-900 dark:text-white text-sm">{L.v(title)}</h4>
                <span className={`text-[10px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded ${colorClass}`}>
                    {L.v(sub)}
                </span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{L.v(text)}</p>
        </div>
        <div className="bg-gray-100 dark:bg-gray-900 rounded-md p-2 font-mono text-xs text-gray-800 dark:text-gray-200 truncate border border-gray-200 dark:border-gray-800">
            {sample}
        </div>
    </div>
);

const MongoDB = () => {
    return (
        <div id="mongodb-setup" className="max-w-5xl mx-auto p-4 md:p-6 space-y-8">{L(
                    "<0/><1/><2/>overflow<3/><4/>",
                    [<header className="border-b border-gray-200 dark:border-gray-800 pb-5">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xl shadow-inner">
                                🍃
                            </div>
                            <div>
                                <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{L("MongoDB Setup Guide")}</h1>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{L("Everything you need to set up local database development")}</p>
                            </div>
                        </div>
                    </header>, <section className="space-y-4">
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                            <span>{L("Installation Links")}</span>
                        </h2>
                        <div className="grid grid-cols-1 gap-4">
                            <DownloadCard
                                title={L.v("MongoDB Community Server")}
                                description={L.v("The core database engine needed to store and manage your data locally.")}
                                link="https://www.mongodb.com/try/download/community"
                                tag={L.v("Database Engine")}
                            />
                            <DownloadCard
                                title={L.v("MongoDB Shell (mongosh)")}
                                description={L.v(
                                    "Interactive command-line interface for querying and administrative tasks."
                                )}
                                link="https://www.mongodb.com/try/download/shell"
                                tag={L.v("CLI Tool")}
                            />
                        </div>

                        {/* Verification Alert */}
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/50 rounded-xl p-4 text-sm space-y-2">
                            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold">{L(
                                    "<0/>Verify Your Installation",
                                    [<svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                    </svg>]
                                )}</div>
                            <p className="text-gray-600 dark:text-gray-300">{L(
                                "Open your terminal or command prompt and run the shell command to verify connection:"
                            )}</p>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-2.5 font-mono text-xs text-emerald-700 dark:text-emerald-400 border border-gray-200 dark:border-gray-800 flex items-center gap-2">
                                <span className="text-gray-500">$</span>
                                <code>mongosh</code>
                            </div>
                        </div>
                    </section>, <section className="space-y-4">
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{L("Architecture & Terminology")}</h2>

                        {/* Terminology Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <ConceptCard
                                title="Database"
                                sub="Container"
                                text={L.v("Holds set of collections")}
                                sample="school_db"
                                colorClass="bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300"
                            />
                            <ConceptCard
                                title="Collection"
                                sub="Table"
                                text={L.v("Group of related documents")}
                                sample="students"
                                colorClass="bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300"
                            />
                            <ConceptCard
                                title="Document"
                                sub="Row"
                                text={L.v("A single record entry")}
                                sample='{ name: "John" }'
                                colorClass="bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
                            />
                            <ConceptCard
                                title="Field"
                                sub="Column"
                                text={L.v("Key-value pair in document")}
                                sample="name, age, grade"
                                colorClass="bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300"
                            />
                        </div>

                        {/* JSON Document Example */}
                        <div className="bg-gray-50 dark:bg-gray-900 rounded-xl overflow-hidden border border-gray-800 shadow-xl">
                            <div className="bg-gray-800/60 px-4 py-2.5 border-b border-gray-800 flex items-center justify-between">
                                <span className="text-xs font-mono text-white dark:text-gray-400">Sample MongoDB JSON Document</span>
                                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                            </div>
                            <pre className="p-4 overflow-x-auto scrollbar-none text-xs font-mono font-semibold leading-relaxed text-black dark:text-gray-300">
                                <code>
                                    {`{
  `}
                                    <span className="text-purple-800 dark:text-purple-400">"_id"</span>: <span className="text-amber-800 dark:text-amber-300">ObjectId("507f1f77bcf86cd799439011")</span>,
                                    {`
  `}
                                    <span className="text-purple-800 dark:text-purple-400">"name"</span>: <span className="text-emerald-800 dark:text-emerald-300">"Aadan Cade"</span>,
                                    {`
  `}
                                    <span className="text-purple-800 dark:text-purple-400">"age"</span>: <span className="text-amber-800 dark:text-amber-300">30</span>,
                                    {`
  `}
                                    <span className="text-purple-800 dark:text-purple-400">"contact"</span>: [
                                    {`
    {
      `}
                                    <span className="text-purple-800 dark:text-purple-400">"phone"</span>: <span className="text-emerald-800 dark:text-emerald-300">"555-1234"</span>,
                                    {`
      `}
                                    <span className="text-purple-800 dark:text-purple-400">"email"</span>: <span className="text-emerald-800 dark:text-emerald-300">"somalia@email.com"</span>
                                    {`
    }
  ],
  `}
                                    <span className="text-purple-800 dark:text-purple-400">"socialMedia"</span>: {`{
    `}
                                    <span className="text-purple-800 dark:text-purple-400">"twitter"</span>: <span className="text-emerald-800 dark:text-emerald-300">"@example"</span>,
                                    {`
    `}
                                    <span className="text-purple-800 dark:text-purple-400">"linkedin"</span>: <span className="text-emerald-800 dark:text-emerald-300">"example"</span>
                                    {`
  },
  `}
                                    <span className="text-purple-800 dark:text-purple-400">"hobbies"</span>: [<span className="text-emerald-800 dark:text-emerald-300">"reading"</span>, <span className="text-emerald-800 dark:text-emerald-300">"coding"</span>]
                                    {`
}`}
                                </code>
                            </pre>
                        </div>
                    </section>, <section className="bg-white dark:bg-gray-800/80 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-6">
                        {/* Header */}
                        <div className="flex items-center gap-3 border-b border-gray-100 dark:border-gray-700/60 pb-4">
                            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("MongoDB Service Troubleshooting")}</h3>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{L(
                                    "If your local connection fails or times out, verify the Windows background service using the steps below."
                                )}</p>
                            </div>
                        </div>

                        {/* Step-by-Step Guide */}
                        <div className="relative pl-6 space-y-6 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-gray-200 dark:before:bg-gray-700">

                            {/* Step 1 */}
                            <div className="relative flex items-start gap-4">
                                <span className="absolute -left-[30px] top-0 w-6 h-6 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800">
                                    1
                                </span>
                                <div className="text-sm text-gray-700 dark:text-gray-300">{L("Press <0>⊞ Win</0> on your keyboard or open the Start Menu.", [
                                        <kbd className="px-2 py-1 text-xs font-semibold text-gray-800 bg-gray-100 border border-gray-200 rounded-lg dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600 shadow-sm">⊞ Win</kbd>
                                    ])}</div>
                            </div>

                            {/* Step 2 */}
                            <div className="relative flex items-start gap-4">
                                <span className="absolute -left-[30px] top-0 w-6 h-6 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800">
                                    2
                                </span>
                                <div className="text-sm text-gray-700 dark:text-gray-300">{L("Type <0>Services</0> and open the system app.", [
                                        __c => <span className="font-semibold text-gray-900 dark:text-white">{__c}</span>
                                    ])}</div>
                            </div>

                            {/* Step 3 */}
                            <div className="relative flex items-start gap-4">
                                <span className="absolute -left-[30px] top-0 w-6 h-6 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800">
                                    3
                                </span>
                                <div className="text-sm text-gray-700 dark:text-gray-300">{L("Scroll down and locate <0>MongoDB Server (MongoDB)</0>.", [
                                        <code className="text-xs font-mono bg-gray-100 dark:bg-gray-900 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded border border-gray-200 dark:border-gray-800">MongoDB Server (MongoDB)</code>
                                    ])}</div>
                            </div>

                            {/* Step 4 - Visual Table Component */}
                            <div className="relative flex items-start gap-4">
                                <span className="absolute -left-[30px] top-0 w-6 h-6 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800">
                                    4
                                </span>
                                <div className="w-full space-y-2">
                                    <p className="text-sm text-gray-700 dark:text-gray-300">{L("Check the service status column:")}</p>
                                    <div className="bg-gray-50 dark:bg-gray-900 rounded-xl p-3 border border-gray-200 dark:border-gray-800">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono">
                                            <span className="text-gray-900 dark:text-gray-200 font-semibold">MongoDB Server (MongoDB)</span>
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                                Running
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Step 5 - Action Panel */}
                            <div className="relative flex items-start gap-4">
                                <span className="absolute -left-[30px] top-0 w-6 h-6 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800">
                                    5
                                </span>
                                <div className="w-full space-y-2">
                                    <p className="text-sm text-gray-700 dark:text-gray-300">{L("If status shows <0>Not Running</0> or blank:", [
                                            __c => <span className="font-semibold text-rose-600 dark:text-rose-400">{__c}</span>
                                        ])}</p>
                                    <div className="bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-xl p-3.5 text-xs text-gray-700 dark:text-gray-300 flex flex-wrap items-center gap-2">
                                        <span>{L("Right-click on")}</span>
                                        <code className="font-mono bg-white dark:bg-gray-900 px-2 py-0.5 rounded border border-gray-200 dark:border-gray-800">
                                            MongoDB Server
                                        </code>
                                        <span>{L("and select")}</span>
                                        <span className="font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/80 px-2.5 py-0.5 rounded border border-emerald-300 dark:border-emerald-800">{L("▶ Start")}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Confirmation Card */}
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/50 rounded-xl p-4 flex items-center gap-3">
                            <svg className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                            <p className="text-xs font-medium text-emerald-900 dark:text-emerald-200">{L(
                                    "Once the status changes to <0>Running</0>, re-open your terminal or Compass and try connecting again.",
                                    [__c => <span className="font-bold">{__c}</span>]
                                )}</p>
                        </div>
                    </section>, <section className="space-y-6">
                        {/* Section Header */}
                        <div className="flex items-center gap-3 border-b border-gray-200 dark:border-gray-800 pb-4">
                            <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0 border border-cyan-200 dark:border-cyan-800/60">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("MongoDB Shell Commands")}</h3>
                                <p className="text-xs text-gray-600 dark:text-gray-400">{L(
                                        "Essential <0>mongosh</0> cheat sheet for database management, CRUD, operators, and queries.",
                                        [
                                            <code className="font-mono text-cyan-600 dark:text-cyan-400">mongosh</code>
                                        ]
                                    )}</p>
                            </div>
                        </div>

                        {/* Main Shell Container */}
                        <div className="bg-white dark:bg-gray-950 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-lg dark:shadow-xl overflow-hidden transition-colors">

                            {/* Shell Header Bar */}
                            <div className="bg-gray-100 dark:bg-gray-900/90 px-4 py-3 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block"></span>
                                    <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block"></span>
                                    <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block"></span>
                                    <span className="ml-2 text-xs font-mono text-gray-600 dark:text-gray-400">mongosh — terminal</span>
                                </div>
                                <span className="text-[11px] font-mono text-cyan-700 dark:text-cyan-400 bg-cyan-100 dark:bg-cyan-950/60 px-2.5 py-0.5 rounded-full border border-cyan-300 dark:border-cyan-800/60">
                                    v2.0+
                                </span>
                            </div>

                            {/* Content Grid */}
                            <div className="p-5 space-y-8">

                                {/* 1. Database & Collection Operations */}
                                <div className="space-y-3">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-400 flex items-center gap-2">{L(
                                            "<0/>Database & Collection Operations",
                                            [<span className="w-2 h-2 rounded-full bg-cyan-500"></span>]
                                        )}</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-cyan-800 dark:text-cyan-300 overflow-x-auto scrollbar-none"><code>show dbs</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">{L("List all databases on the server")}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-cyan-800 dark:text-cyan-300 overflow-x-auto scrollbar-none"><code>use databaseName</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">{L("Switch database (creates if missing)")}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-cyan-800 dark:text-cyan-300 overflow-x-auto scrollbar-none"><code>show collections</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">{L("List all collections in current DB")}</p>
                                        </div>

                                        <div className="p-3 bg-rose-50 dark:bg-rose-950/20 rounded-xl border border-rose-200 dark:border-rose-900/40">
                                            <pre className="text-xs font-mono text-rose-700 dark:text-rose-400 overflow-x-auto scrollbar-none"><code>db.dropDatabase()</code></pre>
                                            <p className="text-xs text-rose-600 dark:text-rose-300/80 mt-2">{L("⚠️ Permanently delete active database")}</p>
                                        </div>

                                    </div>
                                </div>

                                {/* 2. Create Commands */}
                                <div className="space-y-3">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-2">{L(
                                            "<0/>Insert Commands (Create)",
                                            [<span className="w-2 h-2 rounded-full bg-emerald-500"></span>]
                                        )}</h4>
                                    <div className="space-y-3">

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-emerald-800 dark:text-emerald-400 overflow-x-auto scrollbar-none"><code>db.student.insertOne({"{"}"studentName": "axmad"{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L("Insert a single document")}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-emerald-800 dark:text-emerald-400 overflow-x-auto scrollbar-none"><code>{`db.student.insertMany([
  { "studentName": "axmad", "name": "axmad" },
  { "studentName": "jaamac", "name": "jaamac" }
])`}</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L("Insert multiple documents in bulk")}</p>
                                        </div>

                                    </div>
                                </div>

                                {/* 3. Read & Projections */}
                                <div className="space-y-3">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400 flex items-center gap-2">{L(
                                            "<0/>Find & Projection (Read)",
                                            [<span className="w-2 h-2 rounded-full bg-purple-500"></span>]
                                        )}</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-purple-800 dark:text-purple-300 overflow-x-auto scrollbar-none"><code>db.student.find()</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L("Fetch all documents")}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-purple-800 dark:text-purple-300 overflow-x-auto scrollbar-none"><code>db.student.find({"{"}studentName: "axmad"{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L("Filter documents by criteria")}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-purple-800 dark:text-purple-300 overflow-x-auto scrollbar-none"><code>db.student.findOne({"{"}studentName: "axmad"{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L("Fetch first matching document")}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-purple-800 dark:text-purple-300 overflow-x-auto scrollbar-none"><code>db.student.find({"{"}studentName: "axmad"{"}"}, {"{"}name: 1{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L(
                                                    "Include <0>name</0> field only",
                                                    [<code className="text-purple-600 dark:text-purple-400">name</code>]
                                                )}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800 col-span-1 md:col-span-2">
                                            <pre className="text-xs font-mono text-purple-800 dark:text-purple-300 overflow-x-auto scrollbar-none"><code>db.student.find({"{"}studentName: "axmad"{"}"}, {"{"}name: 0{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L(
                                                    "Exclude <0>name</0> field from results",
                                                    [<code className="text-purple-600 dark:text-purple-400">name</code>]
                                                )}</p>
                                        </div>

                                    </div>
                                </div>

                                {/* 4. Query Modifiers */}
                                <div className="space-y-3">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-2">{L(
                                            "<0/>Query Modifiers & Aggregations",
                                            [<span className="w-2 h-2 rounded-full bg-amber-500"></span>]
                                        )}</h4>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-amber-800 dark:text-amber-300 overflow-x-auto scrollbar-none"><code>db.student.countDocuments({"{"}username: "axmad"{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L("Count matching documents")}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-amber-800 dark:text-amber-300 overflow-x-auto scrollbar-none"><code>db.users.find().limit(3)</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L("Limit output to 3 results")}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-amber-800 dark:text-amber-300 overflow-x-auto scrollbar-none"><code>db.users.find().skip(2)</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L("Skip first 2 results")}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-amber-800 dark:text-amber-300 overflow-x-auto scrollbar-none"><code>db.users.find().sort({"{"}name: 1{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L("Sort Ascending (A → Z)")}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800 col-span-1 sm:col-span-2">
                                            <pre className="text-xs font-mono text-amber-800 dark:text-amber-300 overflow-x-auto scrollbar-none"><code>db.users.find().sort({"{"}name: -1{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L("Sort Descending (Z → A)")}</p>
                                        </div>

                                    </div>
                                </div>

                                {/* 5. Update & Delete */}
                                <div className="space-y-3">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400 flex items-center gap-2">{L(
                                            "<0/>Update & Delete Operations",
                                            [<span className="w-2 h-2 rounded-full bg-rose-500"></span>]
                                        )}</h4>
                                    <div className="space-y-3">

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-rose-800 dark:text-rose-300 overflow-x-auto scrollbar-none"><code>{`db.users.updateOne(
  { name: "axmad" },
  { $set: { username: "axmad123" } }
)`}</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L("Update field in first matching document")}</p>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div className="p-3 bg-rose-50 dark:bg-rose-950/10 rounded-xl border border-rose-200 dark:border-rose-900/30">
                                                <pre className="text-xs font-mono text-rose-700 dark:text-rose-400 overflow-x-auto scrollbar-none"><code>db.users.deleteOne({"{"}name: "axmad"{"}"})</code></pre>
                                                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L("Delete single matching document")}</p>
                                            </div>
                                            <div className="p-3 bg-rose-100 dark:bg-rose-950/20 rounded-xl border border-rose-300 dark:border-rose-900/50">
                                                <pre className="text-xs font-mono text-rose-800 dark:text-rose-400 overflow-x-auto scrollbar-none"><code>db.users.deleteMany({"{"}name: "axmad"{"}"})</code></pre>
                                                <p className="text-xs text-rose-700 dark:text-rose-300/80 mt-1.5">{L("Delete ALL matching documents")}</p>
                                            </div>
                                        </div>

                                    </div>
                                </div>

                                {/* 6. Comparison & Logical Operators */}
                                <div className="space-y-3">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400 flex items-center gap-2">{L(
                                            "<0/>Comparison & Logical Operators",
                                            [<span className="w-2 h-2 rounded-full bg-sky-500"></span>]
                                        )}</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-sky-800 dark:text-sky-300 overflow-x-auto scrollbar-none"><code>db.student.find({"{"}studentName: {"{"}$eq: "axmad"{"}"}{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L(
                                                    "<0>$eq</0>: Equals to",
                                                    [<code className="text-sky-600 dark:text-sky-400">$eq</code>]
                                                )}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-sky-800 dark:text-sky-300 overflow-x-auto scrollbar-none"><code>db.student.find({"{"}studentName: {"{"}$ne: "axmad"{"}"}{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L(
                                                    "<0>$ne</0>: Not equal to",
                                                    [<code className="text-sky-600 dark:text-sky-400">$ne</code>]
                                                )}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800 col-span-1 md:col-span-2">
                                            <pre className="text-xs font-mono text-sky-800 dark:text-sky-300 overflow-x-auto scrollbar-none"><code>db.student.find({"{"}studentName: {"{"}$not: {"{"}$eq: "axmad"{"}"}{"}"}{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L(
                                                    "<0>$not</0>: Negates the query expression",
                                                    [<code className="text-sky-600 dark:text-sky-400">$not</code>]
                                                )}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-sky-800 dark:text-sky-300 overflow-x-auto scrollbar-none"><code>db.students.find({"{"}age: {"{"}$gt: 20{"}"}{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L(
                                                    "<0>$gt</0>: Greater than",
                                                    [<code className="text-sky-600 dark:text-sky-400">$gt</code>]
                                                )}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-sky-800 dark:text-sky-300 overflow-x-auto scrollbar-none"><code>db.students.find({"{"}age: {"{"}$gte: 20{"}"}{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L(
                                                    "<0>$gte</0>: Greater than or equal",
                                                    [<code className="text-sky-600 dark:text-sky-400">$gte</code>]
                                                )}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-sky-800 dark:text-sky-300 overflow-x-auto scrollbar-none"><code>db.students.find({"{"}age: {"{"}$lt: 20{"}"}{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L(
                                                    "<0>$lt</0>: Less than",
                                                    [<code className="text-sky-600 dark:text-sky-400">$lt</code>]
                                                )}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-sky-800 dark:text-sky-300 overflow-x-auto scrollbar-none"><code>db.students.find({"{"}age: {"{"}$lte: 20{"}"}{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L(
                                                    "<0>$lte</0>: Less than or equal",
                                                    [<code className="text-sky-600 dark:text-sky-400">$lte</code>]
                                                )}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-sky-800 dark:text-sky-300 overflow-x-auto scrollbar-none"><code>db.students.find({"{"}location: {"{"}$in: ["Somalia", "jabuuti"]{"}"}{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L(
                                                    "<0>$in</0>: Matches any value in array",
                                                    [<code className="text-sky-600 dark:text-sky-400">$in</code>]
                                                )}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-sky-800 dark:text-sky-300 overflow-x-auto scrollbar-none"><code>db.students.find({"{"}location: {"{"}$nin: ["Somalia", "jabuuti"]{"}"}{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L(
                                                    "<0>$nin</0>: Matches none of the values in array",
                                                    [<code className="text-sky-600 dark:text-sky-400">$nin</code>]
                                                )}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-sky-800 dark:text-sky-300 overflow-x-auto scrollbar-none"><code>db.students.find({"{"}$and: [{"{"}location: "Somalia"{"}"}, {"{"}age: 20{"}"}]{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L(
                                                    "<0>$and</0>: All conditions must be true",
                                                    [<code className="text-sky-600 dark:text-sky-400">$and</code>]
                                                )}</p>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-xl border border-gray-200 dark:border-gray-800">
                                            <pre className="text-xs font-mono text-sky-800 dark:text-sky-300 overflow-x-auto scrollbar-none"><code>db.students.find({"{"}$or: [{"{"}location: "Somalia"{"}"}, {"{"}age: 20{"}"}]{"}"})</code></pre>
                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">{L(
                                                    "<0>$or</0>: At least one condition must be true",
                                                    [<code className="text-sky-600 dark:text-sky-400">$or</code>]
                                                )}</p>
                                        </div>

                                    </div>
                                </div>

                            </div>

                            {/* Footer Pro Tip Bar */}
                            <div className="bg-gray-100 dark:bg-gray-900 px-4 py-3 border-t border-gray-200 dark:border-gray-800 flex items-center gap-3">
                                <div className="w-6 h-6 rounded-lg bg-cyan-200 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-400 flex items-center justify-center shrink-0 border border-cyan-300 dark:border-cyan-800/50">
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </div>
                                <p className="text-xs text-gray-700 dark:text-gray-300">{L(
                                        "Run <0>mongosh</0> in your terminal to open the interactive MongoDB Shell.",
                                        [
                                            <kbd className="px-1.5 py-0.5 font-mono text-[11px] bg-gray-200 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded text-cyan-800 dark:text-cyan-300">mongosh</kbd>
                                        ]
                                    )}</p>
                            </div>

                        </div>
                    </section>]
                )}</div>
    );
};

export default MongoDB;