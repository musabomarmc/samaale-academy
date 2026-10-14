import { useState } from 'react'

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/react-native.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const StylingReactNative = () => {
    const [copiedCommand, setCopiedCommand] = useState(null);

    const copyToClipboard = (text, id) => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text);
            setCopiedCommand(id);
            setTimeout(() => setCopiedCommand(null), 2000);
        }
    };

    return (
        <div id='styling' className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 py-12 px-4 sm:px-6 lg:px-8 font-sans antialiased transition-colors duration-300">
            <div className="max-w-5xl mx-auto space-y-10">
                {/* Styling React Native Components */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl text-emerald-600 dark:text-emerald-400">🎨</span>
                        <h3 className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{L("Styling React Native Components")}</h3>
                        <span className="text-xs text-slate-500 dark:text-slate-500 bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded-full">{L("JavaScript objects")}</span>
                    </div>

                    <p className="text-sm text-slate-700 dark:text-slate-300">{L(
                            "React Native doesn't use CSS files or classes like web development. Instead, you style components using <0>JavaScript objects</0>. The style properties are mostly the same as CSS, but written in <1>camelCase</1> (e.g., <2>backgroundColor</2> instead of <3>background-color</3>).",
                            [
                                <code className="text-cyan-700 dark:text-cyan-300">JavaScript objects</code>,
                                __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                <code className="text-cyan-700 dark:text-cyan-300">backgroundColor</code>,
                                <code className="text-cyan-700 dark:text-cyan-300">background-color</code>
                            ]
                        )}</p>

                    {/* Example 1: Inline Styling */}
                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example 1: Inline Styling")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">App.js</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import { View, Text } from 'react-native';

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ fontSize: 20, color: 'green', fontWeight: 'bold' }}>
        Styled with inline style
      </Text>
    </View>
  );
}`, 'inline-styling')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'inline-styling' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import { View, Text } from 'react-native';

export default function App() {
    return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <Text style={{ fontSize: 20, color: 'green', fontWeight: 'bold' }}>
                Styled with inline style
            </Text>
        </View>
    );
}`}
                            </pre>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-sm text-emerald-600 dark:text-emerald-400">💡</span>
                                <p className="text-xs text-slate-600 dark:text-slate-500 italic">{L(
                                        "Inline styles are applied directly using the <0>style</0> prop with a JavaScript object.",
                                        [<code className="text-cyan-700 dark:text-cyan-300">style</code>]
                                    )}</p>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl text-emerald-600 dark:text-emerald-400">📱</span>
                        <h3 className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{L("StyleSheet API & Multiple Styles")}</h3>
                        <span className="text-xs text-slate-500 dark:text-slate-500 bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded-full">{L("Best Practice")}</span>
                    </div>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L(
                            "Inline styles are good for beginners, but big apps need organized styles."
                        )}</li>
                        <li>{L("<0>StyleSheet.create({ ... })</0> helps keep code clean and reusable.", [
                                <code className="text-cyan-700 dark:text-cyan-300">{`StyleSheet.create({ ... })`}</code>
                            ])}</li>
                        <li>{L(
                                "You can also pass multiple styles using an array <0>[style1, style2]</0>.",
                                [<code className="text-cyan-700 dark:text-cyan-300">[style1, style2]</code>]
                            )}</li>
                    </ul>

                    <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">App.js</span>
                            <button
                                type="button"
                                onClick={() => copyToClipboard(`import { Text, View, StyleSheet } from "react-native";

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={[styles.baseText, styles.title]}>
        StyleSheet & Multiple Styles
      </Text>
      <Text style={[styles.baseText, styles.subtitle]}>
        This text combines styles using an array.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
    justifyContent: "center",
    alignItems: "center",
  },
  baseText: {
    fontSize: 18,
    marginBottom: 10,
  },
  title: {
    color: "#1d3557",
    fontWeight: "bold",
    fontSize: 22,
  },
  subtitle: {
    color: "#e63946",
    fontStyle: "italic",
  },
});`, 'stylesheet-api')}
                                className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                            >
                                {L.v(copiedCommand === 'stylesheet-api' ? '✓ Copied!' : 'Copy')}
                            </button>
                        </div>
                        <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                            {`import { Text, View, StyleSheet } from "react-native";

export default function App() {
    return (
        <View style={styles.container}>
            <Text style={[styles.baseText, styles.title]}>
                StyleSheet & Multiple Styles
            </Text>
            <Text style={[styles.baseText, styles.subtitle]}>
                This text combines styles using an array.
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#f8f9fa",
        justifyContent: "center",
        alignItems: "center",
    },
    baseText: {
        fontSize: 18,
        marginBottom: 10,
    },
    title: {
        color: "#1d3557",
        fontWeight: "bold",
        fontSize: 22,
    },
    subtitle: {
        color: "#e63946",
        fontStyle: "italic",
    },
});`
                            }
                        </pre>
                        <div className="flex items-center gap-2 mt-2">
                            <span className="text-sm text-emerald-600 dark:text-emerald-400">⭐</span>
                            <p className="text-xs text-slate-600 dark:text-slate-500 italic">{L(
                                    "<0>Best Practice:</0> Use <1>StyleSheet.create()</1> for better performance and organize styles in a central location. Combine styles with arrays for reusability.",
                                    [
                                        __c => <strong>{__c}</strong>,
                                        <code className="text-cyan-700 dark:text-cyan-300">StyleSheet.create()</code>
                                    ]
                                )}</p>
                        </div>
                    </div>
                </section>

                <section className="space-y-4">
                    <div className='flex flex-col md:flex-row items-center gap-6 '>
                        <div className="flex-1 space-y-3">
                            <div className="flex items-center gap-3">
                                <span className="text-2xl text-emerald-600 dark:text-emerald-400" role="img" aria-label={L.v("Box icon")}>📦</span>
                                <h3 className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{L("Box Model")}</h3>
                                <span className="text-xs text-slate-500 dark:text-slate-500 bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded-full">{L("Layout")}</span>
                            </div>
                            <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                                <li>{L("Every component has a box around it (like HTML/CSS).")}</li>
                                <li>{L(
                                        "<0>padding</0> → space inside the box (between border & content).",
                                        [<code className="text-cyan-700 dark:text-cyan-300">padding</code>]
                                    )}</li>
                                <li>{L(
                                        "<0>margin</0> → space outside the box (between elements).",
                                        [<code className="text-cyan-700 dark:text-cyan-300">margin</code>]
                                    )}</li>
                                <li>{L(
                                        "<0>borderWidth</0> & <1>borderRadius</1> → control the outline and round corners.",
                                        [
                                            <code className="text-cyan-700 dark:text-cyan-300">borderWidth</code>,
                                            <code className="text-cyan-700 dark:text-cyan-300">borderRadius</code>
                                        ]
                                    )}</li>
                            </ul>
                        </div>

                        {/* Box Model Visual */}
                        <div className="rounded-xl">
                            <div className="flex items-center justify-center">
                                <div className="flex flex-col items-center p-8 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg border-2 border-emerald-300 dark:border-emerald-700">
                                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-1">{L("margin")}</span>

                                    <div className="flex flex-col items-center p-6 bg-blue-100 dark:bg-blue-900/30 rounded-md border-2 border-blue-300 dark:border-blue-700">
                                        <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 mb-1">{L("border")}</span>

                                        <div className="flex flex-col items-center p-5 bg-purple-100 dark:bg-purple-900/30 rounded-sm border-2 border-purple-300 dark:border-purple-700">
                                            <span className="text-xs font-semibold text-purple-600 dark:text-purple-400 mb-1">{L("padding")}</span>

                                            <div className="p-4 bg-rose-100 dark:bg-rose-900/30 rounded border-2 border-rose-300 dark:border-rose-700 min-w-[80px] text-center">
                                                <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">{L("content")}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Example Code */}
                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example: Box Model in Action")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">App.js</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React from "react";
import { Text, View, StyleSheet } from "react-native";

export default function App() {
  return (
    <View style={styles.container}>
      <View style={styles.box}>
        <Text style={styles.text}>Box Model</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f1faee",
    justifyContent: "center",
    alignItems: "center",
  },
  box: {
    backgroundColor: "#a8dadc",
    margin: 30,
    borderWidth: 3,
    borderColor: "#1d3557",
    borderRadius: 12,
  },
  text: {
    fontSize: 18,
    fontWeight: "bold",
  }
});`, 'box-model-example')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'box-model-example' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React from "react";
import { Text, View, StyleSheet } from "react-native";

export default function App() {
    return (
        <View style={styles.container}>
            <View style={styles.box}>
                <Text style={styles.text}>Box Model</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#f1faee",
        justifyContent: "center",
        alignItems: "center",
    },
    box: {
        backgroundColor: "#a8dadc",
        margin: 30,
        borderWidth: 3,
        borderColor: "#1d3557",
        borderRadius: 12,
    },
    text: {
        fontSize: 18,
        fontWeight: "bold",
    }
});`}
                            </pre>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-sm text-emerald-600 dark:text-emerald-400">💡</span>
                                <p className="text-xs text-slate-600 dark:text-slate-500 italic">{L(
                                        "<0>Note:</0> The <1>margin: 30</1> creates space around the box, <2>borderWidth: 3</2> adds a border, and <3>borderRadius: 12</3> rounds the corners.",
                                        [
                                            __c => <strong>{__c}</strong>,
                                            <code className="text-cyan-700 dark:text-cyan-300">margin: 30</code>,
                                            <code className="text-cyan-700 dark:text-cyan-300">borderWidth: 3</code>,
                                            <code className="text-cyan-700 dark:text-cyan-300">borderRadius: 12</code>
                                        ]
                                    )}</p>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl text-emerald-600 dark:text-emerald-400">🎯</span>
                        <h3 className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{L("Shadow and Elevation")}</h3>
                        <span className="text-xs text-slate-500 dark:text-slate-500 bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded-full">{L("3D Effect")}</span>
                    </div>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L("Used to make UI look 3D / raised.")}</li>
                        <li>{L(
                                "<0>iOS</0> → use <1>shadowColor</1>, <2>shadowOpacity</2>, <3>shadowOffset</3>, <4>shadowRadius</4>.",
                                [
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    <code className="text-cyan-700 dark:text-cyan-300">shadowColor</code>,
                                    <code className="text-cyan-700 dark:text-cyan-300">shadowOpacity</code>,
                                    <code className="text-cyan-700 dark:text-cyan-300">shadowOffset</code>,
                                    <code className="text-cyan-700 dark:text-cyan-300">shadowRadius</code>
                                ]
                            )}</li>
                        <li>{L(
                                "<0>Android</0> → use <1>elevation</1> (simple number, higher = more shadow).",
                                [
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    <code className="text-cyan-700 dark:text-cyan-300">elevation</code>
                                ]
                            )}</li>
                        <li className="text-slate-500 dark:text-slate-400 text-xs mt-1">{L("💡 Good for cards, buttons, modals.")}</li>
                    </ul>

                    {/* Shadow Demo - Visual Preview */}
                    <div className="p-4 rounded-xl dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <div className="flex flex-wrap items-center justify-center gap-8">
                            {/* iOS Shadow */}
                            <div className="flex flex-col items-center">
                                <div
                                    className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2),0_2px_4px_-1px_rgba(0,0,0,0.1)]"
                                    style={{
                                        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.2), 0 2px 4px -1px rgba(0,0,0,0.1)'
                                    }}
                                >
                                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{L("iOS Shadow")}</span>
                                </div>
                                <span className="text-xs text-slate-500 dark:text-slate-400 mt-2">{L("shadowOpacity: 0.2")}</span>
                            </div>

                            {/* Android Elevation */}
                            <div className="flex flex-col items-center">
                                <div
                                    className="bg-white dark:bg-slate-800 p-8 rounded-2xl"
                                    style={{
                                        boxShadow: '0 10px 15px -3px rgba(0,0,0,0.3)'
                                    }}
                                >
                                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{L("Android Elevation")}</span>
                                </div>
                                <span className="text-xs text-slate-500 dark:text-slate-400 mt-2">{L("elevation: 5")}</span>
                            </div>
                        </div>
                    </div>

                    {/* Code Example */}
                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example: Shadow & Elevation")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">App.js</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React from "react";
import { Text, View, StyleSheet } from "react-native";

export default function App() {
    return (
        <View style={styles.container}>
            <View style={styles.card}>
                <Text style={styles.cardText}>👁️ Shadow & Elevation</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#f0efeb",
        justifyContent: "center",
        alignItems: "center",
    },
    card: {
        backgroundColor: "#fff",
        padding: 20,
        borderRadius: 16,
        // iOS Shadow
        shadowColor: "#000",
        shadowOpacity: 0.2,
        shadowOffset: { width: 0, height: 4 },
        shadowRadius: 6,
        // Android Shadow
        elevation: 5,
    },
    cardText: {
        fontSize: 18,
        fontWeight: "500",
    },
});`, 'shadow-example')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'shadow-example' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React from "react";
import { Text, View, StyleSheet } from "react-native";

export default function App() {
    return (
        <View style={styles.container}>
            <View style={styles.card}>
                <Text style={styles.cardText}>👁️ Shadow & Elevation</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#f0efeb",
        justifyContent: "center",
        alignItems: "center",
    },
    card: {
        backgroundColor: "#fff",
        padding: 20,
        borderRadius: 16,
        // iOS Shadow
        shadowColor: "#000",
        shadowOpacity: 0.2,
        shadowOffset: { width: 0, height: 4 },
        shadowRadius: 6,
        // Android Shadow
        elevation: 5,
    },
    cardText: {
        fontSize: 18,
        fontWeight: "500",
    },
});`}
                            </pre>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-sm text-emerald-600 dark:text-emerald-400">💡</span>
                                <p className="text-xs text-slate-600 dark:text-slate-500 italic">{L(
                                        "<0>Platform-specific:</0> iOS uses <1>shadowColor</1>, <2>shadowOpacity</2>, <3>shadowOffset</3>, and <4>shadowRadius</4>. Android uses <5>elevation</5> for a simpler approach.",
                                        [
                                            __c => <strong>{__c}</strong>,
                                            <code className="text-cyan-700 dark:text-cyan-300">shadowColor</code>,
                                            <code className="text-cyan-700 dark:text-cyan-300">shadowOpacity</code>,
                                            <code className="text-cyan-700 dark:text-cyan-300">shadowOffset</code>,
                                            <code className="text-cyan-700 dark:text-cyan-300">shadowRadius</code>,
                                            <code className="text-cyan-700 dark:text-cyan-300">elevation</code>
                                        ]
                                    )}</p>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl text-emerald-600 dark:text-emerald-400">🧩</span>
                        <h3 className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{L("Flexbox")}</h3>
                        <span className="text-xs text-slate-500 dark:text-slate-500 bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded-full">{L("Layout")}</span>
                    </div>

                    {/* Introduction - Merged */}
                    <div className="space-y-2">
                        <p className="text-sm text-slate-700 dark:text-slate-300">{L(
                                "Flexbox is a layout model that provides an efficient way to arrange, align and distribute elements. Great for dealing with dynamic or unknown sizes. It's a <0>one-dimensional</0> layout model – row or column.",
                                [__c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>]
                            )}</p>
                        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
                            <p className="text-xs text-slate-700 dark:text-slate-300">{L(
                                    "<0/> In React Native, Flexbox is the main way to design responsive layouts. It helps arrange UI elements inside a container, works on both row and column directions, and adapts to different screen sizes without hardcoding dimensions.",
                                    [<span className="text-emerald-600 dark:text-emerald-400">📌</span>]
                                )}</p>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{L(
                                    "<0/> By default, React Native uses <1>flexDirection: 'column'</1>, unlike web CSS which defaults to <2>row</2>.",
                                    [
                                        <span className="text-emerald-600 dark:text-emerald-400">⚡</span>,
                                        <code className="text-cyan-700 dark:text-cyan-300">flexDirection: 'column'</code>,
                                        <code className="text-cyan-700 dark:text-cyan-300">row</code>
                                    ]
                                )}</p>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">{L(
                                "It consists of items called <0>flex items</0> those are put in a container called <1>flex container</1>.",
                                [
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>
                                ]
                            )}</p>
                    </div>

                    {/* Flexbox Visual - Row & Column */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 p-4 font-mono">
                        {/* Row Diagram */}
                        <div className="flex flex-col items-center">
                            <h5 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 tracking-widest uppercase">
                                ROW
                            </h5>
                            <div className="relative w-full max-w-md">
                                <div className="border border-slate-900 dark:border-slate-300 rounded-xl bg-[#FFF9E6] dark:bg-amber-950/30 p-4 shadow-xs">
                                    <div className="text-center text-xs text-slate-800 dark:text-amber-100 font-semibold tracking-wider mb-4">
                                        flex-container
                                    </div>
                                    <div className="flex flex-row gap-3 justify-center items-center py-1">
                                        <div className="flex-1 py-4 px-2 rounded-lg bg-[#FFD993] dark:bg-amber-600/40 border border-slate-900/80 dark:border-amber-400 text-center text-xs font-medium text-slate-900 dark:text-amber-100">
                                            flex-item
                                        </div>
                                        <div className="flex-1 py-4 px-2 rounded-lg bg-[#FFD993] dark:bg-amber-600/40 border border-slate-900/80 dark:border-amber-400 text-center text-xs font-medium text-slate-900 dark:text-amber-100">
                                            flex-item
                                        </div>
                                        <div className="flex-1 py-4 px-2 rounded-lg bg-[#FFD993] dark:bg-amber-600/40 border border-slate-900/80 dark:border-amber-400 text-center text-xs font-medium text-slate-900 dark:text-amber-100">
                                            flex-item
                                        </div>
                                    </div>
                                </div>
                                <div className="absolute -right-6 top-0 bottom-0 flex flex-col items-center justify-between py-2 text-slate-700 dark:text-slate-300 text-xs font-semibold">
                                    <span className="border-r-2 border-dashed border-slate-700 dark:border-slate-300 h-full absolute right-1/2 translate-x-1/2 top-0 bottom-0 -z-10" />
                                    <div className="bg-white dark:bg-slate-950 py-1 [writing-mode:vertical-lr] tracking-wider">
                                        cross axis
                                    </div>
                                </div>
                                <div className="mt-2 relative flex items-center justify-center text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    <div className="w-full border-t-2 border-dashed border-slate-700 dark:border-slate-300 absolute top-1/2 -z-10" />
                                    <span className="bg-white dark:bg-slate-950 px-3 tracking-wider">
                                        main axis
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Column Diagram */}
                        <div className="flex flex-col items-center">
                            <h5 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 tracking-widest uppercase">
                                COLUMN
                            </h5>
                            <div className="relative w-full max-w-md">
                                <div className="border border-slate-900 dark:border-slate-300 rounded-xl bg-[#FFF9E6] dark:bg-amber-950/30 p-4 shadow-xs">
                                    <div className="text-center text-xs text-slate-800 dark:text-amber-100 font-semibold tracking-wider mb-4">
                                        flex-container
                                    </div>
                                    <div className="flex flex-col gap-3 items-stretch py-1 max-w-[80%] mx-auto">
                                        <div className="py-3 px-2 rounded-lg bg-[#FFD993] dark:bg-amber-600/40 border border-slate-900/80 dark:border-amber-400 text-center text-xs font-medium text-slate-900 dark:text-amber-100">
                                            flex-item
                                        </div>
                                        <div className="py-3 px-2 rounded-lg bg-[#FFD993] dark:bg-amber-600/40 border border-slate-900/80 dark:border-amber-400 text-center text-xs font-medium text-slate-900 dark:text-amber-100">
                                            flex-item
                                        </div>
                                        <div className="py-3 px-2 rounded-lg bg-[#FFD993] dark:bg-amber-600/40 border border-slate-900/80 dark:border-amber-400 text-center text-xs font-medium text-slate-900 dark:text-amber-100">
                                            flex-item
                                        </div>
                                    </div>
                                </div>
                                <div className="absolute -right-6 top-0 bottom-0 flex flex-col items-center justify-between py-2 text-slate-700 dark:text-slate-300 text-xs font-semibold">
                                    <span className="border-r-2 border-dashed border-slate-700 dark:border-slate-300 h-full absolute right-1/2 translate-x-1/2 top-0 bottom-0 -z-10" />
                                    <div className="bg-white dark:bg-slate-950 py-1 [writing-mode:vertical-lr] tracking-wider">
                                        main axis
                                    </div>
                                </div>
                                <div className="mt-2 relative flex items-center justify-center text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    <div className="w-full border-t-2 border-dashed border-slate-700 dark:border-slate-300 absolute top-1/2 -z-10" />
                                    <span className="bg-white dark:bg-slate-950 px-3 tracking-wider">
                                        Cross axis
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Flexbox Properties */}
                    <div className="space-y-3">
                        <h4 className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">{L("Flexbox Properties")}</h4>

                        {/* flexDirection */}
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <h5 className="text-sm font-medium text-cyan-700 dark:text-cyan-300 mb-2">{L("flexDirection")}</h5>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">{L("Defines main axis direction.")}</p>
                            <div className="space-y-3">
                                <div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">{L(
                                            "<0>row</0> → items placed left to right",
                                            [<code className="text-cyan-700 dark:text-cyan-300">row</code>]
                                        )}</p>
                                    <div className="flex flex-row gap-2 p-3 bg-slate-100 dark:bg-slate-800 rounded">
                                        <div className="w-10 h-10 bg-red-400 dark:bg-red-600 rounded"></div>
                                        <div className="w-10 h-10 bg-green-400 dark:bg-green-600 rounded"></div>
                                        <div className="w-10 h-10 bg-blue-400 dark:bg-blue-600 rounded"></div>
                                    </div>
                                </div>
                                <div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">{L(
                                            "<0>column</0> → items placed top to bottom (default)",
                                            [<code className="text-cyan-700 dark:text-cyan-300">column</code>]
                                        )}</p>
                                    <div className="flex flex-col gap-2 p-3 bg-slate-100 dark:bg-slate-800 rounded">
                                        <div className="w-10 h-10 bg-red-400 dark:bg-red-600 rounded"></div>
                                        <div className="w-10 h-10 bg-green-400 dark:bg-green-600 rounded"></div>
                                        <div className="w-10 h-10 bg-blue-400 dark:bg-blue-600 rounded"></div>
                                    </div>
                                </div>
                            </div>
                            <div className="mt-3 p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                    {`// Example
<View style={{ flexDirection: 'row' }}>
    <View style={{ width: 50, height: 50, backgroundColor: 'red' }} />
    <View style={{ width: 50, height: 50, backgroundColor: 'green' }} />
    <View style={{ width: 50, height: 50, backgroundColor: 'blue' }} />
</View>`}
                                </pre>
                            </div>
                        </div>

                        {/* justifyContent */}
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <h5 className="text-sm font-medium text-cyan-700 dark:text-cyan-300 mb-2">{L("justifyContent")}</h5>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">{L(
                                    "Aligns items along the <0>main axis</0>.",
                                    [__c => <strong>{__c}</strong>]
                                )}</p>
                            <div className="grid grid-cols-2 gap-2">
                                <div className="p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-xs text-cyan-700 dark:text-cyan-300">flex-start</code>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{L("Start of main axis")}</p>
                                </div>
                                <div className="p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-xs text-cyan-700 dark:text-cyan-300">center</code>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{L("Centered on main axis")}</p>
                                </div>
                                <div className="p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-xs text-cyan-700 dark:text-cyan-300">flex-end</code>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{L("End of main axis")}</p>
                                </div>
                                <div className="p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-xs text-cyan-700 dark:text-cyan-300">space-between</code>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{L("Evenly spaced, no ends")}</p>
                                </div>
                                <div className="p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-xs text-cyan-700 dark:text-cyan-300">space-around</code>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{L("Evenly spaced with ends")}</p>
                                </div>
                                <div className="p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-xs text-cyan-700 dark:text-cyan-300">space-evenly</code>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{L("Equal space all around")}</p>
                                </div>
                            </div>
                            <div className="mt-3 p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                    {`// Example
<View style={{ justifyContent: 'center', flexDirection: 'row' }}>
    <View style={{ width: 50, height: 50, backgroundColor: 'red' }} />
    <View style={{ width: 50, height: 50, backgroundColor: 'green' }} />
    <View style={{ width: 50, height: 50, backgroundColor: 'blue' }} />
</View>`}
                                </pre>
                            </div>
                        </div>

                        {/* alignItems */}
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <h5 className="text-sm font-medium text-cyan-700 dark:text-cyan-300 mb-2">{L("alignItems")}</h5>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">{L(
                                    "Aligns items along the <0>cross axis</0>.",
                                    [__c => <strong>{__c}</strong>]
                                )}</p>
                            <div className="grid grid-cols-2 gap-2">
                                <div className="p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-xs text-cyan-700 dark:text-cyan-300">flex-start</code>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{L("Top of container")}</p>
                                </div>
                                <div className="p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-xs text-cyan-700 dark:text-cyan-300">center</code>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{L("Center of container")}</p>
                                </div>
                                <div className="p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-xs text-cyan-700 dark:text-cyan-300">flex-end</code>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{L("Bottom of container")}</p>
                                </div>
                                <div className="p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-xs text-cyan-700 dark:text-cyan-300">stretch</code>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{L("Fill container width")}</p>
                                </div>
                            </div>
                            <div className="mt-3 p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                    {`// Example
<View style={{ alignItems: 'center', flexDirection: 'row', height: 100 }}>
    <View style={{ width: 50, height: 50, backgroundColor: 'red' }} />
    <View style={{ width: 50, height: 50, backgroundColor: 'green' }} />
    <View style={{ width: 50, height: 50, backgroundColor: 'blue' }} />
</View>`}
                                </pre>
                            </div>
                        </div>

                        {/* alignSelf */}
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <h5 className="text-sm font-medium text-cyan-700 dark:text-cyan-300 mb-2">{L("alignSelf")}</h5>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">{L("Overrides <0>alignItems</0> for a <1>single item</1>.", [
                                    <code className="text-cyan-700 dark:text-cyan-300">alignItems</code>,
                                    __c => <strong>{__c}</strong>
                                ])}</p>
                            <div className="flex flex-row items-start gap-2 p-3 bg-slate-100 dark:bg-slate-800 rounded h-24">
                                <div className="w-10 h-8 bg-red-400 dark:bg-red-600 rounded"></div>
                                <div className="w-10 h-12 bg-green-400 dark:bg-green-600 rounded"></div>
                                <div className="w-10 h-10 bg-blue-400 dark:bg-blue-600 rounded self-center"></div>
                                <div className="w-10 h-8 bg-purple-400 dark:bg-purple-600 rounded self-end"></div>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{L(
                                    "Blue: <0>alignSelf: 'center'</0> | Purple: <1>alignSelf: 'flex-end'</1>",
                                    [
                                        <code className="text-cyan-700 dark:text-cyan-300">alignSelf: 'center'</code>,
                                        <code className="text-cyan-700 dark:text-cyan-300">alignSelf: 'flex-end'</code>
                                    ]
                                )}</p>
                            <div className="mt-3 p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                    {`// Example
<View style={{ alignItems: 'flex-start', flexDirection: 'row', height: 100 }}>
    <View style={{ width: 50, height: 50, backgroundColor: 'red' }} />
    <View style={{ width: 50, height: 50, backgroundColor: 'green', alignSelf: 'center' }} />
    <View style={{ width: 50, height: 50, backgroundColor: 'blue' }} />
</View>`}
                                </pre>
                            </div>
                        </div>

                        {/* flex */}
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <h5 className="text-sm font-medium text-cyan-700 dark:text-cyan-300 mb-2">{L("flex")}</h5>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">{L("Defines how items distribute available space.")}</p>
                            <div className="flex flex-row gap-2 p-3 bg-slate-100 dark:bg-slate-800 rounded">
                                <div className="h-10 bg-red-400 dark:bg-red-600 rounded flex-1 text-white text-center text-xs flex items-center justify-center">1</div>
                                <div className="h-10 bg-green-400 dark:bg-green-600 rounded flex-2 text-white text-center text-xs flex items-center justify-center">2</div>
                                <div className="h-10 bg-blue-400 dark:bg-blue-600 rounded flex-1 text-white text-center text-xs flex items-center justify-center">1</div>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{L("Green item takes 2x the space of others")}</p>
                            <div className="mt-3 p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                    {`// Example
<View style={{ flexDirection: 'row' }}>
    <View style={{ flex: 1, height: 50, backgroundColor: 'red' }} />
    <View style={{ flex: 2, height: 50, backgroundColor: 'green' }} />
    <View style={{ flex: 1, height: 50, backgroundColor: 'blue' }} />
</View>`}
                                </pre>
                            </div>
                        </div>

                        {/* flexWrap */}
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <h5 className="text-sm font-medium text-cyan-700 dark:text-cyan-300 mb-2">{L("flexWrap")}</h5>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">{L("Controls whether items wrap to next line.")}</p>
                            <div className="flex flex-row flex-wrap gap-1 p-3 bg-slate-100 dark:bg-slate-800 rounded max-w-[200px]">
                                <div className="w-16 h-10 bg-red-400 dark:bg-red-600 rounded"></div>
                                <div className="w-16 h-10 bg-green-400 dark:bg-green-600 rounded"></div>
                                <div className="w-16 h-10 bg-blue-400 dark:bg-blue-600 rounded"></div>
                                <div className="w-16 h-10 bg-purple-400 dark:bg-purple-600 rounded"></div>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{L("Items wrap to next line when container width is limited")}</p>
                            <div className="mt-3 p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                    {`// Example
<View style={{ flexDirection: 'row', flexWrap: 'wrap', width: 150 }}>
    <View style={{ width: 60, height: 50, backgroundColor: 'red' }} />
    <View style={{ width: 60, height: 50, backgroundColor: 'green' }} />
    <View style={{ width: 60, height: 50, backgroundColor: 'blue' }} />
    <View style={{ width: 60, height: 50, backgroundColor: 'purple' }} />
</View>`}
                                </pre>
                            </div>
                        </div>

                        {/* alignContent */}
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <h5 className="text-sm font-medium text-cyan-700 dark:text-cyan-300 mb-2">{L("alignContent")}</h5>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">{L(
                                    "Aligns wrapped lines along cross axis. (Similar to <0>justifyContent</0> for wrapped items)",
                                    [<code className="text-cyan-700 dark:text-cyan-300">justifyContent</code>]
                                )}</p>
                            <div className="grid grid-cols-3 gap-2 text-xs">
                                <div className="p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-cyan-700 dark:text-cyan-300">flex-start</code>
                                </div>
                                <div className="p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-cyan-700 dark:text-cyan-300">center</code>
                                </div>
                                <div className="p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-cyan-700 dark:text-cyan-300">flex-end</code>
                                </div>
                                <div className="p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-cyan-700 dark:text-cyan-300">space-between</code>
                                </div>
                                <div className="p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-cyan-700 dark:text-cyan-300">space-around</code>
                                </div>
                                <div className="p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-cyan-700 dark:text-cyan-300">stretch</code>
                                </div>
                            </div>
                            <div className="mt-3 p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                    {`// Example
<View style={{ 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    alignContent: 'center',
    height: 200 
}}>
    <View style={{ width: 60, height: 50, backgroundColor: 'red' }} />
    <View style={{ width: 60, height: 50, backgroundColor: 'green' }} />
    <View style={{ width: 60, height: 50, backgroundColor: 'blue' }} />
    <View style={{ width: 60, height: 50, backgroundColor: 'purple' }} />
</View>`}
                                </pre>
                            </div>
                        </div>

                        {/* gap */}
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <h5 className="text-sm font-medium text-cyan-700 dark:text-cyan-300 mb-2">{L("gap")}</h5>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">{L("Adds spacing between items.")}</p>
                            <div className="flex flex-row gap-4 p-3 bg-slate-100 dark:bg-slate-800 rounded">
                                <div className="w-10 h-10 bg-red-400 dark:bg-red-600 rounded"></div>
                                <div className="w-10 h-10 bg-green-400 dark:bg-green-600 rounded"></div>
                                <div className="w-10 h-10 bg-blue-400 dark:bg-blue-600 rounded"></div>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{L(
                                    "<0>gap: 4</0> creates 4px space between items",
                                    [<code className="text-cyan-700 dark:text-cyan-300">gap: 4</code>]
                                )}</p>
                            <div className="mt-3 p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                    {`// Example
<View style={{ flexDirection: 'row', gap: 10 }}>
    <View style={{ width: 50, height: 50, backgroundColor: 'red' }} />
    <View style={{ width: 50, height: 50, backgroundColor: 'green' }} />
    <View style={{ width: 50, height: 50, backgroundColor: 'blue' }} />
</View>`}
                                </pre>
                            </div>
                        </div>

                        {/* flexBasis, flexGrow, flexShrink */}
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <h5 className="text-sm font-medium text-cyan-700 dark:text-cyan-300 mb-2">{L("flexBasis, flexGrow, flexShrink")}</h5>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-xs text-cyan-700 dark:text-cyan-300">flexBasis</code>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{L("Initial size before growing/shrinking")}</p>
                                </div>
                                <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-xs text-cyan-700 dark:text-cyan-300">flexGrow</code>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{L("How much item grows if space is available")}</p>
                                </div>
                                <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-xs text-cyan-700 dark:text-cyan-300">flexShrink</code>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{L("How much item shrinks if space is limited")}</p>
                                </div>
                            </div>
                            <div className="mt-3 p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                    {`// Example
<View style={{ flexDirection: 'row' }}>
    <View style={{ flexBasis: 50, flexGrow: 1, height: 50, backgroundColor: 'red' }} />
    <View style={{ flexBasis: 50, flexGrow: 2, height: 50, backgroundColor: 'green' }} />
    <View style={{ flexBasis: 50, flexShrink: 1, height: 50, backgroundColor: 'blue' }} />
</View>`}
                                </pre>
                            </div>
                        </div>

                        {/* Positioning */}
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <h5 className="text-sm font-medium text-cyan-700 dark:text-cyan-300 mb-2">{L("Positioning")}</h5>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-xs text-cyan-700 dark:text-cyan-300">relative</code>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{L("Default positioning (flows with layout)")}</p>
                                </div>
                                <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                    <code className="text-xs text-cyan-700 dark:text-cyan-300">absolute</code>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{L("Positioned relative to parent container")}</p>
                                </div>
                            </div>
                            <div className="mt-3 p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700">
                                <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                    {`// Example - Absolute positioning
<View style={{ position: 'relative', width: 200, height: 200, backgroundColor: '#eee' }}>
    <View style={{ 
        position: 'absolute', 
        top: 20, 
        left: 20, 
        width: 50, 
        height: 50, 
        backgroundColor: 'red' 
    }} />
    <View style={{ 
        position: 'absolute', 
        bottom: 20, 
        right: 20, 
        width: 50, 
        height: 50, 
        backgroundColor: 'blue' 
    }} />
</View>`}
                                </pre>
                            </div>
                        </div>
                    </div>

                    {/* Quick Reference */}
                    <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <h5 className="text-sm font-medium text-emerald-600 dark:text-emerald-400 mb-2">{L("Quick Reference")}</h5>
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="border-b border-slate-200 dark:border-slate-700">
                                        <th className="text-left py-1 px-2 text-slate-600 dark:text-slate-400">{L("Property")}</th>
                                        <th className="text-left py-1 px-2 text-slate-600 dark:text-slate-400">{L("Purpose")}</th>
                                    </tr>
                                </thead>
                                <tbody className="text-slate-700 dark:text-slate-300">
                                    <tr className="border-b border-slate-100 dark:border-slate-800">
                                        <td className="py-1 px-2"><code className="text-cyan-700 dark:text-cyan-300">flexDirection</code></td>
                                        <td className="py-1 px-2">{L("Sets main axis")}</td>
                                    </tr>
                                    <tr className="border-b border-slate-100 dark:border-slate-800">
                                        <td className="py-1 px-2"><code className="text-cyan-700 dark:text-cyan-300">justifyContent</code></td>
                                        <td className="py-1 px-2">{L("Aligns along main axis")}</td>
                                    </tr>
                                    <tr className="border-b border-slate-100 dark:border-slate-800">
                                        <td className="py-1 px-2"><code className="text-cyan-700 dark:text-cyan-300">alignItems</code></td>
                                        <td className="py-1 px-2">{L("Aligns along cross axis")}</td>
                                    </tr>
                                    <tr className="border-b border-slate-100 dark:border-slate-800">
                                        <td className="py-1 px-2"><code className="text-cyan-700 dark:text-cyan-300">flex</code></td>
                                        <td className="py-1 px-2">{L("Distributes space")}</td>
                                    </tr>
                                    <tr className="border-b border-slate-100 dark:border-slate-800">
                                        <td className="py-1 px-2"><code className="text-cyan-700 dark:text-cyan-300">flexWrap</code></td>
                                        <td className="py-1 px-2">{L("Controls wrapping")}</td>
                                    </tr>
                                    <tr>
                                        <td className="py-1 px-2"><code className="text-cyan-700 dark:text-cyan-300">gap</code></td>
                                        <td className="py-1 px-2">{L("Spacing between items")}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>

            </div>
        </div>
    );
}

export default StylingReactNative