import { useState } from 'react'
import { FaRegKeyboard } from "react-icons/fa";

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/react-native.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const KeyboardAvoidingView = () => {
    const [copiedCommand, setCopiedCommand] = useState(null);

    const copyToClipboard = (text, id) => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text);
            setCopiedCommand(id);
            setTimeout(() => setCopiedCommand(null), 2000);
        }
    };
    return (
        <div id='keyboardAvoidingView' className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 py-12 px-4 sm:px-6 lg:px-8 font-sans antialiased transition-colors duration-300">
            <div className="max-w-5xl mx-auto space-y-10">
                {/* KeyboardAvoidingView */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl text-yellow-600 dark:text-yellow-400"><FaRegKeyboard /></span>
                        <h3 className="text-xl font-bold text-yellow-600 dark:text-yellow-400">{L("KeyboardAvoidingView")}</h3>
                        <span className="text-xs text-slate-500 dark:text-slate-500 bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded-full">{L("Avoid Keyboard Overlap")}</span>
                    </div>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L("When typing in a TextInput, the keyboard may cover the input field.")}</li>
                        <li>{L("Use KeyboardAvoidingView to push content above the keyboard.")}</li>
                    </ul>

                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example: KeyboardAvoidingView")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">App.js</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React, { useState } from "react";
import {
  View,
  TextInput,
  KeyboardAvoidingView,
  StyleSheet,
} from "react-native";

export default function App() {
  const [message, setMessage] = useState("");

  return (
    <KeyboardAvoidingView style={styles.container} behavior="padding">
      <View style={styles.inner}>
        {/* Input field that stays above the keyboard */}
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          value={message}
          onChangeText={setMessage}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, justifyContent: "flex-end", padding: 20 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 10,
    borderRadius: 5,
    backgroundColor: "#fff",
  },
});`, 'keyboardavoiding-example')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'keyboardavoiding-example' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React, { useState } from "react";
import {
  View,
  TextInput,
  KeyboardAvoidingView,
  StyleSheet,
} from "react-native";

export default function App() {
  const [message, setMessage] = useState("");

  return (
    <KeyboardAvoidingView style={styles.container} behavior="padding">
      <View style={styles.inner}>
        {/* Input field that stays above the keyboard */}
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          value={message}
          onChangeText={setMessage}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, justifyContent: "flex-end", padding: 20 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 10,
    borderRadius: 5,
    backgroundColor: "#fff",
  },
});`}
                            </pre>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-sm text-yellow-600 dark:text-yellow-400">⌨️</span>
                                <p className="text-xs text-slate-600 dark:text-slate-500 italic">{L("When the keyboard appears, the input stays visible above it.")}</p>
                            </div>
                        </div>
                    </div>

                    {/* Common Props */}
                    <div className="pt-2">
                        <p className="text-sm text-slate-600 dark:text-slate-400 font-medium mb-2">{L("Commonly Used Props")}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-cyan-700 dark:text-cyan-300">behavior="padding"</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("Moves content up with padding.")}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-emerald-700 dark:text-emerald-300">behavior="height"</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("Resizes the view height.")}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-purple-700 dark:text-purple-300">behavior="position"</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("Shifts position of elements.")}</p>
                            </div>
                        </div>
                    </div>

                    {/* Tips Section */}
                    <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-yellow-500/30 dark:border-yellow-500/20">
                        <p className="text-xs text-slate-700 dark:text-slate-300">{L(
                                "<0/> Tip: On iOS, <1>behavior=\"padding\"</1> works best. On Android, you might not need it since the keyboard usually adjusts automatically.",
                                [
                                    <span className="text-yellow-600 dark:text-yellow-400">💡</span>,
                                    <code className="text-cyan-700 dark:text-cyan-300">behavior="padding"</code>
                                ]
                            )}</p>
                    </div>
                </section>
            </div>
        </div>
    );
}

export default KeyboardAvoidingView