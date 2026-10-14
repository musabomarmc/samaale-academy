import { tr } from "../i18n/online.js";
// Free Unsplash photos (unsplash.com/license). `position` keeps faces in frame when the photo is cropped.
const image = (id, width = 1600) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;
const photo = (id, position) => ({ image: image(id), thumb: image(id, 400), position });

const TEAM_CODING = photo("photo-1528901166007-3784c7dd3653", "72% 40%");
const STUDENT_LAPTOP = photo("photo-1620829813573-7c9e1877706f", "center 30%");
const DEVELOPER_HEADPHONES = photo("photo-1604145559206-e3bce0040e2d", "70% 35%");
const CLASSROOM_LAPTOPS = photo("photo-1531498860502-7c67cf02f657", "center 55%");
const CODE_SCREENS = photo("photo-1730130054404-c2bd8e7038c2", "center 45%");
const WOMAN_LAPTOP = photo("photo-1573166953836-06864dc70a21", "center 25%");
const TEAM_MONITOR = photo("photo-1531482615713-2afd69097998", "center 40%");
const LIBRARY_STUDY = photo("photo-1716654716572-7b13ad56ba63", "center 35%");

export const homeSlides = [
    {
        ...TEAM_CODING,
        get alt() { return tr("Young developers coding together around a laptop"); },
        get kicker() { return tr("Collaborative learning"); },
        get title() { return tr("A community that builds together"); },
        get text() { return tr("Develop your skills through practical lessons, supported by peers and instructors."); }
    },
    {
        ...STUDENT_LAPTOP,
        get alt() { return tr("A student learning on his laptop"); },
        get kicker() { return tr("Flexible study"); },
        get title() { return tr("Learn at your own pace, wherever you are"); },
        get text() { return tr("Concise lessons that may be followed on a computer or a mobile phone."); }
    },
    {
        ...DEVELOPER_HEADPHONES,
        get alt() { return tr("A developer with headphones writing code on two screens"); },
        get kicker() { return tr("Applied learning"); },
        get title() { return tr("From instruction to real projects"); },
        get text() { return tr("Every module requires working code, so that knowledge becomes practical skill."); }
    },
    {
        ...CLASSROOM_LAPTOPS,
        get alt() { return tr("Students coding on laptops in a classroom"); },
        get kicker() { return tr("Professional growth"); },
        get title() { return tr("Your career in technology begins here"); },
        get text() { return tr("JavaScript, React, React Native and Node.js, from first principles to finished applications."); }
    }
];

export const courseSlides = [
    {
        ...CODE_SCREENS,
        get alt() { return tr("Code on a large monitor beside a laptop"); },
        get kicker() { return tr("Project-based"); },
        get title() { return tr("Learn skills by building real things"); },
        get text() { return tr("Practical paths in web, mobile and server-side development."); }
    },
    {
        ...WOMAN_LAPTOP,
        get alt() { return tr("A woman studying on her laptop"); },
        get kicker() { return tr("Find your path"); },
        get title() { return tr("From your first line to your first app"); },
        get text() { return tr("Pick a focused course and learn at a pace that works for you."); }
    },
    {
        ...CLASSROOM_LAPTOPS,
        get alt() { return tr("Students coding on laptops in a classroom"); },
        get kicker() { return tr("Keep growing"); },
        get title() { return tr("Small lessons. Real progress."); },
        get text() { return tr("Build confidence one hands-on lesson at a time."); }
    }
];

export const aboutSlides = [
    {
        ...TEAM_MONITOR,
        get alt() { return tr("A team of developers working together at a computer"); },
        get kicker() { return tr("Our community"); },
        get title() { return tr("A community devoted to learning"); },
        get text() { return tr("Samaale Academy unites learners who share a commitment to technology and to one another."); }
    },
    {
        ...LIBRARY_STUDY,
        get alt() { return tr("A student reading in a library"); },
        get kicker() { return tr("Our mission"); },
        get title() { return tr("Quality technology education for all"); },
        get text() { return tr("Clear and rigorous instruction within reach of every learner prepared to begin."); }
    },
    {
        ...STUDENT_LAPTOP,
        get alt() { return tr("A student learning on his laptop"); },
        get kicker() { return tr("Our vision"); },
        get title() { return tr("Somali professionals building for the world"); },
        get text() { return tr("Solutions designed for our communities, and for markets far beyond them."); }
    }
];
