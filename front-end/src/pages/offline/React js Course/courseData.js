import { Atom } from "lucide-react";
import { courseThemes } from "../shared/themes.js";
import ReactIntroduction from "./Lessons/1-Introduction.jsx";
import ReactPrerequisites from "./Lessons/2-ReactPrerequisites.jsx";
import CreatingReactApp from "./Lessons/3-CreatingReactApp.jsx";
import ReactComponents from "./Lessons/4-Components.jsx";
import ReactJsx from "./Lessons/5-Jsx.jsx";
import ReactProps from "./Lessons/6-Props.jsx";
import ReactStyling from "./Lessons/7-StylingReact.jsx";
import ReactRendering from "./Lessons/8-Rendering.jsx";
import ReactHooks from "./Lessons/9-Hooks.jsx";
import MongodbSetup from "./Lessons/10-MongoDB.jsx";
import { tr } from "../../../i18n/online.js";

export const ReactjsCourse = {
    name: "React.js",
    icon: Atom,
    spinIcon: true,
    theme: courseThemes.react,
    basePath: "/reactjs-course",
    instructor: { name: "Musab Omar Abdulle", image: "/images/musabOmar.png" },
    get title() { return tr("React, in practice"); },
    get eyebrow() { return tr("Samaale Academy / Learning path"); },
    get description() { return tr("Master React fundamentals, then build modern component-driven applications from scratch."); },
    get level() { return tr("Beginner to advanced"); },
    sections: [
        {
            id: "fundamentals",
            get label() { return tr("Foundations"); },
            get title() { return tr("Getting started with React"); },
            lessons: [
                {
                    id: "introduction",
                    slug: "introduction",
                    get title() { return tr("Introduction to React"); },
                    duration: "15 min",
                    video: "/reactjs/1 Introduction to React.js.mp4",
                    component: ReactIntroduction
                },
                {
                    id: "prerequisites",
                    slug: "prerequisites",
                    get title() { return tr("React prerequisites"); },
                    duration: "20 min",
                    component: ReactPrerequisites
                },
                {
                    id: "creating-react-app",
                    slug: "creating-react-app",
                    get title() { return tr("Creating a React app"); },
                    duration: "18 min",
                    video: "/reactjs/2 Creating React App.mp4",
                    component: CreatingReactApp
                },
            ]
        },
        {
            id: "core-concepts",
            get label() { return tr("Core concepts"); },
            get title() { return tr("Components, JSX, and props"); },
            lessons: [
                {
                    id: "components",
                    slug: "components",
                    get title() { return tr("Components"); },
                    duration: "24 min",
                    component: ReactComponents
                },
                {
                    id: "jsx",
                    slug: "jsx",
                    get title() { return tr("JSX"); },
                    duration: "26 min",
                    component: ReactJsx
                },
                {
                    id: "props",
                    slug: "props",
                    get title() { return tr("Props"); },
                    duration: "22 min",
                    component: ReactProps
                },
            ]
        },
        {
            id: "ui-behavior",
            get label() { return tr("UI & behavior"); },
            get title() { return tr("Styling, rendering, and state"); },
            lessons: [
                {
                    id: "styling-react",
                    slug: "styling",
                    get title() { return tr("Styling React"); },
                    duration: "30 min",
                    component: ReactStyling
                },
                {
                    id: "rendering",
                    slug: "rendering",
                    get title() { return tr("Rendering"); },
                    duration: "28 min",
                    component: ReactRendering
                },
                {
                    id: "hooks",
                    slug: "hooks",
                    get title() { return tr("Hooks"); },
                    duration: "32 min",
                    component: ReactHooks
                },
            ]
        },
        {
            id: "ship",
            get label() { return tr("Ship it"); },
            get title() { return tr("MongoDB"); },
            lessons: [
                {
                    id: "mongodb-setup",
                    slug: "mongodb",
                    get title() { return tr("MongoDB setup"); },
                    duration: "45 min",
                    component: MongodbSetup
                },
            ]
        },
        {
            id: "todo-app",
            get label() { return tr("Project"); },
            get title() { return tr("Todo app project"); },
            lessons: [
                {
                    id: "todo-app-2-start-server",
                    get title() { return tr("2. Start the server"); },
                    duration: "12 min",
                    video: "/reactjs/Todo_App/2 start the server.mp4"
                },
                {
                    id: "todo-app-3-connect-mongodb",
                    get title() { return tr("3. Connect to MongoDB"); },
                    duration: "14 min",
                    video: "/reactjs/Todo_App/3 connect to mongoDB.mp4"
                },
                {
                    id: "todo-app-4-user-model",
                    get title() { return tr("4. Set up the user model"); },
                    duration: "16 min",
                    video: "/reactjs/Todo_App/4 Set Up the User Model.mp4"
                },
                {
                    id: "todo-app-5-auth-routes",
                    get title() { return tr("5. Set up the auth routes"); },
                    duration: "18 min",
                    video: "/reactjs/Todo_App/5 Set Up the Auth Routes.mp4"
                },
                {
                    id: "todo-app-6-signup-controller",
                    get title() { return tr("6. Set up the sign up controller"); },
                    duration: "20 min",
                    video: "/reactjs/Todo_App/6 Set Up the Sign Up Controller.mp4"
                },
                {
                    id: "todo-app-7-signin-controller",
                    get title() { return tr("7. Set up the sign in controller"); },
                    duration: "20 min",
                    video: "/reactjs/Todo_App/7 Set Up the Sign In Controller.mp4"
                },
                // Video not uploaded yet: add "public/reactjs/Todo_App/8 React Auth UI.mp4" and set `video` here.
                {
                    id: "todo-app-8-vite-tailwind-router",
                    get title() { return tr("8. React auth UI — Vite + Tailwind + Router"); },
                    duration: "20 min"
                },
            ]
        },
    ]
};
