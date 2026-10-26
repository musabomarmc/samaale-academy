import { useState } from 'react'
import { BiGitBranch } from "react-icons/bi";

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/react-native.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const CustomComponents = () => {
    const [copiedCommand, setCopiedCommand] = useState(null);

    const copyToClipboard = (text, id) => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text);
            setCopiedCommand(id);
            setTimeout(() => setCopiedCommand(null), 2000);
        }
    };
    return (
        <div id='customComponents' className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 py-12 px-4 sm:px-6 lg:px-8 font-sans antialiased transition-colors duration-300">
            <div className="max-w-5xl mx-auto space-y-10">
                {/* Custom Components */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl text-purple-600 dark:text-purple-400"><BiGitBranch /></span>
                        <h3 className="text-xl font-bold text-purple-600 dark:text-purple-400">{L("Custom Components")}</h3>
                    </div>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L("Instead of repeating code, you can create your own reusable components.")}</li>
                        <li>{L(
                                "Helps keep your code <0>DRY</0> (Don't Repeat Yourself).",
                                [__c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>]
                            )}</li>
                        <li>{L("Makes your app easier to maintain and update.")}</li>
                    </ul>

                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example: Custom BlueButton Component")}</p>
                        </div>

                        {/* BlueButton Component Definition */}
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">BlueButton.js</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import { TouchableOpacity, Text } from "react-native";
      
      export default function BlueButton({ title, onPress }) {
        return (
          <TouchableOpacity
            onPress={onPress}
            style={{
              backgroundColor: "blue",
              paddingVertical: 12,
              paddingHorizontal: 20,
              borderRadius: 8,
              margin: 5,
            }}
          >
            <Text style={{ color: "white", fontSize: 16 }}>{title}</Text>
          </TouchableOpacity>
        );
      }`, 'custom-component-def')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'custom-component-def' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import { TouchableOpacity, Text } from "react-native";
      
      export default function BlueButton({ title, onPress }) {
        return (
          <TouchableOpacity
            onPress={onPress}
            style={{
              backgroundColor: "blue",
              paddingVertical: 12,
              paddingHorizontal: 20,
              borderRadius: 8,
              margin: 5,
            }}
          >
            <Text style={{ color: "white", fontSize: 16 }}>{title}</Text>
          </TouchableOpacity>
        );
      }`}
                            </pre>
                        </div>

                        {/* Usage Example */}
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">App.js</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import { View, Alert } from "react-native";
      import BlueButton from "./BlueButton";
      
      export default function App() {
        return (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <BlueButton title="Login" onPress={() => Alert.alert("Login Pressed")} />
            <BlueButton
              title="Register"
              onPress={() => Alert.alert("Register Pressed")}
            />
          </View>
        );
      }`, 'custom-component-usage')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'custom-component-usage' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import { View, Alert } from "react-native";
      import BlueButton from "./BlueButton";
      
      export default function App() {
        return (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <BlueButton title="Login" onPress={() => Alert.alert("Login Pressed")} />
            <BlueButton
              title="Register"
              onPress={() => Alert.alert("Register Pressed")}
            />
          </View>
        );
      }`}
                            </pre>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-sm text-emerald-600 dark:text-emerald-400">✅</span>
                                <p className="text-xs text-slate-600 dark:text-slate-500 italic">{L(
                                        "Now you can reuse <0>BlueButton</0> anywhere with different text/actions.",
                                        [<code className="text-cyan-700 dark:text-cyan-300">BlueButton</code>]
                                    )}</p>
                            </div>
                        </div>
                    </div>

                    {/* Key Benefits */}
                    <div className="pt-2">
                        <p className="text-sm text-slate-600 dark:text-slate-400 font-medium mb-2">{L("Why Use Custom Components?")}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <span className="text-emerald-600 dark:text-emerald-400 text-base">♻️</span>
                                <p className="text-slate-700 dark:text-slate-300 text-[10px] mt-1 font-medium">{L("Reusability")}</p>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-0.5">{L("Use the same component in multiple places.")}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <span className="text-cyan-600 dark:text-cyan-400 text-base">🧹</span>
                                <p className="text-slate-700 dark:text-slate-300 text-[10px] mt-1 font-medium">{L("Clean Code")}</p>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-0.5">{L("Less repetition, easier to read.")}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <span className="text-purple-600 dark:text-purple-400 text-base">🔧</span>
                                <p className="text-slate-700 dark:text-slate-300 text-[10px] mt-1 font-medium">{L("Maintainability")}</p>
                                <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-0.5">{L("Update once, apply everywhere.")}</p>
                            </div>
                        </div>
                    </div>

                    {/* Tips Section */}
                    <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-blue-500/30 dark:border-blue-500/20">
                        <p className="text-xs text-slate-700 dark:text-slate-300">{L(
                                "<0/> Tip: Custom components can accept any props — text, styles, functions, and even other components!",
                                [<span className="text-blue-600 dark:text-blue-400">💡</span>]
                            )}</p>
                    </div>
                </section>
            </div>
        </div>
    );
}

export default CustomComponents