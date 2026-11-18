// Content of the sample self-paced courses (npm run samples:add). Written lessons with notes in the lesson-notes
// format (## heading, - list, ``` code block, `code`, **bold**). No videos: teachers upload those in Offline → Course videos.

const lesson = (id, title, durationMinutes, notes) => ({ id, title, durationMinutes, notes: notes.trim() });

export const SAMPLE_SELF_PACED = [
    {
        slug: "sample-html-css-basics",
        title: "HTML & CSS Basics",
        summary: "Build and style your first web page, step by step.",
        description: "A short, practical start in web development. You write the structure of a page in HTML, style it with CSS and make it look good on a phone.\n\nEvery lesson ends with a small exercise you can do in any text editor.",
        category: "design",
        level: "Beginner",
        color: "orange",
        price: 5,
        sections: [
            {
                id: "s1", title: "HTML: the structure",
                lessons: [
                    lesson("l1", "Your first web page", 12, `
## What is HTML?
HTML describes the **structure** of a page: headings, paragraphs, links and images.

## A complete page
\`\`\`
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>My first page</title>
  </head>
  <body>
    <h1>Hello, Somalia!</h1>
    <p>This is my first web page.</p>
  </body>
</html>
\`\`\`

## Exercise
- Save the code above as \`index.html\`
- Open it in your browser
- Change the heading to your own name`),
                    lesson("l2", "Links, images and lists", 15, `
## Links
\`<a href="https://example.com">Visit the site</a>\` opens another page.

## Images
\`<img src="photo.jpg" alt="A short description">\` — always write the **alt** text: screen readers read it aloud.

## Lists
\`\`\`
<ul>
  <li>HTML</li>
  <li>CSS</li>
  <li>JavaScript</li>
</ul>
\`\`\`

## Exercise
- Add a list of your three favourite foods
- Add a link to a website you like`),
                    lesson("l3", "Forms", 14, `
## Collecting input
Forms let visitors send information: a name, an email, a message.

\`\`\`
<form>
  <label for="email">Email</label>
  <input id="email" type="email" required>
  <button type="submit">Send</button>
</form>
\`\`\`

- \`label\` + \`id\` link the text to the field (good for accessibility)
- \`type="email"\` gives phones the right keyboard
- \`required\` stops an empty form from being sent`)
                ]
            },
            {
                id: "s2", title: "CSS: the style",
                lessons: [
                    lesson("l4", "Colours, fonts and spacing", 15, `
## Adding CSS
Put your styles in \`style.css\` and link it in the \`<head>\`:
\`<link rel="stylesheet" href="style.css">\`

## A first stylesheet
\`\`\`
body {
  font-family: system-ui, sans-serif;
  color: #1f2937;
  margin: 0;
  padding: 24px;
}
h1 { color: #2563eb; }
\`\`\`

## The box model
Every element is a box: **content**, then **padding**, **border** and **margin** around it.`),
                    lesson("l5", "Layouts with Flexbox", 18, `
## Flexbox in one rule
\`display: flex\` puts the children of an element in a row.

\`\`\`
.menu {
  display: flex;
  gap: 16px;
  justify-content: space-between;
  align-items: center;
}
\`\`\`

- \`gap\` — space between items
- \`justify-content\` — spread along the row
- \`align-items\` — line up across the row`),
                    lesson("l6", "Pages that work on phones", 16, `
## The viewport tag
Without it, phones zoom out and the text is tiny:
\`<meta name="viewport" content="width=device-width, initial-scale=1">\`

## Media queries
\`\`\`
.cards { display: grid; grid-template-columns: 1fr; gap: 16px; }

@media (min-width: 768px) {
  .cards { grid-template-columns: 1fr 1fr 1fr; }
}
\`\`\`

## Final exercise
Build a page about yourself with a heading, a photo, a list and a contact form. Check it on your phone.`)
                ]
            }
        ]
    },
    {
        slug: "sample-javascript-fundamentals",
        title: "JavaScript Fundamentals",
        summary: "Variables, decisions, loops and functions: the core of programming.",
        description: "Learn to think like a programmer with JavaScript, the language of the web. Short lessons, clear examples and an exercise at the end of each one.",
        category: "programming",
        level: "Beginner",
        color: "yellow",
        price: 5,
        sections: [
            {
                id: "s1", title: "The basics",
                lessons: [
                    lesson("l1", "Variables and values", 14, `
## Storing values
\`\`\`
const name = "Amina";      // text (a string)
let age = 21;              // a number
const isStudent = true;    // true or false (a boolean)
\`\`\`

- \`const\` — the value will not be replaced
- \`let\` — the value can change later

## Exercise
Open your browser's console (F12) and create a variable with your city.`),
                    lesson("l2", "Making decisions", 15, `
## if / else
\`\`\`
const score = 72;

if (score >= 50) {
  console.log("Passed");
} else {
  console.log("Try again");
}
\`\`\`

## Comparing values
- \`===\` equal · \`!==\` not equal
- \`>\` \`<\` \`>=\` \`<=\`
- \`&&\` and · \`||\` or`),
                    lesson("l3", "Loops", 15, `
## Repeating work
\`\`\`
for (let i = 1; i <= 5; i++) {
  console.log("Lesson " + i);
}
\`\`\`

## Looping over a list
\`\`\`
const cities = ["Mogadishu", "Hargeisa", "Kismayo"];
for (const city of cities) {
  console.log(city);
}
\`\`\``)
                ]
            },
            {
                id: "s2", title: "Functions and data",
                lessons: [
                    lesson("l4", "Functions", 16, `
## Reusable code
\`\`\`
function greet(name) {
  return "Hello, " + name + "!";
}

greet("Hodan"); // "Hello, Hodan!"
\`\`\`

## Arrow functions
\`const double = (n) => n * 2;\``),
                    lesson("l5", "Arrays and objects", 18, `
## Objects group related values
\`\`\`
const student = { name: "Abdi", course: "JavaScript", progress: 40 };
console.log(student.name);
\`\`\`

## Useful array methods
\`\`\`
const scores = [55, 80, 92, 40];
const passed = scores.filter((s) => s >= 50);   // [55, 80, 92]
const curved = scores.map((s) => s + 5);         // [60, 85, 97, 45]
\`\`\``),
                    lesson("l6", "Mini project: a tip calculator", 20, `
## The goal
Ask for a bill and a tip percentage, then show the total.

\`\`\`
function total(bill, tipPercent) {
  const tip = bill * (tipPercent / 100);
  return Math.round((bill + tip) * 100) / 100;
}

console.log(total(20, 10)); // 22
\`\`\`

## Make it yours
- Split the total between friends
- Refuse negative numbers`)
                ]
            }
        ]
    },
    {
        slug: "sample-git-github-essentials",
        title: "Git & GitHub Essentials",
        summary: "Save your work safely and collaborate like a professional team.",
        description: "Every developer uses Git. Learn to track changes, go back in time, and share your projects on GitHub.",
        category: "programming",
        level: "Beginner",
        color: "teal",
        price: 5,
        sections: [
            {
                id: "s1", title: "Git on your computer",
                lessons: [
                    lesson("l1", "Why version control?", 10, `
## The problem
\`final.html\`, \`final-2.html\`, \`final-really.html\`… Git replaces all of that.

## What Git gives you
- A history of every change, with a message
- The ability to go back to any earlier version
- Safe experiments on **branches**`),
                    lesson("l2", "Your first commits", 15, `
\`\`\`
git init                     # start tracking this folder
git add index.html           # choose what to save
git commit -m "Add home page"
git log --oneline            # see the history
\`\`\`

## Good commit messages
Say **what** changed and **why**, in a short sentence.`),
                    lesson("l3", "Branches", 14, `
\`\`\`
git switch -c new-menu       # a new branch for your idea
# …work and commit…
git switch main
git merge new-menu           # bring the idea back
\`\`\``)
                ]
            },
            {
                id: "s2", title: "GitHub",
                lessons: [
                    lesson("l4", "Publishing on GitHub", 14, `
\`\`\`
git remote add origin https://github.com/you/my-site.git
git push -u origin main
\`\`\`

- Your code is now backed up online
- Others can read it and suggest changes`),
                    lesson("l5", "Pull requests", 15, `
## Working in a team
1. Create a branch for your change
2. Push it to GitHub
3. Open a **pull request** and ask a teammate to review
4. Merge when it is approved`)
                ]
            }
        ]
    },
    {
        slug: "sample-ui-design-basics",
        title: "UI Design Basics",
        summary: "Design clear, friendly screens: layout, colour, type and spacing.",
        description: "Learn the principles behind good-looking, easy-to-use interfaces, so your websites and apps feel professional.",
        category: "design",
        level: "Beginner",
        color: "purple",
        price: 5,
        sections: [
            {
                id: "s1", title: "Principles",
                lessons: [
                    lesson("l1", "Hierarchy: what to look at first", 12, `
## Guide the eye
- The most important thing is the **biggest** or **boldest**
- Group related items close together
- Leave space around what matters`),
                    lesson("l2", "Colour", 13, `
## A simple palette
- One **primary** colour for buttons and links
- Neutral greys for text and backgrounds
- Red only for errors, green only for success

## Contrast
Text must be easy to read: dark text on a light background (or the reverse).`),
                    lesson("l3", "Typography and spacing", 13, `
## Type
- At most two font families
- Body text at least 16px on phones

## Spacing
Use a scale and stick to it: \`4, 8, 12, 16, 24, 32, 48\` pixels.`)
                ]
            },
            {
                id: "s2", title: "Practice",
                lessons: [
                    lesson("l4", "Designing a sign-up screen", 18, `
## Checklist
- One clear title and one main button
- Labels above the fields, not inside them
- Error messages next to the field they are about
- Works with one thumb on a phone`),
                    lesson("l5", "Getting feedback", 10, `
## Test with real people
Ask three people to complete a task while you watch silently. Note where they hesitate: that is what to fix first.`)
                ]
            }
        ]
    }
];
