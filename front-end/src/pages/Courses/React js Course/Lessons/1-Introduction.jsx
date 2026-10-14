import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/reactjs.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);
const Introduction = () => {
    return (
        <div id="introduction" className='max-w-5xl mx-auto p-6 space-y-6 dark:text-gray-200'>
            <h1 className='font-bold text-3xl md:text-4xl text-black dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("Introduction to React.js")}</h1>

            <p className='text-lg leading-relaxed text-gray-700 dark:text-gray-300'>{L(
                    "React.js is one of the most popular JavaScript libraries for building user interfaces (websites and apps). <0/>Developed and maintained by Meta (Facebook) and the open-source community. <1/>Make your website super fast by updating without a full-page refresh.",
                    [<br />, <br />]
                )}</p>

            <div className='bg-gray-50 dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700'>
                <h2 className='text-xl font-semibold text-gray-800 dark:text-white mb-4'>{L("React.js VS Vanilla JavaScript")}</h2>

                <table className='w-full text-sm border-collapse'>
                    <thead>
                        <tr className='bg-indigo-100 dark:bg-indigo-900/50'>
                            <th className='text-left py-3 px-4 font-semibold text-gray-700 dark:text-gray-300'></th>
                            <th className='text-left py-3 px-4 font-semibold text-indigo-700 dark:text-indigo-400'>{L("React")}</th>
                            <th className='text-left py-3 px-4 font-semibold text-gray-700 dark:text-gray-300'>{L("Vanilla JS")}</th>
                        </tr>
                    </thead>
                    <tbody className='divide-y divide-gray-200 dark:divide-gray-700'>
                        <tr>
                            <td className='py-2 px-4 font-medium text-gray-600 dark:text-gray-400'>{L("What is it?")}</td>
                            <td className='py-2 px-4 dark:text-gray-300'>{L("Library for building UIs")}</td>
                            <td className='py-2 px-4 dark:text-gray-300'>{L("Plain JavaScript")}</td>
                        </tr>
                        <tr>
                            <td className='py-2 px-4 font-medium text-gray-600 dark:text-gray-400'>{L("DOM Updates")}</td>
                            <td className='py-2 px-4 dark:text-gray-300'>{L("Virtual DOM (Faster)")}</td>
                            <td className='py-2 px-4 dark:text-gray-300'>{L("Direct DOM (Slower)")}</td>
                        </tr>
                        <tr>
                            <td className='py-2 px-4 font-medium text-gray-600 dark:text-gray-400'>{L("State")}</td>
                            <td className='py-2 px-4 dark:text-gray-300'>{L("Built-in tools")}</td>
                            <td className='py-2 px-4 dark:text-gray-300'>{L("Manual")}</td>
                        </tr>
                        <tr>
                            <td className='py-2 px-4 font-medium text-gray-600 dark:text-gray-400'>{L("Reusability")}</td>
                            <td className='py-2 px-4 dark:text-gray-300'>{L("Easy with components")}</td>
                            <td className='py-2 px-4 dark:text-gray-300'>{L("Harder, need custom setup")}</td>
                        </tr>
                        <tr>
                            <td className='py-2 px-4 font-medium text-gray-600 dark:text-gray-400'>{L("Performance")}</td>
                            <td className='py-2 px-4 dark:text-gray-300'>{L("Better for big Apps")}</td>
                            <td className='py-2 px-4 dark:text-gray-300'>{L("Good for small Apps")}</td>
                        </tr>
                        <tr>
                            <td className='py-2 px-4 font-medium text-gray-600 dark:text-gray-400'>{L("Ecosystem")}</td>
                            <td className='py-2 px-4 dark:text-gray-300'>{L("Lots of tools and libraries")}</td>
                            <td className='py-2 px-4 dark:text-gray-300'>{L("Basic, no extra tools")}</td>
                        </tr>
                        <tr>
                            <td className='py-2 px-4 font-medium text-gray-600 dark:text-gray-400'>{L("Best For")}</td>
                            <td className='py-2 px-4 dark:text-gray-300'>{L("Big, dynamic apps")}</td>
                            <td className='py-2 px-4 dark:text-gray-300'>{L("Small, simple websites")}</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700'>
                <h2 className='text-xl font-semibold text-gray-800 dark:text-white mb-4'>{L("Other React Competitors")}</h2>

                <div className='space-y-4'>
                    <div>
                        <h3 className='font-bold text-indigo-700 dark:text-indigo-400'>{L("1. Angular")}</h3>
                        <p className='text-gray-700 dark:text-gray-300'>{L(
                                "A full-featured framework developed by Google for building complex web apps. <0/>Best suited for large-scale enterprise applications.",
                                [<br />]
                            )}</p>
                    </div>

                    <div>
                        <h3 className='font-bold text-indigo-700 dark:text-indigo-400'>{L("2. Vue.js")}</h3>
                        <p className='text-gray-700 dark:text-gray-300'>{L(
                                "A lightweight and flexible framework for building UIs. <0/>Great for small to medium-sized apps.",
                                [<br />]
                            )}</p>
                    </div>

                    <div>
                        <h3 className='font-bold text-indigo-700 dark:text-indigo-400'>{L("3. Svelte")}</h3>
                        <p className='text-gray-700 dark:text-gray-300'>{L(
                                "A lightweight and flexible framework for building UIs. <0/>Great for building fast and lightweight applications.",
                                [<br />]
                            )}</p>
                    </div>
                </div>
            </div>

            <div className='bg-indigo-50 dark:bg-indigo-950/50 rounded-xl p-6 border border-indigo-200 dark:border-indigo-800'>
                <h2 className='text-xl font-4semibold text-indigo-800 dark:text-indigo-400 mb-4'>{L("Why React is the Best")}</h2>
                <ul className='space-y-2 text-gray-700 dark:text-gray-300'>
                    <li className='flex items-start gap-2 ml-5'>
                        <span className='text-indigo-600 dark:text-indigo-400 font-bold'>•</span>
                        <span>{L(
                                "<0>Easy to learn and understand:</0> With basic JavaScript knowledge, you can start building components quickly.",
                                [__c => <span className='font-semibold'>{__c}</span>]
                            )}</span>
                    </li>
                    <li className='flex items-start gap-2 ml-5'>
                        <span className='text-indigo-600 dark:text-indigo-400 font-bold'>•</span>
                        <span>{L(
                                "<0>Component Based architecture:</0> Breaks UI into reusable pieces.",
                                [__c => <span className='font-semibold'>{__c}</span>]
                            )}</span>
                    </li>
                    <li className='flex items-start gap-2 ml-5'>
                        <span className='text-indigo-600 dark:text-indigo-400 font-bold'>•</span>
                        <span>{L(
                                "<0>Virtual DOM:</0> Updates only changed parts.",
                                [__c => <span className='font-semibold'>{__c}</span>]
                            )}</span>
                    </li>
                    <li className='flex items-start gap-2 ml-5'>
                        <span className='text-indigo-600 dark:text-indigo-400 font-bold'>•</span>
                        <span>{L(
                                "<0>Flexible:</0> Can build web, mobile (React Native), and desktop apps.",
                                [__c => <span className='font-semibold'>{__c}</span>]
                            )}</span>
                    </li>
                    <li className='flex items-start gap-2 ml-5'>
                        <span className='text-indigo-600 dark:text-indigo-400 font-bold'>•</span>
                        <span>{L(
                                "<0>Big Ecosystem:</0> Lots of libraries, tools, and community support.",
                                [__c => <span className='font-semibold'>{__c}</span>]
                            )}</span>
                    </li>
                    <li className='flex items-start gap-2 ml-5'>
                        <span className='text-indigo-600 dark:text-indigo-400 font-bold'>•</span>
                        <span><span className='font-semibold'>{L("Strong community Support")}</span></span>
                    </li>
                    <li className='flex items-start gap-2 ml-5'>
                        <span className='text-indigo-600 dark:text-indigo-400 font-bold'>•</span>
                        <span>{L(
                                "<0>Industry Standard:</0> Trusted by Facebook, Netflix, and Airbnb.",
                                [__c => <span className='font-semibold'>{__c}</span>]
                            )}</span>
                    </li>
                </ul>
            </div>
        </div>
    );
}

export default Introduction