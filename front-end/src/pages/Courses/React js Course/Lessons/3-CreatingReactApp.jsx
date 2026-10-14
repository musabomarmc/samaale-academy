import { FaRocket, FaTerminal, FaCog, FaPlay, FaStop, FaExclamationTriangle, FaLightbulb, FaWrench, FaHandPointRight, FaUndoAlt } from "react-icons/fa";

import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/reactjs.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);

const CreatingReactApp = () => {
    return (
        <div id='creating-react-app' className='max-w-5xl mx-auto p-6 space-y-6 dark:text-gray-200'>

            <h1 className='font-bold text-3xl md:text-4xl text-black dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("Creating React App")}</h1>

            <p className='text-lg text-gray-700 dark:text-gray-300'>{L(
                "There are several ways to create a React app, and the most common ones are using Create React App (CRA) and Vite."
            )}</p>

            <p className='text-gray-700 dark:text-gray-300'>{L(
                "These commands are executed in the command line or terminal, but Node.js must be installed on your system for them to work, as well as a package manager like npm or Yarn. When you install Node.js, npm is automatically installed along with it, as npm is considered the default package manager for Node.js. Yarn, however, must be installed separately."
            )}</p>

            <p className='text-gray-700 dark:text-gray-300'>{L("In this guide as well as our course we'll use npm.")}</p>

            {/* Method 1: CRA */}
            <div className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3 mb-4'>{L("Method 1: Create React App – CRA")}</h2>
                <p className='text-gray-700 dark:text-gray-300 mb-4'>{L("A tool for setting up a React application with minimal configuration.")}</p>
                <p className='font-semibold text-gray-800 dark:text-gray-200 mb-2'>{L("To create React App using CRA, follow the following steps:")}</p>
                
                <ol className='list-decimal list-inside space-y-2 text-gray-700 dark:text-gray-300 ml-4'>
                    <li>
                        <span className='font-semibold'>{L("Open Command Line/Terminal / PowerShell")}</span>
                        <br />
                        <span className='ml-6'>{L("– Windows: Press Win + R, type cmd, and hit Enter.")}</span>
                        <br />
                        <span className='ml-6'>{L("– Mac/Linux: Open the Terminal app.")}</span>
                    </li>
                    <li>
                        <span className='font-semibold'>{L("Navigate to your desired directory (folder)")}</span>
                        <br />
                        <span className='ml-6'>{L("– Use cd to move to the folder where you want your React App.")}</span>
                        <div className='ml-6 mt-1 bg-gray-100 dark:bg-gray-900 rounded-md p-3 font-mono text-sm text-gray-800 dark:text-gray-200'>
                            cd path/to/your/directory
                        </div>
                    </li>
                    <li>
                        <span className='font-semibold'>{L("Run the CRA command")}</span>
                        <br />
                        <span className='ml-6'>{L("– Type the following command")}</span>
                        <div className='ml-6 mt-1 bg-gray-100 dark:bg-gray-900 rounded-md p-3 font-mono text-sm text-gray-800 dark:text-gray-200'>
                            npx create-react-app my-app
                        </div>
                        <span className='ml-6 text-sm text-gray-500 dark:text-gray-400'>{L("Replace my-app with your project name.")}</span>
                    </li>
                    <li>
                        <span className='font-semibold'>{L("Navigate to your project folder")}</span>
                        <div className='ml-6 mt-1 bg-gray-100 dark:bg-gray-900 rounded-md p-3 font-mono text-sm text-gray-800 dark:text-gray-200'>
                            cd my-app
                        </div>
                    </li>
                    <li>
                        <span className='font-semibold'>{L("Start the development server")}</span>
                        <div className='ml-6 mt-1 bg-gray-100 dark:bg-gray-900 rounded-md p-3 font-mono text-sm text-gray-800 dark:text-gray-200'>
                            npm start
                        </div>
                    </li>
                </ol>
                <p className='text-gray-700 dark:text-gray-300 mt-4'>{L(
                        "After starting the server, your app is now running. To view it, open your browser and go to <0>http://localhost:3000</0>.",
                        [
                            <span className='font-mono text-indigo-600 dark:text-indigo-400'>http://localhost:3000</span>
                        ]
                    )}</p>
            </div>

            {/* Method 2: Vite */}
            <div className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3 mb-4'>{L("Method 2: Vite")}</h2>
                <p className='text-gray-700 dark:text-gray-300 mb-4'>{L(
                    "A modern build tool that provides a faster development experience with built-in React support."
                )}</p>
                <p className='font-semibold text-gray-800 dark:text-gray-200 mb-2'>{L("To create React App using Vite, follow the following steps:")}</p>
                
                <ol className='list-decimal list-inside space-y-2 text-gray-700 dark:text-gray-300 ml-4'>
                    <li>
                        <span className='font-semibold'>{L("Open Command Line/Terminal / PowerShell")}</span>
                        <br />
                        <span className='ml-6'>{L("– Windows: Press Win + R, type cmd, and hit Enter.")}</span>
                        <br />
                        <span className='ml-6'>{L("– Mac/Linux: Open the Terminal app.")}</span>
                    </li>
                    <li>
                        <span className='font-semibold'>{L("Navigate to your desired directory (folder)")}</span>
                        <br />
                        <span className='ml-6'>{L("– Use cd to move to the folder where you want your React App.")}</span>
                        <div className='ml-6 mt-1 bg-gray-100 dark:bg-gray-900 rounded-md p-3 font-mono text-sm text-gray-800 dark:text-gray-200'>
                            cd path/to/your/directory
                        </div>
                    </li>
                    <li>
                        <span className='font-semibold'>{L("Run the Vite command")}</span>
                        <br />
                        <span className='ml-6'>{L("– Type the following command")}</span>
                        <div className='ml-6 mt-1 bg-gray-100 dark:bg-gray-900 rounded-md p-3 font-mono text-sm text-gray-800 dark:text-gray-200'>
                            npm create vite@latest my-app --template react
                        </div>
                        <span className='ml-6 text-sm text-gray-500 dark:text-gray-400'>{L("Replace my-app with your project name.")}</span>
                    </li>
                    <li>
                        <span className='font-semibold'>{L("Navigate to your project folder")}</span>
                        <div className='ml-6 mt-1 bg-gray-100 dark:bg-gray-900 rounded-md p-3 font-mono text-sm text-gray-800 dark:text-gray-200'>
                            cd my-app
                        </div>
                    </li>
                    <li>
                        <span className='font-semibold'>{L("Install dependencies")}</span>
                        <div className='ml-6 mt-1 bg-gray-100 dark:bg-gray-900 rounded-md p-3 font-mono text-sm text-gray-800 dark:text-gray-200'>
                            npm install
                        </div>
                    </li>
                    <li>
                        <span className='font-semibold'>{L("Start the development server")}</span>
                        <div className='ml-6 mt-1 bg-gray-100 dark:bg-gray-900 rounded-md p-3 font-mono text-sm text-gray-800 dark:text-gray-200'>
                            npm run dev
                        </div>
                    </li>
                </ol>
                <p className='text-gray-700 dark:text-gray-300 mt-4'>{L(
                        "After starting the server, your app is now running. To view it, open your browser and go to <0>http://localhost:5173</0>.",
                        [
                            <span className='font-mono text-indigo-600 dark:text-indigo-400'>http://localhost:5173</span>
                        ]
                    )}</p>
                <div className='mt-4 bg-indigo-50 dark:bg-indigo-950/50 border-l-4 border-indigo-500 p-4 rounded'>
                    <p className='text-gray-700 dark:text-gray-300'>{L(
                        "In this guide, as well as in our course, we'll use Vite since it's faster, more performant, and more modern than CRA."
                    )}</p>
                </div>
            </div>

            {/* Styling Options */}
            <div className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3 mb-4'>{L("Styling Options")}</h2>
                <ul className='list-disc list-inside space-y-2 text-gray-700 dark:text-gray-300 ml-4'>
                    <li>{L("Remove the app.css optional.")}</li>
                    <li>{L("make the index.css empty don't remove it.")}</li>
                    <li>{L("You can use plain CSS or Tailwind CSS — it's your choice.")}</li>
                </ul>
            </div>

            {/* Running the Project */}
            <div className='bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 shadow-lg shadow-gray-200/50 dark:shadow-black/20'>
                <h2 className='text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent border-b-2 border-indigo-200 dark:border-indigo-700 pb-3 mb-5 flex items-center gap-2'>{L(
                        "<0/>Running the Project",
                        [<FaRocket className='text-indigo-600 dark:text-indigo-400' />]
                    )}</h2>

                <ul className='space-y-3 text-gray-700 dark:text-gray-300'>
                    {[
                        { label: 'Open terminal:', value: 'Ctrl + J or Ctrl + ` or use the regular terminal.', Icon: FaTerminal },
                        { label: 'Choose your terminal:', value: 'You can run the commands in either Command Prompt (cmd) or PowerShell.', Icon: FaCog },
                        { label: 'Run the code:', value: 'npm start (for CRA) or npm run dev (for Vite).', Icon: FaPlay },
                        { label: 'Stop the server:', value: 'Ctrl + C', Icon: FaStop },
                    ].map((item, idx) => (
                        <li
                            key={idx}
                            className='flex items-start gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-700/50 hover:border-indigo-300 dark:hover:border-indigo-600 transition-colors duration-200'
                        >
                            <item.Icon className='text-indigo-500 dark:text-indigo-400 text-base mt-0.5 shrink-0' />
                            <span className='text-sm leading-relaxed'>
                                <span className='font-semibold text-gray-900 dark:text-white'>{L.v(item.label)}</span>{' '}
                                {L.v(item.value)}
                            </span>
                        </li>
                    ))}
                </ul>

                {/* PowerShell Warning Card */}
                <div className='mt-6 rounded-2xl overflow-hidden border border-amber-200 dark:border-amber-700/50 shadow-md shadow-amber-100/50 dark:shadow-black/20'>
                    {/* Header */}
                    <div className='bg-gradient-to-r from-amber-400 to-orange-400 dark:from-amber-600 dark:to-orange-600 px-4 py-3 flex items-center gap-2'>
                        <FaExclamationTriangle className='text-white text-lg' />
                        <h3 className='text-base font-bold text-white tracking-wide'>{L("If you are using PowerShell")}</h3>
                    </div>

                    {/* Body */}
                    <div className='bg-amber-50/60 dark:bg-amber-900/10 p-5 space-y-4'>
                        {/* Error */}
                        <div>
                            <p className='text-sm text-gray-700 dark:text-gray-300 mb-2'>{L("PowerShell may block the <0>npm</0> command and show an error like:", [
                                    <code className='px-1.5 py-0.5 rounded-md bg-gray-200 dark:bg-gray-700 text-pink-600 dark:text-pink-400 font-mono text-xs'>
                                        npm
                                    </code>
                                ])}</p>
                            <pre className='bg-gray-900 dark:bg-black text-red-400 text-xs p-3.5 rounded-lg overflow-x-auto border-l-4 border-red-500 font-mono leading-relaxed'>
                                {`npm : File C:\\Program Files\\nodejs\\npm.ps1 cannot be loaded because running scripts is disabled on this system.`}
                            </pre>
                        </div>

                        {/* Why */}
                        <div className='flex items-start gap-2.5 text-sm text-gray-700 dark:text-gray-300'>
                            <FaLightbulb className='text-amber-500 dark:text-amber-400 text-base mt-0.5 shrink-0' />
                            <p>{L(
                                    "<0>Why this happens:</0> PowerShell's execution policy blocks scripts (including npm's <1>npm.ps1</1>) from running by default for security reasons.",
                                    [
                                        __c => <span className='font-semibold text-gray-900 dark:text-white'>{__c}</span>,
                                        <code className='px-1.5 py-0.5 rounded-md bg-gray-200 dark:bg-gray-700 font-mono text-xs'>
                                            npm.ps1
                                        </code>
                                    ]
                                )}</p>
                        </div>

                        {/* Fix */}
                        <div className='flex items-start gap-2.5 text-sm text-gray-700 dark:text-gray-300'>
                            <FaWrench className='text-emerald-500 dark:text-emerald-400 text-base mt-0.5 shrink-0' />
                            <p>{L(
                                    "<0>How to fix it:</0> Run the following command in PowerShell to allow locally created scripts for your user only:",
                                    [
                                        __c => <span className='font-semibold text-gray-900 dark:text-white'>{__c}</span>
                                    ]
                                )}</p>
                        </div>
                        <div className='relative group'>
                            <pre className='bg-gray-900 dark:bg-black text-emerald-400 text-xs p-3.5 rounded-lg overflow-x-auto border-l-4 border-emerald-500 font-mono'>
                                {`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`}
                            </pre>
                        </div>
                        <p className='text-xs text-gray-600 dark:text-gray-400 flex items-start gap-2'>
                            <FaHandPointRight className='text-indigo-500 dark:text-indigo-400 mt-0.5 shrink-0' />
                            <span>{L(
                                    "Type <0/> and press Enter when prompted. After that, run <1>npm start</1> / <2>npm run dev</2> again.",
                                    [
                                        <span className='font-semibold text-gray-900 dark:text-white'>Y</span>,
                                        <code className='px-1.5 py-0.5 rounded-md bg-gray-200 dark:bg-gray-700 font-mono'>
                                            npm start
                                        </code>,
                                        <code className='px-1.5 py-0.5 rounded-md bg-gray-200 dark:bg-gray-700 font-mono'>
                                            npm run dev
                                        </code>
                                    ]
                                )}</span>
                        </p>

                        {/* Undo */}
                        <div className='mt-2 pt-4 border-t border-dashed border-amber-300 dark:border-amber-700/50'>
                            <div className='flex items-start gap-2.5 text-sm text-gray-700 dark:text-gray-300 mb-3'>
                                <FaUndoAlt className='text-sky-500 dark:text-sky-400 text-base mt-0.5 shrink-0' />
                                <p>{L(
                                        "<0>How to undo it:</0> To revert the execution policy back to its default value, run:",
                                        [
                                            __c => <span className='font-semibold text-gray-900 dark:text-white'>{__c}</span>
                                        ]
                                    )}</p>
                            </div>
                            <pre className='bg-gray-900 dark:bg-black text-sky-400 text-xs p-3.5 rounded-lg overflow-x-auto border-l-4 border-sky-500 font-mono'>
                                {`Set-ExecutionPolicy -Scope CurrentUser Undefined`}
                            </pre>
                            <p className='text-xs text-gray-600 dark:text-gray-400 mt-3 flex items-start gap-2'>
                                <FaHandPointRight className='text-indigo-500 dark:text-indigo-400 mt-0.5 shrink-0' />
                                <span>{L(
                                        "Type <0/> and press Enter when prompted. This restores the policy for your user to the system default (usually <1>Restricted</1>), so scripts will be blocked again.",
                                        [
                                            <span className='font-semibold text-gray-900 dark:text-white'>Y</span>,
                                            __c => <span className='font-semibold text-gray-900 dark:text-white'>{__c}</span>
                                        ]
                                    )}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default CreatingReactApp