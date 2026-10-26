
import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/reactjs.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);
const ReactPrerequisites = () => {
    return (
        <div id='prerequisites' className='max-w-5xl mx-auto p-6 space-y-6 dark:text-gray-200'>
            <h1 className='font-bold text-3xl md:text-4xl text-black dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("Prerequisites")}</h1>

            <p className='text-lg text-gray-700 dark:text-gray-300'>{L("Before diving into React, you should be familiar with:")}</p>

            <ol className='list-decimal list-inside space-y-2 text-gray-700 dark:text-gray-300 ml-4'>
                <li>{L("HTML and CSS")}</li>
                <li>{L("JavaScript (ES6+)")}</li>
                <li>{L("Node.js & NPM")}</li>
                <li>{L("Basic Understanding of DOM")}</li>
                <li>{L("Text Editor/IDE")}</li>
            </ol>

            <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3 mt-6'>{L("Tools")}</h2>

            <p className='text-lg text-gray-700 dark:text-gray-300'>{L("To build a React app, you need to have the following tools:")}</p>

            <ol className='list-decimal list-inside space-y-2 text-gray-700 dark:text-gray-300 ml-4'>
                <li>{L("Text Editor/IDE")}</li>
                <li>{L("Browsers")}</li>
                <li>{L("Command Line / Terminal")}</li>
                <li>{L("Node.js")}</li>
                <li>{L("Extensions for Text Editors: ES7 React/Redux Snippets and Prettier.")}</li>
            </ol>
        </div>
    );
}

export default ReactPrerequisites