// Everything on the site comes from this file.
// In `bio` and `summary`, *phrase* gets a pen underline and [phrase] a pen oval.
import type { MarginaliaPortfolioTemplateProps } from "@/components/ui/marginalia-portfolio-template"
import portrait from "@/assets/portrait.jpg"

import plate1 from "@/assets/projects/license-plate-1.webp"
import plate2 from "@/assets/projects/license-plate-2.webp"
import plate3 from "@/assets/projects/license-plate-3.webp"
import resume1 from "@/assets/projects/resume-matcher-1.webp"
import resume2 from "@/assets/projects/resume-matcher-2.webp"
import resume3 from "@/assets/projects/resume-matcher-3.webp"
import tasks1 from "@/assets/projects/task-manager-1.webp"
import tasks2 from "@/assets/projects/task-manager-2.webp"
import tasks3 from "@/assets/projects/task-manager-3.webp"
import land1 from "@/assets/projects/buildable-land-1.webp"
import land2 from "@/assets/projects/buildable-land-2.webp"
import land3 from "@/assets/projects/buildable-land-3.webp"
import cardly1 from "@/assets/projects/cardly-1.webp"
import cardly2 from "@/assets/projects/cardly-2.webp"
import cardly3 from "@/assets/projects/cardly-3.webp"

const code = (repo: string) => ({ label: "see the code", href: "https://github.com/Adarsh-Sujai/" + repo })
const live = (href: string) => ({ label: "open the live app", href })

export const portfolio: MarginaliaPortfolioTemplateProps = {
  // basics
  name: "Adarsh K Sujai",
  role: "Developer & Data Scientist",
  year: "2026",
  location: "Kochi",
  title: "Portfolio",
  docLabel: "Curriculum Vitae",

  // hello
  portrait,
  traits: ["curious", "builder", "problem solver", "data-minded", "reader", "hiker"],
  greeting: "Hello.",
  bio: "I'm Adarsh, a developer and data scientist from Kochi, Kerala. I like taking an idea from a rough sketch to [something people can actually use]. I studied Data Science at Amrita, but what really hooked me was much simpler: *letters and numbers on a keyboard* can become almost anything. Away from the screen, I'm usually reading or hiking.",

  // education
  educationIntro:
    "I studied machine learning, data mining, databases and software engineering, and I've been building with them since.",
  education: [
    { title: "BCA, Data Science", place: "Amrita Vishwa Vidyapeetham, Kochi", period: "2021 — 24", circled: true },
    { title: "Artificial Intelligence", place: "Certification" },
    { title: "Database & SQL", place: "Certification", circled: true },
  ],
  cvUrl: "https://adarsh-sujai.github.io/resume.pdf",
  cvNote: "my curriculum vitae",
  languages: [
    { name: "Malayalam", level: "Native", value: 1 },
    { name: "English", level: "C1", value: 0.86 },
    { name: "Hindi", level: "Fluent", value: 0.75 },
  ],

  // skills
  tools: [
    { name: "Python", mark: "Py", bg: "#306998", fg: "#ffd43b", note: "where most of my projects start" },
    { name: "Flask", mark: "Fl", bg: "#1e1e1e", fg: "#ffffff", note: "for putting models on the web" },
    { name: "SQL", mark: "SQL", bg: "#00618a", fg: "#ffffff", note: "certified, and used often" },
    { name: "Pandas", mark: "Pd", bg: "#150458", fg: "#ffca00", note: "for every dataset I get my hands on" },
    { name: "Git", mark: "Git", bg: "#f05032", fg: "#ffffff", note: "everything ends up on GitHub" },
  ],
  toolNote: "hover a tool",
  skillsIntro: "I build end-to-end systems, from computer vision pipelines to web apps and data analysis.",
  skills: [
    "Machine Learning", "Computer Vision", "Data Analysis", "Data Mining", "REST APIs", "Full-Stack Web",
    "NumPy", "Matplotlib", "Tableau", "Power BI", "JavaScript", "Functional Testing",
  ],
  books: [
    { title: "Machine Learning", color: "#c9473b" },
    { title: "Data Mining", color: "#2f3b52" },
    { title: "Database Systems", color: "#d9a441" },
    { title: "Software Engineering", color: "#f2efe8" },
    { title: "Data Structures", color: "#1f1f21" },
  ],
  booksNote: "what I studied",

  // projects: images[0] is also the phone on the Projects sheet
  projectsNote: "a few of the things I've built",
  projects: [
    {
      name: "License Plate Recognition",
      tagline: "Finds and reads number plates with YOLOv8 and EasyOCR.",
      kind: "Computer vision",
      year: "2024",
      summary:
        "A pipeline that [finds the plate, then reads it]: YOLOv8 handles detection, EasyOCR extracts the text and a Flask app lets you try it on your own photo. I compared *three models*, and YOLOv8 came out the most precise.",
      challenge: "Read a number plate from an ordinary photo.",
      stats: [
        { value: 96.8, decimals: 1, suffix: "%", label: "detection precision" },
        { value: 3, label: "models compared" },
      ],
      images: [plate1, plate2, plate3],
      screens: ["shot", "cover", "shot"],
      accent: "#2557c7",
      tag: "vision",
      links: [code("license-plate-recognition-yolov8")],
    },
    {
      name: "Resume Matcher",
      tagline: "AI resume analyzer scoring JD match, flagging gaps, and rewriting bullets with Llama 3.3.",
      kind: "AI web app",
      year: "2026",
      summary:
        "Scores how well a resume matches a job description, then [turns the gap into action]. It checks ATS readability and asks Llama 3.3 for *tailored bullet rewrites*. The API key stays server-side behind Flask, with rate limits protecting the free quota.",
      challenge: "Turn a match score into something you can act on.",
      images: [resume1, resume2, resume3],
      screens: ["shot", "cover", "shot"],
      accent: "#7c5cff",
      tag: "AI",
      links: [code("resume-match"), live("https://resume-matcher-5hbn.onrender.com/")],
    },
    {
      name: "Buildable Land Analysis",
      tagline: "Shows how much of a plot of land you can really build on.",
      kind: "Geospatial tool",
      year: "2026",
      summary:
        "Subtracts wetlands, floodplains and power-line easements from a land parcel to find [what's actually buildable], with an adjustable setback for each. It pairs a *FastAPI and GeoPandas* backend with a React and MapLibre map.",
      challenge: "Find the land you can really build on.",
      images: [land1, land2, land3],
      screens: ["shot", "cover", "shot"],
      accent: "#6f8f1e",
      tag: "maps",
      links: [code("buildable-land-analysis")],
    },
    {
      name: "Cardly Thumbnails",
      tagline: "A browser-based playground to design Open Graph images.",
      kind: "Browser tool",
      year: "2026",
      summary:
        "A playground for designing Open Graph images, GitHub thumbnails, YouTube covers and *other social cards*. It uses the same engine as Vercel's og-playground (Satori), but [runs entirely in the browser], with no server and no API calls.",
      challenge: "Run the whole image engine in the browser.",
      images: [cardly1, cardly2, cardly3],
      screens: ["shot", "cover", "shot"],
      accent: "#d6164f",
      tag: "design tool",
      links: [code("cardly-thumbnails"), live("https://cardly-thumbnails.vercel.app/")],
    },
    {
      name: "Task Manager API",
      tagline: "REST API for task management with full CRUD and SQL backend.",
      kind: "Back-end · REST API",
      year: "2024",
      summary:
        "A REST API with [full CRUD for tasks and users], plus filtering, pagination and a pytest suite. Built with *Flask and SQLAlchemy,* so any front end can plug straight in.",
      challenge: "Make a backend any front end can plug into.",
      images: [tasks1, tasks2, tasks3],
      screens: ["shot", "cover", "shot"],
      accent: "#2f7d55",
      tag: "backend",
      links: [code("task-manager-api")],
    },
  ],

  // fun facts
  factsNote: "the things that never fit on a CV",
  facts: [
    { doodle: "book", text: "Reading is my off switch" },
    { doodle: "mountain", text: "I'd usually rather be hiking" },
    { doodle: "camera", text: "I taught a computer to read number plates" },
    { doodle: "globe", text: "I ran events for my college Model UN club" },
    { doodle: "heart", text: "Proudly from Kochi, Kerala" },
    { doodle: "pencil", text: "I build things just to see if I can" },
  ],

  // thank you
  thanks: "Thank you",
  email: "adarshsujai603@gmail.com",
  links: [
    { label: "GitHub", href: "https://github.com/Adarsh-Sujai" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/adarshsujai/" },
  ],
  letter:
    "Thanks for scrolling all the way down here.\n\nI like building things end to end, from the model or the data to the app people actually use.\n\nI'm open to full-time roles, internships and interesting projects. The fastest way to reach me is email.",
  signature: "Adarsh",
}
