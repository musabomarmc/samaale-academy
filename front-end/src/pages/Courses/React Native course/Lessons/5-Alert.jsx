import { useState } from 'react'
import { GoAlertFill } from "react-icons/go";

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/react-native.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const Alert = () => {
    const [copiedCommand, setCopiedCommand] = useState(null);

    const copyToClipboard = (text, id) => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text);
            setCopiedCommand(id);
            setTimeout(() => setCopiedCommand(null), 2000);
        }
    };
    return (
        <div id='alert' className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 py-12 px-4 sm:px-6 lg:px-8 font-sans antialiased transition-colors duration-300">
            <div className="max-w-5xl mx-auto space-y-10">
                {/* Alert */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl text-rose-600 dark:text-rose-400"><GoAlertFill /></span>
                        <h3 className="text-xl font-bold text-rose-600 dark:text-rose-400">{L("Alert")}</h3>
                    </div>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L("Shows a popup alert dialog")}</li>
                    </ul>

                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example:")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">App.js</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import { View, Button, Alert } from "react-native";
      
      export default function App() {
        return (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <Button
              title="Show Alert"
              onPress={() =>
                Alert.alert("Warning", "Are you sure you want to continue?", [
                  { text: "Cancel", style: "cancel" },
                  { text: "OK", onPress: () => console.log("OK pressed") },
                ])
              }
            />
          </View>
        );
      }`, 'alert-example')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'alert-example' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import { View, Button, Alert } from "react-native";
      
      export default function App() {
        return (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <Button
              title="Show Alert"
              onPress={() =>
                Alert.alert("Warning", "Are you sure you want to continue?", [
                  { text: "Cancel", style: "cancel" },
                  { text: "OK", onPress: () => console.log("OK pressed") },
                ])
              }
            />
          </View>
        );
      }`}
                            </pre>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}

export default Alert