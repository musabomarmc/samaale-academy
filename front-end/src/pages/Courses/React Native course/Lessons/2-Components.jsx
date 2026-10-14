import { useState } from 'react';
import { BsPhone, BsGlobe } from "react-icons/bs";
import { FaRegImage } from "react-icons/fa6";
import { FaHandPointRight, FaHandPointUp } from "react-icons/fa";
import { IoFolder } from "react-icons/io5";

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/react-native.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const Components = () => {
    const [copiedCommand, setCopiedCommand] = useState(null);

    const copyToClipboard = (text, id) => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text);
            setCopiedCommand(id);
            setTimeout(() => setCopiedCommand(null), 2000);
        }
    };

    return (
        <div id='components' className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 py-12 px-4 sm:px-6 lg:px-8 font-sans antialiased transition-colors duration-300">
            <div className="max-w-5xl mx-auto space-y-10">
                {/* Main Title */}
                <h1 className="text-4xl font-bold text-slate-900 dark:text-white pb-4 border-b border-slate-300 dark:border-slate-800">{L("Components")}</h1>

                {/* Native Components Section */}
                <section className="space-y-6">
                    <div className="p-6 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 space-y-4">
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{L("Native Components")}</h2>

                        <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                            <li>{L(
                                    "Unlike React, which uses HTML elements like <0><div></0>, <1><p></1>, and <2><h1></2>.",
                                    [
                                        <code className="text-cyan-700 dark:text-cyan-300">&lt;div&gt;</code>,
                                        <code className="text-cyan-700 dark:text-cyan-300">&lt;p&gt;</code>,
                                        <code className="text-cyan-700 dark:text-cyan-300">&lt;h1&gt;</code>
                                    ]
                                )}</li>
                            <li>{L("<0>React Native</0> uses native components such as:<1/>", [
                                    __c => <strong className="text-slate-900 dark:text-white">{__c}</strong>,
                                    <ul className="pl-6 mt-2 space-y-1 text-slate-700 dark:text-slate-300 list-disc list-inside">
                                        <li>{L("<0><View></0> instead of <1><div></1>", [
                                                <code className="text-emerald-700 dark:text-emerald-300">&lt;View&gt;</code>,
                                                <code className="text-cyan-700 dark:text-cyan-300">&lt;div&gt;</code>
                                            ])}</li>
                                        <li>{L("<0><Text></0> instead of <1><p></1> or <2><h1></2>", [
                                                <code className="text-emerald-700 dark:text-emerald-300">&lt;Text&gt;</code>,
                                                <code className="text-cyan-700 dark:text-cyan-300">&lt;p&gt;</code>,
                                                <code className="text-cyan-700 dark:text-cyan-300">&lt;h1&gt;</code>
                                            ])}</li>
                                        <li>{L("<0><Image></0> instead of <1><img></1>", [
                                                <code className="text-emerald-700 dark:text-emerald-300">&lt;Image&gt;</code>,
                                                <code className="text-cyan-700 dark:text-cyan-300">&lt;img&gt;</code>
                                            ])}</li>
                                        <li>{L(
                                                "<0><Pressable></0> or <1><TouchableOpacity></1> instead of <2><button></2>",
                                                [
                                                    <code className="text-emerald-700 dark:text-emerald-300">&lt;Pressable&gt;</code>,
                                                    <code className="text-emerald-700 dark:text-emerald-300">&lt;TouchableOpacity&gt;</code>,
                                                    <code className="text-cyan-700 dark:text-cyan-300">&lt;button&gt;</code>
                                                ]
                                            )}</li>
                                    </ul>
                                ])}</li>
                        </ul>

                        <div className="pt-4 border-t border-slate-300 dark:border-slate-800">
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{L("What is a native component?")}</h3>
                            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{L(
                                "A native component is a building block that React Native uses to show things on the screen – like text, buttons, or images – using the phone's real mobile interface, not a website."
                            )}</p>
                        </div>
                    </div>
                </section>

                {/* React vs React Native Comparison */}
                <section className="space-y-6">
                    <div className="p-6 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 space-y-6">
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{L("React vs React Native Components")}</h2>

                        <p className="text-sm text-slate-700 dark:text-slate-300">{L(
                                "In <0>React (for web)</0>, you use <1><div></1>, <2><p></2>, <3><h1></3> — these are HTML.<4/>In <5>React Native</5>, you use native components like <6><View></6>, <7><Text></7>, <8><Image></8>.",
                                [
                                    __c => <strong className="text-cyan-600 dark:text-cyan-400">{__c}</strong>,
                                    <code className="text-cyan-700 dark:text-cyan-300">&lt;div&gt;</code>,
                                    <code className="text-cyan-700 dark:text-cyan-300">&lt;p&gt;</code>,
                                    <code className="text-cyan-700 dark:text-cyan-300">&lt;h1&gt;</code>,
                                    <br />,
                                    __c => <strong className="text-emerald-600 dark:text-emerald-400">{__c}</strong>,
                                    <code className="text-emerald-700 dark:text-emerald-300">&lt;View&gt;</code>,
                                    <code className="text-emerald-700 dark:text-emerald-300">&lt;Text&gt;</code>,
                                    <code className="text-emerald-700 dark:text-emerald-300">&lt;Image&gt;</code>
                                ]
                            )}</p>

                        <div className="grid md:grid-cols-2 gap-4">
                            {/* React (Web) Example */}
                            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-cyan-200 dark:border-cyan-500/20">
                                <div className="flex items-center justify-between gap-2 mb-2">
                                    <div className="flex items-center gap-2">
                                        <BsGlobe className="text-lg text-cyan-600 dark:text-cyan-400" />
                                        <h3 className="font-bold text-cyan-600 dark:text-cyan-400 text-sm">{L("React (for web)")}</h3>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => copyToClipboard(`import { useState } from "react";

export default function App() {
  return (
    <div>
      <h2>Hello, world!</h2>
      <img
        src="https://example.com/image.png"
        style={{ width: 100, height: 100 }}
      />
    </div>
  );
}`, 'react-web')}
                                        className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                    >
                                        {L.v(copiedCommand === 'react-web' ? '✓ Copied!' : 'Copy')}
                                    </button>
                                </div>
                                <pre className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto">
                                    {`import { useState } from "react";

export default function App() {
  return (
    <div>
      <h2>Hello, world!</h2>
      <img
        src="https://example.com/image.png"
        style={{ width: 100, height: 100 }}
      />
    </div>
  );
}`}
                                </pre>
                            </div>

                            {/* React Native Example */}
                            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-500/20">
                                <div className="flex items-center justify-between gap-2 mb-2">
                                    <div className="flex items-center gap-2">
                                        <BsPhone className="text-lg text-emerald-600 dark:text-emerald-400" />
                                        <h3 className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">{L("React Native (for mobile)")}</h3>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => copyToClipboard(`import { View, Text, Image } from "react-native";

export default function App() {
  return (
    <View>
      <Text>Hello, world!</Text>
      <Image
        source={{ uri: "https://example.com/image.png" }}
        style={{ width: 100, height: 100 }}
      />
    </View>
  );
}`, 'react-native')}
                                        className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                    >
                                        {L.v(copiedCommand === 'react-native' ? '✓ Copied!' : 'Copy')}
                                    </button>
                                </div>
                                <pre className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto">
                                    {`import { View, Text, Image } from "react-native";

export default function App() {
  return (
    <View>
      <Text>Hello, world!</Text>
      <Image
        source={{ uri: "https://example.com/image.png" }}
        style={{ width: 100, height: 100 }}
      />
    </View>
  );
}`}
                                </pre>
                            </div>
                        </div>
                    </div>
                </section>

                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{L("React Native Core Components")}</h2>

                {/* View Component */}
                <section className="space-y-4">
                    <h3 className="text-xl font-bold text-cyan-600 dark:text-cyan-400">{L("1. View Component")}</h3>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L(
                                "It's like a <0>div</0> in HTML.",
                                [__c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>]
                            )}</li>
                        <li>{L(
                                "It's a container that holds other components like <0>Text</0>, <1>Image</1>, <2>Button</2>, or even other <3>Views</3>.",
                                [
                                    __c => <strong className="text-emerald-700 dark:text-emerald-300">{__c}</strong>,
                                    __c => <strong className="text-emerald-700 dark:text-emerald-300">{__c}</strong>,
                                    __c => <strong className="text-emerald-700 dark:text-emerald-300">{__c}</strong>,
                                    __c => <strong className="text-emerald-700 dark:text-emerald-300">{__c}</strong>
                                ]
                            )}</li>
                        <li>{L(
                                "It's used to structure your layout and apply styling (<0>position</0>, <1>flexbox</1>, <2>background colors</2>, <3>padding</3>, <4>margins</4>, etc.).",
                                [
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>
                                ]
                            )}</li>
                        <li>{L(
                                "By default it uses <0>FlexBox</0>.",
                                [__c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>]
                            )}</li>
                    </ul>

                    <div className="space-y-3 pt-2">
                        <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example 1:")}</p>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">App.js</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React from "react";
import { View, Text } from "react-native";

export default function App() {
  return (
    <View
      style={{flex: 1, backgroundColor: "lightblue", justifyContent: "center", alignItems: "center",}}
    >
      <Text>Hello, React Native!</Text>
    </View>
  );
}`, 'view-example1')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'view-example1' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React from "react";
import { View, Text } from "react-native";

export default function App() {
  return (
    <View
      style={{ flex: 1, backgroundColor: "lightblue", justifyContent: "center", alignItems: "center",}}
    >
      <Text>Hello, React Native!</Text>
    </View>
  );
}`}
                            </pre>
                        </div>
                    </div>

                    <div className="space-y-3 pt-2">
                        <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example 2:")}</p>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">App.js</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React from "react";
import { View, Text } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <View style={{ backgroundColor: "red", padding: 20, margin: 10 }}>
        <Text style={{ color: "white" }}>Red Box</Text>
      </View>
      <View style={{ backgroundColor: "green", padding: 20, margin: 10 }}>
        <Text style={{ color: "white" }}>Green Box</Text>
      </View>
    </View>
  );
}`, 'view-example2')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'view-example2' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React from "react";
import { View, Text } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <View style={{ backgroundColor: "red", padding: 20, margin: 10 }}>
        <Text style={{ color: "white" }}>Red Box</Text>
      </View>
      <View style={{ backgroundColor: "green", padding: 20, margin: 10 }}>
        <Text style={{ color: "white" }}>Green Box</Text>
      </View>
    </View>
  );
}`}
                            </pre>
                        </div>
                    </div>
                </section>

                {/* Divider */}
                <div className="border-t border-slate-300 dark:border-slate-800 pt-6"></div>

                {/* Text Component */}
                <section className="space-y-4">
                    <h3 className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{L("2. Text Component")}</h3>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L(
                                "It's used to display text on the screen (like <0/> or <1><span></1> in HTML).",
                                [
                                    <strong className="text-cyan-700 dark:text-cyan-300">&lt;p&gt;</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>
                                ]
                            )}</li>
                        <li>{L(
                                "You can style it (<0>color</0>, <1>size</1>, <2>bold</2>, <3>italic</3>, <4>alignment</4>, etc.).",
                                [
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>
                                ]
                            )}</li>
                        <li>{L(
                                "It must be wrapped inside a <0>View</0> (or another container) to be properly placed in layout.",
                                [
                                    __c => <strong className="text-emerald-700 dark:text-emerald-300">{__c}</strong>
                                ]
                            )}</li>
                    </ul>

                    <div className="space-y-3 pt-2">
                        <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example 1:")}</p>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">App.js</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React from "react";
import { View, Text } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text>Hello, React Native!</Text>
    </View>
  );
}`, 'text-example1')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'text-example1' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React from "react";
import { View, Text } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text>Hello, React Native!</Text>
    </View>
  );
}`}
                            </pre>
                        </div>
                    </div>

                    <div className="space-y-3 pt-2">
                        <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example 2:")}</p>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">App.js</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React from "react";
import { View, Text } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text style={{ fontSize: 24, fontWeight: "bold", color: "blue" }}>
        Big Blue Bold Text
      </Text>
      <Text style={{ fontSize: 16, fontStyle: "italic", color: "green" }}>
        Small Green Italic Text
      </Text>
    </View>
  );
}`, 'text-example2')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'text-example2' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React from "react";
import { View, Text } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text style={{ fontSize: 24, fontWeight: "bold", color: "blue" }}>
        Big Blue Bold Text
      </Text>
      <Text style={{ fontSize: 16, fontStyle: "italic", color: "green" }}>
        Small Green Italic Text
      </Text>
    </View>
  );
}`}
                            </pre>
                        </div>
                    </div>
                </section>

                {/* Image Component */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl text-purple-600 dark:text-purple-400"><FaRegImage /></span>
                        <h3 className="text-xl font-bold text-purple-600 dark:text-purple-400">{L("3. Image Component")}</h3>
                    </div>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L("Used to display pictures in your app.")}</li>
                        <li>{L(
                                "Supports <0>local images</0> (inside your project) and <1>remote images</1> (via URL).",
                                [
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>
                                ]
                            )}</li>
                        <li>{L(
                                "Must always have a <0>width</0> and <1>height</1> (otherwise it won't appear).",
                                [
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>
                                ]
                            )}</li>
                    </ul>

                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <span className="text-lg text-yellow-600 dark:text-yellow-500"><IoFolder /></span>
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example 1: Local Image")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">JavaScript</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React from "react";
import { View, Image } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Image
        source={require("./assets/logo.png")}
        style={{ width: 150, height: 150 }}
      />
    </View>
  );
}`, 'image-example1')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'image-example1' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React from "react";
import { View, Image } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Image
        source={require("./assets/logo.png")}
        style={{ width: 150, height: 150 }}
      />
    </View>
  );
}`}
                            </pre>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-sm text-yellow-600 dark:text-yellow-500"><FaHandPointRight /></span>
                                <p className="text-xs text-slate-600 dark:text-slate-500 italic">{L(
                                        "This loads <0>logo.png</0> from your local assets folder.",
                                        [__c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>]
                                    )}</p>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <span className="text-lg text-cyan-600 dark:text-cyan-400"><BsGlobe /></span>
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example 2: Remote Image (from the internet)")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">JavaScript</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React from "react";
import { View, Image } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Image
        source={{ uri: "https://reactnative.dev/img/tiny_logo.png" }}
        style={{ width: 100, height: 100 }}
      />
    </View>
  );
}`, 'image-example2')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'image-example2' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React from "react";
import { View, Image } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Image
        source={{ uri: "https://reactnative.dev/img/tiny_logo.png" }}
        style={{ width: 100, height: 100 }}
      />
    </View>
  );
}`}
                            </pre>
                        </div>
                    </div>
                </section>

                {/* ImageBackground Component */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl text-pink-600 dark:text-pink-400"><FaRegImage /></span>
                        <h3 className="text-xl font-bold text-pink-600 dark:text-pink-400">{L("4. ImageBackground Component")}</h3>
                    </div>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L(
                                "Used to display a <0>background image</0> with content on top.",
                                [__c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>]
                            )}</li>
                        <li>{L(
                                "Works just like the <0>Image</0> component but can have <1>child components</1> (Text, View, etc.) on top of it.",
                                [
                                    __c => <strong className="text-emerald-700 dark:text-emerald-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>
                                ]
                            )}</li>
                        <li>{L(
                                "Perfect for <0>hero sections</0>, <1>splash screens</1>, or <2>wallpapers</2>.",
                                [
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>
                                ]
                            )}</li>
                    </ul>

                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example:")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">JavaScript</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React from "react";
import { View, Text, ImageBackground } from "react-native";

export default function App() {
  return (
    <ImageBackground
      source={{ uri: "https://picsum.photos/400/800" }}
      style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
    >
      <Text style={{ color: "white", fontSize: 24, fontWeight: "bold" }}>
        Text on Background Image
      </Text>
    </ImageBackground>
  );
}`, 'image-background')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'image-background' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React from "react";
import { View, Text, ImageBackground } from "react-native";

export default function App() {
  return (
    <ImageBackground
      source={{ uri: "https://picsum.photos/400/800" }}
      style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
    >
      <Text style={{ color: "white", fontSize: 24, fontWeight: "bold" }}>
        Text on Background Image
      </Text>
    </ImageBackground>
  );
}`}
                            </pre>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-sm text-yellow-600 dark:text-yellow-500"><FaHandPointRight /></span>
                                <p className="text-xs text-slate-600 dark:text-slate-500 italic">{L(
                                        "Useful for <0>hero sections</0>, <1>splash screens</1>, or <2>wallpapers</2>.",
                                        [
                                            __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                            __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                            __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>
                                        ]
                                    )}</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ScrollView Component */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl">📜</span>
                        <h3 className="text-xl font-bold text-yellow-600 dark:text-yellow-400">{L("5. ScrollView Component")}</h3>
                    </div>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L(
                            "A container that makes its content scrollable (vertically or horizontally)."
                        )}</li>
                        <li>{L(
                            "Perfect for long text, images, or lists when content doesn't fit on the screen."
                        )}</li>
                        <li>{L(
                                "Loads all children at once (good for small lists, but for big lists → use <0>FlatList</0>).",
                                [__c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>]
                            )}</li>
                    </ul>

                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example 1: Basic Vertical Scroll")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">JavaScript</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React from "react";
import { ScrollView, Text } from "react-native";

export default function App() {
  return (
    <ScrollView 
      style={{ marginTop: 50, padding: 20 }}
      contentContainerStyle={{
        justifyContent: "center",
        alignItems: "center",
      }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={{ fontSize: 20 }}>Item 1</Text>
      <Text style={{ fontSize: 20 }}>Item 2</Text>
      <Text style={{ fontSize: 20 }}>Item 3</Text>
      <Text style={{ fontSize: 20 }}>Item 4</Text>
      <Text style={{ fontSize: 20 }}>Item 5</Text>
      <Text style={{ fontSize: 20 }}>Item 6</Text>
      <Text style={{ fontSize: 20 }}>Item 7</Text>
      <Text style={{ fontSize: 20 }}>Item 8</Text>
      <Text style={{ fontSize: 20 }}>Item 9</Text>
      <Text style={{ fontSize: 20 }}>Item 10</Text>
    </ScrollView>
  );
}`, 'scrollview-example1')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'scrollview-example1' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React from "react";
import { ScrollView, Text } from "react-native";

export default function App() {
  return (
    <ScrollView 
      style={{ marginTop: 50, padding: 20 }}
      contentContainerStyle={{
        justifyContent: "center",
        alignItems: "center",
      }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={{ fontSize: 20 }}>Item 1</Text>
      <Text style={{ fontSize: 20 }}>Item 2</Text>
      <Text style={{ fontSize: 20 }}>Item 3</Text>
      <Text style={{ fontSize: 20 }}>Item 4</Text>
      <Text style={{ fontSize: 20 }}>Item 5</Text>
      <Text style={{ fontSize: 20 }}>Item 6</Text>
      <Text style={{ fontSize: 20 }}>Item 7</Text>
      <Text style={{ fontSize: 20 }}>Item 8</Text>
      <Text style={{ fontSize: 20 }}>Item 9</Text>
      <Text style={{ fontSize: 20 }}>Item 10</Text>
    </ScrollView>
  );
}`}
                            </pre>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-sm text-yellow-600 dark:text-yellow-500"><FaHandPointRight /></span>
                                <p className="text-xs text-slate-600 dark:text-slate-500 italic">{L("Here, text will scroll up and down.")}</p>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example 2: Horizontal Scroll")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">JavaScript</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React from "react";
import { ScrollView, Text, View } from "react-native";

export default function App() {
  return (
    <ScrollView 
      horizontal 
      style={{ marginTop: 50 }}
      showsHorizontalScrollIndicator={false}
    >
      <View
        style={{ backgroundColor: "red", width: 100, height: 100, margin: 10 }}
      />
      <View
        style={{
          backgroundColor: "green",
          width: 100,
          height: 100,
          margin: 10,
        }}
      />
      <View
        style={{ backgroundColor: "blue", width: 100, height: 100, margin: 10 }}
      />
      <View
        style={{
          backgroundColor: "purple",
          width: 100,
          height: 100,
          margin: 10,
        }}
      />
      <View
        style={{
          backgroundColor: "orange",
          width: 100,
          height: 100,
          margin: 10,
        }}
      />
    </ScrollView>
  );
}`, 'scrollview-example2')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'scrollview-example2' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React from "react";
import { ScrollView, Text, View } from "react-native";

export default function App() {
  return (
    <ScrollView 
      horizontal 
      style={{ marginTop: 50 }}
      showsHorizontalScrollIndicator={false}
    >
      <View
        style={{ backgroundColor: "red", width: 100, height: 100, margin: 10 }}
      />
      <View
        style={{
          backgroundColor: "green",
          width: 100,
          height: 100,
          margin: 10,
        }}
      />
      <View
        style={{ backgroundColor: "blue", width: 100, height: 100, margin: 10 }}
      />
      <View
        style={{
          backgroundColor: "purple",
          width: 100,
          height: 100,
          margin: 10,
        }}
      />
      <View
        style={{
          backgroundColor: "orange",
          width: 100,
          height: 100,
          margin: 10,
        }}
      />
    </ScrollView>
  );
}`}
                            </pre>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-sm text-yellow-600 dark:text-yellow-500"><FaHandPointRight /></span>
                                <p className="text-xs text-slate-600 dark:text-slate-500 italic">{L("Scrolls left and right instead of up and down.")}</p>
                            </div>
                            {/* Explanation */}
                            <div className="mt-3 p-3 rounded-lg bg-slate-100 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
                                <p className="text-xs text-slate-600 dark:text-slate-400 font-medium mb-2">{L("ScrollView")}</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                    <div className="p-2 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                        <code className="text-cyan-700 dark:text-cyan-300">horizontal</code>
                                        <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("Enables horizontal scrolling")}</p>
                                    </div>
                                    <div className="p-2 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                        <code className="text-purple-700 dark:text-purple-300">showsHorizontalScrollIndicator: false</code>
                                        <p className="text-slate-500 dark:text-slate-500 text-[10px] mt-1">{L("Hides horizontal scroll bar")}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Button Component */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl">🔘</span>
                        <h3 className="text-xl font-bold text-orange-600 dark:text-orange-400">{L("6. Button Component")}</h3>
                    </div>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L("A simple built-in component for user interactions.")}</li>
                        <li>{L(
                                "Shows a <0>text label</0> and reacts when pressed.",
                                [__c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>]
                            )}</li>
                        <li>{L(
                                "Has very limited styling → if you need custom buttons, you'll use <0>Pressable</0> or <1>TouchableOpacity</1> later.",
                                [
                                    __c => <strong className="text-emerald-700 dark:text-emerald-300">{__c}</strong>,
                                    __c => <strong className="text-emerald-700 dark:text-emerald-300">{__c}</strong>
                                ]
                            )}</li>
                    </ul>

                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example:")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">JavaScript</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React from "react";
import { View, Button, Alert } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Button
        title="Click Me"
        color="green"
        onPress={() => Alert.alert("Button Pressed!")}
      />
    </View>
  );
}`, 'button-example')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'button-example' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React from "react";
import { View, Button, Alert } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Button
        title="Click Me"
        color="green"
        onPress={() => Alert.alert("Button Pressed!")}
      />
    </View>
  );
}`}
                            </pre>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-sm text-yellow-600 dark:text-yellow-500"><FaHandPointRight /></span>
                                <p className="text-xs text-slate-600 dark:text-slate-500 italic">{L("Shows a button that pops up an alert when clicked.")}</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Pressable Component */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl text-yellow-600 dark:text-yellow-500"><FaHandPointUp /></span>
                        <h3 className="text-xl font-bold text-cyan-600 dark:text-cyan-400">{L("7. Pressable Component")}</h3>
                    </div>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L(
                                "A core component that detects different types of presses (<0>tap</0>, <1>long press</1>, etc.).",
                                [
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>
                                ]
                            )}</li>
                        <li>{L(
                                "Unlike <0>Button</0>, it gives you <1>full control</1> over styling and behavior.",
                                [
                                    __c => <strong className="text-emerald-700 dark:text-emerald-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>
                                ]
                            )}</li>
                        <li>{L(
                                "You can use it to build <0>custom buttons</0>, <1>cards</1>, or <2>touchable areas</2>.",
                                [
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>
                                ]
                            )}</li>
                    </ul>

                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example 1:")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">JavaScript</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React from "react";
import { View, Text, Pressable, Alert } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Pressable onPress={() => Alert.alert("Pressed!")}>
        <Text style={{ fontSize: 20 }}>Click Me</Text>
      </Pressable>
    </View>
  );
}`, 'pressable-example1')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'pressable-example1' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React from "react";
import { View, Text, Pressable, Alert } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Pressable onPress={() => Alert.alert("Pressed!")}>
        <Text style={{ fontSize: 20 }}>Click Me</Text>
      </Pressable>
    </View>
  );
}`}
                            </pre>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-sm text-yellow-600 dark:text-yellow-500"><FaHandPointRight /></span>
                                <p className="text-xs text-slate-600 dark:text-slate-500 italic">{L("Here, the text acts like a button.")}</p>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example 2: Custom Styled Button with Pressable")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">JavaScript</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React from "react";
import { View, Text, Pressable } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Pressable
        style={{
          backgroundColor: "blue",
          paddingVertical: 12,
          paddingHorizontal: 20,
          borderRadius: 8,
        }}
        onPress={() => Alert.alert("Short Press")}
        onLongPress={() => Alert.alert("Long Press")}
      >
        <Text style={{ color: "white", fontSize: 18 }}>Custom Button</Text>
      </Pressable>
    </View>
  );
}`, 'pressable-example2')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'pressable-example2' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React from "react";
import { View, Text, Pressable } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Pressable
        style={{
          backgroundColor: "blue",
          paddingVertical: 12,
          paddingHorizontal: 20,
          borderRadius: 8,
        }}
        onPress={() => Alert.alert("Short Press")}
        onLongPress={() => Alert.alert("Long Press")}
      >
        <Text style={{ color: "white", fontSize: 18 }}>Custom Button</Text>
      </Pressable>
    </View>
  );
}`}
                            </pre>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-sm text-yellow-600 dark:text-yellow-500"><FaHandPointRight /></span>
                                <p className="text-xs text-slate-600 dark:text-slate-500 italic">{L("Now it looks like a real styled button.")}</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* TouchableOpacity Component */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl">✨</span>
                        <h3 className="text-xl font-bold text-purple-600 dark:text-purple-400">{L("8. TouchableOpacity Component")}</h3>
                    </div>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        <li>{L(
                                "A wrapper that makes anything inside it <0>clickable</0>.",
                                [__c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>]
                            )}</li>
                        <li>{L(
                                "When pressed, it <0>fades</0> (reduces opacity) → giving a built-in feedback effect.",
                                [__c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>]
                            )}</li>
                        <li>{L(
                                "Great for making <0>custom buttons</0>, <1>images</1>, or <2>cards</2> clickable.",
                                [
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>,
                                    __c => <strong className="text-cyan-700 dark:text-cyan-300">{__c}</strong>
                                ]
                            )}</li>
                    </ul>

                    <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-2">
                            <span className="text-lg">📝</span>
                            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{L("Example 1: Basic TouchableOpacity")}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">JavaScript</span>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(`import React from "react";
import { View, Text, TouchableOpacity, Alert } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <TouchableOpacity onPress={() => Alert.alert("Button Pressed!")}>
        <Text style={{ fontSize: 20 }}>Click Me</Text>
      </TouchableOpacity>
    </View>
  );
}`, 'touchable-example1')}
                                    className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'touchable-example1' ? '✓ Copied!' : 'Copy')}
                                </button>
                            </div>
                            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                {`import React from "react";
import { View, Text, TouchableOpacity, Alert } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <TouchableOpacity onPress={() => Alert.alert("Button Pressed!")}>
        <Text style={{ fontSize: 20 }}>Click Me</Text>
      </TouchableOpacity>
    </View>
  );
}`}
                            </pre>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-sm text-yellow-600 dark:text-yellow-500"><FaHandPointRight /></span>
                                <p className="text-xs text-slate-600 dark:text-slate-500 italic">{L("Similar to Pressable, but it automatically fades when pressed.")}</p>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}

export default Components;