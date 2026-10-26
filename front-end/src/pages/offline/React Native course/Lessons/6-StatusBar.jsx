import { useState } from 'react'
import { IoPhonePortraitOutline } from "react-icons/io5";
import { GrInstallOption } from "react-icons/gr";

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/react-native.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const StatusBar = () => {
    const [copiedCommand, setCopiedCommand] = useState(null);

    const copyToClipboard = (text, id) => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text);
            setCopiedCommand(id);
            setTimeout(() => setCopiedCommand(null), 2000);
        }
    };
    return (
        <div id='statusBar' className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 py-12 px-4 sm:px-6 lg:px-8 font-sans antialiased transition-colors duration-300">
            <div className="max-w-5xl mx-auto space-y-10">
                {/* StatusBar Component */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl text-slate-600 dark:text-slate-300"><IoPhonePortraitOutline /></span>
                        <h3 className="text-xl font-bold text-slate-700 dark:text-slate-300">{L("StatusBar")}</h3>
                    </div>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L(
                            "The StatusBar lets you control the top bar (battery, time, network icons)."
                        )}</li>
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
                                    onClick={() => copyToClipboard(`import { View, Text } from "react-native";
      import { StatusBar } from "expo-status-bar";
      
      export default function App() {
        return (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <StatusBar style="light" />
            <Text style={{ fontSize: 22 }}>Hello with Light StatusBar</Text>
          </View>
        );
      }`, 'statusbar-example')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'statusbar-example' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import { View, Text } from "react-native";
      import { StatusBar } from "expo-status-bar";
      
      export default function App() {
        return (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <StatusBar style="light" />
            <Text style={{ fontSize: 22 }}>Hello with Light StatusBar</Text>
          </View>
        );
      }`}
                            </pre>
                        </div>
                    </div>

                    {/* Installation Note */}
                    <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-yellow-500/30 dark:border-yellow-500/20">
                        <p className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">{L("<0/> Install: <1>npm i expo-status-bar</1>", [
                                <span className="text-yellow-600 dark:text-yellow-400"><GrInstallOption /></span>,
                                <code className="text-cyan-700 dark:text-cyan-300">npm i expo-status-bar</code>
                            ])}</p>
                    </div>

                    {/* Import Note */}
                    <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-orange-500/30 dark:border-orange-500/20">
                        <p className="text-xs text-slate-700 dark:text-slate-300">{L(
                                "<0/> import { StatusBar } from \"react-native\"; style dark or light will not work",
                                [<span className="text-orange-600 dark:text-orange-400">⚠️</span>]
                            )}</p>
                        <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">{L(
                                "<0/> import { StatusBar } from \"expo-status-bar\"; style dark or light will work",
                                [<span className="text-emerald-600 dark:text-emerald-400">✅</span>]
                            )}</p>
                    </div>

                    {/* Props Section */}
                    <div className="pt-2">
                        <p className="text-sm text-slate-600 dark:text-slate-400 font-medium mb-2">{L("Its Props")}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-cyan-700 dark:text-cyan-300">style="light"</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("→ white text/icons.")}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-emerald-700 dark:text-emerald-300">style="dark"</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("→ dark text/icons.")}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-purple-700 dark:text-purple-300">hidden={true}</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("→ hide status bar.")}</p>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}

export default StatusBar