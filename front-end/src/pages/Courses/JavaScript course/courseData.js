import { Braces } from "lucide-react";
import { courseThemes } from "../shared/themes.js";
import JavaScriptBasics from "./Lessons/1-Basics.jsx";
import JavaScriptLogic from "./Lessons/2-Logics.jsx";
import JavaScriptLoops from "./Lessons/3-Loops.jsx";
import JavaScriptFunctions from "./Lessons/4-Functions.jsx";
import ArraysAndObjects from "./Lessons/5-Arrays & Objects.jsx";
import DomAndWebPages from "./Lessons/6-DOM & WebPages.jsx";
import ModernJavaScript from "./Lessons/7-Modern JavaScript.jsx";
import AsynchronousJavaScript from "./Lessons/8-Asynchronous JavaScript.jsx";
import JavaScriptProjects from "./Lessons/9-Projects.jsx";
import { tr } from "../../../i18n/online.js";

export const javascriptCourse = {
    name: "JavaScript",
    icon: Braces,
    theme: courseThemes.javascript,
    basePath: "/javascript-course",
    instructor: { name: "Musab Omar Abdulle", image: "/images/musabOmar.png" },
    get title() { return tr("JavaScript, in practice"); },
    get eyebrow() { return tr("Samaale Academy / Learning path"); },
    get description() { return tr("Build a durable JavaScript foundation, then turn it into browser experiences and real projects."); },
    get level() { return tr("Beginner to advanced"); },
    sections: [
        {
            id: "fundamentals",
            get label() { return tr("Foundations"); },
            get title() { return tr("JavaScript fundamentals"); },
            lessons: [
                {
                    id: "javascript-basics",
                    slug: "basics",
                    get title() { return tr("The JavaScript runtime"); },
                    duration: "15 min",
                    component: JavaScriptBasics
                },
                {
                    id: "javascript-logic",
                    slug: "logic",
                    get title() { return tr("Logic and decisions"); },
                    duration: "20 min",
                    component: JavaScriptLogic
                },
                {
                    id: "javascript-loops",
                    slug: "loops",
                    get title() { return tr("Loops and iteration"); },
                    duration: "18 min",
                    component: JavaScriptLoops
                },
            ]
        },
        {
            id: "core-language",
            get label() { return tr("Core language"); },
            get title() { return tr("Functions, data, and behavior"); },
            lessons: [
                {
                    id: "javascript-functions",
                    slug: "functions",
                    get title() { return tr("Functions and scope"); },
                    duration: "24 min",
                    component: JavaScriptFunctions
                },
                {
                    id: "javascript-arrays-objects",
                    slug: "arrays-objects",
                    get title() { return tr("Arrays and objects"); },
                    duration: "26 min",
                    component: ArraysAndObjects
                },
            ]
        },
        {
            id: "browser",
            get label() { return tr("The browser"); },
            get title() { return tr("From code to interface"); },
            lessons: [
                {
                    id: "dom-web-pages",
                    slug: "dom-web-pages",
                    get title() { return tr("DOM and web pages"); },
                    duration: "30 min",
                    component: DomAndWebPages
                },
                {
                    id: "modern-javascript",
                    slug: "modern-javascript",
                    get title() { return tr("Modern JavaScript"); },
                    duration: "28 min",
                    component: ModernJavaScript
                },
                {
                    id: "async-javascript",
                    slug: "async-javascript",
                    get title() { return tr("Asynchronous JavaScript"); },
                    duration: "32 min",
                    component: AsynchronousJavaScript
                },
            ]
        },
        {
            id: "ship",
            get label() { return tr("Ship it"); },
            get title() { return tr("Projects and problem solving"); },
            lessons: [
                {
                    id: "javascript-projects",
                    slug: "projects",
                    get title() { return tr("Projects"); },
                    duration: "45 min",
                    component: JavaScriptProjects
                },
            ]
        },
    ]
};
