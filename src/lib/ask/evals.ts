/**
 * Questions a recruiter or engineer might ask, with the passages that answer them.
 * An answer counts as correct when a returned doc id starts with one of `expect`.
 * Phrasings deliberately avoid the exact words on the page, so they test meaning, not keywords.
 */
export interface EvalCase {
  question: string;
  expect: string[];
}

export const evalCases: EvalCase[] = [
  { question: "Has he worked with AWS?", expect: ["role-novuna-personal-finance-full-stack-software-engineer-0", "role-novuna-personal-finance-full-stack-software-engineer-2", "skills-backend", "education", "about-intro"] },
  { question: "Any experience with event-driven systems or queues?", expect: ["role-novuna-personal-finance-full-stack-software-engineer-0"] },
  { question: "Has he built mobile apps?", expect: ["role-novuna-personal-finance-mobile", "skills-frontend", "about-intro"] },
  { question: "How many users does his app have?", expect: ["role-novuna-personal-finance-mobile-full-stack-engineer-0", "about-intro"] },
  { question: "Does he know React Native?", expect: ["role-novuna-personal-finance-mobile", "skills-frontend", "about-intro"] },
  { question: "Has he built React Native apps?", expect: ["role-novuna-personal-finance-mobile", "skills-frontend"] },
  { question: "Has he led a migration off a legacy system?", expect: ["role-novuna-personal-finance-mobile-full-stack-engineer-1", "role-novuna-personal-finance-full-stack-software-engineer-0"] },
  { question: "Does he care about accessibility?", expect: ["role-novuna-personal-finance-mobile-full-stack-engineer-3", "skills-frontend"] },
  { question: "Has he dealt with production incidents and on-call?", expect: ["role-novuna-personal-finance-full-stack-software-engineer-1"] },
  { question: "Has he mentored junior developers?", expect: ["role-novuna-personal-finance-full-stack-software-engineer-3"] },
  { question: "Any experience with data protection and privacy law?", expect: ["role-novuna-personal-finance-full-stack-software-engineer-2", "project-bin-day-h3"] },
  { question: "Has he worked on 3D or VR software?", expect: ["role-wren-kitchens", "about-0"] },
  { question: "What games has he made?", expect: ["project-kart-racer-3"] },
  { question: "Has he built real-time multiplayer?", expect: ["project-kart-racer-3-h3", "project-kart-racer-3-summary"] },
  { question: "How does the game stop people cheating on the leaderboard?", expect: ["project-kart-racer-3-h4", "project-kart-racer-3-h0"] },
  { question: "How does he test his code?", expect: ["project-kart-racer-3-h2", "skills-quality", "role-novuna-personal-finance-ui-developer-1", "about-1", "about-2"] },
  { question: "Does he use Playwright for end-to-end testing?", expect: ["project-kart-racer-3", "skills-quality"] },
  { question: "How does he keep bundle size small?", expect: ["project-kart-racer-3-h1", "project-kart-racer-3-summary"] },
  { question: "Has he used AI or LLMs in a product?", expect: ["project-bin-day-h2", "project-post-game-clarity-h2", "project-ai-print-shop", "skills-ai"] },
  { question: "Does he use AI tools when coding?", expect: ["skills-ai", "about-intro"] },
  { question: "Does he use AI agents?", expect: ["skills-ai", "about-intro", "about-1"] },
  { question: "Does he use AI coding agents?", expect: ["about-1", "skills-ai"] },
  { question: "How does he keep code written with AI trustworthy?", expect: ["about-1", "about-intro"] },
  { question: "Can I download his CV?", expect: ["contact"] },
  { question: "Has he shipped something with real users outside work?", expect: ["project-bin-day-summary", "about-intro"] },
  { question: "What is Bin Day?", expect: ["project-bin-day"] },
  { question: "How does Bin Day avoid sending duplicate or wrong texts?", expect: ["project-bin-day-h3", "project-bin-day-h1"] },
  { question: "Has he scraped websites?", expect: ["project-bin-day-h0"] },
  { question: "Any sports or fitness projects?", expect: ["project-post-game-clarity"] },
  { question: "Has he worked with wearable or heart rate data?", expect: ["project-post-game-clarity"] },
  { question: "Has he built anything for travel?", expect: ["project-twoway"] },
  { question: "Which project finds a city for friends in different countries to meet?", expect: ["project-twoway"] },
  { question: "How does he keep API costs down?", expect: ["project-twoway-h0", "project-post-game-clarity-h2", "project-ai-print-shop-h0"] },
  { question: "Has he built an online shop?", expect: ["project-ai-print-shop"] },
  { question: "Has he taken card payments with Stripe?", expect: ["project-ai-print-shop"] },
  { question: "Which databases has he used?", expect: ["skills-backend", "project-kart-racer-3-stack", "project-bin-day-stack", "project-twoway-stack", "project-ai-print-shop-stack"] },
  { question: "Has he written C#?", expect: ["skills-backend", "role-wren-kitchens"] },
  { question: "Where did he study?", expect: ["education", "about-0"] },
  { question: "Does he have any cloud certifications?", expect: ["education"] },
  { question: "How can I contact him?", expect: ["contact"] },
  { question: "Is he looking for a job?", expect: ["contact"] },
  { question: "Has he worked in finance or banking?", expect: ["role-novuna-personal-finance", "about-0", "about-intro"] },
  { question: "Was he recognised by his team?", expect: ["role-novuna-personal-finance-ui-developer-2"] },
];

export const EVAL_THRESHOLDS = { hitAt1: 0.9, hitAt3: 0.94 } as const;

/** Questions this site can't answer: Ask should say so rather than show unrelated passages. */
export const offTopicQuestions = [
  "What's his favourite pizza?",
  "Who won the world cup?",
  "What is the capital of France?",
  "Does he speak Spanish?",
  "Can he juggle?",
  "What is his salary expectation?",
  "Is he married?",
  "What's the weather like today?",
  "Recommend a good film",
  "How tall is he?",
];
