import { useState } from 'react'
import { BiEditAlt } from "react-icons/bi";

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/react-native.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const TextInput = () => {
    const [copiedCommand, setCopiedCommand] = useState(null);

    const copyToClipboard = (text, id) => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text);
            setCopiedCommand(id);
            setTimeout(() => setCopiedCommand(null), 2000);
        }
    };
    return (
        <div id='textInput' className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 py-12 px-4 sm:px-6 lg:px-8 font-sans antialiased transition-colors duration-300">
            <div className="max-w-5xl mx-auto space-y-10">
                {/* TextInput */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl text-emerald-600 dark:text-emerald-400"><BiEditAlt /></span>
                        <h3 className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{L("TextInput")}</h3>
                        <span className="text-xs text-slate-500 dark:text-slate-500 bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded-full">{L("Typing Fields")}</span>
                    </div>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L("Used for entering text, numbers, passwords, and more.")}</li>
                        <li>{L(
                                "Essential for <0>forms</0>, <1>search bars</1>, <2>login screens</2>, and <3>user input</3>.",
                                [
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>
                                ]
                            )}</li>
                        <li>{L("Supports various props to customize behavior and appearance.")}</li>
                    </ul>

                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example: Basic TextInput")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">App.js</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React, { useState } from "react";
      import { View, TextInput, Text, StyleSheet } from "react-native";
      
      export default function App() {
        const [name, setName] = useState("");
      
        return (
          <View style={styles.container}>
            {/* Input field */}
            <TextInput
              style={styles.input}
              placeholder="Enter your name"
              value={name}
              onChangeText={(text) => setName(text)} // updates state
            />
            {/* Show typed text */}
            <Text>Hello, {name}</Text>
          </View>
        );
      }
      
      const styles = StyleSheet.create({
        container: { flex: 1, justifyContent: "center", alignItems: "center" },
        input: {
          borderWidth: 1,
          borderColor: "#ccc",
          padding: 10,
          width: "80%",
          borderRadius: 5,
          marginBottom: 10,
        },
      });`, 'textinput-example')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'textinput-example' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React, { useState } from "react";
      import { View, TextInput, Text, StyleSheet } from "react-native";
      
      export default function App() {
        const [name, setName] = useState("");
      
        return (
          <View style={styles.container}>
            {/* Input field */}
            <TextInput
              style={styles.input}
              placeholder="Enter your name"
              value={name}
              onChangeText={(text) => setName(text)} // updates state
            />
            {/* Show typed text */}
            <Text>Hello, {name}</Text>
          </View>
        );
      }
      
      const styles = StyleSheet.create({
        container: { flex: 1, justifyContent: "center", alignItems: "center" },
        input: {
          borderWidth: 1,
          borderColor: "#ccc",
          padding: 10,
          width: "80%",
          borderRadius: 5,
          marginBottom: 10,
        },
      });`}
                            </pre>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-sm text-emerald-600 dark:text-emerald-400">✏️</span>
                                <p className="text-xs text-slate-600 dark:text-slate-500 italic">{L("Type something in the input — the text updates below in real-time!")}</p>
                            </div>
                        </div>
                    </div>

                    {/* Common Props */}
                    <div className="pt-2">
                        <p className="text-sm text-slate-600 dark:text-slate-400 font-medium mb-2">{L("Commonly Used Props")}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-cyan-700 dark:text-cyan-300">placeholder</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("Shows hint text when input is empty.")}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-rose-700 dark:text-rose-400">secureTextEntry</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("Hides text for passwords (<0>true</0> | <1>false</1>).", [
                                        __c => <span className="text-emerald-700 dark:text-emerald-300">{__c}</span>,
                                        __c => <span className="text-emerald-700 dark:text-emerald-300">{__c}</span>
                                    ])}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-purple-700 dark:text-purple-300">keyboardType</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L(
                                        "<0>\"numeric\"</0>, <1>\"email-address\"</1>, <2>\"phone-pad\"</2>, etc.",
                                        [
                                            __c => <span className="text-emerald-700 dark:text-emerald-300">{__c}</span>,
                                            __c => <span className="text-emerald-700 dark:text-emerald-300">{__c}</span>,
                                            __c => <span className="text-emerald-700 dark:text-emerald-300">{__c}</span>
                                        ]
                                    )}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-orange-700 dark:text-orange-300">onChangeText</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("Callback fired when text changes — great for updating state.")}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-emerald-700 dark:text-emerald-300">value</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("The current text value (controlled input).")}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-pink-700 dark:text-pink-400">maxLength</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("Limits the number of characters allowed.")}</p>
                            </div>
                        </div>
                    </div>

                    {/* More Examples */}
                    <div className="pt-2">
                        <p className="text-sm text-slate-600 dark:text-slate-400 font-medium mb-2">{L("Input Types Examples")}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-cyan-700 dark:text-cyan-300 text-[10px]">secureTextEntry</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("🔒 Password field:")}</p>
                                <code className="text-slate-600 dark:text-slate-400 text-[9px] mt-0.5 block">{'<TextInput secureTextEntry />'}</code>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-cyan-700 dark:text-cyan-300 text-[10px]">keyboardType="numeric"</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("🔢 Number pad for phone/age:")}</p>
                                <code className="text-slate-600 dark:text-slate-400 text-[9px] mt-0.5 block">{'<TextInput keyboardType="numeric" />'}</code>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-cyan-700 dark:text-cyan-300 text-[10px]">keyboardType="email-address"</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("📧 Email keyboard with @ and .:")}</p>
                                <code className="text-slate-600 dark:text-slate-400 text-[9px] mt-0.5 block">{'<TextInput keyboardType="email-address" />'}</code>
                            </div>
                        </div>
                    </div>

                    {/* Tips Section */}
                    <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-emerald-500/30 dark:border-emerald-500/20">
                        <p className="text-xs text-slate-700 dark:text-slate-300">{L(
                                "<0/> Tip: Always use <1>value</1> and <2>onChangeText</2> together to create a <3>controlled component</3> — this keeps your input and state in sync!",
                                [
                                    <span className="text-emerald-600 dark:text-emerald-400">💡</span>,
                                    <code className="text-cyan-700 dark:text-cyan-300">value</code>,
                                    <code className="text-cyan-700 dark:text-cyan-300">onChangeText</code>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>
                                ]
                            )}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-yellow-500/30 dark:border-yellow-500/20">
                        <p className="text-xs text-slate-700 dark:text-slate-300">{L(
                                "<0/> Note: On Android, you may need <1>multiline=</1> for multi-line text inputs.",
                                [
                                    <span className="text-yellow-600 dark:text-yellow-400">⚠️</span>,
                                    <code className="text-cyan-700 dark:text-cyan-300">multiline={true}</code>
                                ]
                            )}</p>
                    </div>
                </section>
            </div>
        </div>
    );
}

export default TextInput