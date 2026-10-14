
import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/reactjs.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);
const Components = () => {
    return (
        <div id='components' className='max-w-5xl mx-auto p-6 space-y-6 dark:text-gray-200'>
            {/* Page Title */}
            <h1 className='font-bold text-3xl md:text-4xl text-black dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("Components")}</h1>

            {/* House Analogy */}
            <div className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700'>
                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                        "Think of a website like a house. A house isn't just one big thing; it's made up of smaller parts: walls, doors, windows, a roof, etc. Each of these parts has a specific purpose and contributes to the overall structure. Similarly, a React application is built from smaller, reusable parts called <0>components</0>.",
                        [
                            __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                        ]
                    )}</p>
            </div>

            {/* E-Learning Example */}
            <div className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700'>
                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                        "Imagine you have an E-Learning website which has a course catalog. Each course is displayed with a title, course-thumbnail, a short description, an instructor's name, course price and an enrollment button. In React, we'd create a <0>CourseCard</0> component to represent each course in the catalog.",
                        [
                            __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                        ]
                    )}</p>
                <p className='text-gray-700 dark:text-gray-300 leading-relaxed mt-4'>{L(
                    "This CourseCard component would encapsulate all the logic and JSX (JavaScript XML – HTML-like code inside your JavaScript) needed to render a single course card. We can then reuse this CourseCard component multiple times to display different courses, each with its own data."
                )}</p>
            </div>

            {/* example */}
            <div className="flex items-center justify-between bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 space-y-4">
                <div>
                    <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">{L("Visualizing Component Architecture")}</h2>
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{L(
                            "Here is how a real webpage is broken down into modular React components.<0/>Instead of writing one massive HTML file, each colored section below represents a standalone component (<1><Header /></1>,<2><Sidebar /></2>,<3><Card /></3>) assembled together to build the full layout:",
                            [
                                <br />,
                                <span className="font-mono text-xs bg-gray-100 dark:bg-gray-700 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-600">
                                    &lt;Header /&gt;
                                </span>,
                                <span className="font-mono text-xs bg-gray-100 dark:bg-gray-700 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-600">
                                    &lt;Sidebar /&gt;
                                </span>,
                                <span className="font-mono text-xs bg-gray-100 dark:bg-gray-700 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-600">
                                    &lt;Card /&gt;
                                </span>
                            ]
                        )}</p>
                </div>
                <div className="w-full max-w-[420px] mx-auto p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm">

                    <div className="flex justify-center mb-3">
                        <div className="w-[180px] h-6 border border-[#8da6ce] dark:border-[#5a7eb0] rounded flex items-center justify-between px-2 bg-indigo-50/30 dark:bg-indigo-900/30">
                            <span className="text-[#5a7eb0] dark:text-[#8da6ce] text-xs">{L("🔍 Search")}</span>
                            <span className="text-[9px] text-[#8da6ce] dark:text-[#5a7eb0] font-mono">Header</span>
                        </div>
                    </div>

                    <div className="w-full h-8 bg-[#ecd5ec] dark:bg-[#7a5a7a] border border-[#bda0bd] dark:border-[#8b6b8b] mb-3 rounded-sm flex items-center justify-between px-2">
                        <span className="text-xs font-semibold text-[#8b6b8b] dark:text-[#ecd5ec]">{L("Hero / Banner")}</span>
                        <span className="text-[9px] text-[#bda0bd] dark:text-[#8b6b8b] font-mono">&lt;Banner /&gt;</span>
                    </div>

                    <div className="grid grid-cols-[28%_1fr] gap-2.5">

                        <div className="w-full h-full min-h-[140px] bg-[#c3d9ed] dark:bg-[#4a6a8a] border border-[#90aeca] dark:border-[#6a8aaa] rounded-sm p-1.5 flex flex-col justify-between">
                            <span className="text-[10px] font-semibold text-[#5a7eb0] dark:text-[#c3d9ed]">{L("Sidebar")}</span>
                            <span className="text-[8px] text-[#90aeca] dark:text-[#6a8aaa] font-mono">&lt;Sidebar /&gt;</span>
                        </div>

                        <div className="flex flex-col gap-2.5">

                            <div className="w-full h-6 bg-[#dcefe4] dark:bg-[#4a7a6a] border border-[#aac8b6] dark:border-[#6a9a8a] rounded-sm flex items-center justify-between px-2">
                                <span className="text-[10px] font-semibold text-[#4e7d63] dark:text-[#dcefe4]">{L("Filter Bar")}</span>
                                <span className="text-[8px] text-[#aac8b6] dark:text-[#6a9a8a] font-mono">&lt;Filters /&gt;</span>
                            </div>

                            <div className="grid grid-cols-3 gap-1.5">
                                {/* Array(9) creates 9 empty items to map over */}
                                {Array.from({ length: 9 }).map((_, index) => (
                                    <div key={index} className="w-full aspect-square border border-[#8da6ce] dark:border-[#5a7eb0] bg-indigo-50/20 dark:bg-indigo-900/20 rounded-sm flex flex-col items-center justify-center p-0.5">
                                        <span className="text-[8px] font-bold text-[#8da6ce] dark:text-[#8da6ce]">{L("Card")}</span>
                                        <span className="text-[7px] text-[#8da6ce]/80 dark:text-[#8da6ce]/60 font-mono">Component</span>
                                    </div>
                                ))}
                            </div>

                        </div>
                    </div>

                </div>
            </div>

            {/* Why Use Components */}
            <div className='bg-indigo-50 dark:bg-indigo-950/50 rounded-xl p-6 border border-indigo-200 dark:border-indigo-800'>
                <h2 className='text-2xl font-bold text-indigo-800 dark:text-indigo-400 border-b-2 border-indigo-200 dark:border-indigo-800 pb-3 mb-4'>{L("Why Use Components?")}</h2>
                <ul className='space-y-3 text-gray-700 dark:text-gray-300'>
                    <li className='flex items-start gap-3'>
                        <span className='text-indigo-600 dark:text-indigo-400 font-bold text-lg ml-5'>•</span>
                        <div>{L(
                                "<0>Reusability:</0> Write a component once, use it many times. This saves you a lot of code and makes your application more maintainable.",
                                [__c => <span className='font-semibold'>{__c}</span>]
                            )}</div>
                    </li>
                    <li className='flex items-start gap-3'>
                        <span className='text-indigo-600 dark:text-indigo-400 font-bold text-lg ml-5'>•</span>
                        <div>{L(
                                "<0>Organization:</0> Components break down your UI into manageable chunks, making your code easier to understand and debug.",
                                [__c => <span className='font-semibold'>{__c}</span>]
                            )}</div>
                    </li>
                    <li className='flex items-start gap-3'>
                        <span className='text-indigo-600 dark:text-indigo-400 font-bold text-lg ml-5'>•</span>
                        <div>{L(
                                "<0>Maintainability:</0> If you need to change something in a course card, you only need to update the CourseCard component, and the change will be reflected everywhere it's used.",
                                [__c => <span className='font-semibold'>{__c}</span>]
                            )}</div>
                    </li>
                    <li className='flex items-start gap-3'>
                        <span className='text-indigo-600 dark:text-indigo-400 font-bold text-lg ml-5'>•</span>
                        <div>{L(
                                "<0>Testability:</0> Components can be tested individually, making it easier to ensure your application works correctly.",
                                [__c => <span className='font-semibold'>{__c}</span>]
                            )}</div>
                    </li>
                </ul>
            </div>

            {/* Two Ways to Define Components */}
            <div className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 space-y-4'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("Two Ways to Define Components")}</h2>
                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L("There are two main ways to define components in React:")}</p>
                <ul className='list-disc list-inside text-gray-700 dark:text-gray-300 space-y-1 ml-4'>
                    <li>{L("<0>Functional Components</0> (preferred in modern React)", [
                            __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                        ])}</li>
                    <li>{L("<0>Class Components</0> (old way & not recommended)", [
                            __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                        ])}</li>
                </ul>
                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                        "In the following example, we have created a <0>React functional component</0>, which is essentially a <1>JavaScript function</1>. It can be defined using either an <2>arrow function</2> or a <3>regular function</3>.",
                        [
                            __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>,
                            __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>,
                            __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>,
                            __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                        ]
                    )}</p>

                {/* Regular Function Example */}
                <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                    <div className='flex items-center gap-2 mb-2'>
                        <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                    </div>
                    <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto'>
                        <code>{`function courseCard() {
  return <h1>HTML and CSS </h1>
}`}</code>
                    </pre>
                </div>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                        "In the example above, we used a <0>regular function</0> approach, however, the same result can be achieved using an <1>arrow function</1>, as shown below.",
                        [
                            __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>,
                            __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                        ]
                    )}</p>

                {/* Arrow Function Example */}
                <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                    <div className='flex items-center gap-2 mb-2'>
                        <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                    </div>
                    <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto'>
                        <code>{`const courseCard = () => {
  return <h1>HTML and CSS </h1>
}`}</code>
                    </pre>
                </div>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L("To use a component in React Application, follow these steps:")}</p>

                {/* Step 1: Create and Export */}
                <div className='space-y-2'>
                    <h3 className='font-semibold text-indigo-700 dark:text-indigo-400'>{L("Create and Export the Component.")}</h3>
                    <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                        <div className='flex items-center gap-2 mb-2'>
                            <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                        </div>
                        <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto'>
                            <code>{`const courseCard = () => {
  return <h1>HTML and CSS </h1>
}
export default CourseCard;`}</code>
                        </pre>
                    </div>
                </div>

                {/* Step 2: Import and Render */}
                <div className='space-y-2'>
                    <h3 className='font-semibold text-indigo-700 dark:text-indigo-400'>{L(
                        "Navigate to App.jsx, import the Component, and render it like an HTML element, as you see the diagram below:"
                    )}</h3>
                    <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                        <div className='flex items-center gap-2 mb-2'>
                            <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                        </div>
                        <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto'>
                            <code>{`import CourseCard from "./components/CourseCard";
const App = () => {
  return (
    <div>
      <CourseCard />
    </div>
  )
}
export default App;`}</code>
                        </pre>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Components