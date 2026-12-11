import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  addActivity,
  loadDb,
  saveDb,
  setUserRole,
  toPublicUser,
  verifyScryptPassword,
} from './server/db';
import { hashPassword } from './server/seed';
import {
  analyzeJobDescription,
  analyzeResume,
  generateCareerRecommendations,
  generateLearningRoadmap,
  generateSkillGapAnalysis,
} from './server/gemini';
import type {
  AssessmentCategory,
  CareerCategory,
  ProficiencyLevel,
  SkillCategory,
} from './src/types';

const PORT = 3000;
const TOKEN_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface TokenPayload {
  userId: string;
  role: 'user' | 'admin';
  exp: number;
}

function signToken(payload: TokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as TokenPayload;
    if (!parsed.userId || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  authUser?: {
    id: string;
    role: 'user' | 'admin';
    email: string;
    fullName: string;
  };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
    return;
  }
  const db = loadDb();
  const user = db.users.find((u) => u.id === payload.userId);
  if (!user) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }
  req.authUser = {
    id: user.id,
    role: user.role,
    email: user.email,
    fullName: user.fullName,
  };
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.authUser?.role !== 'admin') {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    next();
  });
}

function cleanStr(val: unknown, maxLen = 200): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function isSafeHttpUrl(url: string): boolean {
  if (url === '#sample-application-preview') return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function issueSessionForUser(userId: string) {
  const db = loadDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;
  const token = signToken({
    userId: user.id,
    role: user.role,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  });
  const profile = db.userProfiles.find((p) => p.userId === user.id) ?? null;
  return {
    token,
    user: toPublicUser(user),
    profile,
  };
}

function computeProfileCompletion(
  user: { fullName: string; email: string },
  profile: ReturnType<typeof loadDb>['userProfiles'][number] | undefined,
  skillCount: number
): number {
  let score = 0;
  if (user.fullName) score += 12;
  if (user.email) score += 10;
  if (profile?.education) score += 12;
  if (profile?.collegeName) score += 12;
  if (profile?.degree) score += 10;
  if (profile?.branch) score += 10;
  if (profile?.graduationYear) score += 8;
  if (profile?.interests && profile.interests.length > 0) score += 8;
  if (profile?.experience) score += 6;
  if (profile?.careerPreferences) score += 6;
  if (skillCount >= 3) score += 6;
  return Math.min(100, score);
}

async function startServer() {
  loadDb();
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'Skill2Career' });
  });

  // ── AUTH ROUTES ──────────────────────────────────────────────
  app.post('/api/auth/register', (req, res) => {
    const fullName = cleanStr(req.body?.fullName, 100);
    const email = cleanStr(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const education = cleanStr(req.body?.education, 100);
    const collegeName = cleanStr(req.body?.collegeName, 160);
    const degree = cleanStr(req.body?.degree, 100);
    const branch = cleanStr(req.body?.branch, 120);
    const graduationYear = cleanStr(req.body?.graduationYear, 12);

    if (!fullName || fullName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }
    if (!education || !collegeName || !degree || !branch || !graduationYear) {
      res.status(400).json({ error: 'All education and academic fields are required.' });
      return;
    }

    const db = loadDb();
    if (db.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const userId = `usr-${crypto.randomUUID()}`;

    db.users.push({
      id: userId,
      email,
      passwordHash: hashPassword(password),
      fullName,
      role: 'user',
      createdAt: now,
    });

    db.userProfiles.push({
      userId,
      education,
      collegeName,
      degree,
      branch,
      graduationYear,
      interests: [],
      experience: '',
      careerPreferences: '',
      bio: '',
      updatedAt: now,
    });

    saveDb();
    addActivity(userId, 'profile', 'Created Skill2Career Account', `${degree} in ${branch}`);

    const session = issueSessionForUser(userId);
    res.status(201).json(session);
  });

  app.post('/api/auth/login', (req, res) => {
    const email = cleanStr(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const db = loadDb();
    const user = db.users.find((u) => u.email === email);
    if (!user || !verifyScryptPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const session = issueSessionForUser(user.id);
    res.json(session);
  });

  app.post('/api/auth/demo', (_req, res) => {
    const db = loadDb();
    const demoUser = db.users.find((u) => u.email === 'student@skill2career.demo');
    if (!demoUser) {
      res.status(404).json({ error: 'Demo student profile is not available.' });
      return;
    }
    const session = issueSessionForUser(demoUser.id);
    res.json(session);
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const email = cleanStr(req.body?.email, 160).toLowerCase();
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.email === email);
    if (!user) {
      // Do not reveal account absence abruptly while still helping demo testing
      res.json({
        message: 'If an account matches this email, a 6-digit recovery code has been generated.',
      });
      return;
    }

    const resetCode = String(crypto.randomInt(100000, 999999));
    user.resetCodeHash = hashPassword(resetCode);
    user.resetExpiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    saveDb();

    res.json({
      message: 'A 6-digit password reset code has been generated (valid for 15 minutes).',
      demoResetCode: resetCode,
    });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const email = cleanStr(req.body?.email, 160).toLowerCase();
    const code = cleanStr(req.body?.code, 12);
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!isValidEmail(email) || !code || newPassword.length < 8) {
      res.status(400).json({
        error: 'Valid email, 6-digit code, and a new password (8+ chars) are required.',
      });
      return;
    }

    const db = loadDb();
    const user = db.users.find((u) => u.email === email);
    if (
      !user ||
      !user.resetCodeHash ||
      !user.resetExpiresAt ||
      new Date(user.resetExpiresAt).getTime() < Date.now() ||
      !verifyScryptPassword(code, user.resetCodeHash)
    ) {
      res.status(400).json({ error: 'Invalid or expired reset code.' });
      return;
    }

    user.passwordHash = hashPassword(newPassword);
    delete user.resetCodeHash;
    delete user.resetExpiresAt;
    saveDb();

    res.json({ message: 'Password updated successfully. You can now log in.' });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const profile = db.userProfiles.find((p) => p.userId === user.id) ?? null;
    res.json({ user: toPublicUser(user), profile });
  });

  // ── PROFILE & DASHBOARD ──────────────────────────────────────
  app.put('/api/profile', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const fullName = cleanStr(req.body?.fullName, 100);
    if (fullName.length >= 2) {
      user.fullName = fullName;
    }

    let profile = db.userProfiles.find((p) => p.userId === user.id);
    const now = new Date().toISOString();
    const rawInterests = Array.isArray(req.body?.interests) ? req.body.interests : [];
    const interests = rawInterests
      .filter((x: unknown): x is string => typeof x === 'string')
      .map((x: string) => x.trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 12);

    const updatedFields = {
      userId: user.id,
      education: cleanStr(req.body?.education, 100) || profile?.education || '',
      collegeName: cleanStr(req.body?.collegeName, 160) || profile?.collegeName || '',
      degree: cleanStr(req.body?.degree, 100) || profile?.degree || '',
      branch: cleanStr(req.body?.branch, 120) || profile?.branch || '',
      graduationYear: cleanStr(req.body?.graduationYear, 12) || profile?.graduationYear || '',
      interests: rawInterests.length > 0 ? interests : profile?.interests || [],
      experience: cleanStr(req.body?.experience, 800),
      careerPreferences: cleanStr(req.body?.careerPreferences, 500),
      bio: cleanStr(req.body?.bio, 600),
      updatedAt: now,
    };

    if (!profile) {
      profile = updatedFields;
      db.userProfiles.push(profile);
    } else {
      Object.assign(profile, updatedFields);
    }

    saveDb();
    addActivity(user.id, 'profile', 'Updated Profile & Preferences', `${profile.degree} · ${profile.branch}`);
    res.json({ user: toPublicUser(user), profile });
  });

  app.get('/api/dashboard', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const userId = req.authUser!.id;
    const user = db.users.find((u) => u.id === userId)!;
    const profile = db.userProfiles.find((p) => p.userId === userId);
    const userSkills = db.userSkills.filter((s) => s.userId === userId);
    const userSkillNames = new Set(userSkills.map((s) => s.skillName.toLowerCase()));

    // Compute career matches deterministically from CareerSkills + UserSkills
    const careerMatches = db.careers
      .map((career) => {
        const reqSkills = db.careerSkills.filter((cs) => cs.careerId === career.id);
        const matched = reqSkills.filter((rs) => userSkillNames.has(rs.skillName.toLowerCase()));
        const matchPct = reqSkills.length
          ? Math.round((matched.length / reqSkills.length) * 100)
          : 0;
        return {
          careerId: career.id,
          careerTitle: career.title,
          category: career.category,
          matchPercentage: matchPct,
          matchedCount: matched.length,
          requiredCount: reqSkills.length,
        };
      })
      .sort((a, b) => b.matchPercentage - a.matchPercentage);

    const topMatch = careerMatches[0]?.matchPercentage ?? 0;
    const recommendedCareersCount = careerMatches.filter((c) => c.matchPercentage >= 25).length || Math.min(3, careerMatches.length);

    // Job matches
    const jobMatches = db.jobs.filter((job) =>
      job.requiredSkills.some((sk) => userSkillNames.has(sk.toLowerCase()))
    );

    // Learning progress from roadmaps
    const roadmaps = db.learningRoadmaps.filter((rm) => rm.userId === userId);
    let totalTopics = 0;
    let completedTopics = 0;
    for (const rm of roadmaps) {
      for (const m of rm.months) {
        totalTopics += m.topics.length;
        completedTopics += m.topics.filter((t) => t.completed).length;
      }
    }
    const learningProgress = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

    // Skill category chart breakdown
    const categories: SkillCategory[] = [
      'Programming',
      'Web Development',
      'Electronics',
      'VLSI',
      'Embedded Systems',
      'Data Science',
      'Communication',
    ];
    const skillsByCategory = categories.map((cat) => {
      const items = userSkills.filter((s) => s.category === cat);
      const avg = items.length
        ? Math.round(items.reduce((sum, x) => sum + x.progress, 0) / items.length)
        : 0;
      return { category: cat, count: items.length, avgProgress: avg };
    });

    const assessmentResults = db.assessmentResults
      .filter((r) => r.userId === userId)
      .slice(0, 10);

    const recentActivities = db.recentActivities
      .filter((a) => a.userId === userId)
      .slice(0, 8);

    res.json({
      profileCompletion: computeProfileCompletion(user, profile, userSkills.length),
      totalSkills: userSkills.length,
      recommendedCareersCount,
      recommendedJobsCount: jobMatches.length,
      topSkillMatchPercentage: topMatch,
      learningProgress,
      completedTopics,
      totalTopics,
      careerMatches: careerMatches.slice(0, 6),
      skillsByCategory,
      assessmentResults,
      recentActivities,
      savedJobsCount: db.savedJobs.filter((sj) => sj.userId === userId).length,
    });
  });

  // ── SKILL MANAGEMENT ─────────────────────────────────────────
  app.get('/api/skills/catalog', (_req, res) => {
    const db = loadDb();
    res.json({ skills: db.skills });
  });

  app.get('/api/user-skills', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const items = db.userSkills.filter((s) => s.userId === req.authUser!.id);
    res.json({ skills: items });
  });

  app.post('/api/user-skills', requireAuth, (req: AuthedRequest, res) => {
    const skillName = cleanStr(req.body?.skillName, 80);
    const category = cleanStr(req.body?.category, 40) as SkillCategory;
    const proficiency = cleanStr(req.body?.proficiency, 20) as ProficiencyLevel;
    const skillId = cleanStr(req.body?.skillId, 60);

    const validCategories: SkillCategory[] = [
      'Programming',
      'Web Development',
      'Electronics',
      'VLSI',
      'Embedded Systems',
      'Data Science',
      'Communication',
    ];
    const validProficiencies: ProficiencyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

    if (!skillName || !validCategories.includes(category) || !validProficiencies.includes(proficiency)) {
      res.status(400).json({ error: 'Valid skill name, category, and proficiency are required.' });
      return;
    }

    const db = loadDb();
    const userId = req.authUser!.id;
    const existing = db.userSkills.find(
      (s) => s.userId === userId && s.skillName.toLowerCase() === skillName.toLowerCase()
    );
    if (existing) {
      res.status(409).json({ error: `"${skillName}" is already in your skill list.` });
      return;
    }

    const defaultProgress =
      proficiency === 'Advanced' ? 85 : proficiency === 'Intermediate' ? 60 : 30;
    const rawProgress = Number(req.body?.progress);
    const progress =
      Number.isFinite(rawProgress) && rawProgress >= 0 && rawProgress <= 100
        ? Math.round(rawProgress)
        : defaultProgress;

    const newUserSkill = {
      id: `us-${crypto.randomUUID()}`,
      userId,
      skillId: skillId || `custom-${crypto.randomBytes(4).toString('hex')}`,
      skillName,
      category,
      proficiency,
      progress,
      updatedAt: new Date().toISOString(),
    };

    db.userSkills.push(newUserSkill);
    saveDb();
    addActivity(userId, 'skill', `Added ${skillName}`, `${category} · ${proficiency} (${progress}%)`);
    res.status(201).json({ skill: newUserSkill });
  });

  app.put('/api/user-skills/:id', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const item = db.userSkills.find(
      (s) => s.id === req.params.id && s.userId === req.authUser!.id
    );
    if (!item) {
      res.status(404).json({ error: 'Skill entry not found.' });
      return;
    }

    const proficiency = cleanStr(req.body?.proficiency, 20) as ProficiencyLevel;
    const validProficiencies: ProficiencyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
    if (proficiency && validProficiencies.includes(proficiency)) {
      item.proficiency = proficiency;
    }

    const rawProgress = Number(req.body?.progress);
    if (Number.isFinite(rawProgress) && rawProgress >= 0 && rawProgress <= 100) {
      item.progress = Math.round(rawProgress);
    }

    item.updatedAt = new Date().toISOString();
    saveDb();
    addActivity(req.authUser!.id, 'skill', `Updated ${item.skillName}`, `${item.proficiency} (${item.progress}%)`);
    res.json({ skill: item });
  });

  app.delete('/api/user-skills/:id', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const idx = db.userSkills.findIndex(
      (s) => s.id === req.params.id && s.userId === req.authUser!.id
    );
    if (idx === -1) {
      res.status(404).json({ error: 'Skill entry not found.' });
      return;
    }
    const [removed] = db.userSkills.splice(idx, 1);
    saveDb();
    addActivity(req.authUser!.id, 'skill', `Removed ${removed.skillName}`, removed.category);
    res.json({ deleted: true });
  });

  // ── GEMINI AI ROUTES ─────────────────────────────────────────
  app.post('/api/ai/career-recommendations', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const db = loadDb();
      const userId = req.authUser!.id;
      const profile = db.userProfiles.find((p) => p.userId === userId);
      const userSkills = db.userSkills.filter((s) => s.userId === userId);
      const recommendations = await generateCareerRecommendations(profile, userSkills);
      addActivity(
        userId,
        'career',
        'Generated AI Career Recommendations',
        `Top role: ${recommendations[0]?.careerTitle || 'Analyzed'}`
      );
      res.json({ recommendations });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI career analysis failed.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/ai/skill-gap', requireAuth, async (req: AuthedRequest, res) => {
    const selectedCareer = cleanStr(req.body?.selectedCareer, 120);
    if (!selectedCareer) {
      res.status(400).json({ error: 'Please select a target career role.' });
      return;
    }
    try {
      const db = loadDb();
      const userId = req.authUser!.id;
      const profile = db.userProfiles.find((p) => p.userId === userId);
      const userSkills = db.userSkills.filter((s) => s.userId === userId);
      const analysis = await generateSkillGapAnalysis(selectedCareer, profile, userSkills);
      addActivity(
        userId,
        'career',
        `Analyzed Skill Gap for ${selectedCareer}`,
        `${analysis.matchPercentage}% current readiness`
      );
      res.json({ analysis });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Skill gap analysis failed.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/ai/learning-roadmap', requireAuth, async (req: AuthedRequest, res) => {
    const careerTitle = cleanStr(req.body?.careerTitle, 120);
    const monthsCount = Math.min(12, Math.max(3, Number(req.body?.monthsCount) || 6));
    if (!careerTitle) {
      res.status(400).json({ error: 'Please specify a target career for the roadmap.' });
      return;
    }
    try {
      const db = loadDb();
      const userId = req.authUser!.id;
      const profile = db.userProfiles.find((p) => p.userId === userId);
      const userSkills = db.userSkills.filter((s) => s.userId === userId);
      const months = await generateLearningRoadmap(careerTitle, monthsCount, profile, userSkills);
      const now = new Date().toISOString();
      const roadmap = {
        id: `rm-${crypto.randomUUID()}`,
        userId,
        careerTitle,
        createdAt: now,
        updatedAt: now,
        months,
        customGoals: [],
      };
      db.learningRoadmaps.unshift(roadmap);
      saveDb();
      addActivity(userId, 'roadmap', `Generated ${monthsCount}-Month Roadmap`, careerTitle);
      res.status(201).json({ roadmap });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Roadmap generation failed.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/ai/job-analyze', requireAuth, async (req: AuthedRequest, res) => {
    const jobDescription = cleanStr(req.body?.jobDescription, 12000);
    if (jobDescription.length < 30) {
      res.status(400).json({ error: 'Please paste a job description (at least 30 characters).' });
      return;
    }
    try {
      const db = loadDb();
      const userId = req.authUser!.id;
      const profile = db.userProfiles.find((p) => p.userId === userId);
      const userSkills = db.userSkills.filter((s) => s.userId === userId);
      const analysis = await analyzeJobDescription(jobDescription, profile, userSkills);
      addActivity(
        userId,
        'job',
        `Analyzed JD: ${analysis.jobTitle}`,
        `${analysis.overallCompatibility}% compatibility`
      );
      res.json({ analysis });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Job description analysis failed.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/ai/resume-analyze', requireAuth, async (req: AuthedRequest, res) => {
    const pdfBase64 = typeof req.body?.pdfBase64 === 'string' ? req.body.pdfBase64 : '';
    const resumeText = cleanStr(req.body?.resumeText, 16000);
    const targetRole = cleanStr(req.body?.targetRole, 120);

    if (!pdfBase64 && resumeText.length < 40) {
      res.status(400).json({ error: 'Please upload a PDF resume or paste your resume text.' });
      return;
    }
    if (pdfBase64 && pdfBase64.length > 8_500_000) {
      res.status(413).json({ error: 'PDF file is too large. Please keep resumes under 6 MB.' });
      return;
    }

    try {
      const db = loadDb();
      const userId = req.authUser!.id;
      const profile = db.userProfiles.find((p) => p.userId === userId);
      const userSkills = db.userSkills.filter((s) => s.userId === userId);
      const analysis = await analyzeResume(
        {
          pdfBase64: pdfBase64 || undefined,
          resumeText: resumeText || undefined,
          targetRole: targetRole || undefined,
        },
        profile,
        userSkills
      );
      addActivity(
        userId,
        'resume',
        'Analyzed Resume Privately',
        `${analysis.technicalSkills.length} technical skills detected`
      );
      res.json({ analysis });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Resume analysis failed.';
      res.status(502).json({ error: message });
    }
  });

  // ── LEARNING ROADMAPS CRUD ───────────────────────────────────
  app.get('/api/roadmaps', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const roadmaps = db.learningRoadmaps.filter((r) => r.userId === req.authUser!.id);
    res.json({ roadmaps });
  });

  app.patch('/api/roadmaps/:id/topic', requireAuth, (req: AuthedRequest, res) => {
    const monthId = cleanStr(req.body?.monthId, 60);
    const topicId = cleanStr(req.body?.topicId, 60);
    const completed = Boolean(req.body?.completed);

    const db = loadDb();
    const roadmap = db.learningRoadmaps.find(
      (r) => r.id === req.params.id && r.userId === req.authUser!.id
    );
    if (!roadmap) {
      res.status(404).json({ error: 'Roadmap not found.' });
      return;
    }

    const month = roadmap.months.find((m) => m.id === monthId);
    const topic = month?.topics.find((t) => t.id === topicId);
    if (!topic) {
      res.status(404).json({ error: 'Topic not found.' });
      return;
    }

    topic.completed = completed;
    roadmap.updatedAt = new Date().toISOString();
    saveDb();
    res.json({ roadmap });
  });

  app.post('/api/roadmaps/:id/goal', requireAuth, (req: AuthedRequest, res) => {
    const text = cleanStr(req.body?.text, 200);
    if (text.length < 3) {
      res.status(400).json({ error: 'Goal text must be at least 3 characters.' });
      return;
    }
    const db = loadDb();
    const roadmap = db.learningRoadmaps.find(
      (r) => r.id === req.params.id && r.userId === req.authUser!.id
    );
    if (!roadmap) {
      res.status(404).json({ error: 'Roadmap not found.' });
      return;
    }
    roadmap.customGoals.push({
      id: `goal-${crypto.randomUUID()}`,
      text,
      completed: false,
    });
    roadmap.updatedAt = new Date().toISOString();
    saveDb();
    res.status(201).json({ roadmap });
  });

  app.patch('/api/roadmaps/:id/goal/:goalId', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const roadmap = db.learningRoadmaps.find(
      (r) => r.id === req.params.id && r.userId === req.authUser!.id
    );
    if (!roadmap) {
      res.status(404).json({ error: 'Roadmap not found.' });
      return;
    }
    const goal = roadmap.customGoals.find((g) => g.id === req.params.goalId);
    if (!goal) {
      res.status(404).json({ error: 'Goal not found.' });
      return;
    }
    goal.completed = Boolean(req.body?.completed);
    roadmap.updatedAt = new Date().toISOString();
    saveDb();
    res.json({ roadmap });
  });

  app.delete('/api/roadmaps/:id/goal/:goalId', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const roadmap = db.learningRoadmaps.find(
      (r) => r.id === req.params.id && r.userId === req.authUser!.id
    );
    if (!roadmap) {
      res.status(404).json({ error: 'Roadmap not found.' });
      return;
    }
    roadmap.customGoals = roadmap.customGoals.filter((g) => g.id !== req.params.goalId);
    roadmap.updatedAt = new Date().toISOString();
    saveDb();
    res.json({ roadmap });
  });

  app.delete('/api/roadmaps/:id', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const idx = db.learningRoadmaps.findIndex(
      (r) => r.id === req.params.id && r.userId === req.authUser!.id
    );
    if (idx === -1) {
      res.status(404).json({ error: 'Roadmap not found.' });
      return;
    }
    db.learningRoadmaps.splice(idx, 1);
    saveDb();
    res.json({ deleted: true });
  });

  // ── CAREER EXPLORER, JOBS, COURSES ───────────────────────────
  app.get('/api/careers', (_req, res) => {
    const db = loadDb();
    const careers = db.careers.map((c) => ({
      ...c,
      skills: db.careerSkills.filter((cs) => cs.careerId === c.id),
    }));
    res.json({ careers });
  });

  app.get('/api/jobs', (req, res) => {
    const db = loadDb();
    const search = cleanStr(req.query.q, 100).toLowerCase();
    const location = cleanStr(req.query.location, 80).toLowerCase();
    const skill = cleanStr(req.query.skill, 80).toLowerCase();
    const experience = cleanStr(req.query.experience, 60).toLowerCase();
    const category = cleanStr(req.query.category, 80).toLowerCase();
    const internship = cleanStr(req.query.internship, 20).toLowerCase();

    const filtered = db.jobs.filter((job) => {
      if (
        search &&
        !job.title.toLowerCase().includes(search) &&
        !job.company.toLowerCase().includes(search) &&
        !job.requiredSkills.some((s) => s.toLowerCase().includes(search))
      ) {
        return false;
      }
      if (location && location !== 'all' && !job.location.toLowerCase().includes(location)) {
        return false;
      }
      if (skill && skill !== 'all' && !job.requiredSkills.some((s) => s.toLowerCase().includes(skill))) {
        return false;
      }
      if (experience && experience !== 'all' && !job.experience.toLowerCase().includes(experience)) {
        return false;
      }
      if (category && category !== 'all' && job.category.toLowerCase() !== category) {
        return false;
      }
      if (internship === 'only' && !job.isInternship) return false;
      if (internship === 'fulltime' && job.isInternship) return false;
      return true;
    });

    res.json({ jobs: filtered });
  });

  app.get('/api/saved-jobs', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const saved = db.savedJobs.filter((s) => s.userId === req.authUser!.id);
    res.json({ savedJobIds: saved.map((s) => s.jobId) });
  });

  app.post('/api/saved-jobs/:jobId', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const jobId = cleanStr(req.params.jobId, 80);
    const job = db.jobs.find((j) => j.id === jobId);
    if (!job) {
      res.status(404).json({ error: 'Job listing not found.' });
      return;
    }
    const userId = req.authUser!.id;
    const existingIdx = db.savedJobs.findIndex((s) => s.userId === userId && s.jobId === jobId);
    let saved = false;
    if (existingIdx >= 0) {
      db.savedJobs.splice(existingIdx, 1);
      saved = false;
    } else {
      db.savedJobs.push({
        id: `sj-${crypto.randomUUID()}`,
        userId,
        jobId,
        savedAt: new Date().toISOString(),
      });
      saved = true;
      addActivity(userId, 'job', `Saved Job: ${job.title}`, job.company);
    }
    saveDb();
    res.json({ saved, savedJobIds: db.savedJobs.filter((s) => s.userId === userId).map((s) => s.jobId) });
  });

  app.get('/api/courses', (_req, res) => {
    const db = loadDb();
    res.json({ courses: db.courses });
  });

  // ── SKILL ASSESSMENTS ────────────────────────────────────────
  app.get('/api/assessments', (_req, res) => {
    const db = loadDb();
    const publicAssessments = db.assessments.map((a) => ({
      id: a.id,
      category: a.category,
      title: a.title,
      description: a.description,
      durationMinutes: a.durationMinutes,
      questionCount: a.questions.length,
      questions: a.questions.map((q) => ({
        id: q.id,
        question: q.question,
        options: q.options,
      })),
    }));
    res.json({ assessments: publicAssessments });
  });

  app.post('/api/assessments/:id/submit', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const assessment = db.assessments.find((a) => a.id === req.params.id);
    if (!assessment) {
      res.status(404).json({ error: 'Assessment not found.' });
      return;
    }

    const answersMap =
      req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};

    let score = 0;
    const evaluated = assessment.questions.map((q) => {
      const selected = Number(answersMap[q.id]);
      const isCorrect = Number.isInteger(selected) && selected === q.correctIndex;
      if (isCorrect) score += 1;
      return {
        questionId: q.id,
        selectedIndex: Number.isInteger(selected) ? selected : -1,
        correctIndex: q.correctIndex,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const totalQuestions = assessment.questions.length || 1;
    const percentage = Math.round((score / totalQuestions) * 100);
    const skillLevel: ProficiencyLevel =
      percentage >= 80 ? 'Advanced' : percentage >= 50 ? 'Intermediate' : 'Beginner';

    const result = {
      id: `ar-${crypto.randomUUID()}`,
      userId: req.authUser!.id,
      assessmentId: assessment.id,
      category: assessment.category,
      score,
      totalQuestions,
      percentage,
      skillLevel,
      answers: evaluated,
      completedAt: new Date().toISOString(),
    };

    db.assessmentResults.unshift(result);
    saveDb();
    addActivity(
      req.authUser!.id,
      'assessment',
      `Completed ${assessment.category} Quiz`,
      `Scored ${percentage}% (${score}/${totalQuestions}) · ${skillLevel}`
    );

    res.status(201).json({ result });
  });

  app.get('/api/assessment-results', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const results = db.assessmentResults.filter((r) => r.userId === req.authUser!.id);
    res.json({ results });
  });

  // ── ADMIN ACCESS & MANAGEMENT ────────────────────────────────
  app.get('/api/admin/status', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const envPasscodeConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const isClaimed = Boolean(db.adminConfig.claimedHash);
    res.json({
      isAdmin: req.authUser!.role === 'admin',
      envPasscodeConfigured,
      isClaimed,
      claimedByEmail: db.adminConfig.claimedByEmail || null,
    });
  });

  app.post('/api/admin/claim', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(409).json({
        error: 'An admin passcode is already configured in server environment settings.',
      });
      return;
    }
    if (db.adminConfig.claimedHash) {
      res.status(409).json({
        error: 'Admin access has already been claimed. Please enter the admin passcode.',
      });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 8 || passcode.length > 128) {
      res.status(400).json({ error: 'Admin passcode must be between 8 and 128 characters.' });
      return;
    }

    db.adminConfig.claimedHash = hashPassword(passcode);
    db.adminConfig.claimedByEmail = req.authUser!.email;
    setUserRole(req.authUser!.id, 'admin');
    saveDb();

    const session = issueSessionForUser(req.authUser!.id);
    res.json({ message: 'Admin access claimed and activated.', ...session });
  });

  app.post('/api/admin/unlock', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Admin passcode is required.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    let authorized = false;

    if (envPasscode) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPasscode);
      authorized = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else if (db.adminConfig.claimedHash) {
      authorized = verifyScryptPassword(passcode, db.adminConfig.claimedHash);
    } else {
      res.status(400).json({ error: 'No admin passcode has been claimed yet.' });
      return;
    }

    if (!authorized) {
      res.status(403).json({ error: 'Invalid admin passcode.' });
      return;
    }

    setUserRole(req.authUser!.id, 'admin');
    const session = issueSessionForUser(req.authUser!.id);
    res.json({ message: 'Admin privileges granted.', ...session });
  });

  app.get('/api/admin/overview', requireAdmin, (_req: AuthedRequest, res) => {
    const db = loadDb();
    res.json({
      stats: {
        totalUsers: db.users.length,
        totalCareers: db.careers.length,
        totalSkills: db.skills.length,
        totalCourses: db.courses.length,
        totalJobs: db.jobs.length,
        totalAssessments: db.assessments.length,
        totalAssessmentAttempts: db.assessmentResults.length,
      },
      users: db.users.map((u) => {
        const profile = db.userProfiles.find((p) => p.userId === u.id);
        return {
          ...toPublicUser(u),
          collegeName: profile?.collegeName || '',
          branch: profile?.branch || '',
          graduationYear: profile?.graduationYear || '',
        };
      }),
      careers: db.careers,
      skills: db.skills,
      courses: db.courses,
      jobs: db.jobs,
      assessments: db.assessments.map((a) => ({
        id: a.id,
        category: a.category,
        title: a.title,
        durationMinutes: a.durationMinutes,
        questionCount: a.questions.length,
      })),
    });
  });

  app.patch('/api/admin/users/:id/role', requireAdmin, (req: AuthedRequest, res) => {
    const role = cleanStr(req.body?.role, 20);
    if (role !== 'user' && role !== 'admin') {
      res.status(400).json({ error: 'Role must be user or admin.' });
      return;
    }
    const updated = setUserRole(req.params.id, role);
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: updated });
  });

  app.delete('/api/admin/users/:id', requireAdmin, (req: AuthedRequest, res) => {
    if (req.params.id === req.authUser!.id) {
      res.status(400).json({ error: 'You cannot delete your own active admin account.' });
      return;
    }
    const db = loadDb();
    const idx = db.users.findIndex((u) => u.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    db.users.splice(idx, 1);
    db.userProfiles = db.userProfiles.filter((p) => p.userId !== req.params.id);
    db.userSkills = db.userSkills.filter((s) => s.userId !== req.params.id);
    saveDb();
    res.json({ deleted: true });
  });

  app.post('/api/admin/skills', requireAdmin, (req: AuthedRequest, res) => {
    const name = cleanStr(req.body?.name, 80);
    const category = cleanStr(req.body?.category, 40) as SkillCategory;
    const description = cleanStr(req.body?.description, 240);
    if (!name || !category) {
      res.status(400).json({ error: 'Skill name and category are required.' });
      return;
    }
    const db = loadDb();
    const skill = {
      id: `sk-${crypto.randomBytes(4).toString('hex')}`,
      name,
      category,
      description: description || `${category} technical competency`,
    };
    db.skills.push(skill);
    saveDb();
    res.status(201).json({ skill });
  });

  app.delete('/api/admin/skills/:id', requireAdmin, (req: AuthedRequest, res) => {
    const db = loadDb();
    db.skills = db.skills.filter((s) => s.id !== req.params.id);
    saveDb();
    res.json({ deleted: true });
  });

  app.post('/api/admin/careers', requireAdmin, (req: AuthedRequest, res) => {
    const title = cleanStr(req.body?.title, 100);
    const category = cleanStr(req.body?.category, 60) as CareerCategory;
    const overview = cleanStr(req.body?.overview, 600);
    const educationalRequirements = cleanStr(req.body?.educationalRequirements, 300);
    if (!title || !category || !overview) {
      res.status(400).json({ error: 'Career title, category, and overview are required.' });
      return;
    }
    const db = loadDb();
    const careerId = `car-${crypto.randomBytes(4).toString('hex')}`;
    const career = {
      id: careerId,
      title,
      category,
      overview,
      educationalRequirements: educationalRequirements || 'Bachelor degree in Engineering or Science',
      responsibilities: Array.isArray(req.body?.responsibilities)
        ? req.body.responsibilities.map((r: unknown) => cleanStr(r, 200)).filter(Boolean)
        : ['Design and validate technical deliverables'],
      learningRoadmapSummary: Array.isArray(req.body?.learningRoadmapSummary)
        ? req.body.learningRoadmapSummary.map((r: unknown) => cleanStr(r, 140)).filter(Boolean)
        : ['Core Foundations', 'Practical Projects'],
      relatedRoles: [],
    };
    db.careers.push(career);
    const requiredSkills = Array.isArray(req.body?.requiredSkills) ? req.body.requiredSkills : [];
    for (const skName of requiredSkills) {
      const cleaned = cleanStr(skName, 80);
      if (cleaned) {
        db.careerSkills.push({
          id: `cs-${crypto.randomBytes(4).toString('hex')}`,
          careerId,
          skillName: cleaned,
          priority: 'Core',
        });
      }
    }
    saveDb();
    res.status(201).json({ career });
  });

  app.delete('/api/admin/careers/:id', requireAdmin, (req: AuthedRequest, res) => {
    const db = loadDb();
    db.careers = db.careers.filter((c) => c.id !== req.params.id);
    db.careerSkills = db.careerSkills.filter((cs) => cs.careerId !== req.params.id);
    saveDb();
    res.json({ deleted: true });
  });

  app.post('/api/admin/courses', requireAdmin, (req: AuthedRequest, res) => {
    const title = cleanStr(req.body?.title, 140);
    const provider = cleanStr(req.body?.provider, 80);
    const url = cleanStr(req.body?.url, 300);
    const category = cleanStr(req.body?.category, 60);
    const level = (cleanStr(req.body?.level, 20) || 'Beginner') as ProficiencyLevel;
    const duration = cleanStr(req.body?.duration, 40) || '4 weeks';

    if (!title || !provider || !isSafeHttpUrl(url)) {
      res.status(400).json({ error: 'Valid title, provider, and http/https URL are required.' });
      return;
    }

    const db = loadDb();
    const course = {
      id: `crs-${crypto.randomBytes(4).toString('hex')}`,
      title,
      provider,
      url,
      category: category || 'General',
      skillsCovered: Array.isArray(req.body?.skillsCovered)
        ? req.body.skillsCovered.map((s: unknown) => cleanStr(s, 60)).filter(Boolean)
        : [],
      level,
      duration,
    };
    db.courses.push(course);
    saveDb();
    res.status(201).json({ course });
  });

  app.delete('/api/admin/courses/:id', requireAdmin, (req: AuthedRequest, res) => {
    const db = loadDb();
    db.courses = db.courses.filter((c) => c.id !== req.params.id);
    saveDb();
    res.json({ deleted: true });
  });

  app.post('/api/admin/jobs', requireAdmin, (req: AuthedRequest, res) => {
    const title = cleanStr(req.body?.title, 120);
    const company = cleanStr(req.body?.company, 120);
    const location = cleanStr(req.body?.location, 100);
    const qualification = cleanStr(req.body?.qualification, 160);
    const experience = cleanStr(req.body?.experience, 60);
    const category = (cleanStr(req.body?.category, 60) || 'Software Development') as CareerCategory;
    const applicationUrl = cleanStr(req.body?.applicationUrl, 300) || '#sample-application-preview';
    const isInternship = Boolean(req.body?.isInternship);

    if (!title || !company || !location || !isSafeHttpUrl(applicationUrl)) {
      res.status(400).json({ error: 'Title, company, location, and valid URL are required.' });
      return;
    }

    const db = loadDb();
    const job = {
      id: `job-${crypto.randomBytes(4).toString('hex')}`,
      title,
      company,
      location,
      requiredSkills: Array.isArray(req.body?.requiredSkills)
        ? req.body.requiredSkills.map((s: unknown) => cleanStr(s, 60)).filter(Boolean)
        : [],
      qualification: qualification || 'Bachelor Degree in Engineering / CS',
      experience: experience || '0–1 Years',
      category,
      isInternship,
      applicationUrl,
      postedDate: new Date().toISOString().slice(0, 10),
      isSample: Boolean(req.body?.isSample ?? true),
      description: cleanStr(req.body?.description, 500) || 'Added via Skill2Career Admin Console.',
    };
    db.jobs.unshift(job);
    saveDb();
    res.status(201).json({ job });
  });

  app.delete('/api/admin/jobs/:id', requireAdmin, (req: AuthedRequest, res) => {
    const db = loadDb();
    db.jobs = db.jobs.filter((j) => j.id !== req.params.id);
    saveDb();
    res.json({ deleted: true });
  });

  app.post('/api/admin/assessments', requireAdmin, (req: AuthedRequest, res) => {
    const category = cleanStr(req.body?.category, 60) as AssessmentCategory;
    const title = cleanStr(req.body?.title, 140);
    const description = cleanStr(req.body?.description, 300);
    const questionText = cleanStr(req.body?.question, 300);
    const options = Array.isArray(req.body?.options)
      ? req.body.options.map((o: unknown) => cleanStr(o, 160)).filter(Boolean)
      : [];
    const correctIndex = Number(req.body?.correctIndex) || 0;
    const explanation = cleanStr(req.body?.explanation, 300);

    if (!category || !title || !questionText || options.length < 2) {
      res.status(400).json({
        error: 'Category, title, question, and at least 2 answer options are required.',
      });
      return;
    }

    const db = loadDb();
    const assessment = {
      id: `asm-${crypto.randomBytes(4).toString('hex')}`,
      category,
      title,
      description: description || `${category} technical evaluation`,
      durationMinutes: 10,
      questions: [
        {
          id: `q-${crypto.randomBytes(4).toString('hex')}`,
          question: questionText,
          options,
          correctIndex: Math.min(options.length - 1, Math.max(0, correctIndex)),
          explanation: explanation || 'Verified answer key.',
        },
      ],
    };
    db.assessments.push(assessment);
    saveDb();
    res.status(201).json({ assessment });
  });

  app.delete('/api/admin/assessments/:id', requireAdmin, (req: AuthedRequest, res) => {
    const db = loadDb();
    db.assessments = db.assessments.filter((a) => a.id !== req.params.id);
    saveDb();
    res.json({ deleted: true });
  });

  // ── VITE / STATIC FRONTEND SERVING ───────────────────────────
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProd || !fs.existsSync(distDir)) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Skill2Career server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Skill2Career server:', err);
  process.exit(1);
});
