import { GoogleGenAI, Type } from '@google/genai';
import type {
  AICareerRecommendation,
  AIJobAnalysisResult,
  AIResumeAnalysisResult,
  AISkillGapResult,
  RoadmapMonth,
  UserProfile,
  UserSkill,
} from '../src/types';

const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateJsonWithRetry<T>(
  promptContents: string | { parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> },
  systemInstruction: string,
  responseSchema: Record<string, unknown>
): Promise<T> {
  const ai = getGeminiClient();
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: promptContents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema,
        },
      });
      const text = response.text?.trim();
      if (!text) {
        throw new Error('Gemini returned an empty response.');
      }
      return JSON.parse(text) as T;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('NOT_FOUND') ||
        msg.includes('GEMINI_API_KEY')
      ) {
        throw err;
      }
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 800));
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Failed to generate AI response.');
}

function buildUserContext(profile: UserProfile | undefined, userSkills: UserSkill[]) {
  const technicalSkills = userSkills
    .filter((s) => s.category !== 'Communication')
    .map((s) => `${s.skillName} (${s.proficiency}, ${s.progress}%)`);
  const softSkills = userSkills
    .filter((s) => s.category === 'Communication')
    .map((s) => `${s.skillName} (${s.proficiency})`);

  return `
User Profile:
- Education: ${profile?.education || 'Not specified'}
- Degree & Branch: ${profile?.degree || ''} ${profile?.branch || ''}
- College: ${profile?.collegeName || 'Not specified'} (Graduation: ${profile?.graduationYear || 'N/A'})
- Interests: ${(profile?.interests || []).join(', ') || 'Not specified'}
- Experience: ${profile?.experience || 'Fresher / Student'}
- Career Preferences: ${profile?.careerPreferences || 'Open to matching engineering & tech roles'}
- Technical Skills: ${technicalSkills.join(', ') || 'None added yet'}
- Soft Skills: ${softSkills.join(', ') || 'None added yet'}
`.trim();
}

export async function generateCareerRecommendations(
  profile: UserProfile | undefined,
  userSkills: UserSkill[]
): Promise<AICareerRecommendation[]> {
  const context = buildUserContext(profile, userSkills);

  const schema = {
    type: Type.OBJECT,
    properties: {
      recommendations: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            careerTitle: { type: Type.STRING },
            jobDescription: { type: Type.STRING },
            requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            availableMatchingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            skillMatchPercentage: { type: Type.INTEGER },
            careerOpportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendedResources: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  url: { type: Type.STRING },
                },
                required: ['title', 'url'],
              },
            },
            whyRecommended: { type: Type.STRING },
          },
          required: [
            'careerTitle',
            'jobDescription',
            'requiredSkills',
            'availableMatchingSkills',
            'missingSkills',
            'skillMatchPercentage',
            'careerOpportunities',
            'recommendedResources',
            'whyRecommended',
          ],
        },
      },
    },
    required: ['recommendations'],
  };

  const result = await generateJsonWithRetry<{ recommendations: AICareerRecommendation[] }>(
    `Analyze this candidate and recommend 4 to 5 well-matched engineering/tech careers from roles such as RTL Design Engineer, VLSI Engineer, Embedded Systems Engineer, Electronics Engineer, Software Developer, Python Developer, Data Analyst, IoT Engineer, AI/ML Engineer, Hardware Design Engineer, and Testing Engineer.\n\n${context}`,
    'You are an expert technical career advisor for engineering and software graduates. Compute honest skillMatchPercentage (0-100) based on actual overlapping skills. Do NOT invent salary claims, hiring guarantees, or fake job vacancies. Provide genuine public learning resource URLs (e.g. https://nptel.ac.in/courses, https://hdlbits.01xz.net, https://react.dev/learn, https://docs.python.org/3/tutorial/, https://ocw.mit.edu, https://www.nand2tetris.org, https://www.freecodecamp.org/learn/).',
    schema
  );

  return result.recommendations ?? [];
}

export async function generateSkillGapAnalysis(
  selectedCareer: string,
  profile: UserProfile | undefined,
  userSkills: UserSkill[]
): Promise<AISkillGapResult> {
  const context = buildUserContext(profile, userSkills);

  const schema = {
    type: Type.OBJECT,
    properties: {
      selectedCareer: { type: Type.STRING },
      matchPercentage: { type: Type.INTEGER },
      existingSkills: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            skill: { type: Type.STRING },
            proficiency: { type: Type.STRING },
          },
          required: ['skill', 'proficiency'],
        },
      },
      missingSkills: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            skill: { type: Type.STRING },
            priority: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
            suggestedOrder: { type: Type.INTEGER },
            reason: { type: Type.STRING },
          },
          required: ['skill', 'priority', 'suggestedOrder', 'reason'],
        },
      },
      improvementPlan: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      estimatedTimelineWeeks: { type: Type.INTEGER },
    },
    required: [
      'selectedCareer',
      'matchPercentage',
      'existingSkills',
      'missingSkills',
      'improvementPlan',
      'estimatedTimelineWeeks',
    ],
  };

  return generateJsonWithRetry<AISkillGapResult>(
    `Target Career: ${selectedCareer}\n\n${context}\n\nPerform a detailed skill gap analysis comparing the candidate's current skills against what is required for ${selectedCareer}. Order missingSkills sequentially by suggestedOrder (1, 2, 3...) and give a concrete step-by-step improvementPlan.`,
    'You are a senior engineering mentor. Be realistic and specific about prerequisite learning order. Never invent salary numbers or fake vacancies.',
    schema
  );
}

export async function generateLearningRoadmap(
  careerTitle: string,
  monthsCount: number,
  profile: UserProfile | undefined,
  userSkills: UserSkill[]
): Promise<RoadmapMonth[]> {
  const context = buildUserContext(profile, userSkills);

  const schema = {
    type: Type.OBJECT,
    properties: {
      months: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            monthLabel: { type: Type.STRING },
            title: { type: Type.STRING },
            focus: { type: Type.STRING },
            topics: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            resources: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  url: { type: Type.STRING },
                },
                required: ['title', 'url'],
              },
            },
          },
          required: ['monthLabel', 'title', 'focus', 'topics', 'resources'],
        },
      },
    },
    required: ['months'],
  };

  const raw = await generateJsonWithRetry<{
    months: Array<{
      monthLabel: string;
      title: string;
      focus: string;
      topics: string[];
      resources: { title: string; url: string }[];
    }>;
  }>(
    `Create a personalized ${monthsCount}-month learning roadmap for "${careerTitle}". Tailor the starting depth to the user's current skills.\n\n${context}`,
    'You are a technical curriculum designer. Output practical monthly milestones with 3-4 actionable topics per month and real, genuine educational URLs (such as https://nptel.ac.in/courses, https://hdlbits.01xz.net, https://www.nand2tetris.org, https://ocw.mit.edu, https://docs.python.org/3/tutorial/, https://react.dev/learn, https://developer.mozilla.org, https://www.freecodecamp.org/learn).',
    schema
  );

  return (raw.months || []).map((m, idx) => ({
    id: `m-${idx + 1}`,
    monthLabel: m.monthLabel || `Month ${idx + 1}`,
    title: m.title,
    focus: m.focus,
    topics: (m.topics || []).map((t, tIdx) => ({
      id: `t-${idx + 1}-${tIdx + 1}`,
      title: t,
      completed: false,
    })),
    resources: (m.resources || []).filter(
      (r) => typeof r.url === 'string' && (r.url.startsWith('https://') || r.url.startsWith('http://'))
    ),
  }));
}

export async function analyzeJobDescription(
  jobDescription: string,
  profile: UserProfile | undefined,
  userSkills: UserSkill[]
): Promise<AIJobAnalysisResult> {
  const context = buildUserContext(profile, userSkills);

  const schema = {
    type: Type.OBJECT,
    properties: {
      jobTitle: { type: Type.STRING },
      requiredTechnicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
      requiredQualifications: { type: Type.ARRAY, items: { type: Type.STRING } },
      experienceRequirements: { type: Type.STRING },
      importantKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
      matchingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
      missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
      overallCompatibility: { type: Type.INTEGER },
      summaryAdvice: { type: Type.STRING },
    },
    required: [
      'jobTitle',
      'requiredTechnicalSkills',
      'requiredQualifications',
      'experienceRequirements',
      'importantKeywords',
      'matchingSkills',
      'missingSkills',
      'overallCompatibility',
      'summaryAdvice',
    ],
  };

  return generateJsonWithRetry<AIJobAnalysisResult>(
    `Analyze the following job description and compare it against the candidate profile.\n\nJob Description:\n${jobDescription.slice(0, 12000)}\n\n${context}`,
    'You are an engineering recruiter and skill alignment specialist. Extract exact technical requirements, qualifications, experience, ATS keywords, and honestly compare against the user profile.',
    schema
  );
}

export async function analyzeResume(
  payload: { pdfBase64?: string; resumeText?: string; targetRole?: string },
  profile: UserProfile | undefined,
  userSkills: UserSkill[]
): Promise<AIResumeAnalysisResult> {
  const context = buildUserContext(profile, userSkills);

  const schema = {
    type: Type.OBJECT,
    properties: {
      technicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
      education: { type: Type.ARRAY, items: { type: Type.STRING } },
      projects: { type: Type.ARRAY, items: { type: Type.STRING } },
      certifications: { type: Type.ARRAY, items: { type: Type.STRING } },
      experience: { type: Type.ARRAY, items: { type: Type.STRING } },
      missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
      suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
      overallReadinessNote: { type: Type.STRING },
    },
    required: [
      'technicalSkills',
      'education',
      'projects',
      'certifications',
      'experience',
      'missingKeywords',
      'suggestions',
      'overallReadinessNote',
    ],
  };

  const targetNote = payload.targetRole
    ? `Target Career Role: ${payload.targetRole}`
    : `Target Career Preferences: ${profile?.careerPreferences || 'General Engineering / Software Roles'}`;

  const promptText = `Extract structured sections from this resume (${targetNote}) and suggest concrete, high-impact improvements and missing keywords.\n\nCandidate Profile Context:\n${context}`;

  const contents = payload.pdfBase64
    ? {
        parts: [
          {
            inlineData: {
              mimeType: 'application/pdf',
              data: payload.pdfBase64,
            },
          },
          { text: promptText },
        ],
      }
    : `${promptText}\n\nResume Text:\n${(payload.resumeText || '').slice(0, 16000)}`;

  return generateJsonWithRetry<AIResumeAnalysisResult>(
    contents,
    'You are a technical resume reviewer. Extract skills, education, projects, certifications, and experience accurately from the uploaded document. Do not fabricate items not present in the resume. Suggest missing keywords relevant to the target role and actionable bullet-point improvements.',
    schema
  );
}
