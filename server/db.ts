import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  Assessment,
  AssessmentResult,
  Career,
  CareerSkill,
  Course,
  JobListing,
  LearningRoadmap,
  PublicUser,
  RecentActivity,
  SavedJob,
  Skill,
  UserProfile,
  UserRole,
  UserSkill,
} from '../src/types';
import { createSeededDatabase } from './seed';

export interface StoredUser extends PublicUser {
  passwordHash: string;
  resetCodeHash?: string;
  resetExpiresAt?: string;
}

export interface DatabaseState {
  users: StoredUser[];
  userProfiles: UserProfile[];
  skills: Skill[];
  userSkills: UserSkill[];
  careers: Career[];
  careerSkills: CareerSkill[];
  jobs: JobListing[];
  courses: Course[];
  learningRoadmaps: LearningRoadmap[];
  assessments: Assessment[];
  assessmentResults: AssessmentResult[];
  savedJobs: SavedJob[];
  recentActivities: RecentActivity[];
  adminConfig: {
    claimedHash: string;
    claimedByEmail: string;
  };
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'skill2career.db.json');

let dbState: DatabaseState | null = null;

export function loadDb(): DatabaseState {
  if (dbState) return dbState;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      dbState = JSON.parse(raw) as DatabaseState;
      return dbState;
    } catch {
      // If file corrupted, re-seed cleanly
    }
  }

  dbState = createSeededDatabase() as DatabaseState;
  saveDb();
  return dbState;
}

export function saveDb(): void {
  if (!dbState) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(dbState, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function addActivity(
  userId: string,
  type: RecentActivity['type'],
  title: string,
  detail: string
) {
  const db = loadDb();
  const entry: RecentActivity = {
    id: `act-${crypto.randomUUID()}`,
    userId,
    type,
    title: title.slice(0, 140),
    detail: detail.slice(0, 260),
    timestamp: new Date().toISOString(),
  };
  db.recentActivities.unshift(entry);
  // Keep latest 30 activities per user to keep DB compact
  const userActs = db.recentActivities.filter((a) => a.userId === userId);
  if (userActs.length > 30) {
    const keepIds = new Set(userActs.slice(0, 30).map((a) => a.id));
    db.recentActivities = db.recentActivities.filter(
      (a) => a.userId !== userId || keepIds.has(a.id)
    );
  }
  saveDb();
  return entry;
}

export function verifyScryptPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function setUserRole(userId: string, role: UserRole) {
  const db = loadDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;
  user.role = role;
  saveDb();
  return toPublicUser(user);
}
