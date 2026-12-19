import fs from 'node:fs';
import path from 'node:path';
import { getDb, DbClient } from './adapter.js';
import { env, REPO_ROOT, SERVER_ROOT } from '../config/env.js';
import { hashPassword } from '../utils/crypto.js';

export async function runMigrations(db: DbClient & { execRaw(sql: string): Promise<void> }): Promise<void> {
  const schemaFilename = db.driver === 'postgres' ? 'schema.pg.sql' : 'schema.sqlite.sql';
  const schemaPath = path.join(SERVER_ROOT, 'src', 'db', schemaFilename);
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
  await db.execRaw(schemaSql);
}

async function countRows(db: DbClient, table: string): Promise<number> {
  const row = await db.queryOne<{ cnt: number | string }>(`SELECT COUNT(*) AS cnt FROM ${table}`);
  return Number(row?.cnt ?? 0);
}

export async function seedInitialData(db = getDb()): Promise<void> {
  // 1. Seed Profile if empty
  if ((await countRows(db, 'profile')) === 0) {
    const aboutCards = [
      {
        code: '01',
        title: 'TECHNOLOGY EXPLORER',
        description:
          'Passionate about understanding new technologies and transforming knowledge into practical applications.',
        icon: 'compass',
      },
      {
        code: '02',
        title: 'PROBLEM SOLVER',
        description:
          'Interested in programming challenges, logical thinking, and building efficient solutions.',
        icon: 'cpu',
      },
      {
        code: '03',
        title: 'CONTINUOUS LEARNER',
        description:
          'Focused on improving technical knowledge through projects, practical learning, and experimentation.',
        icon: 'sparkles',
      },
    ];

    const areasOfInterest = [
      'AI & ML Engineer',
      'Data Scientist',
      'Software Development',
      'Machine Learning',
      'Deep Learning',
      'Data Engineer',
      'Web Development',
      'Cloud Computing',
    ];

    const languages = [
      { name: 'Tamil', proficiency: 'Native' },
      { name: 'English', proficiency: 'Intermediate' },
      { name: 'Malayalam', proficiency: 'Intermediate' },
    ];

    const bio = [
      'I am Manojkumar G M, a third-year B.Tech Information Technology student at Erode Sengunthar Engineering College. I have a strong interest in programming, machine learning, software development, and intelligent digital applications.',
      'My technical learning journey includes Python, Java, web technologies, database management, and foundational machine learning concepts. Through academic projects and practical development experiences, I continuously work on improving my problem-solving and technical skills.',
      'I believe technology becomes meaningful when it solves real-world problems. My goal is to develop intelligent, scalable, and user-friendly applications while continuously exploring emerging technologies.',
    ].join('\n\n');

    await db.execute(
      `INSERT INTO profile (
        name, professional_title, identity_line, main_tagline, alt_tagline,
        biography, about_cards_json, areas_of_interest_json, languages_json,
        location, email, phone, availability_status, availability_text
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        'MANOJKUMAR G M',
        'Aspiring Machine Learning Engineer | Software Developer',
        'Information Technology Student | Python Developer | Machine Learning Enthusiast | Software Developer',
        'Transforming Ideas into Intelligent Digital Experiences.',
        'Exploring Code. Building Intelligence. Engineering the Future.',
        bio,
        JSON.stringify(aboutCards),
        JSON.stringify(areasOfInterest),
        JSON.stringify(languages),
        'Erode, Tamil Nadu, India',
        'manocr39@gmail.com',
        '+91 6381240197',
        'available',
        'SYSTEM ONLINE • AVAILABLE FOR OPPORTUNITIES',
      ]
    );
  }

  // 2. Seed Journey Milestones if empty
  if ((await countRows(db, 'journey_milestones')) === 0) {
    const milestones = [
      {
        title: 'Higher Secondary – Computer Science (+2)',
        subtitle: 'Academic Foundation',
        period: 'Pre-Undergraduate',
        description:
          'Completed Higher Secondary education in Computer Science with 76.5% (459/600), building strong fundamentals in programming logic and computational thinking.',
        category: 'education',
        display_order: 1,
      },
      {
        title: 'B.Tech in Information Technology',
        subtitle: 'Erode Sengunthar Engineering College',
        period: 'Third Year (Current)',
        description:
          'Pursuing Bachelor of Technology in Information Technology (CGPA: 7.7 up to current semester), exploring OOP, Data Structures, DBMS, Software Engineering, and AI/ML.',
        category: 'education',
        display_order: 2,
      },
      {
        title: 'Software & Web Application Engineering',
        subtitle: 'Document Search Engine, EvalTech & PyMentor',
        period: 'Core Engineering Projects',
        description:
          'Designed and developed full-featured software systems including a Document Search Engine, EvalTech online evaluation platform, and PyMentor Python learning portal.',
        category: 'project',
        display_order: 3,
      },
      {
        title: 'Machine Learning & NLP Specialization',
        subtitle: '15-Day ML Internship & AI Models',
        period: 'Practical AI Experience',
        description:
          'Completed a 15-day Machine Learning internship and built Student Stress Prediction and Fake News Classification models using preprocessing, feature engineering, and TF-IDF.',
        category: 'internship',
        display_order: 4,
      },
      {
        title: 'Next Frontier: Intelligent Scalable Systems',
        subtitle: 'AI Engineering & Software Roles',
        period: 'Future Milestone',
        description:
          'Continuously advancing toward Machine Learning Engineering, Deep Learning, Data Science, and full-stack software roles solving impactful real-world challenges.',
        category: 'goal',
        display_order: 5,
      },
    ];

    for (const m of milestones) {
      await db.execute(
        `INSERT INTO journey_milestones (title, subtitle, period, description, category, display_order, published)
         VALUES ($1,$2,$3,$4,$5,$6,1)`,
        [m.title, m.subtitle, m.period, m.description, m.category, m.display_order]
      );
    }
  }

  // 3. Seed Skills if empty (Note: proficiency_level intentionally NULL so no fake percentages are invented)
  if ((await countRows(db, 'skills')) === 0) {
    const skillsSeed: Array<{
      category: string;
      skill_name: string;
      description: string;
      icon_name: string;
      order: number;
    }> = [
      // PROGRAMMING LANGUAGES
      {
        category: 'PROGRAMMING LANGUAGES',
        skill_name: 'Python',
        description: 'Primary language for Machine Learning, NLP pipelines, data handling, and backend scripting.',
        icon_name: 'terminal',
        order: 1,
      },
      {
        category: 'PROGRAMMING LANGUAGES',
        skill_name: 'Java',
        description: 'Object-oriented programming, data structures, and robust software development.',
        icon_name: 'coffee',
        order: 2,
      },
      // WEB TECHNOLOGIES
      {
        category: 'WEB TECHNOLOGIES',
        skill_name: 'HTML',
        description: 'Semantic web document structuring for accessible application interfaces.',
        icon_name: 'code',
        order: 1,
      },
      {
        category: 'WEB TECHNOLOGIES',
        skill_name: 'CSS',
        description: 'Responsive layouts, modern styling systems, and clean visual interfaces.',
        icon_name: 'palette',
        order: 2,
      },
      {
        category: 'WEB TECHNOLOGIES',
        skill_name: 'JavaScript',
        description: 'Interactive frontend logic, DOM orchestration, and web platform development.',
        icon_name: 'braces',
        order: 3,
      },
      // DATABASE TECHNOLOGIES
      {
        category: 'DATABASE TECHNOLOGIES',
        skill_name: 'MySQL',
        description: 'Relational schema design, structured queries, and application data storage.',
        icon_name: 'database',
        order: 1,
      },
      {
        category: 'DATABASE TECHNOLOGIES',
        skill_name: 'SQL',
        description: 'Writing optimized queries, joins, indexing, and data manipulation statements.',
        icon_name: 'table',
        order: 2,
      },
      {
        category: 'DATABASE TECHNOLOGIES',
        skill_name: 'Database Management Systems',
        description: 'Relational modeling, normalization, transaction integrity, and DBMS architecture.',
        icon_name: 'hard-drive',
        order: 3,
      },
      // DEVELOPMENT TOOLS
      {
        category: 'DEVELOPMENT TOOLS',
        skill_name: 'Visual Studio Code',
        description: 'Primary lightweight IDE for Python, web development, and debugging workflows.',
        icon_name: 'laptop',
        order: 1,
      },
      {
        category: 'DEVELOPMENT TOOLS',
        skill_name: 'IntelliJ IDEA',
        description: 'Enterprise Java development, refactoring, and project diagnostics.',
        icon_name: 'wrench',
        order: 2,
      },
      {
        category: 'DEVELOPMENT TOOLS',
        skill_name: 'Git',
        description: 'Distributed version control, branching strategies, and change tracking.',
        icon_name: 'git-branch',
        order: 3,
      },
      {
        category: 'DEVELOPMENT TOOLS',
        skill_name: 'GitHub',
        description: 'Source code hosting, collaborative workflows, and project portfolio management.',
        icon_name: 'git-commit',
        order: 4,
      },
      // CORE COMPUTER SCIENCE
      {
        category: 'CORE COMPUTER SCIENCE',
        skill_name: 'Object-Oriented Programming',
        description: 'Modular software architecture using encapsulation, inheritance, and polymorphism.',
        icon_name: 'blocks',
        order: 1,
      },
      {
        category: 'CORE COMPUTER SCIENCE',
        skill_name: 'Data Structures',
        description: 'Organizing data efficiently with arrays, trees, stacks, queues, and hash maps.',
        icon_name: 'network',
        order: 2,
      },
      {
        category: 'CORE COMPUTER SCIENCE',
        skill_name: 'Problem Solving',
        description: 'Analytical decomposition and algorithmic reasoning for real-world engineering tasks.',
        icon_name: 'lightbulb',
        order: 3,
      },
      {
        category: 'CORE COMPUTER SCIENCE',
        skill_name: 'Software Development',
        description: 'End-to-end implementation from requirements analysis to testing and integration.',
        icon_name: 'layers',
        order: 4,
      },
      {
        category: 'CORE COMPUTER SCIENCE',
        skill_name: 'Basic Data Analysis',
        description: 'Exploratory analysis, cleaning datasets, and deriving actionable insights.',
        icon_name: 'bar-chart',
        order: 5,
      },
      // MACHINE LEARNING
      {
        category: 'MACHINE LEARNING',
        skill_name: 'Machine Learning Fundamentals',
        description: 'Supervised and unsupervised learning paradigms, evaluation metrics, and workflows.',
        icon_name: 'brain',
        order: 1,
      },
      {
        category: 'MACHINE LEARNING',
        skill_name: 'Data Handling',
        description: 'Loading, cleaning, transforming, and structuring tabular and text datasets.',
        icon_name: 'file-spreadsheet',
        order: 2,
      },
      {
        category: 'MACHINE LEARNING',
        skill_name: 'Model Building',
        description: 'Training, tuning, and validating predictive models on domain datasets.',
        icon_name: 'cpu',
        order: 3,
      },
      {
        category: 'MACHINE LEARNING',
        skill_name: 'Classification',
        description: 'Binary and multi-class predictive modeling (stress prediction, text categorization).',
        icon_name: 'git-fork',
        order: 4,
      },
      {
        category: 'MACHINE LEARNING',
        skill_name: 'Data Preprocessing',
        description: 'Missing value handling, feature scaling, tokenization, and TF-IDF vectorization.',
        icon_name: 'sliders',
        order: 5,
      },
    ];

    for (const s of skillsSeed) {
      await db.execute(
        `INSERT INTO skills (category, skill_name, description, proficiency_level, icon_name, display_order)
         VALUES ($1,$2,$3,NULL,$4,$5)`,
        [s.category, s.skill_name, s.description, s.icon_name, s.order]
      );
    }
  }

  // 4. Seed Projects if empty (5 distinct projects — PyMentor and Fake News Classification kept separate!)
  if ((await countRows(db, 'projects')) === 0) {
    const projectsSeed = [
      {
        slug: 'document-search-engine',
        title: 'Document Search Engine',
        description:
          'Built a web-based application that allows users to search and retrieve relevant documents efficiently.',
        problem_statement:
          'Locating specific documents across growing collections manually is slow and error-prone without a unified search interface.',
        solution:
          'Designed an organized web interface with HTML and CSS integrated with backend query-processing logic for fast document retrieval.',
        category: 'Web Development',
        technologies: ['HTML', 'CSS', 'Backend Integration'],
        features: [
          'Clean web-based document search interface using HTML and CSS',
          'Integrated backend logic to parse and process user search queries',
          'Organized retrieval workflow for locating relevant documents quickly',
        ],
        status: 'Completed',
        order: 1,
      },
      {
        slug: 'evaltech',
        title: 'EvalTech',
        description:
          'An enterprise-oriented online examination management and automated technical evaluation platform.',
        problem_statement:
          'Conventional multiple-choice testing systems struggle to evaluate practical programming capability and maintain assessment integrity at scale.',
        solution:
          'Built an assessment platform supporting multi-language coding evaluation alongside MCQ testing and dynamic screen watermarking prevention.',
        category: 'Software Development',
        technologies: [
          'SEB',
          'C',
          'C++',
          'Python',
          'Java',
          'Database Technologies',
          'Dynamic Screen Watermarking Prevention',
        ],
        features: [
          'Supports universities, schools, coaching institutes, and corporate hiring teams',
          'Bridges conventional multiple-choice testing and practical programming assessment',
          'Multi-language technical evaluation support (C, C++, Python, Java)',
          'Dynamic screen watermarking prevention feature for exam integrity',
        ],
        status: 'Completed',
        order: 2,
      },
      {
        slug: 'pymentor-python-learning-platform',
        title: 'PyMentor – Python Learning Platform',
        description:
          'Developed an interactive Python learning platform that provides structured tutorials covering Python fundamentals, programming concepts, syntax, and practical examples.',
        problem_statement:
          'Beginners learning Python often face fragmented documentation without structured concept progression and immediate examples.',
        solution:
          'Created a beginner-friendly web platform organizing Python concepts into clear tutorials, syntax breakdowns, and practical coding exercises.',
        category: 'Web Development',
        technologies: ['HTML', 'CSS', 'JavaScript', 'Python', 'Database'],
        features: [
          'Structured beginner-friendly Python curriculum and tutorials',
          'Clear concept explanations covering fundamentals and syntax',
          'Practical coding examples designed to strengthen problem-solving skills',
          'Database-backed self-paced programming education flow',
        ],
        status: 'Completed',
        order: 3,
      },
      {
        slug: 'student-stress-prediction',
        title: 'Student Stress Prediction',
        description:
          'Developed a machine learning model to predict students’ stress levels based on academic workload, sleep patterns, lifestyle, and personal factors.',
        problem_statement:
          'Student burnout and stress often go unnoticed until academic performance or well-being deteriorates.',
        solution:
          'Applied systematic data preprocessing, feature selection, and supervised classification algorithms to analyze student survey factors and classify stress levels.',
        category: 'Machine Learning',
        technologies: [
          'Machine Learning',
          'Classification',
          'Data Preprocessing',
          'Feature Engineering',
        ],
        features: [
          'End-to-end data preprocessing and cleaning on multi-factor student datasets',
          'Feature selection across academic workload, sleep patterns, and lifestyle metrics',
          'Supervised classification modeling to categorize stress patterns',
          'Analytical insights linking lifestyle indicators to predicted stress risk',
        ],
        status: 'Completed',
        order: 4,
      },
      {
        slug: 'fake-news-classification',
        title: 'Fake News Classification',
        description:
          'Developed an NLP-based machine learning system to classify news articles as real or fake using textual data.',
        problem_statement:
          'Rapid online spread of unverified articles makes manual fact-checking difficult for readers and publishers.',
        solution:
          'Implemented an NLP text processing pipeline combining text cleaning, TF-IDF vectorization, and supervised text classification algorithms.',
        category: 'Artificial Intelligence',
        technologies: ['NLP', 'TF-IDF', 'Text Classification'],
        features: [
          'Natural Language Processing preprocessing pipeline for unstructured news text',
          'TF-IDF vectorization to extract discriminative n-gram features',
          'Automated supervised classification distinguishing real vs. misleading news',
          'Focused evaluation on identifying potentially misleading textual information',
        ],
        status: 'Completed',
        order: 5,
      },
    ];

    for (const p of projectsSeed) {
      await db.execute(
        `INSERT INTO projects (
          slug, title, description, problem_statement, solution,
          category, technologies_json, features_json, status, display_order, published
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,1)`,
        [
          p.slug,
          p.title,
          p.description,
          p.problem_statement,
          p.solution,
          p.category,
          JSON.stringify(p.technologies),
          JSON.stringify(p.features),
          p.status,
          p.order,
        ]
      );
    }
  }

  // 5. Seed Internships if empty
  if ((await countRows(db, 'internships')) === 0) {
    await db.execute(
      `INSERT INTO internships (
        organization, designation, duration, description, responsibilities_json, display_order, published
      ) VALUES ($1,$2,$3,$4,$5,1,1)`,
      [
        '',
        'Machine Learning Intern',
        '15 Days',
        'Gained hands-on exposure to fundamental Machine Learning concepts, workflows, and tools.',
        JSON.stringify([
          'Explored foundational Machine Learning concepts.',
          'Worked on practical exercises.',
          'Applied Machine Learning techniques to sample datasets.',
          'Improved understanding of model development workflows.',
        ]),
      ]
    );
  }

  // 6. Seed Education if empty (no invented missing dates)
  if ((await countRows(db, 'education')) === 0) {
    await db.execute(
      `INSERT INTO education (
        degree, institution, department, academic_year, cgpa, description, display_order, published
      ) VALUES ($1,$2,$3,$4,$5,$6,1,1)`,
      [
        'B.Tech – Information Technology',
        'Erode Sengunthar Engineering College',
        'Information Technology',
        'Third Year',
        '7.7 (up to current semester)',
        'Undergraduate engineering program focused on programming, data structures, databases, software development, and machine learning.',
      ]
    );

    await db.execute(
      `INSERT INTO education (
        degree, institution, department, academic_year, percentage, score, description, display_order, published
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,2,1)`,
      [
        'Higher Secondary (+2) – Computer Science',
        'Erode Sengunthar Engineering College',
        'Computer Science (+2)',
        'Higher Secondary',
        '76.5%',
        '459/600',
        'Higher Secondary academic track specializing in Computer Science.',
      ]
    );
  }

  // 7. Seed Initial Published Resume from Manoj_Resume_.pdf if resumes table is empty
  if ((await countRows(db, 'resumes')) === 0) {
    const sourcePdf = path.join(REPO_ROOT, 'Manoj_Resume_.pdf');
    if (fs.existsSync(sourcePdf)) {
      const storageResumesDir = path.join(SERVER_ROOT, 'storage', 'resumes');
      fs.mkdirSync(storageResumesDir, { recursive: true });
      const targetFilename = 'manojkumar-gm-resume-v1.pdf';
      const targetPath = path.join(storageResumesDir, targetFilename);
      fs.copyFileSync(sourcePdf, targetPath);
      const stat = fs.statSync(targetPath);

      await db.execute(
        `INSERT INTO resumes (
          title, version, file_path, original_filename, file_size, notes, published
        ) VALUES ($1,$2,$3,$4,$5,$6,1)`,
        [
          'Manojkumar G M – Resume',
          'v1.0',
          `resumes/${targetFilename}`,
          'Manoj_Resume_.pdf',
          stat.size,
          'Initial published resume imported from workspace.',
        ]
      );
    }
  }

  // 8. Seed Social Links if empty
  if ((await countRows(db, 'social_links')) === 0) {
    const links = [
      {
        platform: 'LinkedIn',
        label: 'LinkedIn Profile',
        url: 'https://www.linkedin.com/in/manojkumar-g-m-91648b353/',
        icon_name: 'linkedin',
        order: 1,
      },
      {
        platform: 'GitHub',
        label: 'GitHub Repositories',
        url: 'https://github.com/manoj1234837-jpg',
        icon_name: 'github',
        order: 2,
      },
    ];

    for (const l of links) {
      await db.execute(
        `INSERT INTO social_links (platform, label, url, icon_name, display_order, published)
         VALUES ($1,$2,$3,$4,$5,1)`,
        [l.platform, l.label, l.url, l.icon_name, l.order]
      );
    }
  }

  // 9. Seed Site Settings (Appearance & SEO) if empty
  const existingAppearance = await db.queryOne(
    `SELECT id FROM site_settings WHERE setting_key = $1`,
    ['appearance']
  );
  if (!existingAppearance) {
    await db.execute(
      `INSERT INTO site_settings (setting_key, setting_value_json) VALUES ($1,$2)`,
      [
        'appearance',
        JSON.stringify({
          primaryColor: '#00E5FF',
          secondaryColor: '#8B5CF6',
          accentColor: '#2563EB',
          enableBootScreen: true,
          enable3DCore: true,
          enableTerminal: true,
          enableConnectionMap: true,
          enableParticles: true,
        }),
      ]
    );
  }

  const existingSeo = await db.queryOne(`SELECT id FROM site_settings WHERE setting_key = $1`, [
    'seo',
  ]);
  if (!existingSeo) {
    await db.execute(
      `INSERT INTO site_settings (setting_key, setting_value_json) VALUES ($1,$2)`,
      [
        'seo',
        JSON.stringify({
          pageTitle: 'Manojkumar G M | Machine Learning Engineer & Software Developer Portfolio',
          metaDescription:
            'Explore the portfolio of Manojkumar G M, an Information Technology student passionate about Machine Learning, Python, software development, and intelligent digital solutions.',
          keywords:
            'Manojkumar G M, Neural Nexus, Machine Learning Engineer, Software Developer, Python, Java, Portfolio, Erode',
          canonicalUrl: env.publicSiteUrl,
          ogTitle: 'NEURAL NEXUS | Manojkumar G M – The Digital Intelligence Experience',
          ogDescription: 'Transforming Ideas into Intelligent Digital Experiences.',
        }),
      ]
    );
  }

  // 10. Optional environment-based initial Admin bootstrap (only if 0 users AND ADMIN_PASSWORD explicitly configured)
  if ((await countRows(db, 'users')) === 0 && env.adminBootstrap.password) {
    const username = env.adminBootstrap.username || 'manoj_admin';
    const email = (env.adminBootstrap.email || 'manocr39@gmail.com').toLowerCase();
    const passwordHash = await hashPassword(env.adminBootstrap.password);
    await db.execute(
      `INSERT INTO users (username, email, password_hash, role) VALUES ($1,$2,$3,'admin')`,
      [username, email, passwordHash]
    );
  }
}
