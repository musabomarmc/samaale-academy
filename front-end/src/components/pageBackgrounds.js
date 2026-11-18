// The picture behind each page (drawn by MainLayout through PageBackground). Change a page's picture here.
// Every background lives in src/assets/backgrounds (where each one comes from: CREDITS.md there); home page
// content photos are never used as backgrounds. The first rule whose `match` fits the address wins.
// image: null = no picture here (pages with their own full design, or that draw their own picture).
// A white veil (`light`) keeps text and cards readable; in dark mode PageBackground darkens the picture.

import helpCity from "../assets/backgrounds/help-city.svg";
import studentsLaptopGroup from "../assets/backgrounds/students-laptop-group.jpg";
import studentLaptopSmile from "../assets/backgrounds/student-laptop-smile.jpg";
import studyDeskLaptop from "../assets/backgrounds/study-desk-laptop.jpg";
import teacherChalkboard from "../assets/backgrounds/teacher-chalkboard.jpg";
import teacherFlipchart from "../assets/backgrounds/teacher-flipchart.jpg";
import lectureHall from "../assets/backgrounds/lecture-hall.jpg";
import graduatesCaps from "../assets/backgrounds/graduates-caps.jpg";
import teamCollaboration from "../assets/backgrounds/team-collaboration.jpg";
import businessMeeting from "../assets/backgrounds/business-meeting.jpg";
import citySunrise from "../assets/backgrounds/city-sunrise.jpg";
import homeOffice from "../assets/backgrounds/home-office.jpg";

// Veils: a soft one for calm visitor pages, a strong one behind lists, tables and forms
const SOFT = "bg-white/55 sm:bg-gradient-to-r sm:from-white/75 sm:via-white/50 sm:to-white/60";
const STRONG = "bg-white/70 sm:bg-gradient-to-r sm:from-white/82 sm:via-white/68 sm:to-white/76";

const NONE = { image: null };
const bg = (image, position = "center", light = STRONG) => ({ image, position, light });

// [address test, background]. A string = that exact address or anything under it ("/admin" covers "/admin/users").
const RULES = [
    // their own full design, or they draw their own picture (Contact, Need help, Online dashboard, Applications)
    [(p) => p === "/", NONE],
    ["/learn", NONE],
    ["/certificates", NONE],
    ["/contact", NONE],
    ["/need-help", NONE],
    ["/online/dashboard", NONE],
    ["/online/applications", NONE],

    // visitors
    ["/courses", bg(studentsLaptopGroup, "center 40%", SOFT)],
    ["/online/courses", bg(studentsLaptopGroup, "center 40%", SOFT)],
    [(p) => p === "/online", bg(studentsLaptopGroup, "center 40%", SOFT)],
    ["/instructors", bg(teacherFlipchart, "left center", SOFT)],
    ["/about", bg(teamCollaboration, "center", SOFT)],
    ["/pricing", bg(graduatesCaps, "center 35%", SOFT)],
    ["/verify", bg(graduatesCaps, "center 35%", SOFT)],
    ["/privacy-policy", bg(helpCity, "center bottom", SOFT)],
    ["/terms-of-use", bg(helpCity, "center bottom", SOFT)],

    // students
    ["/online/classroom", bg(studentLaptopSmile)],
    ["/online/my-applications", bg(studentLaptopSmile)],
    ["/online/my-report", bg(studentLaptopSmile)],
    ["/online/assignment", bg(studyDeskLaptop)],
    ["/online/pay", bg(citySunrise, "center bottom", SOFT)],
    ["/my-courses", bg(studentLaptopSmile)],
    ["/my-plan", bg(graduatesCaps, "center 35%")],
    ["/checkout", bg(citySunrise, "center bottom", SOFT)],
    ["/student", bg(studentLaptopSmile)],
    [(p) => p === "/dashboard", bg(studentLaptopSmile)],

    // the class together
    ["/online/forum", bg(teamCollaboration)],
    ["/online/accountability", bg(lectureHall)],

    // online teachers and staff
    ["/online/live", bg(studentsLaptopGroup, "center 40%")],
    ["/online/teach", bg(teacherChalkboard)],
    ["/online/lessons", bg(teacherChalkboard)],
    ["/online/manage", bg(teacherChalkboard)],
    ["/online/students", bg(teacherChalkboard)],
    ["/online/quizzes", bg(lectureHall)],
    ["/online/attendance", bg(lectureHall)],
    ["/online/assignments", bg(homeOffice)],
    ["/online/teachers", bg(teacherFlipchart, "left center")],
    ["/online/reports", bg(citySunrise, "center bottom", SOFT)],
    ["/online/payments", bg(citySunrise, "center bottom", SOFT)],
    ["/online/my-payments", bg(citySunrise, "center bottom", SOFT)],
    ["/online/fees", bg(citySunrise, "center bottom", SOFT)],
    ["/online/settings", bg(homeOffice)],
    ["/teacher", bg(teacherChalkboard)],

    // self-paced courses (staff)
    ["/offline", bg(studyDeskLaptop)],

    // admins
    ["/admin/finance", bg(citySunrise, "center bottom", SOFT)],
    ["/admin/payments", bg(citySunrise, "center bottom", SOFT)],
    ["/admin", bg(businessMeeting)],

    // everyone: account and messages
    ["/notifications", bg(homeOffice)],
    ["/settings", bg(homeOffice)],
    ["/profile", bg(homeOffice)],
    ["/edit-user", bg(homeOffice)],
    ["/unauthorized", bg(helpCity, "center bottom", SOFT)]
];

const fits = (test, path) => (typeof test === "function" ? test(path) : path === test || path.startsWith(`${test}/`));

// The background for an address (pages not listed get the calm city drawing)
export const backgroundFor = (pathname) => {
    const path = pathname.replace(/\/+$/, "") || "/";
    const rule = RULES.find(([test]) => fits(test, path));
    return rule ? rule[1] : bg(helpCity, "center bottom", SOFT);
};
