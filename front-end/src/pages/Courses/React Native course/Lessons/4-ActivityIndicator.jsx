import { useState } from 'react'
import { BiLoaderAlt } from "react-icons/bi";

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/react-native.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const ActivityIndicator = () => {
    const [copiedCommand, setCopiedCommand] = useState(null);

    const copyToClipboard = (text, id) => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text);
            setCopiedCommand(id);
            setTimeout(() => setCopiedCommand(null), 2000);
        }
    };

    return (
        <div id='activityIndicator' className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 py-12 px-4 sm:px-6 lg:px-8 font-sans antialiased transition-colors duration-300">
            <div className="max-w-5xl mx-auto space-y-10">
                {/* Activity Indicator Component */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl text-blue-600 dark:text-blue-400"><BiLoaderAlt /></span>
                        <h3 className="text-xl font-bold text-blue-600 dark:text-blue-400">{L("Activity Indicator")}</h3>
                    </div>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L("Shows a loading spinner (like when fetching data).")}</li>
                    </ul>

                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example:")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">JavaScript</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import { View, ActivityIndicator } from "react-native";
                
                export default function App() {
                  return (
                    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
                      <ActivityIndicator size="large" color="blue" />
                    </View>
                  );
                }`, 'activity-example')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'activity-example' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import { View, ActivityIndicator } from "react-native";
                
                export default function App() {
                  return (
                    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
                      <ActivityIndicator size="large" color="blue" />
                    </View>
                  );
                }`}
                            </pre>
                        </div>
                    </div>

                    {/* Props Section */}
                    <div className="pt-2">
                        <p className="text-sm text-slate-600 dark:text-slate-400 font-medium mb-2">{L("Its Props")}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-cyan-700 dark:text-cyan-300">size</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("<0>\"small\"</0> | <1>\"large\"</1> (or numeric size).", [
                                        __c => <span className="text-emerald-700 dark:text-emerald-300">{__c}</span>,
                                        __c => <span className="text-emerald-700 dark:text-emerald-300">{__c}</span>
                                    ])}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-purple-700 dark:text-purple-300">color</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L(
                                        "<0>\"red\"</0> → spinner color.",
                                        [__c => <span className="text-rose-700 dark:text-rose-400">{__c}</span>]
                                    )}</p>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}

export default ActivityIndicator