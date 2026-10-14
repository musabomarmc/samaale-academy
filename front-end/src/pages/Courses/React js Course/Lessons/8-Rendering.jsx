
import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/reactjs.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);
const Rendering = () => {
    return (
        <div id='rendering' className='max-w-5xl mx-auto p-6 space-y-6 dark:text-gray-200'>
            {/* Dynamic Rendering Lists/Arrays Section */}
            <section className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 space-y-6'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("1. Dynamic Rendering Lists/Arrays")}</h2>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                        "React makes it easy to render lists of items dynamically. We use the <0>map( )</0> method to transform each item in an array into a React element.",
                        [
                            <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>map( )</span>
                        ]
                    )}</p>

                <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                    <div className='flex items-center gap-2 mb-2'>
                        <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                    </div>
                    <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                        <code>{`const Courses = () => {
  const courses = [
    "HTML & CSS",
    "React",
    "JavaScript",
    "WordPress",
    "Full-Stack",
  ];
  return (
    <div>
      <ul>
        {courses.map((course, index) => (
          <li key={index}>{course}</li>
        ))}
      </ul>
    </div>
  );
};

export default Courses;`}</code>
                    </pre>
                </div>

                <div className='bg-yellow-50 dark:bg-yellow-950/50 border-l-4 border-yellow-500 p-4 rounded'>
                    <p className='text-gray-700 dark:text-gray-300 text-sm'>{L(
                            "<0>⚠️ Important:</0> The <1>key</1> prop is required when rendering lists. It helps React identify which items have changed, been added, or been removed. Using the index as a key is acceptable for static lists, but it's better to use a unique identifier when available.",
                            [
                                __c => <span className='font-semibold'>{__c}</span>,
                                <span className='font-mono bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>key</span>
                            ]
                        )}</p>
                </div>
            </section>

            {/* Conditional Rendering Section */}
            <section className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 space-y-6'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("Conditional Rendering")}</h2>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                    "Conditional rendering in React allows you to create dynamic UIs that display different components or elements based on certain conditions."
                )}</p>

                {/* Using Ternary Operator */}
                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("Using Ternary Operator")}</h3>
                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                        "The ternary operator is a concise way to write if-else statements in JSX."
                    )}</p>

                    <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                        <div className='flex items-center gap-2 mb-2'>
                            <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                        </div>
                        <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                            <code>{`const Greeting = () => {
  const isLoggedIn = false;
  return (
    <div>{isLoggedIn ? <h1>Welcome Back.</h1> : <h1>Please Signin</h1>}</div>
  );
};

export default Greeting;`}</code>
                        </pre>
                    </div>

                    <div className='bg-indigo-50 dark:bg-indigo-950/50 border-l-4 border-indigo-500 p-4 rounded'>
                        <p className='text-gray-700 dark:text-gray-300 text-sm'>{L(
                                "<0>💡 Note:</0> The ternary operator <1>condition ? true : false</1> is perfect for rendering one of two different elements based on a condition.",
                                [
                                    __c => <span className='font-semibold'>{__c}</span>,
                                    <span className='font-mono bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>condition ? true : false</span>
                                ]
                            )}</p>
                    </div>
                </div>

                {/* Using Logical AND Operator */}
                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("Using Logical AND Operator")}</h3>
                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                            "For simpler conditions where you want to render something or nothing, you can use the logical AND (<0>&&</0>) operator.",
                            [
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>&amp;&amp;</span>
                            ]
                        )}</p>

                    <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                        <div className='flex items-center gap-2 mb-2'>
                            <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                        </div>
                        <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                            <code>{`const Notifications = () => {
  const newMessages = true;
  return <div>{newMessages && <h1>You have unread messages.</h1>}</div>;
};

export default Notifications;`}</code>
                        </pre>
                    </div>

                    <div className='bg-indigo-50 dark:bg-indigo-950/50 border-l-4 border-indigo-500 p-4 rounded'>
                        <p className='text-gray-700 dark:text-gray-300 text-sm'>{L(
                                "<0>💡 Note:</0> The logical AND operator <1>condition && element</1> renders the element only when the condition is <2>true</2>. If the condition is <3>false</3>, nothing is rendered.",
                                [
                                    __c => <span className='font-semibold'>{__c}</span>,
                                    <span className='font-mono bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>condition &amp;&amp; element</span>,
                                    <span className='font-mono bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>true</span>,
                                    <span className='font-mono bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>false</span>
                                ]
                            )}</p>
                    </div>
                </div>
            </section>

            {/* React Events Section */}
            <section className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 space-y-6'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("React Events")}</h2>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                    "React events let you do things when users interact with your app (like clicking a button or typing text). They work like normal web events but with small differences:"
                )}</p>

                <ul className='list-disc pl-6 space-y-1 text-gray-700 dark:text-gray-300'>
                    <li>{L("<0>Names use camelCase:</0> Write <1>onClick</1> (not onclick).", [
                            __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>,
                            <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>onClick</span>
                        ])}</li>
                    <li>{L(
                            "<0>Use functions:</0> Pass a function (not a string) to handle the event.",
                            [
                                __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                            ]
                        )}</li>
                    <li>{L(
                            "<0>Works everywhere:</0> React makes events work the same in all browsers.",
                            [
                                __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                            ]
                        )}</li>
                </ul>

                {/* How To Use Events */}
                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("How To Use Events")}</h3>

                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed font-medium'>{L("Step 1: Create a function")}</p>

                    <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                        <div className='flex items-center gap-2 mb-2'>
                            <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                        </div>
                        <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                            <code>{`const handleClick = () => {
  alert("Button clicked!");
};`}</code>
                        </pre>
                    </div>

                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed font-medium'>{L("Step 2: Attach it to an element")}</p>

                    <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                        <div className='flex items-center gap-2 mb-2'>
                            <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                        </div>
                        <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                            <code>{`<button onClick={handleClick}>Click Me</button>;`}</code>
                        </pre>
                    </div>
                </div>

                {/* Common Events */}
                <div className='space-y-4'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("Common Events")}</h3>

                    {/* Click Event */}
                    <div className='space-y-3'>
                        <h4 className='text-md font-semibold text-gray-800 dark:text-white'>{L("👆 Click Event (onClick)")}</h4>
                        <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L("Example: Show a message when a button is clicked.")}</p>

                        <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                            </div>
                            <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                <code>{`function ShowAlert() {
  const handleClick = () => {
    alert("Hello! You clicked me!");
  };

  return <button onClick={handleClick}>Say Hello</button>;
}`}</code>
                            </pre>
                        </div>

                        <div className='bg-green-50 dark:bg-green-950/50 border-l-4 border-green-500 p-3 rounded'>
                            <p className='text-gray-700 dark:text-gray-300 text-sm'>{L("<0>What Happens:</0> Clicking the button shows a \"Hello!\" message.", [
                                    __c => <span className='font-semibold text-green-600 dark:text-green-400'>{__c}</span>
                                ])}</p>
                        </div>
                    </div>

                    {/* Typing In Input */}
                    <div className='space-y-3'>
                        <h4 className='text-md font-semibold text-gray-800 dark:text-white'>{L("⌨️ Typing In Input (onChange)")}</h4>
                        <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L("Example: Show what the user types in the console.")}</p>

                        <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                            </div>
                            <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                <code>{`function TrackInput() {
  const handleChange = (e) => {
    console.log("You typed:", e.target.value);
  };

  return <input type="text" onChange={handleChange} />;
}`}</code>
                            </pre>
                        </div>

                        <div className='bg-green-50 dark:bg-green-950/50 border-l-4 border-green-500 p-3 rounded'>
                            <p className='text-gray-700 dark:text-gray-300 text-sm'>{L(
                                    "<0>What Happens:</0> When you type, the text appears in the browser's console.",
                                    [
                                        __c => <span className='font-semibold text-green-600 dark:text-green-400'>{__c}</span>
                                    ]
                                )}</p>
                        </div>
                    </div>

                    {/* Form Submit */}
                    <div className='space-y-3'>
                        <h4 className='text-md font-semibold text-gray-800 dark:text-white'>{L("📤 Form Submit (onSubmit)")}</h4>

                        <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                            </div>
                            <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                <code>{`function NameForm() {
  const handleSubmit = (e) => {
    e.preventDefault(); // Stop page from reloading
    const name = new FormData(e.target).get("name");
    alert("Your name is: " + name);
  };

  return (
    <form onSubmit={handleSubmit}>
      <input type="text" name="name" placeholder="Enter name" />
      <button>Submit</button>
    </form>
  );
}`}</code>
                            </pre>
                        </div>

                        <div className='bg-green-50 dark:bg-green-950/50 border-l-4 border-green-500 p-3 rounded'>
                            <p className='text-gray-700 dark:text-gray-300 text-sm'>{L("<0>What Happens:</0> Submit the form → See your name in a popup!", [
                                    __c => <span className='font-semibold text-green-600 dark:text-green-400'>{__c}</span>
                                ])}</p>
                        </div>
                    </div>

                    {/* Hover Effects */}
                    <div className='space-y-3'>
                        <h4 className='text-md font-semibold text-gray-800 dark:text-white'>{L("🖱️ Hover Effects (onMouseOver, onMouseOut)")}</h4>
                        <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L("Example: Change color when hovering.")}</p>

                        <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                            </div>
                            <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                                <code>{`function HoverBox() {
  const handleHover = (e) => {
    e.target.style.backgroundColor = "yellow"; // Turn yellow on hover
  };

  const handleLeave = (e) => {
    e.target.style.backgroundColor = "white"; // Back to white
  };

  return (
    <div
      onMouseOver={handleHover}
      onMouseOut={handleLeave}
      style={{ padding: "20px", border: "1px solid black" }}
    >
      Hover over me!
    </div>
  );
}`}</code>
                            </pre>
                        </div>

                        <div className='bg-green-50 dark:bg-green-950/50 border-l-4 border-green-500 p-3 rounded'>
                            <p className='text-gray-700 dark:text-gray-300 text-sm'>{L(
                                    "<0>What Happens:</0> Hover → Box turns yellow. Move mouse away → Back to white.",
                                    [
                                        __c => <span className='font-semibold text-green-600 dark:text-green-400'>{__c}</span>
                                    ]
                                )}</p>
                        </div>
                    </div>
                </div>

                <div className='bg-indigo-50 dark:bg-indigo-950/50 border-l-4 border-indigo-500 p-4 rounded'>
                    <p className='text-gray-700 dark:text-gray-300 text-sm'>{L(
                            "<0>💡 Note:</0> The <1>e</1> parameter in event handlers is a <2>SyntheticEvent</2> – React's cross-browser wrapper around the native browser event. It works the same way across all browsers.",
                            [
                                __c => <span className='font-semibold'>{__c}</span>,
                                <span className='font-mono bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>e</span>,
                                __c => <span className='font-semibold'>{__c}</span>
                            ]
                        )}</p>
                </div>
            </section>

        </div>
    );
}

export default Rendering
