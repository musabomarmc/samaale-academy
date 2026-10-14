import { Hexagon } from "lucide-react";
import { courseThemes } from "../shared/themes.js";
import NodejsFundamentals from "./Lessons/1-Node js Fundamentals.jsx";
import CoreNodejs from "./Lessons/2-Core Node js.jsx";
import AsyncNodejs from "./Lessons/3-Asynchronous Node js.jsx";
import HttpApis from "./Lessons/4-HTTP & APIs.jsx";
import DatabasesMongoDB from "./Lessons/5-MongoDB.jsx";
import NodejsRoadmap from "./Lessons/6-Roadmap.jsx";
import { tr } from "../../../i18n/online.js";

export const nodejsCourse = {
    name: "Node.js",
    icon: Hexagon,
    theme: courseThemes.nodejs,
    basePath: "/nodejs-course",
    instructor: { name: "Musab Omar Abdulle", image: "/images/musabOmar.png" },
    get title() { return tr("Node.js, in practice"); },
    get eyebrow() { return tr("Samaale Academy / Learning path"); },
    get description() { return tr("Learn how JavaScript runs on the server, then build APIs backed by a real database."); },
    get level() { return tr("Beginner to advanced"); },
    sections: [
        {
            id: "fundamentals",
            get label() { return tr("Foundations"); },
            get title() { return tr("How Node.js works"); },
            lessons: [
                {
                    id: "nodejs-fundamentals",
                    slug: "fundamentals",
                    get title() { return tr("Node.js fundamentals"); },
                    duration: "20 min",
                    component: NodejsFundamentals
                },
                {
                    id: "core-nodejs",
                    slug: "core",
                    get title() { return tr("Core Node.js modules"); },
                    duration: "25 min",
                    component: CoreNodejs
                },
            ]
        },
        {
            id: "async-apis",
            get label() { return tr("Server side"); },
            get title() { return tr("Async code and HTTP APIs"); },
            lessons: [
                {
                    id: "async-nodejs",
                    slug: "async",
                    get title() { return tr("Asynchronous Node.js"); },
                    duration: "28 min",
                    component: AsyncNodejs
                },
                {
                    id: "http-apis",
                    slug: "http-apis",
                    get title() { return tr("HTTP & APIs"); },
                    duration: "32 min",
                    component: HttpApis
                },
            ]
        },
        {
            id: "data",
            get label() { return tr("Data"); },
            get title() { return tr("Databases"); },
            lessons: [
                {
                    id: "databases-mongodb",
                    slug: "mongodb",
                    get title() { return tr("MongoDB"); },
                    duration: "35 min",
                    component: DatabasesMongoDB
                },
            ]
        },
        {
            id: "next",
            get label() { return tr("Next steps"); },
            get title() { return tr("Where to go from here"); },
            lessons: [
                {
                    id: "nodejs-roadmap",
                    slug: "roadmap",
                    get title() { return tr("Node.js roadmap"); },
                    duration: "15 min",
                    component: NodejsRoadmap
                },
            ]
        },
    ]
};
