import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/adapter.js';
import { AuthenticatedRequest, requireAdmin } from '../middleware/auth.js';
import { uploadSingleMiddleware, validateUploadedFile } from '../middleware/upload.js';
import { deleteStoredFile, saveStoredFile } from '../services/storage.js';
import { logActivity } from '../services/activity.js';
import { hashPassword, verifyPassword } from '../utils/crypto.js';
import { cleanText, parseJsonArray, parseJsonObject, safeUrl, slugify } from '../utils/sanitize.js';
import { DEFAULT_APPEARANCE, DEFAULT_SEO } from './public.js';

const router = Router();
router.use(requireAdmin);

function adminId(req: AuthenticatedRequest): number | null {
  return req.adminUser?.id ?? null;
}

// -----------------------------------------------------------------------------
// 01. DASHBOARD OVERVIEW
// -----------------------------------------------------------------------------
router.get('/overview', async (_req, res, next) => {
  try {
    const db = getDb();
    const [
      projectsCount,
      publishedProjectsCount,
      certsPublishedCount,
      certsTotalCount,
      achievementsCount,
      internshipsCount,
      messagesCount,
      unreadMessagesCount,
      latestResume,
      recentActivity,
    ] = await Promise.all([
      db.queryOne<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM projects'),
      db.queryOne<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM projects WHERE published = 1'),
      db.queryOne<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM certificates WHERE published = 1'),
      db.queryOne<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM certificates'),
      db.queryOne<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM achievements WHERE published = 1'),
      db.queryOne<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM internships'),
      db.queryOne<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM contact_messages'),
      db.queryOne<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM contact_messages WHERE read_status = 0'),
      db.queryOne(
        'SELECT id, title, version, original_filename, uploaded_at, published FROM resumes WHERE published = 1 ORDER BY id DESC LIMIT 1'
      ),
      db.query(
        'SELECT id, action, entity_type, description, created_at FROM activity_logs ORDER BY id DESC LIMIT 15'
      ),
    ]);

    res.json({
      stats: {
        totalProjects: Number(projectsCount?.cnt ?? 0),
        publishedProjects: Number(publishedProjectsCount?.cnt ?? 0),
        publishedCertificates: Number(certsPublishedCount?.cnt ?? 0),
        totalCertificates: Number(certsTotalCount?.cnt ?? 0),
        totalAchievements: Number(achievementsCount?.cnt ?? 0),
        totalInternships: Number(internshipsCount?.cnt ?? 0),
        totalMessages: Number(messagesCount?.cnt ?? 0),
        unreadMessages: Number(unreadMessagesCount?.cnt ?? 0),
      },
      currentResume: latestResume
        ? {
            id: Number(latestResume.id),
            title: String(latestResume.title),
            version: String(latestResume.version),
            originalFilename: String(latestResume.original_filename),
            uploadedAt: String(latestResume.uploaded_at),
          }
        : null,
      recentActivity: recentActivity.map((a) => ({
        id: Number(a.id),
        action: String(a.action),
        entityType: String(a.entity_type),
        description: String(a.description),
        createdAt: String(a.created_at),
      })),
    });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// 02 & 03. PERSONAL PROFILE & ABOUT MANAGEMENT
// -----------------------------------------------------------------------------
const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(150),
  professionalTitle: z.string().trim().min(2).max(255),
  identityLine: z.string().trim().max(300).default(''),
  mainTagline: z.string().trim().max(300).default(''),
  altTagline: z.string().trim().max(300).default(''),
  biography: z.string().trim().min(10).max(8000),
  aboutCards: z
    .array(
      z.object({
        code: z.string().trim().max(20),
        title: z.string().trim().min(2).max(120),
        description: z.string().trim().min(2).max(500),
        icon: z.string().trim().max(40).optional(),
      })
    )
    .optional(),
  areasOfInterest: z.array(z.string().trim().max(100)).optional(),
  languages: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(60),
        proficiency: z.string().trim().min(1).max(60),
      })
    )
    .optional(),
  location: z.string().trim().max(200).default(''),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(60).default(''),
  availabilityStatus: z.enum(['available', 'busy', 'offline']).default('available'),
  availabilityText: z.string().trim().max(160).default('SYSTEM ONLINE • AVAILABLE FOR OPPORTUNITIES'),
});

router.get('/profile', async (_req, res, next) => {
  try {
    const db = getDb();
    const row = await db.queryOne('SELECT * FROM profile ORDER BY id ASC LIMIT 1');
    if (!row) {
      res.status(404).json({ error: 'Profile record not initialized.' });
      return;
    }
    res.json({
      profile: {
        id: Number(row.id),
        name: String(row.name),
        professionalTitle: String(row.professional_title),
        identityLine: String(row.identity_line ?? ''),
        mainTagline: String(row.main_tagline ?? ''),
        altTagline: String(row.alt_tagline ?? ''),
        biography: String(row.biography),
        aboutCards: parseJsonArray(row.about_cards_json),
        areasOfInterest: parseJsonArray(row.areas_of_interest_json),
        languages: parseJsonArray(row.languages_json),
        location: String(row.location ?? ''),
        email: String(row.email ?? ''),
        phone: String(row.phone ?? ''),
        profileImage: row.profile_image ? String(row.profile_image) : null,
        availabilityStatus: String(row.availability_status ?? 'available'),
        availabilityText: String(row.availability_text ?? ''),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.put('/profile', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = profileUpdateSchema.parse(req.body);
    const db = getDb();
    const existing = await db.queryOne<{ id: number; about_cards_json: string; areas_of_interest_json: string; languages_json: string }>(
      'SELECT id, about_cards_json, areas_of_interest_json, languages_json FROM profile ORDER BY id ASC LIMIT 1'
    );
    if (!existing) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const aboutCardsJson = parsed.aboutCards
      ? JSON.stringify(parsed.aboutCards)
      : existing.about_cards_json;
    const areasJson = parsed.areasOfInterest
      ? JSON.stringify(parsed.areasOfInterest)
      : existing.areas_of_interest_json;
    const languagesJson = parsed.languages
      ? JSON.stringify(parsed.languages)
      : existing.languages_json;

    await db.execute(
      `UPDATE profile SET
        name=$1, professional_title=$2, identity_line=$3, main_tagline=$4, alt_tagline=$5,
        biography=$6, about_cards_json=$7, areas_of_interest_json=$8, languages_json=$9,
        location=$10, email=$11, phone=$12, availability_status=$13, availability_text=$14,
        updated_at=$15
       WHERE id=$16`,
      [
        cleanText(parsed.name, 150),
        cleanText(parsed.professionalTitle, 255),
        cleanText(parsed.identityLine, 300),
        cleanText(parsed.mainTagline, 300),
        cleanText(parsed.altTagline, 300),
        cleanText(parsed.biography, 8000),
        aboutCardsJson,
        areasJson,
        languagesJson,
        cleanText(parsed.location, 200),
        cleanText(parsed.email, 200),
        cleanText(parsed.phone, 60),
        parsed.availabilityStatus,
        cleanText(parsed.availabilityText, 160),
        new Date().toISOString(),
        existing.id,
      ]
    );

    await logActivity({
      administratorId: adminId(req),
      action: 'PROFILE_UPDATED',
      entityType: 'profile',
      description: 'Updated personal profile, biography, and availability status.',
      ipAddress: req.ip,
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.post('/profile/image', uploadSingleMiddleware, async (req: AuthenticatedRequest, res, next) => {
  try {
    const validated = validateUploadedFile(req.file, 'image');
    const db = getDb();
    const existing = await db.queryOne<{ id: number; profile_image: string | null }>(
      'SELECT id, profile_image FROM profile ORDER BY id ASC LIMIT 1'
    );
    if (!existing) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const storedPath = await saveStoredFile(
      'profile',
      validated.buffer,
      validated.ext,
      validated.mimeType
    );
    const filename = storedPath.split('/').pop()!;
    const publicUrl = `/api/files/media/profile/${filename}`;

    if (existing.profile_image?.startsWith('/api/files/media/profile/')) {
      const oldName = existing.profile_image.split('/').pop();
      if (oldName) await deleteStoredFile(`profile/${oldName}`);
    }

    await db.execute('UPDATE profile SET profile_image=$1, updated_at=$2 WHERE id=$3', [
      publicUrl,
      new Date().toISOString(),
      existing.id,
    ]);

    await logActivity({
      administratorId: adminId(req),
      action: 'PROFILE_IMAGE_UPDATED',
      entityType: 'profile',
      description: `Uploaded new profile image (${validated.originalName}).`,
      ipAddress: req.ip,
    });

    res.json({ profileImage: publicUrl });
  } catch (err) {
    next(err);
  }
});

// Journey Milestones
const milestoneSchema = z.object({
  title: z.string().trim().min(2).max(200),
  subtitle: z.string().trim().max(200).default(''),
  period: z.string().trim().max(120).default(''),
  description: z.string().trim().max(1200).default(''),
  category: z.string().trim().max(80).default('milestone'),
  displayOrder: z.number().int().min(0).max(9999).default(0),
  published: z.boolean().default(true),
});

router.get('/journey', async (_req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.query('SELECT * FROM journey_milestones ORDER BY display_order ASC, id ASC');
    res.json({
      milestones: rows.map((r) => ({
        id: Number(r.id),
        title: String(r.title),
        subtitle: String(r.subtitle ?? ''),
        period: String(r.period ?? ''),
        description: String(r.description ?? ''),
        category: String(r.category ?? 'milestone'),
        displayOrder: Number(r.display_order ?? 0),
        published: Boolean(r.published),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/journey', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = milestoneSchema.parse(req.body);
    const db = getDb();
    const inserted = await db.queryOne<{ id: number }>(
      `INSERT INTO journey_milestones (title, subtitle, period, description, category, display_order, published)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [
        cleanText(parsed.title, 200),
        cleanText(parsed.subtitle, 200),
        cleanText(parsed.period, 120),
        cleanText(parsed.description, 1200),
        cleanText(parsed.category, 80),
        parsed.displayOrder,
        parsed.published ? 1 : 0,
      ]
    );
    await logActivity({
      administratorId: adminId(req),
      action: 'JOURNEY_ADDED',
      entityType: 'journey',
      description: `Added journey milestone "${parsed.title}".`,
      ipAddress: req.ip,
    });
    res.status(201).json({ id: inserted?.id });
  } catch (err) {
    next(err);
  }
});

router.put('/journey/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = milestoneSchema.parse(req.body);
    const db = getDb();
    const resExec = await db.execute(
      `UPDATE journey_milestones SET title=$1, subtitle=$2, period=$3, description=$4, category=$5, display_order=$6, published=$7
       WHERE id=$8`,
      [
        cleanText(parsed.title, 200),
        cleanText(parsed.subtitle, 200),
        cleanText(parsed.period, 120),
        cleanText(parsed.description, 1200),
        cleanText(parsed.category, 80),
        parsed.displayOrder,
        parsed.published ? 1 : 0,
        id,
      ]
    );
    if (resExec.rowCount === 0) {
      res.status(404).json({ error: 'Milestone not found.' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/journey/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    const resExec = await db.execute('DELETE FROM journey_milestones WHERE id=$1', [id]);
    if (resExec.rowCount === 0) {
      res.status(404).json({ error: 'Milestone not found.' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// 04. SKILLS MANAGEMENT
// -----------------------------------------------------------------------------
const skillSchema = z.object({
  category: z.string().trim().min(2).max(120),
  skillName: z.string().trim().min(1).max(120),
  description: z.string().trim().max(400).default(''),
  proficiencyLevel: z.number().int().min(1).max(100).nullable().optional(),
  iconName: z.string().trim().max(60).default('cpu'),
  displayOrder: z.number().int().min(0).max(9999).default(0),
});

router.get('/skills', async (_req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.query('SELECT * FROM skills ORDER BY category ASC, display_order ASC, id ASC');
    res.json({
      skills: rows.map((s) => ({
        id: Number(s.id),
        category: String(s.category),
        skillName: String(s.skill_name),
        description: String(s.description ?? ''),
        proficiencyLevel:
          s.proficiency_level === null || s.proficiency_level === undefined
            ? null
            : Number(s.proficiency_level),
        iconName: String(s.icon_name ?? 'cpu'),
        displayOrder: Number(s.display_order ?? 0),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/skills', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = skillSchema.parse(req.body);
    const db = getDb();
    const inserted = await db.queryOne<{ id: number }>(
      `INSERT INTO skills (category, skill_name, description, proficiency_level, icon_name, display_order)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [
        cleanText(parsed.category, 120),
        cleanText(parsed.skillName, 120),
        cleanText(parsed.description, 400),
        parsed.proficiencyLevel ?? null,
        cleanText(parsed.iconName, 60),
        parsed.displayOrder,
      ]
    );
    await logActivity({
      administratorId: adminId(req),
      action: 'SKILL_ADDED',
      entityType: 'skill',
      description: `Added skill "${parsed.skillName}" under ${parsed.category}.`,
      ipAddress: req.ip,
    });
    res.status(201).json({ id: inserted?.id });
  } catch (err) {
    next(err);
  }
});

router.put('/skills/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = skillSchema.parse(req.body);
    const db = getDb();
    const result = await db.execute(
      `UPDATE skills SET category=$1, skill_name=$2, description=$3, proficiency_level=$4, icon_name=$5, display_order=$6
       WHERE id=$7`,
      [
        cleanText(parsed.category, 120),
        cleanText(parsed.skillName, 120),
        cleanText(parsed.description, 400),
        parsed.proficiencyLevel ?? null,
        cleanText(parsed.iconName, 60),
        parsed.displayOrder,
        id,
      ]
    );
    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Skill not found.' });
      return;
    }
    await logActivity({
      administratorId: adminId(req),
      action: 'SKILL_UPDATED',
      entityType: 'skill',
      description: `Updated skill "${parsed.skillName}".`,
      ipAddress: req.ip,
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.patch('/skills/reorder', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = z.object({ orderedIds: z.array(z.number().int().positive()) }).parse(req.body);
    const db = getDb();
    for (let i = 0; i < parsed.orderedIds.length; i++) {
      await db.execute('UPDATE skills SET display_order = $1 WHERE id = $2', [
        i + 1,
        parsed.orderedIds[i],
      ]);
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/skills/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    const existing = await db.queryOne<{ skill_name: string }>(
      'SELECT skill_name FROM skills WHERE id=$1',
      [id]
    );
    const result = await db.execute('DELETE FROM skills WHERE id=$1', [id]);
    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Skill not found.' });
      return;
    }
    await logActivity({
      administratorId: adminId(req),
      action: 'SKILL_DELETED',
      entityType: 'skill',
      description: `Deleted skill "${existing?.skill_name || id}".`,
      ipAddress: req.ip,
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// 05. PROJECT MANAGEMENT
// -----------------------------------------------------------------------------
const projectSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().min(5).max(3000),
  problemStatement: z.string().trim().max(2500).default(''),
  solution: z.string().trim().max(2500).default(''),
  category: z.string().trim().min(2).max(120),
  technologies: z.array(z.string().trim().min(1).max(80)).default([]),
  features: z.array(z.string().trim().min(1).max(400)).default([]),
  githubUrl: z.string().trim().max(500).nullable().optional(),
  liveUrl: z.string().trim().max(500).nullable().optional(),
  status: z.string().trim().max(60).default('Completed'),
  completionDate: z.string().trim().max(60).nullable().optional(),
  displayOrder: z.number().int().min(0).max(9999).default(0),
  published: z.boolean().default(true),
});

async function uniqueProjectSlug(baseTitle: string, excludeId?: number): Promise<string> {
  const db = getDb();
  const base = slugify(baseTitle);
  let candidate = base;
  let counter = 2;
  while (true) {
    const found = await db.queryOne<{ id: number }>(
      'SELECT id FROM projects WHERE slug = $1',
      [candidate]
    );
    if (!found || (excludeId !== undefined && Number(found.id) === excludeId)) {
      return candidate;
    }
    candidate = `${base}-${counter++}`;
  }
}

router.get('/projects', async (_req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.query('SELECT * FROM projects ORDER BY display_order ASC, id DESC');
    res.json({
      projects: rows.map((row) => ({
        id: Number(row.id),
        slug: String(row.slug),
        title: String(row.title),
        description: String(row.description),
        problemStatement: String(row.problem_statement ?? ''),
        solution: String(row.solution ?? ''),
        category: String(row.category),
        technologies: parseJsonArray<string>(row.technologies_json),
        features: parseJsonArray<string>(row.features_json),
        imageUrl: row.image_url ? String(row.image_url) : null,
        screenshots: parseJsonArray<string>(row.screenshots_json),
        githubUrl: row.github_url ? String(row.github_url) : null,
        liveUrl: row.live_url ? String(row.live_url) : null,
        status: String(row.status ?? 'Completed'),
        completionDate: row.completion_date ? String(row.completion_date) : null,
        displayOrder: Number(row.display_order ?? 0),
        published: Boolean(row.published),
        createdAt: String(row.created_at),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/projects', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = projectSchema.parse(req.body);
    const db = getDb();
    const slug = await uniqueProjectSlug(parsed.title);
    const nowIso = new Date().toISOString();

    const inserted = await db.queryOne<{ id: number }>(
      `INSERT INTO projects (
        slug, title, description, problem_statement, solution, category,
        technologies_json, features_json, github_url, live_url,
        status, completion_date, display_order, published, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING id`,
      [
        slug,
        cleanText(parsed.title, 200),
        cleanText(parsed.description, 3000),
        cleanText(parsed.problemStatement, 2500),
        cleanText(parsed.solution, 2500),
        cleanText(parsed.category, 120),
        JSON.stringify(parsed.technologies.map((t) => cleanText(t, 80))),
        JSON.stringify(parsed.features.map((f) => cleanText(f, 400))),
        safeUrl(parsed.githubUrl),
        safeUrl(parsed.liveUrl),
        cleanText(parsed.status, 60),
        parsed.completionDate ? cleanText(parsed.completionDate, 60) : null,
        parsed.displayOrder,
        parsed.published ? 1 : 0,
        nowIso,
      ]
    );

    await logActivity({
      administratorId: adminId(req),
      action: 'PROJECT_CREATED',
      entityType: 'project',
      description: `Created project "${parsed.title}".`,
      ipAddress: req.ip,
    });

    res.status(201).json({ id: inserted?.id, slug });
  } catch (err) {
    next(err);
  }
});

router.put('/projects/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = projectSchema.parse(req.body);
    const db = getDb();
    const existing = await db.queryOne<{ id: number }>('SELECT id FROM projects WHERE id=$1', [id]);
    if (!existing) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    const slug = await uniqueProjectSlug(parsed.title, id);
    await db.execute(
      `UPDATE projects SET
        slug=$1, title=$2, description=$3, problem_statement=$4, solution=$5, category=$6,
        technologies_json=$7, features_json=$8, github_url=$9, live_url=$10,
        status=$11, completion_date=$12, display_order=$13, published=$14, updated_at=$15
       WHERE id=$16`,
      [
        slug,
        cleanText(parsed.title, 200),
        cleanText(parsed.description, 3000),
        cleanText(parsed.problemStatement, 2500),
        cleanText(parsed.solution, 2500),
        cleanText(parsed.category, 120),
        JSON.stringify(parsed.technologies.map((t) => cleanText(t, 80))),
        JSON.stringify(parsed.features.map((f) => cleanText(f, 400))),
        safeUrl(parsed.githubUrl),
        safeUrl(parsed.liveUrl),
        cleanText(parsed.status, 60),
        parsed.completionDate ? cleanText(parsed.completionDate, 60) : null,
        parsed.displayOrder,
        parsed.published ? 1 : 0,
        new Date().toISOString(),
        id,
      ]
    );

    await logActivity({
      administratorId: adminId(req),
      action: 'PROJECT_UPDATED',
      entityType: 'project',
      description: `Updated project "${parsed.title}".`,
      ipAddress: req.ip,
    });

    res.json({ success: true, slug });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/projects/:id/image',
  uploadSingleMiddleware,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = Number(req.params.id);
      const mode = req.query.mode === 'screenshot' ? 'screenshot' : 'cover';
      const validated = validateUploadedFile(req.file, 'image');
      const db = getDb();

      const project = await db.queryOne<{
        id: number;
        title: string;
        image_url: string | null;
        screenshots_json: string;
      }>('SELECT id, title, image_url, screenshots_json FROM projects WHERE id=$1', [id]);

      if (!project) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }

      const storedPath = await saveStoredFile(
        'projects',
        validated.buffer,
        validated.ext,
        validated.mimeType
      );
      const filename = storedPath.split('/').pop()!;
      const publicUrl = `/api/files/media/projects/${filename}`;

      if (mode === 'cover') {
        if (project.image_url?.startsWith('/api/files/media/projects/')) {
          const oldName = project.image_url.split('/').pop();
          if (oldName) await deleteStoredFile(`projects/${oldName}`);
        }
        await db.execute('UPDATE projects SET image_url=$1, updated_at=$2 WHERE id=$3', [
          publicUrl,
          new Date().toISOString(),
          id,
        ]);
      } else {
        const screenshots = parseJsonArray<string>(project.screenshots_json);
        screenshots.push(publicUrl);
        await db.execute('UPDATE projects SET screenshots_json=$1, updated_at=$2 WHERE id=$3', [
          JSON.stringify(screenshots),
          new Date().toISOString(),
          id,
        ]);
      }

      await logActivity({
        administratorId: adminId(req),
        action: 'PROJECT_IMAGE_UPLOADED',
        entityType: 'project',
        description: `Uploaded ${mode} image for project "${project.title}".`,
        ipAddress: req.ip,
      });

      res.json({ url: publicUrl, mode });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/projects/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    const project = await db.queryOne<{
      title: string;
      image_url: string | null;
      screenshots_json: string;
    }>('SELECT title, image_url, screenshots_json FROM projects WHERE id=$1', [id]);

    if (!project) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    const mediaUrls = [project.image_url, ...parseJsonArray<string>(project.screenshots_json)].filter(
      (u): u is string => Boolean(u && u.startsWith('/api/files/media/projects/'))
    );
    for (const url of mediaUrls) {
      const name = url.split('/').pop();
      if (name) await deleteStoredFile(`projects/${name}`);
    }

    await db.execute('DELETE FROM projects WHERE id=$1', [id]);

    await logActivity({
      administratorId: adminId(req),
      action: 'PROJECT_DELETED',
      entityType: 'project',
      description: `Deleted project "${project.title}".`,
      ipAddress: req.ip,
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// 06. INTERNSHIP MANAGEMENT
// -----------------------------------------------------------------------------
const internshipSchema = z.object({
  organization: z.string().trim().max(200).default(''),
  designation: z.string().trim().min(2).max(200),
  duration: z.string().trim().max(120).default(''),
  startDate: z.string().trim().max(60).nullable().optional(),
  endDate: z.string().trim().max(60).nullable().optional(),
  description: z.string().trim().max(3000).default(''),
  responsibilities: z.array(z.string().trim().min(1).max(400)).default([]),
  displayOrder: z.number().int().min(0).max(9999).default(0),
  published: z.boolean().default(true),
});

router.get('/internships', async (_req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.query('SELECT * FROM internships ORDER BY display_order ASC, id DESC');
    res.json({
      internships: rows.map((r) => ({
        id: Number(r.id),
        organization: String(r.organization ?? ''),
        designation: String(r.designation),
        duration: String(r.duration ?? ''),
        startDate: r.start_date ? String(r.start_date) : null,
        endDate: r.end_date ? String(r.end_date) : null,
        description: String(r.description ?? ''),
        responsibilities: parseJsonArray<string>(r.responsibilities_json),
        certificateUrl: r.certificate_url ? String(r.certificate_url) : null,
        supportingDocUrl: r.supporting_doc_url ? String(r.supporting_doc_url) : null,
        displayOrder: Number(r.display_order ?? 0),
        published: Boolean(r.published),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/internships', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = internshipSchema.parse(req.body);
    const db = getDb();
    const inserted = await db.queryOne<{ id: number }>(
      `INSERT INTO internships (
        organization, designation, duration, start_date, end_date,
        description, responsibilities_json, display_order, published, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [
        cleanText(parsed.organization, 200),
        cleanText(parsed.designation, 200),
        cleanText(parsed.duration, 120),
        parsed.startDate ? cleanText(parsed.startDate, 60) : null,
        parsed.endDate ? cleanText(parsed.endDate, 60) : null,
        cleanText(parsed.description, 3000),
        JSON.stringify(parsed.responsibilities.map((r) => cleanText(r, 400))),
        parsed.displayOrder,
        parsed.published ? 1 : 0,
        new Date().toISOString(),
      ]
    );
    await logActivity({
      administratorId: adminId(req),
      action: 'INTERNSHIP_CREATED',
      entityType: 'internship',
      description: `Added internship "${parsed.designation}".`,
      ipAddress: req.ip,
    });
    res.status(201).json({ id: inserted?.id });
  } catch (err) {
    next(err);
  }
});

router.put('/internships/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = internshipSchema.parse(req.body);
    const db = getDb();
    const resExec = await db.execute(
      `UPDATE internships SET
        organization=$1, designation=$2, duration=$3, start_date=$4, end_date=$5,
        description=$6, responsibilities_json=$7, display_order=$8, published=$9, updated_at=$10
       WHERE id=$11`,
      [
        cleanText(parsed.organization, 200),
        cleanText(parsed.designation, 200),
        cleanText(parsed.duration, 120),
        parsed.startDate ? cleanText(parsed.startDate, 60) : null,
        parsed.endDate ? cleanText(parsed.endDate, 60) : null,
        cleanText(parsed.description, 3000),
        JSON.stringify(parsed.responsibilities.map((r) => cleanText(r, 400))),
        parsed.displayOrder,
        parsed.published ? 1 : 0,
        new Date().toISOString(),
        id,
      ]
    );
    if (resExec.rowCount === 0) {
      res.status(404).json({ error: 'Internship record not found.' });
      return;
    }
    await logActivity({
      administratorId: adminId(req),
      action: 'INTERNSHIP_UPDATED',
      entityType: 'internship',
      description: `Updated internship "${parsed.designation}".`,
      ipAddress: req.ip,
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/internships/:id/file',
  uploadSingleMiddleware,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = Number(req.params.id);
      const field = req.query.field === 'supporting' ? 'supporting_doc_url' : 'certificate_url';
      const validated = validateUploadedFile(req.file, 'pdf_or_image');
      const db = getDb();

      const existing = await db.queryOne<{
        id: number;
        certificate_url: string | null;
        supporting_doc_url: string | null;
      }>('SELECT id, certificate_url, supporting_doc_url FROM internships WHERE id=$1', [id]);

      if (!existing) {
        res.status(404).json({ error: 'Internship record not found.' });
        return;
      }

      const storedPath = await saveStoredFile(
        'internships',
        validated.buffer,
        validated.ext,
        validated.mimeType
      );
      const filename = storedPath.split('/').pop()!;
      const publicUrl = `/api/files/media/internships/${filename}`;

      const prevUrl = field === 'certificate_url' ? existing.certificate_url : existing.supporting_doc_url;
      if (prevUrl?.startsWith('/api/files/media/internships/')) {
        const oldName = prevUrl.split('/').pop();
        if (oldName) await deleteStoredFile(`internships/${oldName}`);
      }

      await db.execute(`UPDATE internships SET ${field}=$1, updated_at=$2 WHERE id=$3`, [
        publicUrl,
        new Date().toISOString(),
        id,
      ]);

      res.json({ url: publicUrl });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/internships/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    const row = await db.queryOne<{
      designation: string;
      certificate_url: string | null;
      supporting_doc_url: string | null;
    }>('SELECT designation, certificate_url, supporting_doc_url FROM internships WHERE id=$1', [id]);
    if (!row) {
      res.status(404).json({ error: 'Internship record not found.' });
      return;
    }
    for (const u of [row.certificate_url, row.supporting_doc_url]) {
      if (u?.startsWith('/api/files/media/internships/')) {
        const name = u.split('/').pop();
        if (name) await deleteStoredFile(`internships/${name}`);
      }
    }
    await db.execute('DELETE FROM internships WHERE id=$1', [id]);
    await logActivity({
      administratorId: adminId(req),
      action: 'INTERNSHIP_DELETED',
      entityType: 'internship',
      description: `Deleted internship "${row.designation}".`,
      ipAddress: req.ip,
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// 07. EDUCATION MANAGEMENT
// -----------------------------------------------------------------------------
const educationSchema = z.object({
  degree: z.string().trim().min(2).max(200),
  institution: z.string().trim().min(2).max(200),
  department: z.string().trim().max(200).default(''),
  academicYear: z.string().trim().max(120).default(''),
  cgpa: z.string().trim().max(80).nullable().optional(),
  percentage: z.string().trim().max(80).nullable().optional(),
  score: z.string().trim().max(80).nullable().optional(),
  startDate: z.string().trim().max(60).nullable().optional(),
  endDate: z.string().trim().max(60).nullable().optional(),
  description: z.string().trim().max(1500).default(''),
  displayOrder: z.number().int().min(0).max(9999).default(0),
  published: z.boolean().default(true),
});

router.get('/education', async (_req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.query('SELECT * FROM education ORDER BY display_order ASC, id ASC');
    res.json({
      education: rows.map((r) => ({
        id: Number(r.id),
        degree: String(r.degree),
        institution: String(r.institution),
        department: String(r.department ?? ''),
        academicYear: String(r.academic_year ?? ''),
        cgpa: r.cgpa ? String(r.cgpa) : null,
        percentage: r.percentage ? String(r.percentage) : null,
        score: r.score ? String(r.score) : null,
        startDate: r.start_date ? String(r.start_date) : null,
        endDate: r.end_date ? String(r.end_date) : null,
        description: String(r.description ?? ''),
        displayOrder: Number(r.display_order ?? 0),
        published: Boolean(r.published),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/education', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = educationSchema.parse(req.body);
    const db = getDb();
    const inserted = await db.queryOne<{ id: number }>(
      `INSERT INTO education (
        degree, institution, department, academic_year, cgpa, percentage, score,
        start_date, end_date, description, display_order, published, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
      [
        cleanText(parsed.degree, 200),
        cleanText(parsed.institution, 200),
        cleanText(parsed.department, 200),
        cleanText(parsed.academicYear, 120),
        parsed.cgpa ? cleanText(parsed.cgpa, 80) : null,
        parsed.percentage ? cleanText(parsed.percentage, 80) : null,
        parsed.score ? cleanText(parsed.score, 80) : null,
        parsed.startDate ? cleanText(parsed.startDate, 60) : null,
        parsed.endDate ? cleanText(parsed.endDate, 60) : null,
        cleanText(parsed.description, 1500),
        parsed.displayOrder,
        parsed.published ? 1 : 0,
        new Date().toISOString(),
      ]
    );
    await logActivity({
      administratorId: adminId(req),
      action: 'EDUCATION_ADDED',
      entityType: 'education',
      description: `Added education record "${parsed.degree}".`,
      ipAddress: req.ip,
    });
    res.status(201).json({ id: inserted?.id });
  } catch (err) {
    next(err);
  }
});

router.put('/education/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = educationSchema.parse(req.body);
    const db = getDb();
    const result = await db.execute(
      `UPDATE education SET
        degree=$1, institution=$2, department=$3, academic_year=$4, cgpa=$5, percentage=$6, score=$7,
        start_date=$8, end_date=$9, description=$10, display_order=$11, published=$12, updated_at=$13
       WHERE id=$14`,
      [
        cleanText(parsed.degree, 200),
        cleanText(parsed.institution, 200),
        cleanText(parsed.department, 200),
        cleanText(parsed.academicYear, 120),
        parsed.cgpa ? cleanText(parsed.cgpa, 80) : null,
        parsed.percentage ? cleanText(parsed.percentage, 80) : null,
        parsed.score ? cleanText(parsed.score, 80) : null,
        parsed.startDate ? cleanText(parsed.startDate, 60) : null,
        parsed.endDate ? cleanText(parsed.endDate, 60) : null,
        cleanText(parsed.description, 1500),
        parsed.displayOrder,
        parsed.published ? 1 : 0,
        new Date().toISOString(),
        id,
      ]
    );
    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Education record not found.' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/education/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    const result = await db.execute('DELETE FROM education WHERE id=$1', [id]);
    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Education record not found.' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// 08. CERTIFICATE MANAGEMENT SYSTEM
// -----------------------------------------------------------------------------
const certificateMetaSchema = z.object({
  title: z.string().trim().min(2, 'Certificate title is required').max(200),
  organization: z.string().trim().min(2, 'Issuing organization is required').max(200),
  description: z.string().trim().max(2000).default(''),
  issueDate: z.string().trim().max(60).nullable().optional(),
  credentialId: z.string().trim().max(150).nullable().optional(),
  verificationUrl: z.string().trim().max(500).nullable().optional(),
  category: z.string().trim().max(100).default('General'),
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  published: z
    .union([z.boolean(), z.string()])
    .transform((v) => (typeof v === 'boolean' ? v : v === 'true' || v === '1'))
    .default(true),
});

router.get('/certificates', async (req, res, next) => {
  try {
    const db = getDb();
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'order';
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));

    const orderSql =
      sort === 'newest'
        ? 'ORDER BY id DESC'
        : sort === 'title'
        ? 'ORDER BY title ASC'
        : 'ORDER BY display_order ASC, id DESC';

    const rows = await db.query(`SELECT * FROM certificates ${orderSql}`);
    const filtered = rows
      .map((r) => {
        const id = Number(r.id);
        return {
          id,
          title: String(r.title),
          organization: String(r.organization),
          description: String(r.description ?? ''),
          originalFilename: String(r.original_filename),
          mimeType: String(r.mime_type),
          fileSize: Number(r.file_size ?? 0),
          credentialId: r.credential_id ? String(r.credential_id) : null,
          verificationUrl: r.verification_url ? String(r.verification_url) : null,
          issueDate: r.issue_date ? String(r.issue_date) : null,
          category: String(r.category ?? 'General'),
          displayOrder: Number(r.display_order ?? 0),
          published: Boolean(r.published),
          previewUrl: `/api/files/certificates/${id}/preview`,
          downloadUrl: `/api/files/certificates/${id}/download`,
          createdAt: String(r.created_at),
        };
      })
      .filter((c) => {
        if (category && category !== 'All' && c.category !== category) return false;
        if (q) {
          const hay = `${c.title} ${c.organization} ${c.category} ${c.credentialId || ''}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const items = filtered.slice((page - 1) * limit, page * limit);

    res.json({ certificates: items, total, page, totalPages });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/certificates',
  uploadSingleMiddleware,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const validated = validateUploadedFile(req.file, 'pdf_or_image');
      const parsed = certificateMetaSchema.parse(req.body);
      const storedPath = await saveStoredFile(
        'certificates',
        validated.buffer,
        validated.ext,
        validated.mimeType
      );

      const db = getDb();
      const inserted = await db.queryOne<{ id: number }>(
        `INSERT INTO certificates (
          title, organization, description, file_path, original_filename, mime_type, file_size,
          credential_id, verification_url, issue_date, category, display_order, published, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING id`,
        [
          cleanText(parsed.title, 200),
          cleanText(parsed.organization, 200),
          cleanText(parsed.description, 2000),
          storedPath,
          validated.originalName,
          validated.mimeType,
          validated.size,
          parsed.credentialId ? cleanText(parsed.credentialId, 150) : null,
          safeUrl(parsed.verificationUrl),
          parsed.issueDate ? cleanText(parsed.issueDate, 60) : null,
          cleanText(parsed.category, 100),
          parsed.displayOrder,
          parsed.published ? 1 : 0,
          new Date().toISOString(),
        ]
      );

      await logActivity({
        administratorId: adminId(req),
        action: 'CERTIFICATE_UPLOADED',
        entityType: 'certificate',
        description: `Uploaded certificate "${parsed.title}" (${validated.originalName}).`,
        ipAddress: req.ip,
      });

      res.status(201).json({
        id: inserted?.id,
        previewUrl: `/api/files/certificates/${inserted?.id}/preview`,
        downloadUrl: `/api/files/certificates/${inserted?.id}/download`,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.put('/certificates/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = certificateMetaSchema.parse(req.body);
    const db = getDb();
    const result = await db.execute(
      `UPDATE certificates SET
        title=$1, organization=$2, description=$3, credential_id=$4, verification_url=$5,
        issue_date=$6, category=$7, display_order=$8, published=$9, updated_at=$10
       WHERE id=$11`,
      [
        cleanText(parsed.title, 200),
        cleanText(parsed.organization, 200),
        cleanText(parsed.description, 2000),
        parsed.credentialId ? cleanText(parsed.credentialId, 150) : null,
        safeUrl(parsed.verificationUrl),
        parsed.issueDate ? cleanText(parsed.issueDate, 60) : null,
        cleanText(parsed.category, 100),
        parsed.displayOrder,
        parsed.published ? 1 : 0,
        new Date().toISOString(),
        id,
      ]
    );

    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Certificate not found.' });
      return;
    }

    await logActivity({
      administratorId: adminId(req),
      action: 'CERTIFICATE_UPDATED',
      entityType: 'certificate',
      description: `Updated certificate "${parsed.title}" (published: ${parsed.published}).`,
      ipAddress: req.ip,
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/certificates/:id/file',
  uploadSingleMiddleware,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = Number(req.params.id);
      const validated = validateUploadedFile(req.file, 'pdf_or_image');
      const db = getDb();

      const existing = await db.queryOne<{ id: number; title: string; file_path: string }>(
        'SELECT id, title, file_path FROM certificates WHERE id=$1',
        [id]
      );
      if (!existing) {
        res.status(404).json({ error: 'Certificate not found.' });
        return;
      }

      const newStoredPath = await saveStoredFile(
        'certificates',
        validated.buffer,
        validated.ext,
        validated.mimeType
      );

      await db.execute(
        `UPDATE certificates SET
          file_path=$1, original_filename=$2, mime_type=$3, file_size=$4, updated_at=$5
         WHERE id=$6`,
        [
          newStoredPath,
          validated.originalName,
          validated.mimeType,
          validated.size,
          new Date().toISOString(),
          id,
        ]
      );

      await deleteStoredFile(existing.file_path);

      await logActivity({
        administratorId: adminId(req),
        action: 'CERTIFICATE_REPLACED',
        entityType: 'certificate',
        description: `Replaced file for certificate "${existing.title}" with ${validated.originalName}.`,
        ipAddress: req.ip,
      });

      res.json({
        success: true,
        originalFilename: validated.originalName,
        mimeType: validated.mimeType,
        fileSize: validated.size,
        previewUrl: `/api/files/certificates/${id}/preview`,
        downloadUrl: `/api/files/certificates/${id}/download`,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.patch('/certificates/reorder', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = z.object({ orderedIds: z.array(z.number().int().positive()) }).parse(req.body);
    const db = getDb();
    for (let i = 0; i < parsed.orderedIds.length; i++) {
      await db.execute('UPDATE certificates SET display_order = $1 WHERE id = $2', [
        i + 1,
        parsed.orderedIds[i],
      ]);
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/certificates/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    const cert = await db.queryOne<{ title: string; file_path: string }>(
      'SELECT title, file_path FROM certificates WHERE id=$1',
      [id]
    );
    if (!cert) {
      res.status(404).json({ error: 'Certificate not found.' });
      return;
    }

    await db.execute('DELETE FROM certificates WHERE id=$1', [id]);
    await deleteStoredFile(cert.file_path);

    await logActivity({
      administratorId: adminId(req),
      action: 'CERTIFICATE_DELETED',
      entityType: 'certificate',
      description: `Deleted certificate "${cert.title}".`,
      ipAddress: req.ip,
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// 09. ACHIEVEMENTS MANAGEMENT
// -----------------------------------------------------------------------------
const achievementSchema = z.object({
  title: z.string().trim().min(2).max(200),
  organization: z.string().trim().max(200).default(''),
  category: z.string().trim().max(100).default('Technical'),
  description: z.string().trim().max(2000).default(''),
  date: z.string().trim().max(60).nullable().optional(),
  verificationUrl: z.string().trim().max(500).nullable().optional(),
  displayOrder: z.number().int().min(0).max(9999).default(0),
  published: z.boolean().default(true),
});

router.get('/achievements', async (_req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.query('SELECT * FROM achievements ORDER BY display_order ASC, id DESC');
    res.json({
      achievements: rows.map((r) => ({
        id: Number(r.id),
        title: String(r.title),
        organization: String(r.organization ?? ''),
        category: String(r.category ?? 'Technical'),
        description: String(r.description ?? ''),
        date: r.date ? String(r.date) : null,
        imageUrl: r.image_url ? String(r.image_url) : null,
        documentUrl: r.document_url ? String(r.document_url) : null,
        verificationUrl: r.verification_url ? String(r.verification_url) : null,
        displayOrder: Number(r.display_order ?? 0),
        published: Boolean(r.published),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/achievements', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = achievementSchema.parse(req.body);
    const db = getDb();
    const inserted = await db.queryOne<{ id: number }>(
      `INSERT INTO achievements (
        title, organization, category, description, date, verification_url,
        display_order, published, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
      [
        cleanText(parsed.title, 200),
        cleanText(parsed.organization, 200),
        cleanText(parsed.category, 100),
        cleanText(parsed.description, 2000),
        parsed.date ? cleanText(parsed.date, 60) : null,
        safeUrl(parsed.verificationUrl),
        parsed.displayOrder,
        parsed.published ? 1 : 0,
        new Date().toISOString(),
      ]
    );
    await logActivity({
      administratorId: adminId(req),
      action: 'ACHIEVEMENT_CREATED',
      entityType: 'achievement',
      description: `Added achievement "${parsed.title}".`,
      ipAddress: req.ip,
    });
    res.status(201).json({ id: inserted?.id });
  } catch (err) {
    next(err);
  }
});

router.put('/achievements/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = achievementSchema.parse(req.body);
    const db = getDb();
    const result = await db.execute(
      `UPDATE achievements SET
        title=$1, organization=$2, category=$3, description=$4, date=$5,
        verification_url=$6, display_order=$7, published=$8, updated_at=$9
       WHERE id=$10`,
      [
        cleanText(parsed.title, 200),
        cleanText(parsed.organization, 200),
        cleanText(parsed.category, 100),
        cleanText(parsed.description, 2000),
        parsed.date ? cleanText(parsed.date, 60) : null,
        safeUrl(parsed.verificationUrl),
        parsed.displayOrder,
        parsed.published ? 1 : 0,
        new Date().toISOString(),
        id,
      ]
    );
    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Achievement not found.' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/achievements/:id/media',
  uploadSingleMiddleware,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = Number(req.params.id);
      const kind = req.query.kind === 'document' ? 'document' : 'image';
      const validated = validateUploadedFile(
        req.file,
        kind === 'image' ? 'image' : 'pdf_or_image'
      );
      const db = getDb();
      const row = await db.queryOne<{
        id: number;
        image_url: string | null;
        document_url: string | null;
      }>('SELECT id, image_url, document_url FROM achievements WHERE id=$1', [id]);
      if (!row) {
        res.status(404).json({ error: 'Achievement not found.' });
        return;
      }

      const storedPath = await saveStoredFile(
        'achievements',
        validated.buffer,
        validated.ext,
        validated.mimeType
      );
      const filename = storedPath.split('/').pop()!;
      const publicUrl = `/api/files/media/achievements/${filename}`;
      const column = kind === 'document' ? 'document_url' : 'image_url';
      const oldUrl = kind === 'document' ? row.document_url : row.image_url;

      if (oldUrl?.startsWith('/api/files/media/achievements/')) {
        const oldName = oldUrl.split('/').pop();
        if (oldName) await deleteStoredFile(`achievements/${oldName}`);
      }

      await db.execute(`UPDATE achievements SET ${column}=$1, updated_at=$2 WHERE id=$3`, [
        publicUrl,
        new Date().toISOString(),
        id,
      ]);

      res.json({ url: publicUrl, kind });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/achievements/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    const row = await db.queryOne<{
      title: string;
      image_url: string | null;
      document_url: string | null;
    }>('SELECT title, image_url, document_url FROM achievements WHERE id=$1', [id]);
    if (!row) {
      res.status(404).json({ error: 'Achievement not found.' });
      return;
    }
    for (const u of [row.image_url, row.document_url]) {
      if (u?.startsWith('/api/files/media/achievements/')) {
        const name = u.split('/').pop();
        if (name) await deleteStoredFile(`achievements/${name}`);
      }
    }
    await db.execute('DELETE FROM achievements WHERE id=$1', [id]);
    await logActivity({
      administratorId: adminId(req),
      action: 'ACHIEVEMENT_DELETED',
      entityType: 'achievement',
      description: `Deleted achievement "${row.title}".`,
      ipAddress: req.ip,
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// 10. RESUME MANAGEMENT
// -----------------------------------------------------------------------------
const resumeUploadSchema = z.object({
  title: z.string().trim().min(2).max(200).default('Manojkumar G M – Resume'),
  version: z.string().trim().min(1).max(60).default('v1.0'),
  notes: z.string().trim().max(500).default(''),
  published: z
    .union([z.boolean(), z.string()])
    .transform((v) => (typeof v === 'boolean' ? v : v === 'true' || v === '1'))
    .default(true),
});

router.get('/resumes', async (_req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.query('SELECT * FROM resumes ORDER BY id DESC');
    res.json({
      resumes: rows.map((r) => {
        const id = Number(r.id);
        return {
          id,
          title: String(r.title),
          version: String(r.version),
          originalFilename: String(r.original_filename),
          fileSize: Number(r.file_size ?? 0),
          notes: String(r.notes ?? ''),
          published: Boolean(r.published),
          uploadedAt: String(r.uploaded_at),
          viewUrl: `/api/files/resume/${id}/view`,
          downloadUrl: `/api/files/resume/${id}/download`,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/resumes', uploadSingleMiddleware, async (req: AuthenticatedRequest, res, next) => {
  try {
    const validated = validateUploadedFile(req.file, 'pdf');
    const parsed = resumeUploadSchema.parse(req.body);
    const storedPath = await saveStoredFile(
      'resumes',
      validated.buffer,
      validated.ext,
      validated.mimeType
    );

    const db = getDb();
    if (parsed.published) {
      await db.execute('UPDATE resumes SET published = 0');
    }

    const inserted = await db.queryOne<{ id: number }>(
      `INSERT INTO resumes (title, version, file_path, original_filename, file_size, notes, published, uploaded_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [
        cleanText(parsed.title, 200),
        cleanText(parsed.version, 60),
        storedPath,
        validated.originalName,
        validated.size,
        cleanText(parsed.notes, 500),
        parsed.published ? 1 : 0,
        new Date().toISOString(),
      ]
    );

    await logActivity({
      administratorId: adminId(req),
      action: 'RESUME_UPLOADED',
      entityType: 'resume',
      description: `Uploaded resume "${parsed.version}" (${validated.originalName}).`,
      ipAddress: req.ip,
    });

    res.status(201).json({
      id: inserted?.id,
      viewUrl: `/api/files/resume/${inserted?.id}/view`,
      downloadUrl: `/api/files/resume/${inserted?.id}/download`,
    });
  } catch (err) {
    next(err);
  }
});

router.put('/resumes/:id/publish', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = z.object({ published: z.boolean() }).parse(req.body);
    const db = getDb();
    const existing = await db.queryOne<{ id: number; version: string }>(
      'SELECT id, version FROM resumes WHERE id=$1',
      [id]
    );
    if (!existing) {
      res.status(404).json({ error: 'Resume version not found.' });
      return;
    }

    if (parsed.published) {
      await db.execute('UPDATE resumes SET published = 0');
    }
    await db.execute('UPDATE resumes SET published = $1 WHERE id = $2', [
      parsed.published ? 1 : 0,
      id,
    ]);

    await logActivity({
      administratorId: adminId(req),
      action: parsed.published ? 'RESUME_PUBLISHED' : 'RESUME_UNPUBLISHED',
      entityType: 'resume',
      description: `${parsed.published ? 'Published' : 'Unpublished'} resume ${existing.version}.`,
      ipAddress: req.ip,
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/resumes/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    const resume = await db.queryOne<{ version: string; file_path: string }>(
      'SELECT version, file_path FROM resumes WHERE id=$1',
      [id]
    );
    if (!resume) {
      res.status(404).json({ error: 'Resume not found.' });
      return;
    }

    await db.execute('DELETE FROM resumes WHERE id=$1', [id]);
    await deleteStoredFile(resume.file_path);

    await logActivity({
      administratorId: adminId(req),
      action: 'RESUME_DELETED',
      entityType: 'resume',
      description: `Deleted resume version ${resume.version}.`,
      ipAddress: req.ip,
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// 11. CONTACT MESSAGE MANAGEMENT
// -----------------------------------------------------------------------------
router.get('/messages', async (req, res, next) => {
  try {
    const db = getDb();
    const filter = typeof req.query.filter === 'string' ? req.query.filter : 'all';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));

    const rows = await db.query('SELECT * FROM contact_messages ORDER BY id DESC');
    const filtered = rows
      .map((m) => ({
        id: Number(m.id),
        senderName: String(m.sender_name),
        senderEmail: String(m.sender_email),
        subject: String(m.subject),
        message: String(m.message),
        readStatus: Boolean(m.read_status),
        emailNotified: Boolean(m.email_notified),
        createdAt: String(m.created_at),
      }))
      .filter((m) => {
        if (filter === 'unread' && m.readStatus) return false;
        if (filter === 'read' && !m.readStatus) return false;
        if (q) {
          const hay = `${m.senderName} ${m.senderEmail} ${m.subject} ${m.message}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const items = filtered.slice((page - 1) * limit, page * limit);

    res.json({ messages: items, total, page, totalPages });
  } catch (err) {
    next(err);
  }
});

router.patch('/messages/:id/read', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = z.object({ read: z.boolean() }).parse(req.body);
    const db = getDb();
    const result = await db.execute('UPDATE contact_messages SET read_status=$1 WHERE id=$2', [
      parsed.read ? 1 : 0,
      id,
    ]);
    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/messages/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    const result = await db.execute('DELETE FROM contact_messages WHERE id=$1', [id]);
    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    await logActivity({
      administratorId: adminId(req),
      action: 'MESSAGE_DELETED',
      entityType: 'message',
      description: `Deleted contact message #${id}.`,
      ipAddress: req.ip,
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// 12 & 14. APPEARANCE & SEO SETTINGS
// -----------------------------------------------------------------------------
const appearanceSchema = z.object({
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  enableBootScreen: z.boolean(),
  enable3DCore: z.boolean(),
  enableTerminal: z.boolean(),
  enableConnectionMap: z.boolean(),
  enableParticles: z.boolean(),
});

const seoSchema = z.object({
  pageTitle: z.string().trim().min(3).max(160),
  metaDescription: z.string().trim().min(10).max(400),
  keywords: z.string().trim().max(400),
  canonicalUrl: z.string().trim().max(300),
  ogTitle: z.string().trim().max(160),
  ogDescription: z.string().trim().max(300),
});

router.get('/settings', async (_req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.query('SELECT setting_key, setting_value_json FROM site_settings');
    const map = new Map<string, string>();
    for (const r of rows) map.set(String(r.setting_key), String(r.setting_value_json));
    res.json({
      appearance: parseJsonObject(map.get('appearance'), DEFAULT_APPEARANCE),
      seo: parseJsonObject(map.get('seo'), DEFAULT_SEO),
    });
  } catch (err) {
    next(err);
  }
});

async function upsertSetting(key: string, value: unknown): Promise<void> {
  const db = getDb();
  const existing = await db.queryOne('SELECT id FROM site_settings WHERE setting_key=$1', [key]);
  const json = JSON.stringify(value);
  const nowIso = new Date().toISOString();
  if (existing) {
    await db.execute(
      'UPDATE site_settings SET setting_value_json=$1, updated_at=$2 WHERE setting_key=$3',
      [json, nowIso, key]
    );
  } else {
    await db.execute(
      'INSERT INTO site_settings (setting_key, setting_value_json, updated_at) VALUES ($1,$2,$3)',
      [key, json, nowIso]
    );
  }
}

router.put('/settings/appearance', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = appearanceSchema.parse(req.body);
    await upsertSetting('appearance', parsed);
    await logActivity({
      administratorId: adminId(req),
      action: 'APPEARANCE_UPDATED',
      entityType: 'settings',
      description: 'Updated website appearance & interactive visual toggles.',
      ipAddress: req.ip,
    });
    res.json({ success: true, appearance: parsed });
  } catch (err) {
    next(err);
  }
});

router.put('/settings/seo', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = seoSchema.parse(req.body);
    await upsertSetting('seo', parsed);
    await logActivity({
      administratorId: adminId(req),
      action: 'SEO_UPDATED',
      entityType: 'settings',
      description: 'Updated website SEO & Open Graph metadata.',
      ipAddress: req.ip,
    });
    res.json({ success: true, seo: parsed });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// 13. SOCIAL LINKS MANAGEMENT
// -----------------------------------------------------------------------------
const socialLinkSchema = z.object({
  platform: z.string().trim().min(2).max(80),
  label: z.string().trim().min(2).max(120),
  url: z.string().trim().url('Must be a valid http/https URL').max(500),
  iconName: z.string().trim().max(60).default('link'),
  displayOrder: z.number().int().min(0).max(9999).default(0),
  published: z.boolean().default(true),
});

router.get('/social-links', async (_req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.query('SELECT * FROM social_links ORDER BY display_order ASC, id ASC');
    res.json({
      socialLinks: rows.map((r) => ({
        id: Number(r.id),
        platform: String(r.platform),
        label: String(r.label),
        url: String(r.url),
        iconName: String(r.icon_name ?? 'link'),
        displayOrder: Number(r.display_order ?? 0),
        published: Boolean(r.published),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/social-links', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = socialLinkSchema.parse(req.body);
    const verifiedUrl = safeUrl(parsed.url);
    if (!verifiedUrl) {
      res.status(400).json({ error: 'Only http:// or https:// URLs are allowed.' });
      return;
    }
    const db = getDb();
    const inserted = await db.queryOne<{ id: number }>(
      `INSERT INTO social_links (platform, label, url, icon_name, display_order, published)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [
        cleanText(parsed.platform, 80),
        cleanText(parsed.label, 120),
        verifiedUrl,
        cleanText(parsed.iconName, 60),
        parsed.displayOrder,
        parsed.published ? 1 : 0,
      ]
    );
    res.status(201).json({ id: inserted?.id });
  } catch (err) {
    next(err);
  }
});

router.put('/social-links/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = socialLinkSchema.parse(req.body);
    const verifiedUrl = safeUrl(parsed.url);
    if (!verifiedUrl) {
      res.status(400).json({ error: 'Only http:// or https:// URLs are allowed.' });
      return;
    }
    const db = getDb();
    const result = await db.execute(
      `UPDATE social_links SET platform=$1, label=$2, url=$3, icon_name=$4, display_order=$5, published=$6 WHERE id=$7`,
      [
        cleanText(parsed.platform, 80),
        cleanText(parsed.label, 120),
        verifiedUrl,
        cleanText(parsed.iconName, 60),
        parsed.displayOrder,
        parsed.published ? 1 : 0,
        id,
      ]
    );
    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Social link not found.' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/social-links/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    const result = await db.execute('DELETE FROM social_links WHERE id=$1', [id]);
    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Social link not found.' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// 15. ACCOUNT & SECURITY SETTINGS
// -----------------------------------------------------------------------------
router.put('/account', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = z
      .object({
        username: z
          .string()
          .trim()
          .min(3)
          .max(60)
          .regex(/^[a-zA-Z0-9_.-]+$/),
        email: z.string().trim().email().max(255),
      })
      .parse(req.body);

    const db = getDb();
    const userId = req.adminUser!.id;
    await db.execute(
      'UPDATE users SET username=$1, email=$2, updated_at=$3 WHERE id=$4',
      [cleanText(parsed.username, 60), parsed.email.toLowerCase(), new Date().toISOString(), userId]
    );

    await logActivity({
      administratorId: userId,
      action: 'ACCOUNT_UPDATED',
      entityType: 'account',
      description: `Updated admin profile (${parsed.username}).`,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      user: { id: userId, username: parsed.username, email: parsed.email.toLowerCase(), role: 'admin' },
    });
  } catch (err) {
    next(err);
  }
});

router.put('/account/password', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = z
      .object({
        currentPassword: z.string().min(1),
        newPassword: z.string().min(8, 'New password must be at least 8 characters').max(200),
      })
      .parse(req.body);

    const db = getDb();
    const user = await db.queryOne<{ id: number; password_hash: string }>(
      'SELECT id, password_hash FROM users WHERE id=$1',
      [req.adminUser!.id]
    );
    if (!user || !(await verifyPassword(parsed.currentPassword, user.password_hash))) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }

    const newHash = await hashPassword(parsed.newPassword);
    await db.execute('UPDATE users SET password_hash=$1, updated_at=$2 WHERE id=$3', [
      newHash,
      new Date().toISOString(),
      user.id,
    ]);

    await logActivity({
      administratorId: user.id,
      action: 'PASSWORD_CHANGED',
      entityType: 'security',
      description: 'Administrator password changed from security settings.',
      ipAddress: req.ip,
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get('/activity-logs', async (req, res, next) => {
  try {
    const db = getDb();
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 25)));
    const rows = await db.query('SELECT * FROM activity_logs ORDER BY id DESC');
    const total = rows.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const items = rows.slice((page - 1) * limit, page * limit).map((a) => ({
      id: Number(a.id),
      action: String(a.action),
      entityType: String(a.entity_type),
      description: String(a.description),
      ipAddress: a.ip_address ? String(a.ip_address) : null,
      createdAt: String(a.created_at),
    }));
    res.json({ logs: items, total, page, totalPages });
  } catch (err) {
    next(err);
  }
});

export default router;
