import { useState } from 'react';
import { BsAndroid2, BsPhone, BsGlobe } from "react-icons/bs";
import { FaApple } from "react-icons/fa";
import { SiExpo } from "react-icons/si";
import { FaReact } from "react-icons/fa";
import { MoveRight } from 'lucide-react';
import { IoLogoNodejs } from "react-icons/io";
import { GiTallBridge } from "react-icons/gi";
import { HiSlash } from "react-icons/hi2";

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/react-native.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const Introduction = () => {
    const [copiedCommand, setCopiedCommand] = useState(null);

    const copyToClipboard = (text, id) => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text);
            setCopiedCommand(id);
            setTimeout(() => setCopiedCommand(null), 2000);
        }
    };

    return (
        <div id='introduction' className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 py-12 px-4 sm:px-6 lg:px-8 font-sans antialiased transition-colors duration-300">
            <div className="max-w-5xl mx-auto space-y-10">

                {/* Header / Main Intro */}
                <div className='flex items-center'>
                    <header className="flex-1 border-b border-slate-200 dark:border-slate-800 pb-8 space-y-4">
                        <h1 className="text-4xl sm:text-5xl font-extrabold text-cyan-600 dark:text-cyan-400 tracking-tight">{L("React Native")}</h1>
                        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">{L(
                            "Open-source framework created by Meta (Facebook) that allows developers to build native mobile Applications using JavaScript and React."
                        )}</p>
                        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">{L(
                                "It lets you create apps that run on both <0>Android</0> and <1>iOS</1> with one codebase.",
                                [
                                    __c => <span className="font-bold">{__c}</span>,
                                    __c => <span className="font-bold">{__c}</span>
                                ]
                            )}</p>
                    </header>
                    <div className="flex flex-col w-40 items-center gap-4 p-4 rounded-xl">
                        <div className="flex-shrink-0">
                            <FaReact
                                className="text-[100px] text-cyan-400 animate-spin"
                                style={{ animationDuration: '8s' }}
                            />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-lg font-bold text-cyan-400">{L("React Native")}</span>
                        </div>
                    </div>
                </div>

                {/* Native Apps Section */}
                <section className="space-y-6">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4 shadow-sm dark:shadow-none">
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{L("Native Apps")}</h2>
                        <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">{L(
                            "Apps built specifically for one platform (Android or iOS) using that platform's official tools and programming languages."
                        )}</p>

                        <div className="grid sm:grid-cols-2 gap-4 pt-2">
                            {/* Android Card */}
                            <div className="p-6 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 hover:border-emerald-500/50 transition-colors text-center">
                                <span className='flex justify-center mb-3'>
                                    <BsAndroid2 className='text-5xl sm:text-6xl text-emerald-600 dark:text-emerald-400' />
                                </span>
                                <h3 className="font-bold text-emerald-600 dark:text-emerald-400 mb-2 text-lg">{L("ANDROID")}</h3>
                                <div className="space-y-1 text-sm text-slate-600 dark:text-slate-300">
                                    <p>{L(
                                            "<0>Language:</0> Java or Kotlin",
                                            [__c => <span className="text-slate-500 dark:text-slate-400">{__c}</span>]
                                        )}</p>
                                    <p>{L(
                                            "<0>Tools:</0> Android Studio",
                                            [__c => <span className="text-slate-500 dark:text-slate-400">{__c}</span>]
                                        )}</p>
                                </div>
                            </div>

                            {/* iOS Card */}
                            <div className="p-6 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 hover:border-blue-500/50 transition-colors text-center">
                                <span className='flex justify-center mb-3'>
                                    <FaApple className='text-5xl sm:text-6xl text-slate-700 dark:text-slate-300' />
                                </span>
                                <h3 className="font-bold text-blue-600 dark:text-blue-400 mb-2 text-lg">{L("iOS")}</h3>
                                <div className="space-y-1 text-sm text-slate-600 dark:text-slate-300">
                                    <p>{L(
                                            "<0>Language:</0> Swift or Objective-C",
                                            [__c => <span className="text-slate-500 dark:text-slate-400">{__c}</span>]
                                        )}</p>
                                    <p>{L(
                                            "<0>Tools:</0> Xcode",
                                            [__c => <span className="text-slate-500 dark:text-slate-400">{__c}</span>]
                                        )}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Strengths & Weaknesses */}
                    <div className="grid sm:grid-cols-2 gap-6">
                        <div className="p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 space-y-3">
                            <h3 className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{L("Strength")}</h3>
                            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc list-inside">
                                <li>{L("Best Performance")}</li>
                                <li>{L("Can use all device features.")}</li>
                                <li>{L("Better User Experience")}</li>
                            </ul>
                        </div>

                        <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 space-y-3">
                            <h3 className="text-lg font-bold text-rose-600 dark:text-rose-400">{L("Weaknesses")}</h3>
                            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc list-inside">
                                <li>{L("Separate code for Android and iOS (double work)")}</li>
                                <li>{L("Expensive and time consuming to maintain.")}</li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* React native */}
                <section className="space-y-6">
                    <div className="p-5 rounded-xl bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800/40 text-cyan-900 dark:text-cyan-200 text-sm leading-relaxed">{L(
                        "React Native code is translated into real native code, so your app runs like a true native application, on both Android and iOS"
                    )}</div>

                    {/* React Native Bridge Diagram */}
                    <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 shadow-sm transition-colors">
                        {/* React Native Card */}
                        <div className="flex flex-col w-36 sm:w-40 items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800">
                            <div className="flex-shrink-0">
                                <FaReact
                                    className="text-6xl sm:text-7xl text-cyan-400 dark:text-cyan-400 animate-spin"
                                    style={{ animationDuration: '8s' }}
                                />
                            </div>
                            <span className="text-sm sm:text-base font-bold text-cyan-400 dark:text-cyan-300">{L("React Native")}</span>
                        </div>

                        {/* Arrow 1 */}
                        <MoveRight className="text-2xl sm:text-3xl text-slate-400 dark:text-slate-600 flex-shrink-0" />

                        {/* Node.js Card */}
                        <div className="flex flex-col w-36 sm:w-40 items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800">
                            <div className="flex-shrink-0">
                                <IoLogoNodejs className="text-6xl sm:text-7xl text-emerald-600 dark:text-emerald-400" />
                            </div>
                            <span className="text-sm sm:text-base font-bold text-emerald-700 dark:text-emerald-300">{L("JavaScript")}</span>
                        </div>

                        {/* Arrow 2 */}
                        <MoveRight className="text-2xl sm:text-3xl text-slate-400 dark:text-slate-600 flex-shrink-0" />

                        {/* Bridge Card */}
                        <div className="flex flex-col w-36 sm:w-40 items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800">
                            <div className="flex-shrink-0">
                                <GiTallBridge className="text-6xl sm:text-7xl text-purple-600 dark:text-purple-400" />
                            </div>
                            <span className="text-sm sm:text-base font-bold text-purple-700 dark:text-purple-300 capitalize">{L("Bridge")}</span>
                        </div>

                        {/* Arrow 3 */}
                        <MoveRight className="text-2xl sm:text-3xl text-slate-400 dark:text-slate-600 flex-shrink-0" />

                        {/* iOS / Android Native Card */}
                        <div className="flex flex-col w-36 sm:w-40 items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-center gap-1 my-auto text-slate-800 dark:text-slate-200">
                                <FaApple className="text-3xl sm:text-4xl" />
                                <HiSlash className="text-xl sm:text-2xl text-slate-400 dark:text-slate-600" />
                                <BsAndroid2 className="text-3xl sm:text-4xl text-emerald-600 dark:text-emerald-400" />
                            </div>
                            <span className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-200">{L("iOS / Android")}</span>
                        </div>
                    </div>
                </section>

                {/* Tools Section */}
                <section className="space-y-6">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">{L("Tools for React Native Development")}</h2>

                    <div className="grid sm:grid-cols-3 gap-6">
                        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm dark:shadow-none">
                            <h3 className="font-bold text-slate-900 dark:text-white">{L("Node.js & NPM (or Yarn)")}</h3>
                            <span className="inline-block px-2.5 py-1 text-xs rounded bg-slate-100 dark:bg-slate-800 text-cyan-700 dark:text-cyan-300 font-mono">
                                node npm
                            </span>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{L("Needed to run React Native and Manage Packages.")}</p>
                        </div>

                        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm dark:shadow-none">
                            <h3 className="font-bold text-slate-900 dark:text-white">{L("Code Editor (IDE)")}</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{L("For writing React Native code – eg. Visual Studio Code")}</p>
                        </div>

                        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm dark:shadow-none">
                            <h3 className="font-bold text-slate-900 dark:text-white">{L("Mobile Device / Emulator / Simulator")}</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{L("For Testing")}</p>
                            <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1 list-disc list-inside">
                                <li>{L("Android Studio – for Android Emulator")}</li>
                                <li>{L("Xcode (Mac only) – for iOS Simulator")}</li>
                                <li>{L("Physical Device with Expo Go App")}</li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Expo Section */}
                <section className="flex items-center p-6 sm:p-8 rounded-2xl bg-purple-50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900/40 space-y-4">
                    <div className='flex-1'>
                        <h2 className="text-2xl font-bold text-purple-700 dark:text-purple-300">{L("Expo")}</h2>
                        <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc list-inside leading-relaxed">
                            <li>{L("Expo is a framework built on top of React Native.")}</li>
                            <li>{L(
                                "It provides ready-made tools, libraries, and services to help you build, run, and deploy apps faster."
                            )}</li>
                            <li>{L(
                                "It comes with the Expo Go app, where you can preview your app instantly by scanning a QR code."
                            )}</li>
                        </ul>
                    </div>
                    <SiExpo aria-label={L.v("Expo Logo")} className='w-34 h-34 text-slate-900 dark:text-white' />
                </section>

                {/* Prerequisites & Commands */}
                <section className="grid lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-1 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm dark:shadow-none">
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">{L("Prerequisites")}</h2>
                        <div className="space-y-2 text-sm">
                            <p className="text-slate-600 dark:text-slate-300">{L("<0>What you should know:</0>HTML, CSS, JS, REACT", [
                                    __c => <strong className="text-slate-500 dark:text-slate-400 block mb-1">{__c}</strong>
                                ])}</p>
                            <p className="text-slate-600 dark:text-slate-300 pt-2">{L("<0>Install:</0>VS Code, Node.js, and Android Studio", [
                                    __c => <strong className="text-slate-500 dark:text-slate-400 block mb-1">{__c}</strong>
                                ])}</p>
                        </div>
                    </div>

                    <div className="lg:col-span-2 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-6 shadow-sm dark:shadow-none">
                        <div className="space-y-2">
                            <p className="text-sm text-slate-600 dark:text-slate-300">{L("1. To Create React Native App use this command:")}</p>
                            <div className="relative">
                                <pre className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-cyan-700 dark:text-cyan-300 overflow-x-auto">
                                    npx create-expo-app@latest --template blank
                                </pre>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard('npx create-expo-app@latest --template blank', 'create')}
                                    className="absolute right-2 top-2 px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'create' ? '✓ Copied' : 'Copy')}
                                </button>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <p className="text-sm text-slate-600 dark:text-slate-300">{L("2. To Run the react native app")}</p>
                            <div className="relative">
                                <pre className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-emerald-700 dark:text-emerald-300 overflow-x-auto">
                                    npx expo start
                                </pre>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard('npx expo start', 'start')}
                                    className="absolute right-2 top-2 px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-semibold transition-colors"
                                >
                                    {L.v(copiedCommand === 'start' ? '✓ Copied' : 'Copy')}
                                </button>
                            </div>
                        </div>

                        {/* Run Options */}
                        <div className="space-y-2">
                            <p className="text-sm text-slate-600 dark:text-slate-300">{L("3. Run on:")}</p>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center hover:border-cyan-500/50 transition-colors">
                                    <BsPhone className="text-3xl text-cyan-600 dark:text-cyan-400 mx-auto mb-1" />
                                    <span className="text-xs text-slate-700 dark:text-slate-300 font-medium block">{L("Expo Go")}</span>
                                    <p className="text-[10px] text-slate-500">{L("Scan QR code")}</p>
                                </div>
                                <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center hover:border-emerald-500/50 transition-colors">
                                    <BsAndroid2 className="text-3xl text-emerald-600 dark:text-emerald-400 mx-auto mb-1" />
                                    <span className="text-xs text-slate-700 dark:text-slate-300 font-medium block">{L("Android")}</span>
                                    <p className="text-[10px] text-slate-500">{L("Press 'a'")}</p>
                                </div>
                                <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center hover:border-purple-500/50 transition-colors">
                                    <BsGlobe className="text-3xl text-purple-600 dark:text-purple-400 mx-auto mb-1" />
                                    <span className="text-xs text-slate-700 dark:text-slate-300 font-medium block">{L("Web")}</span>
                                    <p className="text-[10px] text-slate-500">{L("Press 'w'")}</p>
                                </div>
                            </div>
                            <p className="text-[10px] text-slate-500 mt-2 text-center">{L("For web: <0>npx expo install react-dom react-native-web</0>", [
                                    <code className="text-cyan-600 dark:text-cyan-300">npx expo install react-dom react-native-web</code>
                                ])}</p>
                        </div>
                    </div>
                </section>

            </div>
        </div>
    );
};

export default Introduction;