// All of Kiran's content lives in this file. Edit here; the scenes update themselves.
export const me = {
  name: 'Kiran Dahal',
  role: 'AI enthusiast',
  line: 'I work across machine learning, agentic AI and data science, building intelligent systems and automation that solve real-world problems.',
  email: 'dahal.utsav63@gmail.com',
  github: 'https://github.com/kirandahal63',
  linkedin: 'https://www.linkedin.com/in/kiran-dahal63',
  place: 'Lalitpur, Nepal',
}

// Order matters: it must match the order of sections in App.jsx.
export const sections = [
  { id: 'home', bg: '#07110f', tone: 'dark' },
  { id: 'about', bg: '#0f2a24', tone: 'dark' },
  { id: 'experience', bg: '#cfd4ce', tone: 'light' },
  { id: 'work', bg: '#07110f', tone: 'dark' },
  { id: 'saans', bg: '#b3c4d8', tone: 'light' },
  { id: 'opspilot', bg: '#3d1033', tone: 'dark' },
  { id: 'sadaksetu', bg: '#26292e', tone: 'dark' },
  { id: 'nagarai', bg: '#a0381f', tone: 'dark' },
  { id: 'playground', bg: '#c6cbc6', tone: 'light' },
  { id: 'skills', bg: '#07110f', tone: 'dark' },
  { id: 'certificates', bg: '#cfd4ce', tone: 'light' },
  { id: 'contact', bg: '#0f2a24', tone: 'dark' },
  { id: 'credits', bg: '#000000', tone: 'dark' },
]
export const IDX = Object.fromEntries(sections.map((s, i) => [s.id, i]))
// Keyboard backlight, and the cold air in the fans.
export const LIGHT = '#ff6a3d'
export const ICE = '#59cdf5'

export const keyFacts = {
  K: ['Knowledge', 'Always curious, always learning, and never running out of things I want to understand.'],
  I: ['Intelligence', 'My projects put models to work: reading documents, watching roads and sorting complaints.'],
  R: ['Research', 'I want to do AI research that ends up in people’s hands, not only in papers.'],
  A: ['Automation', 'I love automation. If a task is boring and keeps repeating, I’d rather teach a machine to do it.'],
  N: ['Networking', 'I worked with learners and internal teams at ING Skill Academy, and won Best Project at the SIERA Showcase.'],
}

// charge: how full the battery is once this one is plugged in. The last 20% is kept for what comes next.
export const experience = [
  { when: '2024', what: 'High School, National Examinations Board', where: 'Little Angels’ Secondary School, Hattiban', charge: 20 },
  { when: '2024 to now', what: 'BSc (Hons) Computing with AI', where: 'Islington College, London Metropolitan University', charge: 40 },
  {
    when: 'May to Nov 2025', what: 'Customer Success Representative', where: 'ING Skill Academy', charge: 60,
    points: [
      'I guided learners through questions, concerns and enrolment by call, email and message.',
      'I managed customer records and worked with internal teams to improve satisfaction.',
    ],
  },
  {
    when: 'Feb 2025 to now', what: 'Community Lead', where: 'Islington AIRO Community', charge: 80,
    points: [
      'I lead a student community that learns AI by building: workshops, competitions and hands-on projects.',
    ],
  },
]
// The open slot after the last cable.
export const nextUp = { when: 'Next', what: 'Exploring what’s next', text: 'I’m saving the last 20% for new ideas, AI research and the right opportunity.' }

export const projects = [
  {
    id: 'saans', name: 'Saans', np: 'सास', kind: 'Data project',
    one: 'Live air quality for Kathmandu Valley, with health advice that fits you.',
    problem: 'Air quality across the valley shifts by the hour, and a raw AQI number does not tell you what to do about it.',
    built: 'A real-time monitoring system. AQI data streams through Kafka into a multi-cloud lakehouse managed with Airflow. A RAG chatbot turns it into personal health advisories, beside a live dashboard.',
    stack: ['Kafka', 'Airflow', 'Lakehouse', 'RAG', 'Azure', 'Docker'],
    link: null,
  },
  {
    id: 'opspilot', name: 'OpsPilot', kind: 'Automation',
    one: 'A team of AI agents that evaluates suppliers and shows its evidence.',
    problem: 'Checking a supplier means reading documents, comparing them with policy and defending the decision afterwards.',
    built: 'A multi-agent procurement system that parses documents with OCR, checks compliance and scores risk. It then recommends with evidence, and a person makes the final call.',
    stack: ['LangGraph', 'FastAPI', 'Next.js', 'OCR', 'Human in the loop'],
    link: 'https://github.com/kirandahal63/OpsPilot',
  },
  {
    id: 'sadaksetu', name: 'SadakSetu', np: 'सडकसेतु', kind: 'Computer vision',
    one: 'CCTV that notices a road accident and works out who should respond.',
    problem: 'Road cameras record accidents in Kathmandu Valley, but recording one does not call for help.',
    built: 'A trigger-based monitoring system. It detects and tracks road users, and a hybrid trigger flags possible collisions. A video model verifies each one, then its severity and type are matched to Traffic Police or an ambulance.',
    stack: ['Object detection', 'Tracking', 'Hybrid trigger', 'Video model'],
    link: null,
  },
  {
    id: 'nagarai', name: 'NagarAI', kind: 'Web platform',
    one: 'Report a broken street, and AI sends it to the right department.',
    problem: 'Potholes, dead streetlights and leaks get reported in different words and languages, often more than once.',
    built: 'A full-stack platform that classifies severity, detects critical incidents and duplicate complaints, understands Nepali, and routes each issue to the right municipal department.',
    stack: ['Python', 'FastAPI', 'Next.js', 'Supabase', 'PyTorch', 'Transformers', 'Docker'],
    link: 'https://github.com/Praptea-code/nagarai-ai-civictech',
  },
]

export const alsoBuilt = [
  ['Gantavya', 'A Java system for booking and managing intercity travel in Nepal.'],
  ['LabelFlow', 'A web platform for assigning, reviewing and exporting image labels for machine learning.'],
]

export const techSkills = [
  { name: 'Languages', tools: ['Python', 'Java', 'JavaScript', 'SQL', 'HTML', 'CSS'] },
  { name: 'Backend', tools: ['Django', 'Django REST', 'FastAPI', 'Apache Tomcat'] },
  { name: 'AI and ML', tools: ['PyTorch', 'Transformers', 'LangGraph', 'RAG', 'Jupyter'] },
  { name: 'Data', tools: ['Kafka', 'Airflow', 'Power BI', 'phpMyAdmin', 'Supabase'] },
  { name: 'Web apps', tools: ['Next.js', 'HTML', 'CSS', 'JavaScript'] },
  { name: 'Shipping', tools: ['Docker', 'Azure', 'Git', 'GitHub'] },
  { name: 'Workbench', tools: ['VS Code', 'Eclipse', 'NetBeans', 'XAMPP', 'Windows'] },
]
// "proof" is only filled in where the CV backs it up.
export const softSkills = [
  { name: 'Communication', icon: 'talk', proof: 'I handled calls, emails and messages with learners at ING Skill Academy.' },
  { name: 'Teamwork', icon: 'team', proof: 'I worked with internal teams at ING Skill Academy to improve customer satisfaction.' },
  { name: 'Problem solving', icon: 'solve', proof: 'I resolved customer concerns at ING Skill Academy.' },
  { name: 'Leadership', icon: 'lead' },
  { name: 'Critical thinking', icon: 'think' },
  { name: 'Time management', icon: 'time' },
  { name: 'Negotiation', icon: 'deal' },
  { name: 'Public speaking', icon: 'mic' },
  { name: 'Event planning', icon: 'plan' },
  { name: 'People skills', icon: 'care', proof: 'I supported students and prospective learners through enrolment.' },
]

// Links come from his CV. To show the real certificate on its card, put a picture in src/assets/certs and set image: 'file.jpg'.
export const certs = [
  { name: 'Best Project Award', by: 'SIERA Showcase', kind: 'Award' },
  { name: 'Machine Learning for Natural Language Processing', by: 'AWS Academy', kind: 'Certificate', link: 'https://drive.google.com/file/d/1jFZvmbAbNN2HE53xiJxUctHc5xPFCuJ3/view?usp=sharing' },
  { name: 'Data Engineering', by: 'AWS Academy', kind: 'Certificate', link: 'https://drive.google.com/file/d/1JCBAX6_E8yqhsVjd6Z0T9YkD58ZLIsv3/view?usp=sharing' },
  { name: 'Data Visualization using Power BI', by: 'Islington College', kind: 'Certificate', link: 'https://certificate.islingtoncollege.edu.np/certificate/verify/ICKAI4A240008LJGHD', verify: true },
  { name: 'Code Management with VCS', by: 'Islington College', kind: 'Certificate', link: 'https://certificate.islingtoncollege.edu.np/certificate/verify/ICKAI4A2400084TDZF', verify: true },
  { name: 'Java Object-Oriented Programming', by: '', kind: 'Certificate', link: 'https://drive.google.com/file/d/1jCoTNg-c7q8VTap7zcn3YeFBZSYofzPh/view?usp=sharing' },
]

// Logo for each tool: files in src/assets/tech. Inner ring first.
export const rings = [
  { name: 'Languages and web', items: { Python: 'python', Java: 'java', JavaScript: 'javascript', SQL: 'sql', HTML: 'html', CSS: 'css', 'Next.js': 'nextjs' } },
  { name: 'Backend and AI', items: { Django: 'django', 'Django REST': 'drf', FastAPI: 'fastapi', 'Apache Tomcat': 'tomcat', PyTorch: 'pytorch', Transformers: 'huggingface', LangGraph: 'langgraph', RAG: 'rag', Jupyter: 'jupyter' } },
  { name: 'Data and shipping', items: { Kafka: 'kafka', Airflow: 'airflow', 'Power BI': 'powerbi', phpMyAdmin: 'phpmyadmin', Supabase: 'supabase', Docker: 'docker', Azure: 'azure', Git: 'git', GitHub: 'github', 'VS Code': 'vscode', Eclipse: 'eclipse', NetBeans: 'netbeans', XAMPP: 'xampp', Windows: 'windows' } },
]
