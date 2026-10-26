
import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/reactjs.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);
const StylingReact = () => {
    return (
        <div id='styling-react' className='max-w-5xl mx-auto p-6 space-y-6 dark:text-gray-200'>
            {/* Styling React Components Section */}
            <section className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 space-y-6'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("Styling React Components")}</h2>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                    "React provides multiple ways to style components. Below, we explore some of the most popular methods, along with examples and explanations."
                )}</p>

                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("1. Inline Style")}</h3>
                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                        "Inline styling means adding styles directly inside your component using a JavaScript object. This is useful for quick changes or when you want to change styles based on component data."
                    )}</p>

                    <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                        <div className='flex items-center gap-2 mb-2'>
                            <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                        </div>
                        <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                            <code>{`const Component = () => {
    const style = { color: "blue", fontSize: "16px" };
    return <div style={style}>Inline Styled Text</div>;
}`}</code>
                        </pre>
                    </div>

                    <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
                        <div className='bg-green-50 dark:bg-green-950/50 border-l-4 border-green-500 p-3 rounded'>
                            <p className='text-gray-700 dark:text-gray-300 text-sm'>{L("<0>Pros:</0> Easy to use for small, dynamic styles.", [
                                    __c => <span className='font-semibold text-green-600 dark:text-green-400'>{__c}</span>
                                ])}</p>
                        </div>
                        <div className='bg-red-50 dark:bg-red-950/50 border-l-4 border-red-500 p-3 rounded'>
                            <p className='text-gray-700 dark:text-gray-300 text-sm'>{L("<0>Cons:</0> Can become hard to manage if you have a lot of styles.", [
                                    __c => <span className='font-semibold text-red-600 dark:text-red-400'>{__c}</span>
                                ])}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* External CSS file Section */}
            <section className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 space-y-6'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("External CSS file")}</h2>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L("External CSS means writing your styles in a separate .css file.")}</p>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                    "You import that file into your component and use class names to apply the styles."
                )}</p>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L("This keeps your JavaScript code cleaner.")}</p>

                <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                    <div className='flex items-center gap-2 mb-2'>
                        <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>CSS</span>
                    </div>
                    <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                        <code>{`/* styles.css file */
.external-style {
    color: green;
}`}</code>
                    </pre>
                </div>

                <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                    <div className='flex items-center gap-2 mb-2'>
                        <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                    </div>
                    <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                        <code>{`import './styles.css';

function Component() {
    return <div className="external-style">External CSS Styled Text</div>;
}`}</code>
                    </pre>
                </div>

                <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
                    <div className='bg-green-50 dark:bg-green-950/50 border-l-4 border-green-500 p-3 rounded'>
                        <p className='text-gray-700 dark:text-gray-300 text-sm'>{L("<0>Pros:</0> Keeps styles separate from your component logic.", [
                                __c => <span className='font-semibold text-green-600 dark:text-green-400'>{__c}</span>
                            ])}</p>
                    </div>
                    <div className='bg-red-50 dark:bg-red-950/50 border-l-4 border-red-500 p-3 rounded'>
                        <p className='text-gray-700 dark:text-gray-300 text-sm'>{L(
                                "<0>Cons:</0> Global CSS can cause conflicts if class names are repeated in different files.",
                                [
                                    __c => <span className='font-semibold text-red-600 dark:text-red-400'>{__c}</span>
                                ]
                            )}</p>
                    </div>
                </div>
            </section>

            {/* CSS Modules Section */}
            <section className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 space-y-6'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("CSS Modules")}</h2>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                    "CSS Modules allow you to write CSS in a separate file, but the styles are only used in that component."
                )}</p>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L("The class names are automatically made unique, which prevents conflicts.")}</p>

                <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                    <div className='flex items-center gap-2 mb-2'>
                        <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>CSS</span>
                    </div>
                    <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                        <code>{`/* styles.module.css file */
.moduleStyle {
    color: red;
}`}</code>
                    </pre>
                </div>

                <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                    <div className='flex items-center gap-2 mb-2'>
                        <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                    </div>
                    <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                        <code>{`import styles from './styles.module.css';

function Component() {
    return <div className={styles.moduleStyle}>CSS Module Styled Component</div>;
}`}</code>
                    </pre>
                </div>

                <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
                    <div className='bg-green-50 dark:bg-green-950/50 border-l-4 border-green-500 p-3 rounded'>
                        <p className='text-gray-700 dark:text-gray-300 text-sm'>{L("<0>Pros:</0> Styles are scoped to the component, preventing clashes.", [
                                __c => <span className='font-semibold text-green-600 dark:text-green-400'>{__c}</span>
                            ])}</p>
                    </div>
                    <div className='bg-red-50 dark:bg-red-950/50 border-l-4 border-red-500 p-3 rounded'>
                        <p className='text-gray-700 dark:text-gray-300 text-sm'>{L("<0>Cons:</0> Slightly more setup is needed compared to plain CSS.", [
                                __c => <span className='font-semibold text-red-600 dark:text-red-400'>{__c}</span>
                            ])}</p>
                    </div>
                </div>
            </section>

            {/* Tailwind CSS Section */}
            <section className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 space-y-6'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("Tailwind CSS")}</h2>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                    "Tailwind CSS is a utility-first framework. This means you use many small, pre-made classes directly in your JSX to style your component quickly."
                )}</p>

                <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                    <div className='flex items-center gap-2 mb-2'>
                        <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                    </div>
                    <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                        <code>{`function Component() {
    return <div className="text-red-500 font-bold">Tailwind CSS Styled Text</div>;
}`}</code>
                    </pre>
                </div>

                <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
                    <div className='bg-green-50 dark:bg-green-950/50 border-l-4 border-green-500 p-3 rounded'>
                        <p className='text-gray-700 dark:text-gray-300 text-sm'>{L("<0>Pros:</0> Fast to use and makes your design consistent.", [
                                __c => <span className='font-semibold text-green-600 dark:text-green-400'>{__c}</span>
                            ])}</p>
                    </div>
                    <div className='bg-red-50 dark:bg-red-950/50 border-l-4 border-red-500 p-3 rounded'>
                        <p className='text-gray-700 dark:text-gray-300 text-sm'>{L("<0>Cons:</0> Can make your JSX look cluttered with many class names.", [
                                __c => <span className='font-semibold text-red-600 dark:text-red-400'>{__c}</span>
                            ])}</p>
                    </div>
                </div>

                <div className='bg-indigo-50 dark:bg-indigo-950/50 border-l-4 border-indigo-500 p-4 rounded'>
                    <p className='text-gray-700 dark:text-gray-300 text-sm'>{L(
                            "<0>💡 Note:</0> If you want to learn more about Tailwind, visit their documentation: <1>https://tailwindcss.com/docs</1>",
                            [__c => <span className='font-semibold'>{__c}</span>, __c => <a
                                href="https://tailwindcss.com/docs"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                            >{__c}</a>]
                        )}</p>
                </div>
            </section>

        </div>
    );
}

export default StylingReact
