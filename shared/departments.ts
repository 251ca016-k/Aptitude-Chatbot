export type DepartmentId =
  | 'cs-it'
  | 'commerce'
  | 'engineering'
  | 'arts-science'
  | 'mba'
  | 'general';

export type TopicId =
  | 'number-system'
  | 'percentage'
  | 'profit-loss'
  | 'probability'
  | 'simple-interest'
  | 'compound-interest'
  | 'problems-on-ages'
  | 'time-and-work'
  | 'time-speed-distance'
  | 'ratio-proportion'
  | 'average'
  | 'mixtures-allegations'
  | 'permutation-combination'
  | 'data-interpretation'
  | 'logical-reasoning'
  | 'cs-programming-tech'
  | 'commerce-accounting-finance'
  | 'engineering-tech-basics'
  | 'verbal-communication'
  | 'business-general-awareness';

export interface DepartmentDefinition {
  id: DepartmentId;
  code: string;
  name: string;
  description: string;
  domains: string[];
  topicIds: TopicId[];
}

export const DEPARTMENTS: DepartmentDefinition[] = [
  {
    id: 'cs-it',
    code: 'A',
    name: 'Computer Science and IT',
    description:
      'Quantitative aptitude, logical reasoning, coding fundamentals, DBMS, OS, and computer networks for software & IT placements.',
    domains: [
      'Quantitative Aptitude',
      'Logical Reasoning',
      'Programming Basics',
      'Technical MCQs',
      'Coding Fundamentals',
      'Computer Networks',
      'DBMS',
      'Operating Systems',
    ],
    topicIds: [
      'number-system',
      'percentage',
      'profit-loss',
      'probability',
      'simple-interest',
      'compound-interest',
      'problems-on-ages',
      'time-and-work',
      'time-speed-distance',
      'ratio-proportion',
      'average',
      'mixtures-allegations',
      'permutation-combination',
      'data-interpretation',
      'logical-reasoning',
      'cs-programming-tech',
    ],
  },
  {
    id: 'commerce',
    code: 'B',
    name: 'Commerce and B.Com',
    description:
      'Quantitative aptitude, accounting, business mathematics, financial aptitude, banking awareness, economics, and statistics.',
    domains: [
      'Quantitative Aptitude',
      'Accounting',
      'Business Mathematics',
      'Financial Aptitude',
      'Banking Awareness',
      'Economics Basics',
      'Business Statistics',
      'Profit and Loss',
    ],
    topicIds: [
      'percentage',
      'profit-loss',
      'simple-interest',
      'compound-interest',
      'ratio-proportion',
      'average',
      'data-interpretation',
      'number-system',
      'mixtures-allegations',
      'commerce-accounting-finance',
    ],
  },
  {
    id: 'engineering',
    code: 'C',
    name: 'Engineering',
    description:
      'Quantitative aptitude, engineering mathematics, mechanical & electrical basics, technical reasoning, and physics fundamentals.',
    domains: [
      'Quantitative Aptitude',
      'Engineering Mathematics',
      'Mechanical Engineering Basics',
      'Electrical Engineering Basics',
      'Technical Reasoning',
      'Physics Fundamentals',
    ],
    topicIds: [
      'number-system',
      'percentage',
      'probability',
      'time-and-work',
      'time-speed-distance',
      'ratio-proportion',
      'average',
      'permutation-combination',
      'data-interpretation',
      'logical-reasoning',
      'engineering-tech-basics',
    ],
  },
  {
    id: 'arts-science',
    code: 'D',
    name: 'Arts and Science',
    description:
      'General aptitude, logical reasoning, English communication, data interpretation, general knowledge, and fundamentals.',
    domains: [
      'General Aptitude',
      'Logical Reasoning',
      'English Communication',
      'Data Interpretation',
      'General Knowledge',
      'Subject-related Fundamentals',
    ],
    topicIds: [
      'number-system',
      'percentage',
      'profit-loss',
      'problems-on-ages',
      'ratio-proportion',
      'average',
      'data-interpretation',
      'logical-reasoning',
      'verbal-communication',
      'business-general-awareness',
    ],
  },
  {
    id: 'mba',
    code: 'E',
    name: 'MBA and Management',
    description:
      'Business aptitude, quantitative ability, verbal ability, data interpretation, logical reasoning, and business awareness.',
    domains: [
      'Business Aptitude',
      'Quantitative Ability',
      'Verbal Ability',
      'Data Interpretation',
      'Logical Reasoning',
      'Business Awareness',
    ],
    topicIds: [
      'percentage',
      'profit-loss',
      'probability',
      'simple-interest',
      'compound-interest',
      'time-and-work',
      'time-speed-distance',
      'ratio-proportion',
      'average',
      'mixtures-allegations',
      'permutation-combination',
      'data-interpretation',
      'logical-reasoning',
      'verbal-communication',
      'business-general-awareness',
    ],
  },
  {
    id: 'general',
    code: 'F',
    name: 'General Placement',
    description:
      'Complete campus placement readiness across quantitative aptitude, logical reasoning, verbal ability, and interview preparation.',
    domains: [
      'Quantitative Aptitude',
      'Logical Reasoning',
      'Verbal Ability',
      'Communication Skills',
      'Interview Preparation',
      'General Placement Tests',
    ],
    topicIds: [
      'number-system',
      'percentage',
      'profit-loss',
      'probability',
      'simple-interest',
      'compound-interest',
      'problems-on-ages',
      'time-and-work',
      'time-speed-distance',
      'ratio-proportion',
      'average',
      'mixtures-allegations',
      'permutation-combination',
      'data-interpretation',
      'logical-reasoning',
      'verbal-communication',
      'business-general-awareness',
    ],
  },
];

export const DEPARTMENT_MAP = Object.fromEntries(
  DEPARTMENTS.map((d) => [d.id, d])
) as Record<DepartmentId, DepartmentDefinition>;

export const CORE_APTITUDE_TOPIC_IDS: TopicId[] = [
  'number-system',
  'percentage',
  'profit-loss',
  'probability',
  'simple-interest',
  'compound-interest',
  'problems-on-ages',
  'time-and-work',
  'time-speed-distance',
  'ratio-proportion',
  'average',
  'mixtures-allegations',
  'permutation-combination',
  'data-interpretation',
];

export const DOMAIN_TOPIC_MAPPING: Record<string, TopicId[]> = {
  // CS & IT
  'Quantitative Aptitude': CORE_APTITUDE_TOPIC_IDS,
  'Logical Reasoning': ['logical-reasoning', 'number-system', 'problems-on-ages', 'data-interpretation'],
  'Programming Basics': ['cs-programming-tech', 'number-system', 'logical-reasoning'],
  'Technical MCQs': ['cs-programming-tech', 'logical-reasoning'],
  'Coding Fundamentals': ['cs-programming-tech', 'number-system', 'permutation-combination'],
  'Computer Networks': ['cs-programming-tech'],
  'DBMS': ['cs-programming-tech', 'data-interpretation'],
  'Operating Systems': ['cs-programming-tech'],
  // Commerce
  'Accounting': ['commerce-accounting-finance', 'percentage', 'profit-loss'],
  'Business Mathematics': ['percentage', 'profit-loss', 'simple-interest', 'compound-interest', 'ratio-proportion', 'average'],
  'Financial Aptitude': ['commerce-accounting-finance', 'simple-interest', 'compound-interest', 'percentage'],
  'Banking Awareness': ['commerce-accounting-finance', 'simple-interest', 'compound-interest'],
  'Economics Basics': ['commerce-accounting-finance', 'data-interpretation'],
  'Business Statistics': ['average', 'probability', 'data-interpretation', 'commerce-accounting-finance'],
  'Profit and Loss': ['profit-loss', 'percentage'],
  // Engineering
  'Engineering Mathematics': ['number-system', 'probability', 'permutation-combination', 'engineering-tech-basics'],
  'Mechanical Engineering Basics': ['engineering-tech-basics', 'time-speed-distance', 'time-and-work'],
  'Electrical Engineering Basics': ['engineering-tech-basics', 'ratio-proportion'],
  'Technical Reasoning': ['logical-reasoning', 'engineering-tech-basics', 'data-interpretation'],
  'Physics Fundamentals': ['engineering-tech-basics', 'time-speed-distance'],
  // Arts, MBA, General
  'General Aptitude': ['number-system', 'percentage', 'profit-loss', 'ratio-proportion', 'average', 'problems-on-ages'],
  'English Communication': ['verbal-communication'],
  'Verbal Ability': ['verbal-communication'],
  'Communication Skills': ['verbal-communication', 'business-general-awareness'],
  'Data Interpretation': ['data-interpretation', 'percentage', 'average', 'ratio-proportion'],
  'General Knowledge': ['business-general-awareness'],
  'Subject-related Fundamentals': ['logical-reasoning', 'data-interpretation', 'verbal-communication'],
  'Business Aptitude': ['profit-loss', 'percentage', 'data-interpretation', 'business-general-awareness'],
  'Quantitative Ability': CORE_APTITUDE_TOPIC_IDS,
  'Business Awareness': ['business-general-awareness', 'commerce-accounting-finance'],
  'Interview Preparation': ['business-general-awareness', 'verbal-communication', 'logical-reasoning'],
  'General Placement Tests': CORE_APTITUDE_TOPIC_IDS.concat(['logical-reasoning', 'verbal-communication']),
};
