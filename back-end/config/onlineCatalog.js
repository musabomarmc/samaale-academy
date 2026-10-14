// The Online courses Samaale Academy offers. A teacher who wants to run one picks it here, adds the schedule
// (start date, class days, time, places, monthly fee) and sends it for admin approval; once approved it is published.
// The content (title, description, requirements, roadmap) comes from here, so every run of a course is the same course.
// Prices are per month: enrolled students pay the fee every month of the course.
// Pictures (cover and hero) are the teacher's: they upload them with the course.
export const ONLINE_CATALOG = [
    {
        id: "full-stack",
        title: "Full Stack Developer",
        category: "Programming",
        level: "Beginner",
        durationWeeks: 32,
        suggestedPrice: 30,
        summary: "From your first web page to complete web applications: frontend, backend and database.",
        description: "This is our complete path to becoming a web developer. You start with HTML and CSS, make pages interactive with JavaScript, build modern interfaces with React, write backend services with Node.js, store data in MongoDB and work like a professional team with Git and GitHub.\n\nEvery stage ends with a project, so you finish with a portfolio of real applications and the skills employers look for.",
        requirements: "A laptop or desktop computer (Windows, macOS or Linux) and an internet connection.\nNo programming experience needed: we start from the beginning.",
        roadmap: [
            { title: "HTML & CSS", description: "Build the structure and style of the web." },
            { title: "JavaScript", description: "Make your web pages interactive." },
            { title: "React", description: "Build modern and responsive UIs." },
            { title: "Node.js", description: "Build powerful backend services." },
            { title: "MongoDB", description: "Store and manage your data." },
            { title: "GitHub", description: "Version control and collaborate." },
            { title: "Full Stack Developer", description: "Frontend + Backend + Database = a complete web developer." }
        ]
    },
    {
        id: "html-css",
        title: "HTML & CSS",
        category: "Programming",
        level: "Beginner",
        durationWeeks: 6,
        suggestedPrice: 15,
        summary: "Build the structure and style of the web, and publish your first responsive website.",
        description: "Learn how web pages are built. You write clean HTML for the structure, style it with CSS, lay out pages with Flexbox and Grid, and make them look good on phones, tablets and computers.\n\nYou finish the course by building and publishing your own responsive website.",
        requirements: "A computer and an internet connection. No experience needed.",
        roadmap: [
            { title: "HTML basics", description: "Headings, text, links, images and lists." },
            { title: "Forms and semantic HTML", description: "Accessible pages that search engines understand." },
            { title: "CSS styling", description: "Colours, fonts, spacing and the box model." },
            { title: "Flexbox and Grid", description: "Modern page layouts." },
            { title: "Responsive design", description: "Pages that work on every screen." },
            { title: "Final project", description: "Build and publish your own website." }
        ]
    },
    {
        id: "javascript",
        title: "JavaScript",
        category: "Programming",
        level: "Beginner",
        durationWeeks: 8,
        suggestedPrice: 20,
        summary: "Make your web pages interactive with the language of the web.",
        description: "JavaScript brings web pages to life. You learn variables, conditions, loops and functions, work with arrays and objects, change pages with the DOM, react to clicks and forms, and load data from APIs with fetch and async/await.\n\nYou build a calculator, a to-do list and a weather app along the way.",
        requirements: "Basic HTML and CSS (or our HTML & CSS course).",
        roadmap: [
            { title: "JavaScript basics", description: "Variables, data types and operators." },
            { title: "Logic and loops", description: "Conditions, loops and functions." },
            { title: "Arrays and objects", description: "Organise and work with data." },
            { title: "DOM and events", description: "Change pages and react to the user." },
            { title: "Modern JavaScript", description: "Destructuring, modules and template literals." },
            { title: "Async and APIs", description: "Promises, async/await and fetch." }
        ]
    },
    {
        id: "react",
        title: "React",
        category: "Programming",
        level: "Intermediate",
        durationWeeks: 8,
        suggestedPrice: 25,
        summary: "Build modern and responsive user interfaces with React.",
        description: "React is the most popular library for building user interfaces. You learn components, JSX, props and state, hooks, routing between pages and working with APIs, and style your apps with Tailwind CSS.\n\nYou build a complete multi-page application that you can show to employers.",
        requirements: "JavaScript basics (or our JavaScript course).",
        roadmap: [
            { title: "Components and JSX", description: "Think in reusable pieces." },
            { title: "Props and state", description: "Pass data and react to changes." },
            { title: "Hooks", description: "useState, useEffect and more." },
            { title: "Routing", description: "Multi-page apps with React Router." },
            { title: "APIs and forms", description: "Load and send data." },
            { title: "Final project", description: "A complete React application." }
        ]
    },
    {
        id: "nodejs",
        title: "Node.js",
        category: "Programming",
        level: "Intermediate",
        durationWeeks: 8,
        suggestedPrice: 25,
        summary: "Build powerful backend services and REST APIs with Node.js and Express.",
        description: "Node.js runs JavaScript on the server. You learn modules and npm, the file system, asynchronous code, HTTP and REST APIs, Express.js and middleware, authentication with JWT, and how to keep an API secure.\n\nYou finish with a working API ready to connect to a frontend.",
        requirements: "JavaScript basics (or our JavaScript course).",
        roadmap: [
            { title: "Node.js fundamentals", description: "Runtime, modules and npm." },
            { title: "Core modules", description: "Files, paths, events and streams." },
            { title: "Asynchronous Node.js", description: "The event loop, Promises and async/await." },
            { title: "HTTP and Express", description: "Routes, middleware and REST APIs." },
            { title: "Authentication", description: "Passwords, JWT and protected routes." },
            { title: "Final project", description: "A complete REST API." }
        ]
    },
    {
        id: "mongodb",
        title: "MongoDB",
        category: "Programming",
        level: "Intermediate",
        durationWeeks: 4,
        suggestedPrice: 20,
        summary: "Store and manage your application's data with MongoDB and Mongoose.",
        description: "Learn how applications store their data. You work with documents and collections, write create, read, update and delete queries, filter, sort and paginate results, design good schemas and connect MongoDB to Node.js with Mongoose.",
        requirements: "JavaScript basics. Node.js basics are helpful.",
        roadmap: [
            { title: "Documents and collections", description: "How MongoDB stores data." },
            { title: "CRUD", description: "Create, read, update and delete." },
            { title: "Queries", description: "Filter, sort and paginate." },
            { title: "Mongoose", description: "Schemas and models in Node.js." }
        ]
    },
    {
        id: "github",
        title: "Git & GitHub",
        category: "Programming",
        level: "Beginner",
        durationWeeks: 3,
        suggestedPrice: 10,
        summary: "Version control your code and collaborate like a professional team.",
        description: "Every software team uses Git. You learn to save your work with commits, use branches, merge changes, work with GitHub repositories, open pull requests and collaborate on projects with others.\n\nYou also publish your portfolio projects on GitHub.",
        requirements: "Basic computer skills. Some coding experience is helpful.",
        roadmap: [
            { title: "Git basics", description: "Repositories, commits and history." },
            { title: "Branches", description: "Work on features safely." },
            { title: "GitHub", description: "Remote repositories and publishing." },
            { title: "Collaboration", description: "Pull requests and code review." }
        ]
    },
    {
        id: "react-native",
        title: "React Native",
        category: "Programming",
        level: "Intermediate",
        durationWeeks: 8,
        suggestedPrice: 25,
        summary: "Build mobile apps for Android and iOS with React Native and Expo.",
        description: "Use your React skills to build real mobile apps. You learn React Native components, styling and Flexbox, user input, navigation between screens and working with APIs, then run your app on your own phone with Expo.",
        requirements: "React basics (or our React course).",
        roadmap: [
            { title: "Getting started", description: "React Native and Expo." },
            { title: "Core components", description: "View, Text, Image and lists." },
            { title: "Styling and layout", description: "StyleSheet and Flexbox." },
            { title: "User input", description: "Forms, buttons and switches." },
            { title: "Navigation", description: "Screens and tabs." },
            { title: "Final project", description: "A complete mobile app." }
        ]
    }
];

export const catalogById = (id) => ONLINE_CATALOG.find((c) => c.id === id) || null;
