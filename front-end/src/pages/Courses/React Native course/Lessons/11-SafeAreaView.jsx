import { useState } from 'react'
import { BiMobileAlt } from "react-icons/bi";

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/react-native.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const SafeAreaView = () => {
    const [copiedCommand, setCopiedCommand] = useState(null);

    const copyToClipboard = (text, id) => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text);
            setCopiedCommand(id);
            setTimeout(() => setCopiedCommand(null), 2000);
        }
    };
    return (
        <div id='safeAreaView' className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 py-12 px-4 sm:px-6 lg:px-8 font-sans antialiased transition-colors duration-300">
            <div className="max-w-5xl mx-auto space-y-10">
                {/* SafeAreaView Component */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl text-cyan-600 dark:text-cyan-400"><BiMobileAlt /></span>
                        <h3 className="text-xl font-bold text-cyan-600 dark:text-cyan-400">{L("SafeAreaView")}</h3>
                        <span className="text-xs text-slate-500 dark:text-slate-500 bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded-full">{L("Safe Area")}</span>
                    </div>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L(
                            "Ensures content is displayed within the safe area boundaries of a device."
                        )}</li>
                        <li>{L(
                            "Prevents content from being hidden behind notches, status bars, or rounded corners."
                        )}</li>
                    </ul>

                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example: SafeAreaView")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">App.js</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React from "react";
import { View, Text, SafeAreaView, StyleSheet } from "react-native";

export default function App() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.text}>Content stays within safe area!</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  text: {
    fontSize: 18,
  },
});`, 'safeareaview-example')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'safeareaview-example' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React from "react";
import { View, Text, SafeAreaView, StyleSheet } from "react-native";

export default function App() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.text}>Content stays within safe area!</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  text: {
    fontSize: 18,
  },
});`}
                            </pre>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-sm text-cyan-600 dark:text-cyan-400">📱</span>
                                <p className="text-xs text-slate-600 dark:text-slate-500 italic">{L("On devices with notches, content will be pushed below the status bar.")}</p>
                            </div>
                        </div>
                    </div>

                    {/* Tips Section */}
                    <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-cyan-500/30 dark:border-cyan-500/20">
                        <p className="text-xs text-slate-700 dark:text-slate-300">{L(
                                "<0/> Tip: <1>SafeAreaView</1> is primarily for iOS devices with notches. On Android, it works but may not be necessary.",
                                [
                                    <span className="text-cyan-600 dark:text-cyan-400">💡</span>,
                                    <code className="text-cyan-700 dark:text-cyan-300">SafeAreaView</code>
                                ]
                            )}</p>
                    </div>
                </section>
            </div>
        </div>
    );
}

export default SafeAreaView