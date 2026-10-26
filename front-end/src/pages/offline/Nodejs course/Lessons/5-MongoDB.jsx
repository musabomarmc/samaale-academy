
import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/nodejs.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);
const MongoDB = () => {
    return (
        <div id="databases-mongodb" className="max-w-5xl mx-auto p-4 md:p-6 space-y-8">
            {/* Header Section */}
            <header className="border-b border-gray-200 dark:border-gray-800 pb-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xl shadow-inner">
                        🍃
                    </div>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{L("Databases — MongoDB")}</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{L("NoSQL · Documents · CRUD · Queries · Pagination · Filtering")}</p>
                    </div>
                </div>
            </header>

            {/* Introduction Section */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">{L(
                        "<0/>Introduction",
                        [<span className="w-2 h-2 rounded-full bg-indigo-500"></span>]
                    )}</h2>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{L(
                    "Now we'll connect our Node.js applications to databases. A database allows us to store application data permanently, such as:"
                )}</p>
                <div className="flex flex-wrap gap-2">
                    {['Users', 'Products', 'Orders', 'Messages', 'Posts'].map((item) => (
                        <span key={item} className="text-xs bg-gray-100 dark:bg-gray-700/60 text-gray-700 dark:text-gray-300 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700">
                            {L.v(item)}
                        </span>
                    ))}
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{L(
                        "We'll focus on <0>MongoDB</0>, a popular NoSQL database that works well with Node.js.",
                        [
                            __c => <span className="font-semibold text-indigo-600 dark:text-indigo-400">{__c}</span>
                        ]
                    )}</p>
            </section>

            {/* 1. What is MongoDB? */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-indigo-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        1
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("What is MongoDB?")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("MongoDB is a <0>NoSQL document database</0>.", [
                                __c => <span className="font-semibold text-indigo-600 dark:text-indigo-400">{__c}</span>
                            ])}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L(
                            "Instead of storing data mainly in rows and columns like a traditional SQL database, MongoDB stores data as documents."
                        )}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`{\n  "name": "Ali",\n  "age": 20,\n  "email": "ali@example.com"\n}`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Documents are grouped into collections.")}</p>
                        <div className="bg-gray-50 dark:bg-gray-900/70 rounded-xl p-4 border border-gray-200 dark:border-gray-700 mt-2">
                            <div className="flex flex-col items-center gap-1 text-sm font-mono text-gray-700 dark:text-gray-300">
                                <span className="bg-indigo-100 dark:bg-indigo-900/30 px-4 py-1 rounded">MongoDB</span>
                                <span className="text-gray-400">↓</span>
                                <span className="bg-blue-100 dark:bg-blue-900/30 px-4 py-1 rounded">Database</span>
                                <span className="text-gray-400">↓</span>
                                <span className="bg-purple-100 dark:bg-purple-900/30 px-4 py-1 rounded">Collection</span>
                                <span className="text-gray-400">↓</span>
                                <span className="bg-indigo-100 dark:bg-indigo-900/30 px-4 py-1 rounded">Documents</span>
                            </div>
                        </div>
                        <div className="bg-indigo-50/50 dark:bg-indigo-950/20 border-l-4 border-indigo-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-indigo-800 dark:text-indigo-300">{L(
                                    "<0>📌 Summary:</0> MongoDB stores data as flexible JSON-like documents inside collections.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. Create */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-indigo-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        2
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Create")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("Creating means adding new data to the database.")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`await users.insertOne({\n  name: "Ali",\n  age: 20\n});`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("You can also create multiple documents:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`await users.insertMany([\n  { name: "Ali", age: 20 },\n  { name: "Sara", age: 22 }\n]);`}
                            </code>
                        </div>
                        <div className="bg-indigo-50/50 dark:bg-indigo-950/20 border-l-4 border-indigo-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-indigo-800 dark:text-indigo-300">{L(
                                    "<0>📌 Summary:</0> Create = add new documents to MongoDB.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. Read */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-indigo-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        3
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Read")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("Reading means retrieving data.")}</p>
                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-2">{L("Find all users:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const users = await collection.find({}).toArray();`}
                            </code>
                        </div>
                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-2">{L("Find one user:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const user = await collection.findOne({\n  name: "Ali"\n});`}
                            </code>
                        </div>
                        <div className="bg-indigo-50/50 dark:bg-indigo-950/20 border-l-4 border-indigo-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-indigo-800 dark:text-indigo-300">{L(
                                    "<0>📌 Summary:</0> Read = retrieve documents from MongoDB.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4. Update */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-indigo-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        4
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Update")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("Update changes existing data.")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`await collection.updateOne(\n  { name: "Ali" },\n  { $set: { age: 21 } }\n);`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("The user's age changes from <0>20</0> to <1>21</1>.", [
                                <span className="font-mono text-gray-700 dark:text-gray-300">20</span>,
                                <span className="font-mono text-indigo-600 dark:text-indigo-400">21</span>
                            ])}</p>
                        <div className="bg-indigo-50/50 dark:bg-indigo-950/20 border-l-4 border-indigo-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-indigo-800 dark:text-indigo-300">{L(
                                    "<0>📌 Summary:</0> Update = modify existing documents.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5. Delete */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-indigo-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        5
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Delete")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("Delete removes data.")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`await collection.deleteOne({\n  name: "Ali"\n});`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("You can also delete multiple documents:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`await collection.deleteMany({\n  age: { $lt: 18 }\n});`}
                            </code>
                        </div>
                        <div className="bg-indigo-50/50 dark:bg-indigo-950/20 border-l-4 border-indigo-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-indigo-800 dark:text-indigo-300">{L(
                                    "<0>📌 Summary:</0> Delete = remove documents from the database.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 6. Search */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-indigo-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        6
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Search")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("MongoDB allows you to search for documents using queries.")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const users = await collection.find({\n  age: 20\n}).toArray();`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("You can also search using conditions:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const users = await collection.find({\n  age: { $gte: 18 }\n}).toArray();`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("<0>$gte</0> means greater than or equal to.", [
                                <span className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-indigo-600 dark:text-indigo-400">$gte</span>
                            ])}</p>
                        <div className="bg-indigo-50/50 dark:bg-indigo-950/20 border-l-4 border-indigo-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-indigo-800 dark:text-indigo-300">{L(
                                    "<0>📌 Summary:</0> Search = find documents that match specific conditions.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 7. Pagination */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-indigo-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        7
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Pagination")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L(
                            "Pagination is used when you have a lot of results. Instead of returning 10,000 users at once:"
                        )}</p>
                        <div className="bg-gray-50 dark:bg-gray-900/70 rounded-xl p-4 border border-gray-200 dark:border-gray-700 mt-2">
                            <div className="space-y-1 text-sm font-mono text-gray-700 dark:text-gray-300">
                                <div className="flex items-center gap-2">
                                    <span className="bg-blue-100 dark:bg-blue-900/30 px-3 py-1 rounded">Page 1</span>
                                    <span className="text-gray-400">→</span>
                                    <span className="bg-gray-200 dark:bg-gray-700 px-3 py-1 rounded">Users 1–20</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="bg-blue-100 dark:bg-blue-900/30 px-3 py-1 rounded">Page 2</span>
                                    <span className="text-gray-400">→</span>
                                    <span className="bg-gray-200 dark:bg-gray-700 px-3 py-1 rounded">Users 21–40</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="bg-blue-100 dark:bg-blue-900/30 px-3 py-1 rounded">Page 3</span>
                                    <span className="text-gray-400">→</span>
                                    <span className="bg-gray-200 dark:bg-gray-700 px-3 py-1 rounded">Users 41–60</span>
                                </div>
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("MongoDB provides:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const users = await collection\n  .find({})\n  .skip(20)\n  .limit(20)\n  .toArray();`}
                            </code>
                        </div>
                        <div className="bg-indigo-50/50 dark:bg-indigo-950/20 border-l-4 border-indigo-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-indigo-800 dark:text-indigo-300">{L(
                                    "<0>📌 Summary:</0> Pagination splits large results into smaller pages.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 8. Sort */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-indigo-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        8
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Sort")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("Sorting controls the order of results.")}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("For example, sort users by age:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const users = await collection\n  .find({})\n  .sort({ age: 1 })\n  .toArray();`}
                            </code>
                        </div>
                        <div className="grid grid-cols-2 gap-3 mt-3">
                            <div className="bg-indigo-50 dark:bg-indigo-950/20 p-3 rounded-xl border border-indigo-200 dark:border-indigo-800/30">
                                <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-400">{L("1 → Ascending")}</p>
                                <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">A → Z, 1 → 10</p>
                            </div>
                            <div className="bg-purple-50 dark:bg-purple-950/20 p-3 rounded-xl border border-purple-200 dark:border-purple-800/30">
                                <p className="text-sm font-semibold text-purple-700 dark:text-purple-400">{L("-1 → Descending")}</p>
                                <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">Z → A, 10 → 1</p>
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("Descending:")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-1 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`.sort({ age: -1 })`}
                            </code>
                        </div>
                        <div className="bg-indigo-50/50 dark:bg-indigo-950/20 border-l-4 border-indigo-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-indigo-800 dark:text-indigo-300">{L(
                                    "<0>📌 Summary:</0> Sort = control the order of your results.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 9. Filter */}
            <section className="bg-white dark:bg-gray-800/90 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/80 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-indigo-600 text-white font-mono text-xs font-bold flex items-center justify-center ring-4 ring-white dark:ring-gray-800 shrink-0 mt-0.5">
                        9
                    </span>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{L("Filter")}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{L("Filtering returns only documents that match certain conditions.")}</p>
                        <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-3 mt-2 font-mono text-sm border border-gray-200 dark:border-gray-800">
                            <code className="text-gray-700 dark:text-gray-300">
                                {`const users = await collection.find({\n  age: { $gte: 18 },\n  country: "Somalia"\n}).toArray();`}
                            </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">{L("This finds users who:")}</p>
                        <div className="bg-gray-50 dark:bg-gray-900/70 rounded-xl p-4 border border-gray-200 dark:border-gray-700 mt-2">
                            <div className="space-y-1 text-sm font-mono text-gray-700 dark:text-gray-300">
                                <div className="flex items-center gap-2">
                                    <span className="bg-indigo-100 dark:bg-indigo-900/30 px-3 py-1 rounded">age ≥ 18</span>
                                    <span className="text-gray-400 font-sans">AND</span>
                                    <span className="bg-blue-100 dark:bg-blue-900/30 px-3 py-1 rounded">country = Somalia</span>
                                </div>
                            </div>
                        </div>
                        <div className="bg-indigo-50/50 dark:bg-indigo-950/20 border-l-4 border-indigo-500 p-3 rounded-r-xl mt-3">
                            <p className="text-sm text-indigo-800 dark:text-indigo-300">{L(
                                    "<0>📌 Summary:</0> Filter = return only the data that matches your conditions.",
                                    [__c => <span className="font-semibold">{__c}</span>]
                                )}</p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default MongoDB;