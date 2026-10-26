
import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/reactjs.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);
const Hooks = () => {
    return (
        <div id='hooks' className='max-w-5xl mx-auto p-6 space-y-6 dark:text-gray-200'>
            {/* React Hooks Section */}
            <section className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 space-y-6'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("REACT HOOKS")}</h2>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                    "React Hooks are functions introduced in React 16.8. They allow functional components to use features like state and lifecycle methods without writing class components."
                )}</p>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L("Hooks make code:")}</p>

                <ul className='list-disc pl-6 space-y-1 text-gray-700 dark:text-gray-300'>
                    <li>{L("<0>Simpler</0> – Easy to read and write.", [
                            __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                        ])}</li>
                    <li>{L("<0>Reusable</0> – Use custom hooks again and again.", [
                            __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                        ])}</li>
                    <li>{L("<0>Less complex</0> – No need for classes.", [
                            __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                        ])}</li>
                </ul>

                {/* What is State */}
                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("What is State?")}</h3>
                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L("State is data that changes over time in a component.")}</p>
                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                        "When state changes, the component re-renders (updates) to show the new data."
                    )}</p>
                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L("Example: A counter showing numbers, or a button changing color.")}</p>
                </div>

                {/* Lifecycle in Simple Words */}
                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("Lifecycle in Simple Words:")}</h3>
                    <ul className='list-disc pl-6 space-y-1 text-gray-700 dark:text-gray-300'>
                        <li>{L("<0>Mount</0> – Component appears.", [
                                __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                            ])}</li>
                        <li>{L("<0>Update</0> – Component changes.", [
                                __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                            ])}</li>
                        <li>{L("<0>Unmount</0> – Component disappears.", [
                                __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                            ])}</li>
                        <li>{L("<0>Cleanup</0> – Remove or stop effects.", [
                                __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                            ])}</li>
                    </ul>
                </div>

                {/* Common React Hooks */}
                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("Common React Hooks:")}</h3>
                    <ul className='list-disc pl-6 space-y-1 text-gray-700 dark:text-gray-300'>
                        <li>{L("<0>useState( )</0> – For adding and managing state.", [
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>useState( )</span>
                            ])}</li>
                        <li>{L("<0>useEffect( )</0> – For side effects like fetching data.", [
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>useEffect( )</span>
                            ])}</li>
                        <li>{L("<0>useContext( )</0> – For using context to avoid prop drilling.", [
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>useContext( )</span>
                            ])}</li>
                        <li>{L("<0>useRef( )</0> – For accessing DOM elements directly.", [
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>useRef( )</span>
                            ])}</li>
                        <li>{L("<0>useReducer( )</0> – For complex state logic.", [
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>useReducer( )</span>
                            ])}</li>
                    </ul>
                </div>

                {/* useState */}
                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("1. useState()")}</h3>
                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                        "useState is a hook that allows you to add state to your functional components."
                    )}</p>

                    <h4 className='text-md font-semibold text-gray-800 dark:text-white'>{L("👉 Not-Destructured Format")}</h4>
                    <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                        <div className='flex items-center gap-2 mb-2'>
                            <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                        </div>
                        <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                            <code>{`import { useState } from "react";

const Counter = () => {
  const countState = useState(0); // Returns [value, updater]
  const count = countState[0]; // Current state value
  const setCount = countState[1]; // Updater function

  return <button onClick={() => setCount(count + 1)}>Count: {count}</button>;
};`}</code>
                        </pre>
                    </div>

                    <h4 className='text-md font-semibold text-gray-800 dark:text-white'>{L("👉 Destructured Format")}</h4>
                    <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                        <div className='flex items-center gap-2 mb-2'>
                            <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                        </div>
                        <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                            <code>{`import { useState } from "react";

const Counter = () => {
  const [count, setCount] = useState(0); // Destructure array

  return <button onClick={() => setCount(count + 1)}>Count: {count}</button>;
};`}</code>
                        </pre>
                    </div>

                    <div className='bg-indigo-50 dark:bg-indigo-950/50 border-l-4 border-indigo-500 p-4 rounded'>
                        <p className='text-gray-700 dark:text-gray-300 text-sm'>{L(
                                "<0>💡 Note:</0> The <1>useState</1> hook returns an array with two elements: the current state value and a function to update it. Destructuring is the preferred way to use it as it makes the code cleaner and more readable.",
                                [
                                    __c => <span className='font-semibold'>{__c}</span>,
                                    <span className='font-mono bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>useState</span>
                                ]
                            )}</p>
                    </div>
                </div>
            </section>
        </div>
    );
}

export default Hooks
