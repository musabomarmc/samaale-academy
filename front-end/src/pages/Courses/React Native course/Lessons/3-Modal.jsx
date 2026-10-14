import { useState } from 'react'
import { FaHandPointRight } from "react-icons/fa";


import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/react-native.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);


const Modal = () => {
    const [copiedCommand, setCopiedCommand] = useState(null);

    const copyToClipboard = (text, id) => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text);
            setCopiedCommand(id);
            setTimeout(() => setCopiedCommand(null), 2000);
        }
    };

    return (
        <div id='modal' className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 py-12 px-4 sm:px-6 lg:px-8 font-sans antialiased transition-colors duration-300">
            <div className="max-w-5xl mx-auto space-y-10">
                {/* Modal Component */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <h3 className="text-xl font-bold text-pink-600 dark:text-pink-400">{L("Modal")}</h3>
                    </div>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L("A popup overlay that appears above your app's content.")}</li>
                        <li>{L(
                                "Useful for <0>dialogs</0>, <1>forms</1>, <2>alerts</2>, or <3>custom popups</3>.",
                                [
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>
                                ]
                            )}</li>
                        <li>{L(
                                "Can be shown/hidden using a <0>state variable</0>.",
                                [__c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>]
                            )}</li>
                    </ul>

                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example 1: Basic Modal")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">App.js</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React, { useState } from "react";
import { View, Text, Button, Modal } from "react-native";

export default function App() {
  const [visible, setVisible] = useState(false);

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      {/* Button to open modal */}
      <Button title="Open Modal" onPress={() => setVisible(true)} />

      {/* Modal */}
      <Modal visible={visible} animationType="slide">
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <Text style={{ fontSize: 22 }}>Hello, I am a Modal!</Text>
          <Button title="Close" onPress={() => setVisible(false)} />
        </View>
      </Modal>
    </View>
  );
}`, 'modal-example1')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'modal-example1' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React, { useState } from "react";
import { View, Text, Button, Modal } from "react-native";

export default function App() {
  const [visible, setVisible] = useState(false);

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      {/* Button to open modal */}
      <Button title="Open Modal" onPress={() => setVisible(true)} />

      {/* Modal */}
      <Modal visible={visible} animationType="slide">
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <Text style={{ fontSize: 22 }}>Hello, I am a Modal!</Text>
          <Button title="Close" onPress={() => setVisible(false)} />
        </View>
      </Modal>
    </View>
  );
}`}
                            </pre>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-sm text-yellow-600 dark:text-yellow-500"><FaHandPointRight /></span>
                                <p className="text-xs text-slate-600 dark:text-slate-500 italic">{L("When you press the button, the modal slides up.")}</p>
                            </div>
                        </div>
                    </div>

                    {/* Useful Props */}
                    <div className="pt-2">
                        <p className="text-sm text-slate-600 dark:text-slate-400 font-medium mb-2">{L("Useful Props For Modal")}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-cyan-700 dark:text-cyan-300">visible</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("controls if modal is shown.")}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-emerald-700 dark:text-emerald-300">animationType</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("\"none\", \"slide\", \"fade\".")}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-purple-700 dark:text-purple-300">transparent</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("makes background see-through.")}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <code className="text-orange-700 dark:text-orange-300">onRequestClose</code>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("required on Android (handles back button).")}</p>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}

export default Modal