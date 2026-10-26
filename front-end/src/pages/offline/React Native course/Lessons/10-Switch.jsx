import { useState } from 'react'
import { BiToggleLeft } from "react-icons/bi";

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/react-native.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const Switch = () => {
    const [copiedCommand, setCopiedCommand] = useState(null);

    const copyToClipboard = (text, id) => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text);
            setCopiedCommand(id);
            setTimeout(() => setCopiedCommand(null), 2000);
        }
    };
    return (
        <div id='switch' className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 py-12 px-4 sm:px-6 lg:px-8 font-sans antialiased transition-colors duration-300">
            <div className="max-w-5xl mx-auto space-y-10">
                {/* Switch Component */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl text-purple-600 dark:text-purple-400"><BiToggleLeft /></span>
                        <h3 className="text-xl font-bold text-purple-600 dark:text-purple-400">{L("Switch")}</h3>
                        <span className="text-xs text-slate-500 dark:text-slate-500 bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded-full">{L("Toggle on/off")}</span>
                    </div>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L("Works like a checkbox but mobile-friendly.")}</li>
                    </ul>

                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example: Switch")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">App.js</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React, { useState } from "react";
      import { View, Switch, Text, StyleSheet } from "react-native";
      
      export default function App() {
        const [isEnabled, setIsEnabled] = useState(false);
      
        return (
          <View style={styles.container}>
            {/* Toggle switch */}
            <Switch 
              value={isEnabled} 
              onValueChange={(val) => setIsEnabled(val)}
              thumbColor={isEnabled ? "#f5dd4b" : "#f4f3f4"}
              trackColor={{ false: "#767577", true: "#81b0ff" }}
            />
            <Text>{isEnabled ? "Switch is ON ✅" : "Switch is OFF ❌"}</Text>
          </View>
        );
      }
      
      const styles = StyleSheet.create({
        container: { flex: 1, justifyContent: "center", alignItems: "center" },
      });`, 'switch-example')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'switch-example' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React, { useState } from "react";
      import { View, Switch, Text, StyleSheet } from "react-native";
      
      export default function App() {
        const [isEnabled, setIsEnabled] = useState(false);
      
        return (
          <View style={styles.container}>
            {/* Toggle switch */}
            <Switch 
              value={isEnabled} 
              onValueChange={(val) => setIsEnabled(val)}
              thumbColor={isEnabled ? "#f5dd4b" : "#f4f3f4"}
              trackColor={{ false: "#767577", true: "#81b0ff" }}
            />
            <Text>{isEnabled ? "Switch is ON ✅" : "Switch is OFF ❌"}</Text>
          </View>
        );
      }
      
      const styles = StyleSheet.create({
        container: { flex: 1, justifyContent: "center", alignItems: "center" },
      });`}
                            </pre>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-sm text-purple-600 dark:text-purple-400">🔄</span>
                                <p className="text-xs text-slate-600 dark:text-slate-500 italic">{L("Tap the switch to toggle between ON and OFF states.")}</p>
                            </div>
                        </div>
                    </div>

                    {/* Common Props */}
                    <div className="pt-2">
                        <p className="text-sm text-slate-600 dark:text-slate-400 font-medium mb-2">{L("Commonly Used Props")}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-cyan-700 dark:text-cyan-300">value</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("Current state (<0>true</0> | <1>false</1>).", [
                                        __c => <span className="text-emerald-700 dark:text-emerald-300">{__c}</span>,
                                        __c => <span className="text-emerald-700 dark:text-emerald-300">{__c}</span>
                                    ])}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-rose-700 dark:text-rose-400">onValueChange</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("Event when toggled.")}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-emerald-700 dark:text-emerald-300">thumbColor</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("Color of the switch thumb.")}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-purple-700 dark:text-purple-300">trackColor</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L(
                                        "Color of the switch track (<0>{ false: \"#767577\", true: \"#81b0ff\" }</0>).",
                                        [
                                            __c => <span className="text-emerald-700 dark:text-emerald-300">{__c}</span>
                                        ]
                                    )}</p>
                            </div>
                        </div>
                    </div>

                    {/* Tips Section */}
                    <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-purple-500/30 dark:border-purple-500/20">
                        <p className="text-xs text-slate-700 dark:text-slate-300">{L(
                                "<0/> Tip: Use <1>value</1> and <2>onValueChange</2> together to create a <3>controlled component</3>.",
                                [
                                    <span className="text-purple-600 dark:text-purple-400">💡</span>,
                                    <code className="text-cyan-700 dark:text-cyan-300">value</code>,
                                    <code className="text-cyan-700 dark:text-cyan-300">onValueChange</code>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>
                                ]
                            )}</p>
                    </div>
                </section>
            </div>
        </div>
    );
}

export default Switch