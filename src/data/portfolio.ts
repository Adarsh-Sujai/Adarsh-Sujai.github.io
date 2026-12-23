// Everything on the site comes from this file: edit text here, not in the components.
// In `bio` and project `summary`, *phrase* is shown underlined and [phrase] highlighted.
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

export type SectionId = "about" | "education" | "projects" | "contact"
export type Link = { label: string; href: string }
export type Stat = { value: number; decimals?: number; suffix?: string; label: string }
export type Project = {
  name: string
  tagline: string
  kind: string
  year: string
  summary: string
  challenge: string
  stats?: Stat[]
  images: string[]
  links: Link[]
}
export type FactIcon = "book" | "mountain" | "camera" | "globe" | "heart" | "pencil" | "chess"

const code = (repo: string): Link => ({ label: "see the code", href: "https://github.com/Adarsh-Sujai/" + repo })
const live = (href: string): Link => ({ label: "open the live app", href })

export const portfolio = {
  // basics
  name: "Adarsh K Sujai",
  firstName: "Adarsh",
  role: "Developer & Data Scientist",
  location: "Kochi, Kerala",

  // the closed folder
  cover: {
    title: "Adarsh\nK Sujai", // the headline, on two lines
    subtitle: "Software developer & data scientist",
    footer: "Handle with care",
    openLabel: "Click to open",
    openLabelTouch: "Tap to open",
    closeLabel: "Close file",
  },

  // the four prints in the folder, in order; `id` is also the URL hash (#about …)
  sections: [
    { id: "about", code: "File 01", title: "About Me", detail: "Who I am", alt: "An ID card with Adarsh's portrait, clipped to a personnel file" },
    { id: "education", code: "File 02", title: "Education & Skills", detail: "Degree · certificates · stack", alt: "A sealed degree certificate with certificate cards and skill tags" },
    { id: "projects", code: "File 03", title: "Projects", detail: "5 things I've built", alt: "A fanned stack of project screenshots held by a binder clip" },
    { id: "contact", code: "File 04", title: "Contact", detail: "GitHub · LinkedIn · CV", alt: "A business card, an envelope, GitHub and LinkedIn tiles and a folded CV" },
  ] as { id: SectionId; code: string; title: string; detail: string; alt: string }[],

  // about
  portrait,
  greeting: "Hello.",
  bio: "I'm Adarsh, from Kochi, Kerala. I studied Data Science at Amrita and I've been building things ever since, mostly in Python: machine learning models, small web apps and data tools. My favourite part is when a rough idea finally turns into something that works and that someone can actually use. When I'm away from the screen, I'm probably reading or out on a hike.",
  factsNote: "the things that never fit on a CV",
  facts: [
    { icon: "book", text: "There's always a book in my bag" },
    { icon: "mountain", text: "I'd usually rather be hiking" },
    { icon: "camera", text: "I taught a computer to read number plates" },
    { icon: "globe", text: "I ran events for my college Model UN club" },
    { icon: "heart", text: "Proudly from Kochi, Kerala" },
    { icon: "pencil", text: "I build things just to see if I can" },
    { icon: "chess", text: "Always up for a game of chess" },
  ] as { icon: FactIcon; text: string }[],
  languages: [
    { name: "Malayalam", level: "Native", value: 1 },
    { name: "English", level: "C1", value: 0.86 },
    { name: "Hindi", level: "Fluent", value: 0.75 },
  ],

  // education & skills
  educationIntro:
    "I studied machine learning, data mining, databases and software engineering, and I've been building with them since.",
  degree: { title: "BCA, Data Science", place: "Amrita Vishwa Vidyapeetham, Kochi", period: "2021 — 24" },
  certificates: [
    { title: "Artificial Intelligence", place: "Certification" },
    { title: "Database & SQL", place: "Certification" },
  ],
  studied: ["Machine Learning", "Data Mining", "Database Systems", "Software Engineering", "Data Structures"],
  skillsIntro: "I build end-to-end systems, from computer vision pipelines to web apps and data analysis.",
  tools: [
    { name: "Python", mark: "Py", note: "where most of my projects start" },
    { name: "Flask", mark: "Fl", note: "for putting models on the web" },
    { name: "SQL", mark: "SQL", note: "certified, and used often" },
    { name: "Pandas", mark: "Pd", note: "for every dataset I get my hands on" },
    { name: "Git", mark: "Git", note: "everything ends up on GitHub" },
  ],
  skills: [
    "Machine Learning", "Computer Vision", "Data Analysis", "Data Mining", "REST APIs", "Full-Stack Web",
    "NumPy", "Matplotlib", "Tableau", "Power BI", "JavaScript", "Functional Testing",
  ],

  // projects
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
      links: [code("task-manager-api")],
    },
  ] as Project[],

  // contact
  email: "adarshsujai603@gmail.com",
  github: { label: "GitHub", handle: "Adarsh-Sujai", href: "https://github.com/Adarsh-Sujai" },
  linkedin: { label: "LinkedIn", handle: "adarshsujai", href: "https://www.linkedin.com/in/adarshsujai/" },
  cvUrl: "./resume.pdf",
  cvPreview: "./cv-preview.webp",
  cvFileName: "Adarsh-K-Sujai-CV.pdf",
  thanks: "Thank you",
  letter:
    "Thanks for scrolling all the way down here.\n\nI like building things end to end, from the model or the data to the app people actually use.\n\nI'm open to full-time roles, internships and interesting projects. The fastest way to reach me is email.",
  signature: "Adarsh",
}

export type Portfolio = typeof portfolio
