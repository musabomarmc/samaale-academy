
import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/reactjs.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);
const Jsx = () => {
    return (
        <div id='jsx' className='max-w-5xl mx-auto p-6 space-y-6 dark:text-gray-200'>
            {/* What is JSX? */}
            <section className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 space-y-4'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("What is JSX?")}</h2>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                        "<0>JSX (JavaScript XML)</0> is a syntax extension for JavaScript that allows us to write HTML-like code inside JavaScript files. It makes writing React components more intuitive and readable.",
                        [
                            __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                        ]
                    )}</p>

                <div className='space-y-2'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("Why use JSX?")}</h3>
                    <ul className='space-y-2 text-gray-700 dark:text-gray-300 ml-4'>
                        <li className='flex items-start gap-2'>
                            <span className='text-indigo-600 dark:text-indigo-400 font-bold'>•</span>
                            <span>{L(
                                    "<0>More Readable</0> - It looks like HTML, making it easier to understand.",
                                    [__c => <span className='font-semibold'>{__c}</span>]
                                )}</span>
                        </li>
                        <li className='flex items-start gap-2'>
                            <span className='text-indigo-600 dark:text-indigo-400 font-bold'>•</span>
                            <span>{L(
                                    "<0>Component-based</0> - Makes writing UI components simpler and more structured.",
                                    [__c => <span className='font-semibold'>{__c}</span>]
                                )}</span>
                        </li>
                        <li className='flex items-start gap-2'>
                            <span className='text-indigo-600 dark:text-indigo-400 font-bold'>•</span>
                            <span>{L(
                                    "<0>Performance Optimized</0> - React optimizes JSX under the hood for better efficiency.",
                                    [__c => <span className='font-semibold'>{__c}</span>]
                                )}</span>
                        </li>
                    </ul>
                </div>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                        "JSX allows us to embed JavaScript expressions inside <0>{ }</0>. For example:",
                        [
                            <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm font-bold text-indigo-600 dark:text-indigo-400'>{`{ }`}</span>
                        ]
                    )}</p>

                {/* JSX Example with JavaScript Expression */}
                <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                    <div className='flex items-center gap-2 mb-2'>
                        <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded font-bold'>JSX</span>
                    </div>
                    <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                        <code>{`const courseCard = () => {
  const courseTitle = "HTML and CSS";
  return <h1>{courseTitle}</h1>
}`}</code>
                    </pre>
                </div>
            </section>

            {/* JSX Rules */}
            <section className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 space-y-6'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("JSX Rules")}</h2>

                {/* Rule 1: Single Parent Element */}
                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("1. JSX Must Have a Single Parent Element")}</h3>
                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                            "Every JSX expression must be wrapped in a single parent element. You can use a <0><div></0> or a <1>React Fragment</1> (<2><>…</></2>) to wrap multiple elements.",
                            [
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>&lt;div&gt;</span>,
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>React Fragment</span>,
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>&lt;&gt;…&lt;/&gt;</span>
                            ]
                        )}</p>

                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-green-600 dark:text-green-400 font-bold text-sm'>{L("✅ Correct")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-green-200 dark:border-green-800'>
                                <div className='flex items-center gap-2 mb-2'>
                                    <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                                </div>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`return (
  <div>
    <h1>Hello</h1>
    <p>Welcome to JSX!</p>
  </div>
)`}</code>
                                </pre>
                            </div>
                        </div>

                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-red-600 dark:text-red-400 font-bold text-sm'>{L("❌ Incorrect")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-red-200 dark:border-red-800'>
                                <div className='flex items-center gap-2 mb-2'>
                                    <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                                </div>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`return (
  <h1>Hello</h1>
  <p>Welcome to JSX!</p>
)`}</code>
                                </pre>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Rule 2: className Instead of class */}
                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("2. JSX Uses className Instead of class")}</h3>
                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                            "Since <0>class</0> is a reserved keyword in JavaScript, JSX uses <1>className</1> for CSS classes.",
                            [
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>class</span>,
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>className</span>
                            ]
                        )}</p>

                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-green-600 dark:text-green-400 font-bold text-sm'>{L("✅ Correct")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-green-200 dark:border-green-800'>
                                <div className='flex items-center gap-2 mb-2'>
                                    <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                                </div>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`<h1 className="title">Hello, JSX!</h1>`}</code>
                                </pre>
                            </div>
                        </div>

                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-red-600 dark:text-red-400 font-bold text-sm'>{L("❌ Incorrect")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-red-200 dark:border-red-800'>
                                <div className='flex items-center gap-2 mb-2'>
                                    <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                                </div>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`<h1 class="title">Hello, JSX!</h1>`}</code>
                                </pre>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Rule 3: camelCase for Attributes */}
                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("3. JSX Uses camelCase for HTML Attributes")}</h3>
                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                            "All attributes in JSX must be written in <0>camelCase</0> instead of lowercase.",
                            [
                                __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                            ]
                        )}</p>

                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-green-600 dark:text-green-400 font-bold text-sm'>{L("✅ Correct")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-green-200 dark:border-green-800'>
                                <div className='flex items-center gap-2 mb-2'>
                                    <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                                </div>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`<button onClick={handleClick}>Click Me</button>`}</code>
                                </pre>
                            </div>
                        </div>

                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-red-600 dark:text-red-400 font-bold text-sm'>{L("❌ Incorrect")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-red-200 dark:border-red-800'>
                                <div className='flex items-center gap-2 mb-2'>
                                    <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                                </div>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`<button onclick={handleClick}>Click Me</button>`}</code>
                                </pre>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Rule 4: JavaScript Expressions in {} */}
                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("4. JavaScript Expressions Must Be Inside { }")}</h3>
                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L("You can embed JavaScript expressions inside <0>{ }</0> in JSX.", [
                            <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm font-bold text-indigo-600 dark:text-indigo-400'>{'{ }'}</span>
                        ])}</p>

                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-green-600 dark:text-green-400 font-bold text-sm'>{L("✅ Correct")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-green-200 dark:border-green-800'>
                                <div className='flex items-center gap-2 mb-2'>
                                    <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                                </div>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`const courseTitle = "HTML and CSS";
return <h1>Welcome to {courseTitle}!</h1>`}</code>
                                </pre>
                            </div>
                        </div>

                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-red-600 dark:text-red-400 font-bold text-sm'>{L("❌ Incorrect")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-red-200 dark:border-red-800'>
                                <div className='flex items-center gap-2 mb-2'>
                                    <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                                </div>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`const courseTitle = "HTML and CSS";
return <h1>Welcome to courseTitle!</h1>`}</code>
                                </pre>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Rule 5: Self-Closing Tags */}
                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L(
                            "5. Self-Closing Tags Must End With <0/>",
                            [<span className='text-indigo-600 dark:text-indigo-400'>/</span>]
                        )}</h3>
                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                            "Self-closing tags (like <0><img></0>, <1><input></1>, etc.) must have a closing slash (<2>/></2>).",
                            [
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>&lt;img&gt;</span>,
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>&lt;input&gt;</span>,
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm font-bold text-indigo-600 dark:text-indigo-400'>/&gt;</span>
                            ]
                        )}</p>

                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-green-600 dark:text-green-400 font-bold text-sm'>{L("✅ Correct")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-green-200 dark:border-green-800'>
                                <div className='flex items-center gap-2 mb-2'>
                                    <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                                </div>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`<img src="image.jpg" alt="jsx example" />`}</code>
                                </pre>
                            </div>
                        </div>

                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-red-600 dark:text-red-400 font-bold text-sm'>{L("❌ Incorrect")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-red-200 dark:border-red-800'>
                                <div className='flex items-center gap-2 mb-2'>
                                    <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                                </div>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`<img src="image.jpg" alt="jsx example" >`}</code>
                                </pre>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Rule 6: Comments */}
                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("6. Comments in JSX use {/* comment */}")}</h3>
                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                            "JSX uses <0>{/* comment */}</0> instead of <1>//</1> or <2>/* */</2> like regular JavaScript.",
                            [
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm font-bold text-indigo-600 dark:text-indigo-400'>{'{/* comment */}'}</span>,
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>//</span>,
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>/* */</span>
                            ]
                        )}</p>

                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-green-600 dark:text-green-400 font-bold text-sm'>{L("✅ Correct")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-green-200 dark:border-green-800'>
                                <div className='flex items-center gap-2 mb-2'>
                                    <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                                </div>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`return (
  <>
    {/* This is JSX Comment */}
    <h1>Hello JSX!</h1>
  </>
)`}</code>
                                </pre>
                            </div>
                        </div>

                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-red-600 dark:text-red-400 font-bold text-sm'>{L("❌ Incorrect")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-red-200 dark:border-red-800'>
                                <div className='flex items-center gap-2 mb-2'>
                                    <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                                </div>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`return (
  <>
    // This is JSX Comment
    <h1>Hello JSX!</h1>
  </>
)`}</code>
                                </pre>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Rule 7: Component Names Must Start with Uppercase */}
                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("7. Component Names Must Start with Uppercase")}</h3>
                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                            "React components <0>MUST</0> start with an uppercase letter. React uses this to distinguish between custom components and regular HTML tags.",
                            [
                                __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                            ]
                        )}</p>

                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-green-600 dark:text-green-400 font-bold text-sm'>{L("✅ Correct")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-green-200 dark:border-green-800'>
                                <div className='flex items-center gap-2 mb-2'>
                                    <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded font-bold'>JSX</span>
                                </div>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`const Card = () => {
    return <div>Card Component</div>
}

// ✅ Using the component
<Card />`}</code>
                                </pre>
                            </div>
                        </div>

                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-red-600 dark:text-red-400 font-bold text-sm'>{L("❌ Incorrect")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-red-200 dark:border-red-800'>
                                <div className='flex items-center gap-2 mb-2'>
                                    <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded font-bold'>JSX</span>
                                </div>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`const card = () => {
    return <div>Card Component</div>
}

// ❌ React treats as HTML tag
<card />`}</code>
                                </pre>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Rule 8: Default Export vs Named Export */}
                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("8. Default Export vs Named Export")}</h3>
                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                            "Components can be exported in two ways: <0>Default Export</0> or <1>Named Export</1>. Each has different import syntax.",
                            [
                                __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>,
                                __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                            ]
                        )}</p>

                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-blue-600 dark:text-blue-400 font-bold text-sm'>{L("📦 Default Export")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-blue-200 dark:border-blue-800'>
                                <div className='flex items-center gap-2 mb-2'>
                                    <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded font-bold'>JSX</span>
                                </div>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`const Component = () => {
    return <h1>Hello</h1>
}

export default Component

// App.jsx - Import (no {})
import MyComponent from './Component'`}</code>
                                </pre>
                            </div>
                        </div>

                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-purple-600 dark:text-purple-400 font-bold text-sm'>{L("📦 Named Export")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-purple-200 dark:border-purple-800'>
                                <div className='flex items-center gap-2 mb-2'>
                                    <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded font-bold'>JSX</span>
                                </div>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`export const Helper = () => { ... }
export const Another = () => { ... }

// App.jsx - Import (with {})
import { Helper, Another } from './utils'`}</code>
                                </pre>
                            </div>
                        </div>
                    </div>

                    <div className='bg-indigo-50 dark:bg-indigo-900/30 rounded-lg p-4 border border-indigo-200 dark:border-indigo-700'>
                        <p className='text-sm text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                                "<0>Note:</0> Default export can be renamed freely when importing. Named export must use the exact name (or <1>as</1> to rename).",
                                [
                                    __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>,
                                    <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>as</span>
                                ]
                            )}</p>
                    </div>
                </div>

                {/* Rule 9: Renaming Imports with 'as' */}
                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L(
                            "9. Renaming Imports Using <0>'as'</0>",
                            [__c => <span className='text-indigo-600 dark:text-indigo-400'>{__c}</span>]
                        )}</h3>
                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                            "You can rename imported components using the <0>as</0> keyword. This is useful for avoiding naming conflicts.",
                            [
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm font-bold text-indigo-600 dark:text-indigo-400'>as</span>
                            ]
                        )}</p>

                    <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                        <div className='flex items-center gap-2 mb-2'>
                            <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded font-bold'>JSX</span>
                        </div>
                        <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                            <code>{`// Renaming Named Import
import { Component as NewName } from './Component'

// Renaming Default Import (no 'as' needed)
import OriginalName from './Component'

// Combining multiple imports
import DefaultComponent, { NamedOne as RenamedOne } from './module'`}</code>
                        </pre>
                    </div>

                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-green-600 dark:text-green-400 font-bold text-sm'>{L("✅ Correct")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-green-200 dark:border-green-800'>
                                <div className='flex items-center gap-2 mb-2'>
                                    <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded font-bold'>JSX</span>
                                </div>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`import { Button as CustomButton } from './Button'

<CustomButton />`}</code>
                                </pre>
                            </div>
                        </div>

                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-red-600 dark:text-red-400 font-bold text-sm'>{L("❌ Incorrect")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-red-200 dark:border-red-800'>
                                <div className='flex items-center gap-2 mb-2'>
                                    <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded font-bold'>JSX</span>
                                </div>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`import { Button } as CustomButton from './Button'`}</code>
                                </pre>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Rule 10: File Naming Convention */}
                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("10. Component Files Use PascalCase")}</h3>
                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                            "Component files should be named using <0>PascalCase</0> (same as the component name) for consistency.",
                            [
                                __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                            ]
                        )}</p>

                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-green-600 dark:text-green-400 font-bold text-sm'>{L("✅ Correct")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-green-200 dark:border-green-800'>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`components/
  ├── Card.jsx
  ├── UserProfile.jsx
  ├── Button.jsx
  └── Header.jsx`}</code>
                                </pre>
                            </div>
                        </div>

                        <div>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-red-600 dark:text-red-400 font-bold text-sm'>{L("❌ Incorrect")}</span>
                            </div>
                            <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-red-200 dark:border-red-800'>
                                <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                    <code>{`components/
  ├── card.jsx
  ├── userProfile.jsx
  ├── button.jsx
  └── header.jsx`}</code>
                                </pre>
                            </div>
                        </div>
                    </div>

                    <div className='bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-4 border border-yellow-200 dark:border-yellow-700'>
                        <p className='text-sm text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                                "<0>Note:</0> While React doesn't enforce file naming, PascalCase is the widely adopted best practice.",
                                [
                                    __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                                ]
                            )}</p>
                    </div>
                </div>

            </section>

        </div>
    );
}

export default Jsx
