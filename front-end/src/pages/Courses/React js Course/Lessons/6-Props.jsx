
import { lessonText } from "../../../../i18n/lessons.js";
import SO from "../../../../i18n/locales/so/lessons/reactjs.json";

// Somali / English for this lesson (see i18n/lessons.js)
const L = lessonText(SO);
const Props = () => {
    return (
        <div id='props' className='max-w-5xl mx-auto p-6 space-y-6 dark:text-gray-200'>
            {/* Props Section */}
            <section className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 space-y-6'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("Props")}</h2>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                        "<0>Props</0> (short for <1>properties</1>) are a fundamental concept in React.js. They allow you to pass data from a parent component to a child component, making your components more dynamic and reusable.",
                        [
                            __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>,
                            __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                        ]
                    )}</p>

                <div className='space-y-3'>
                    <h3 className='text-lg font-semibold text-gray-800 dark:text-white'>{L("Basic Props")}</h3>
                    <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                            "Let's start with a simple example using a <0>CourseCard</0> component:",
                            [
                                <span className='font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>CourseCard</span>
                            ]
                        )}</p>

                    <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                        <div className='flex items-center gap-2 mb-2'>
                            <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                        </div>
                        <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                            <code>{`const CourseCard = (props) => {
  return (
    <div>
      <h2>{props.courseTitle}</h2>
    </div>
  );
};

// Usage
<CourseCard courseTitle="React Fundamentals" />`}</code>
                        </pre>
                    </div>

                    <div className='bg-indigo-50 dark:bg-indigo-950/50 border-l-4 border-indigo-500 p-4 rounded'>
                        <p className='text-gray-700 dark:text-gray-300 text-sm'>{L(
                                "<0>💡 Note:</0> The <1>props</1> parameter is an object that contains all the data passed from the parent component.",
                                [
                                    __c => <span className='font-semibold'>{__c}</span>,
                                    <span className='font-mono bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>props</span>
                                ]
                            )}</p>
                    </div>
                </div>
            </section>

            {/* Destructuring Props Section */}
            <section className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 space-y-6'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("Destructuring Props")}</h2>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L("To make our code cleaner, we can use <0>destructuring</0>:", [
                        __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                    ])}</p>

                <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                    <div className='flex items-center gap-2 mb-2'>
                        <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                    </div>
                    <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                        <code>{`const CourseCard = ({ courseTitle }) => {
  return (
    <div>
      <h2>{courseTitle}</h2>
    </div>
  );
}`}</code>
                    </pre>
                </div>

                <div className='bg-indigo-50 dark:bg-indigo-950/50 border-l-4 border-indigo-500 p-4 rounded'>
                    <p className='text-gray-700 dark:text-gray-300 text-sm'>{L(
                            "<0>💡 Note:</0> Destructuring allows you to extract specific props directly in the parameter, making your code more readable and eliminating the need for <1>props.</1> prefix.",
                            [
                                __c => <span className='font-semibold'>{__c}</span>,
                                <span className='font-mono bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>props.</span>
                            ]
                        )}</p>
                </div>
            </section>

            {/* Passing an Object as Props Section */}
            <section className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 space-y-6'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("Passing an Object as Props")}</h2>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                    "Sometimes, you might want to pass multiple related properties. You can group them into an object:"
                )}</p>

                <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                    <div className='flex items-center gap-2 mb-2'>
                        <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                    </div>
                    <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                        <code>{`const CourseCard = ({ course }) => {
  return (
    <div>
      <h2>{course.title}</h2>
      <p>Instructor: {course.instructor}</p>
      <p>Duration: {course.duration}</p>
    </div>
  );
}

// Usage

const courseInfo = {
  title: "React Fundamentals",
  instructor: "Abdillahi Haji",
  duration: 10
}

<CourseCard course={courseInfo} />;`}</code>
                    </pre>
                </div>

                <div className='bg-indigo-50 dark:bg-indigo-950/50 border-l-4 border-indigo-500 p-4 rounded'>
                    <p className='text-gray-700 dark:text-gray-300 text-sm'>{L(
                            "<0>💡 Note:</0> Passing an object as props helps keep your code organized, especially when you have many related properties to pass to a component. The component receives the object and can access all its properties using dot notation.",
                            [__c => <span className='font-semibold'>{__c}</span>]
                        )}</p>
                </div>
            </section>

            {/* Passing Functions as Props Section */}
            <section className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 space-y-6'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("Passing Functions as Props")}</h2>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L("Props aren't limited to data; you can also pass <0>functions</0>:", [
                        __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                    ])}</p>

                <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                    <div className='flex items-center gap-2 mb-2'>
                        <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                    </div>
                    <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                        <code>{`const CourseCard = ({ onEnroll }) => {
  return (
    <div>
      <h2>Course Title</h2>
      <p>Instructor: John Doe</p>
      <p>Duration: 10 hours</p>
      <button onClick={onEnroll}>Enroll Now</button>
    </div>
  );
}

// Usage
function handleEnroll() {
  console.log("User enrolled in the course!");
}

<CourseCard onEnroll={handleEnroll} />`}</code>
                    </pre>
                </div>

                <div className='bg-indigo-50 dark:bg-indigo-950/50 border-l-4 border-indigo-500 p-4 rounded'>
                    <p className='text-gray-700 dark:text-gray-300 text-sm'>{L(
                            "<0>💡 Note:</0> Passing functions as props allows child components to communicate with parent components. This is commonly used for handling events like button clicks, form submissions, and more.",
                            [__c => <span className='font-semibold'>{__c}</span>]
                        )}</p>
                </div>
            </section>

            {/* Children Prop Section */}
            <section className='bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 space-y-6'>
                <h2 className='text-2xl font-bold text-gray-800 dark:text-white border-b-2 border-indigo-200 dark:border-indigo-700 pb-3'>{L("Children Prop")}</h2>

                <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>{L(
                        "React has a special prop called <0>children</0> that allows you to pass components as data to other components:",
                        [
                            __c => <span className='font-semibold text-indigo-600 dark:text-indigo-400'>{__c}</span>
                        ]
                    )}</p>

                <div className='bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700'>
                    <div className='flex items-center gap-2 mb-2'>
                        <span className='text-xs font-mono bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded'>JSX</span>
                    </div>
                    <pre className='text-sm text-gray-800 dark:text-gray-200 overflow-x-auto font-mono'>
                        <code>{`const CourseCard = ({ courseTitle, children }) => {
  return (
    <div>
      <h2>{courseTitle}</h2>
      {children}
    </div>
  );
}

// Usage

<CourseCard courseTitle="React Fundamentals">
  <p>This course covers all the basics of React.</p>
  <ul>
    <li>JSX</li>
    <li>Components</li>
    <li>Props</li>
    <li>State</li>
  </ul>
</CourseCard>`}</code>
                    </pre>
                </div>

                <div className='bg-indigo-50 dark:bg-indigo-950/50 border-l-4 border-indigo-500 p-4 rounded'>
                    <p className='text-gray-700 dark:text-gray-300 text-sm'>{L(
                            "<0>💡 Note:</0> The <1>children</1> prop allows you to create <2>wrapper components</2> that can contain any content you pass between the opening and closing tags.",
                            [
                                __c => <span className='font-semibold'>{__c}</span>,
                                <span className='font-mono bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded text-sm text-indigo-600 dark:text-indigo-400'>children</span>,
                                __c => <span className='font-semibold'>{__c}</span>
                            ]
                        )}</p>
                </div>
            </section>
        </div>
    );
}

export default Props
