export interface AboutCard {
  code: string;
  title: string;
  description: string;
  icon?: string;
}

export interface LanguageItem {
  name: string;
  proficiency: string;
}

export interface Profile {
  id: number;
  name: string;
  professionalTitle: string;
  identityLine: string;
  mainTagline: string;
  altTagline: string;
  biography: string;
  aboutCards: AboutCard[];
  areasOfInterest: string[];
  languages: LanguageItem[];
  location: string;
  email: string;
  phone: string;
  profileImage: string | null;
  availabilityStatus: 'available' | 'busy' | 'offline';
  availabilityText: string;
  updatedAt?: string;
}

export interface JourneyMilestone {
  id: number;
  title: string;
  subtitle: string;
  period: string;
  description: string;
  category: string;
  displayOrder: number;
  published?: boolean;
}

export interface Skill {
  id: number;
  category: string;
  skillName: string;
  description: string;
  proficiencyLevel: number | null;
  iconName: string;
  displayOrder: number;
}

export interface Project {
  id: number;
  slug: string;
  title: string;
  description: string;
  problemStatement: string;
  solution: string;
  category: string;
  technologies: string[];
  features: string[];
  imageUrl: string | null;
  screenshots: string[];
  githubUrl: string | null;
  liveUrl: string | null;
  status: string;
  completionDate: string | null;
  displayOrder: number;
  published: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Internship {
  id: number;
  organization: string;
  designation: string;
  duration: string;
  startDate: string | null;
  endDate: string | null;
  description: string;
  responsibilities: string[];
  certificateUrl: string | null;
  supportingDocUrl: string | null;
  displayOrder: number;
  published?: boolean;
}

export interface Education {
  id: number;
  degree: string;
  institution: string;
  department: string;
  academicYear: string;
  cgpa: string | null;
  percentage: string | null;
  score: string | null;
  startDate: string | null;
  endDate: string | null;
  description: string;
  displayOrder: number;
  published?: boolean;
}

export interface Certificate {
  id: number;
  title: string;
  organization: string;
  description: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  credentialId: string | null;
  verificationUrl: string | null;
  issueDate: string | null;
  category: string;
  displayOrder: number;
  published: boolean;
  previewUrl: string;
  downloadUrl: string;
  createdAt: string;
}

export interface Achievement {
  id: number;
  title: string;
  organization: string;
  category: string;
  description: string;
  date: string | null;
  imageUrl: string | null;
  imageDownloadUrl?: string | null;
  documentUrl: string | null;
  documentDownloadUrl?: string | null;
  verificationUrl: string | null;
  displayOrder: number;
  published?: boolean;
}

export interface ResumeInfo {
  id: number;
  title: string;
  version: string;
  originalFilename: string;
  fileSize: number;
  notes: string;
  published?: boolean;
  uploadedAt: string;
  viewUrl: string;
  downloadUrl: string;
}

export interface SocialLink {
  id: number;
  platform: string;
  label: string;
  url: string;
  iconName: string;
  displayOrder: number;
  published?: boolean;
}

export interface AppearanceSettings {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  enableBootScreen: boolean;
  enable3DCore: boolean;
  enableTerminal: boolean;
  enableConnectionMap: boolean;
  enableParticles: boolean;
}

export interface SeoSettings {
  pageTitle: string;
  metaDescription: string;
  keywords: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
}

export interface PublicPortfolioPayload {
  profile: Profile | null;
  journey: JourneyMilestone[];
  skills: Skill[];
  projects: Project[];
  internships: Internship[];
  education: Education[];
  certificates: Certificate[];
  achievements: Achievement[];
  latestResume: ResumeInfo | null;
  socialLinks: SocialLink[];
  appearance: AppearanceSettings;
  seo: SeoSettings;
}

export interface AdminUser {
  id: number;
  username: string;
  email: string;
  role: string;
}

export interface ContactMessage {
  id: number;
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  readStatus: boolean;
  emailNotified: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: number;
  action: string;
  entityType: string;
  description: string;
  ipAddress: string | null;
  createdAt: string;
}
