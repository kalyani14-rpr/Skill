export type UserRole = 'user' | 'admin';

export type SkillCategory =
  | 'Programming'
  | 'Web Development'
  | 'Electronics'
  | 'VLSI'
  | 'Embedded Systems'
  | 'Data Science'
  | 'Communication';

export type ProficiencyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type CareerCategory =
  | 'VLSI and Semiconductor'
  | 'Embedded Systems'
  | 'Electronics and Communication'
  | 'Software Development'
  | 'Artificial Intelligence'
  | 'Data Science'
  | 'Internet of Things';

export type AssessmentCategory =
  | 'C Programming'
  | 'Python'
  | 'Digital Electronics'
  | 'Verilog'
  | 'Embedded Systems'
  | 'Java';

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  createdAt: string;
}

export interface UserProfile {
  userId: string;
  education: string;
  collegeName: string;
  degree: string;
  branch: string;
  graduationYear: string;
  interests: string[];
  experience: string;
  careerPreferences: string;
  bio: string;
  updatedAt: string;
}

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  description: string;
}

export interface UserSkill {
  id: string;
  userId: string;
  skillId: string;
  skillName: string;
  category: SkillCategory;
  proficiency: ProficiencyLevel;
  progress: number;
  updatedAt: string;
}

export interface Career {
  id: string;
  title: string;
  category: CareerCategory;
  overview: string;
  educationalRequirements: string;
  responsibilities: string[];
  learningRoadmapSummary: string[];
  relatedRoles: string[];
}

export interface CareerSkill {
  id: string;
  careerId: string;
  skillName: string;
  priority: 'Core' | 'Important' | 'Bonus';
}

export interface JobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  requiredSkills: string[];
  qualification: string;
  experience: string;
  category: CareerCategory;
  isInternship: boolean;
  applicationUrl: string;
  postedDate: string;
  isSample: boolean;
  description: string;
}

export interface Course {
  id: string;
  title: string;
  provider: string;
  url: string;
  category: string;
  skillsCovered: string[];
  level: ProficiencyLevel;
  duration: string;
}

export interface RoadmapTopic {
  id: string;
  title: string;
  completed: boolean;
}

export interface RoadmapMonth {
  id: string;
  monthLabel: string;
  title: string;
  focus: string;
  topics: RoadmapTopic[];
  resources: { title: string; url: string }[];
}

export interface RoadmapGoal {
  id: string;
  text: string;
  completed: boolean;
}

export interface LearningRoadmap {
  id: string;
  userId: string;
  careerTitle: string;
  createdAt: string;
  updatedAt: string;
  months: RoadmapMonth[];
  customGoals: RoadmapGoal[];
}

export interface AssessmentQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Assessment {
  id: string;
  category: AssessmentCategory;
  title: string;
  description: string;
  durationMinutes: number;
  questions: AssessmentQuestion[];
}

export interface AssessmentPublic {
  id: string;
  category: AssessmentCategory;
  title: string;
  description: string;
  durationMinutes: number;
  questionCount: number;
  questions: {
    id: string;
    question: string;
    options: string[];
  }[];
}

export interface AssessmentResult {
  id: string;
  userId: string;
  assessmentId: string;
  category: AssessmentCategory;
  score: number;
  totalQuestions: number;
  percentage: number;
  skillLevel: ProficiencyLevel;
  answers: {
    questionId: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }[];
  completedAt: string;
}

export interface SavedJob {
  id: string;
  userId: string;
  jobId: string;
  savedAt: string;
}

export interface RecentActivity {
  id: string;
  userId: string;
  type: 'skill' | 'career' | 'roadmap' | 'assessment' | 'resume' | 'job' | 'profile';
  title: string;
  detail: string;
  timestamp: string;
}

export interface AICareerRecommendation {
  careerTitle: string;
  jobDescription: string;
  requiredSkills: string[];
  availableMatchingSkills: string[];
  missingSkills: string[];
  skillMatchPercentage: number;
  careerOpportunities: string[];
  recommendedResources: { title: string; url: string }[];
  whyRecommended: string;
}

export interface AISkillGapResult {
  selectedCareer: string;
  matchPercentage: number;
  existingSkills: { skill: string; proficiency: string }[];
  missingSkills: {
    skill: string;
    priority: 'High' | 'Medium' | 'Low';
    suggestedOrder: number;
    reason: string;
  }[];
  improvementPlan: string[];
  estimatedTimelineWeeks: number;
}

export interface AIJobAnalysisResult {
  jobTitle: string;
  requiredTechnicalSkills: string[];
  requiredQualifications: string[];
  experienceRequirements: string;
  importantKeywords: string[];
  matchingSkills: string[];
  missingSkills: string[];
  overallCompatibility: number;
  summaryAdvice: string;
}

export interface AIResumeAnalysisResult {
  technicalSkills: string[];
  education: string[];
  projects: string[];
  certifications: string[];
  experience: string[];
  missingKeywords: string[];
  suggestions: string[];
  overallReadinessNote: string;
}
