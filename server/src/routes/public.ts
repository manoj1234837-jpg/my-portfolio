import { Router } from 'express';
import { getDb } from '../db/adapter.js';
import { parseJsonArray, parseJsonObject } from '../utils/sanitize.js';
import { env } from '../config/env.js';

const router = Router();

export const DEFAULT_APPEARANCE = {
  primaryColor: '#00E5FF',
  secondaryColor: '#8B5CF6',
  accentColor: '#2563EB',
  enableBootScreen: true,
  enable3DCore: true,
  enableTerminal: true,
  enableConnectionMap: true,
  enableParticles: true,
};

export const DEFAULT_SEO = {
  pageTitle: 'Manojkumar G M | Machine Learning Engineer & Software Developer Portfolio',
  metaDescription:
    'Explore the portfolio of Manojkumar G M, an Information Technology student passionate about Machine Learning, Python, software development, and intelligent digital solutions.',
  keywords:
    'Manojkumar G M, Neural Nexus, Machine Learning Engineer, Software Developer, Python, Java, Portfolio',
  canonicalUrl: env.publicSiteUrl,
  ogTitle: 'NEURAL NEXUS | Manojkumar G M – The Digital Intelligence Experience',
  ogDescription: 'Transforming Ideas into Intelligent Digital Experiences.',
};

function formatProject(row: Record<string, unknown>) {
  return {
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
    updatedAt: String(row.updated_at),
  };
}

function formatCertificate(row: Record<string, unknown>) {
  const id = Number(row.id);
  return {
    id,
    title: String(row.title),
    organization: String(row.organization),
    description: String(row.description ?? ''),
    originalFilename: String(row.original_filename),
    mimeType: String(row.mime_type),
    fileSize: Number(row.file_size ?? 0),
    credentialId: row.credential_id ? String(row.credential_id) : null,
    verificationUrl: row.verification_url ? String(row.verification_url) : null,
    issueDate: row.issue_date ? String(row.issue_date) : null,
    category: String(row.category ?? 'General'),
    displayOrder: Number(row.display_order ?? 0),
    published: Boolean(row.published),
    previewUrl: `/api/files/certificates/${id}/preview`,
    downloadUrl: `/api/files/certificates/${id}/download`,
    createdAt: String(row.created_at),
  };
}

router.get('/portfolio', async (_req, res, next) => {
  try {
    const db = getDb();

    const [
      profileRow,
      journeyRows,
      skillRows,
      projectRows,
      internshipRows,
      educationRows,
      certRows,
      achievementRows,
      latestResumeRow,
      socialRows,
      settingsRows,
    ] = await Promise.all([
      db.queryOne('SELECT * FROM profile ORDER BY id ASC LIMIT 1'),
      db.query('SELECT * FROM journey_milestones WHERE published = 1 ORDER BY display_order ASC, id ASC'),
      db.query('SELECT * FROM skills ORDER BY display_order ASC, id ASC'),
      db.query('SELECT * FROM projects WHERE published = 1 ORDER BY display_order ASC, id ASC'),
      db.query('SELECT * FROM internships WHERE published = 1 ORDER BY display_order ASC, id ASC'),
      db.query('SELECT * FROM education WHERE published = 1 ORDER BY display_order ASC, id ASC'),
      db.query('SELECT * FROM certificates WHERE published = 1 ORDER BY display_order ASC, id DESC'),
      db.query('SELECT * FROM achievements WHERE published = 1 ORDER BY display_order ASC, id DESC'),
      db.queryOne('SELECT * FROM resumes WHERE published = 1 ORDER BY id DESC LIMIT 1'),
      db.query('SELECT * FROM social_links WHERE published = 1 ORDER BY display_order ASC, id ASC'),
      db.query('SELECT setting_key, setting_value_json FROM site_settings'),
    ]);

    const settingsMap = new Map<string, string>();
    for (const s of settingsRows) {
      settingsMap.set(String(s.setting_key), String(s.setting_value_json));
    }

    const appearance = parseJsonObject(settingsMap.get('appearance'), DEFAULT_APPEARANCE);
    const seo = parseJsonObject(settingsMap.get('seo'), DEFAULT_SEO);

    const profile = profileRow
      ? {
          id: Number(profileRow.id),
          name: String(profileRow.name),
          professionalTitle: String(profileRow.professional_title),
          identityLine: String(profileRow.identity_line ?? ''),
          mainTagline: String(profileRow.main_tagline ?? ''),
          altTagline: String(profileRow.alt_tagline ?? ''),
          biography: String(profileRow.biography),
          aboutCards: parseJsonArray<{ code: string; title: string; description: string; icon?: string }>(
            profileRow.about_cards_json
          ),
          areasOfInterest: parseJsonArray<string>(profileRow.areas_of_interest_json),
          languages: parseJsonArray<{ name: string; proficiency: string }>(profileRow.languages_json),
          location: String(profileRow.location ?? ''),
          email: String(profileRow.email ?? ''),
          phone: String(profileRow.phone ?? ''),
          profileImage: profileRow.profile_image ? String(profileRow.profile_image) : null,
          availabilityStatus: String(profileRow.availability_status ?? 'available'),
          availabilityText: String(profileRow.availability_text ?? ''),
          updatedAt: String(profileRow.updated_at),
        }
      : null;

    const internships = internshipRows.map((row) => ({
      id: Number(row.id),
      organization: String(row.organization ?? ''),
      designation: String(row.designation),
      duration: String(row.duration ?? ''),
      startDate: row.start_date ? String(row.start_date) : null,
      endDate: row.end_date ? String(row.end_date) : null,
      description: String(row.description ?? ''),
      responsibilities: parseJsonArray<string>(row.responsibilities_json),
      certificateUrl: row.certificate_url ? String(row.certificate_url) : null,
      supportingDocUrl: row.supporting_doc_url ? String(row.supporting_doc_url) : null,
      displayOrder: Number(row.display_order ?? 0),
    }));

    const education = educationRows.map((row) => ({
      id: Number(row.id),
      degree: String(row.degree),
      institution: String(row.institution),
      department: String(row.department ?? ''),
      academicYear: String(row.academic_year ?? ''),
      cgpa: row.cgpa ? String(row.cgpa) : null,
      percentage: row.percentage ? String(row.percentage) : null,
      score: row.score ? String(row.score) : null,
      startDate: row.start_date ? String(row.start_date) : null,
      endDate: row.end_date ? String(row.end_date) : null,
      description: String(row.description ?? ''),
      displayOrder: Number(row.display_order ?? 0),
    }));

    const achievements = achievementRows.map((row) => ({
      id: Number(row.id),
      title: String(row.title),
      organization: String(row.organization ?? ''),
      category: String(row.category ?? 'Technical'),
      description: String(row.description ?? ''),
      date: row.date ? String(row.date) : null,
      imageUrl: row.image_url ? String(row.image_url) : null,
      imageDownloadUrl: row.image_url ? `/api/files/achievements/${Number(row.id)}/download?kind=image` : null,
      documentUrl: row.document_url ? String(row.document_url) : null,
      documentDownloadUrl: row.document_url ? `/api/files/achievements/${Number(row.id)}/download` : null,
      verificationUrl: row.verification_url ? String(row.verification_url) : null,
      displayOrder: Number(row.display_order ?? 0),
    }));

    const latestResume = latestResumeRow
      ? {
          id: Number(latestResumeRow.id),
          title: String(latestResumeRow.title),
          version: String(latestResumeRow.version),
          originalFilename: String(latestResumeRow.original_filename),
          fileSize: Number(latestResumeRow.file_size ?? 0),
          notes: String(latestResumeRow.notes ?? ''),
          uploadedAt: String(latestResumeRow.uploaded_at),
          viewUrl: '/api/files/resume/latest/view',
          downloadUrl: '/api/files/resume/latest/download',
        }
      : null;

    res.json({
      profile,
      journey: journeyRows.map((r) => ({
        id: Number(r.id),
        title: String(r.title),
        subtitle: String(r.subtitle ?? ''),
        period: String(r.period ?? ''),
        description: String(r.description ?? ''),
        category: String(r.category ?? 'milestone'),
        displayOrder: Number(r.display_order ?? 0),
      })),
      skills: skillRows.map((s) => ({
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
      projects: projectRows.map(formatProject),
      internships,
      education,
      certificates: certRows.map(formatCertificate),
      achievements,
      latestResume,
      socialLinks: socialRows.map((l) => ({
        id: Number(l.id),
        platform: String(l.platform),
        label: String(l.label),
        url: String(l.url),
        iconName: String(l.icon_name ?? 'link'),
        displayOrder: Number(l.display_order ?? 0),
      })),
      appearance,
      seo,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/projects/:slugOrId', async (req, res, next) => {
  try {
    const db = getDb();
    const raw = req.params.slugOrId;
    const isNumeric = /^\d+$/.test(raw);
    const row = isNumeric
      ? await db.queryOne('SELECT * FROM projects WHERE id = $1 AND published = 1', [Number(raw)])
      : await db.queryOne('SELECT * FROM projects WHERE slug = $1 AND published = 1', [raw]);

    if (!row) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    res.json({ project: formatProject(row) });
  } catch (err) {
    next(err);
  }
});

router.get('/certificates', async (req, res, next) => {
  try {
    const db = getDb();
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';

    const rows = await db.query(
      'SELECT * FROM certificates WHERE published = 1 ORDER BY display_order ASC, id DESC'
    );

    const filtered = rows
      .map(formatCertificate)
      .filter((c) => {
        if (category && category !== 'All' && c.category !== category) return false;
        if (q) {
          const hay = `${c.title} ${c.organization} ${c.description} ${c.category} ${c.credentialId || ''}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      });

    res.json({ certificates: filtered });
  } catch (err) {
    next(err);
  }
});

router.get('/sitemap.xml', async (_req, res, next) => {
  try {
    const db = getDb();
    const projects = await db.query<{ slug: string; updated_at: string }>(
      'SELECT slug, updated_at FROM projects WHERE published = 1 ORDER BY display_order ASC'
    );
    const base = env.publicSiteUrl;
    const urls = [
      `<url><loc>${base}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
      ...projects.map(
        (p) =>
          `<url><loc>${base}/projects/${encodeURIComponent(p.slug)}</loc><changefreq>monthly</changefreq><priority>0.8</priority></url>`
      ),
    ];

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`
    );
  } catch (err) {
    next(err);
  }
});

router.get('/robots.txt', (_req, res) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin\n\nSitemap: ${env.publicSiteUrl}/api/public/sitemap.xml\n`
  );
});

export default router;
