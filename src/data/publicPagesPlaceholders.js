/**
 * TEMPORARY PREVIEW DATA — PROMPT 03 (Public Website Inner Pages)
 *
 * All records below are clearly marked placeholders. No real faculty or student
 * personal information is invented. Replace with Supabase queries once connected.
 */

export const ABOUT_PLACEHOLDER = {
  isteIntro:
    'The Indian Society for Technical Education (ISTE) is a national, non-profit professional society focused on advancing technical education, faculty development, and student engineering excellence across India.',
  chapterOverview:
    'The ISTE GRIET Chapter serves as an active technical hub on campus, bringing together students from multiple engineering departments to learn emerging technologies, collaborate on projects, and build leadership skills.',
  mission:
    'To empower engineering students with practical technical expertise, ethical values, teamwork, and industry awareness through structured learning programs and collaborative initiatives.',
  vision:
    'To nurture a forward-looking technical community recognized for innovation, inclusive peer learning, and impactful engineering contributions.',
  objectives: [
    'Promote quality technical education and lifelong learning habits among students.',
    'Bridge the gap between classroom concepts and real-world engineering applications.',
    'Provide a collaborative platform for workshops, hackathons, seminars, and project building.',
    'Encourage leadership, communication, and organizational skills through student committees.',
    'Foster networking with faculty mentors, alumni, and industry professionals.',
  ],
  activities: [
    {
      id: 'act-1',
      title: 'Hands-On Workshops',
      description: 'Guided sessions covering software engineering, AI/ML, cloud, IoT, and core engineering tools.',
    },
    {
      id: 'act-2',
      title: 'Hackathons & Coding Sprints',
      description: 'Team-based challenges designed to spark innovation and strengthen rapid prototyping.',
    },
    {
      id: 'act-3',
      title: 'Technical Seminars & Talks',
      description: 'Expert sessions featuring researchers, engineers, and chapter alumni.',
    },
    {
      id: 'act-4',
      title: 'Community & Peer Mentorship',
      description: 'Collaborative study circles, project showcases, and leadership onboarding.',
    },
  ],
  facultyCoordinators: [
    {
      id: 'fac-1',
      name: 'Faculty Coordinator 1 (Placeholder)',
      designation: 'Designation TBD',
      department: 'Department TBD',
      role: 'Chief Faculty Advisor',
      initials: 'F1',
    },
    {
      id: 'fac-2',
      name: 'Faculty Coordinator 2 (Placeholder)',
      designation: 'Designation TBD',
      department: 'Department TBD',
      role: 'Faculty Co-Advisor',
      initials: 'F2',
    },
  ],
};

export const EVENTS_CATALOG_PLACEHOLDER = [
  {
    id: 'evt-placeholder-1',
    title: 'Sample Technical Workshop (Placeholder)',
    category: 'Workshop',
    timeline: 'upcoming',
    date: 'Date TBD',
    time: 'Time TBD',
    venue: 'GRIET Seminar Hall (Placeholder)',
    deadline: 'Deadline TBD',
    registrationStatus: 'Open',
    shortDescription:
      'Hands-on workshop covering modern engineering tools and real-world project workflows.',
    description:
      'This is a placeholder description for an upcoming technical workshop. Once connected to Supabase, full syllabus details, speaker bios, prerequisites, and live registration capacity will load dynamically from the database.',
    posterUrl: null,
  },
  {
    id: 'evt-placeholder-2',
    title: 'Sample Hackathon Event (Placeholder)',
    category: 'Hackathon',
    timeline: 'upcoming',
    date: 'Date TBD',
    time: 'Time TBD',
    venue: 'Innovation Lab (Placeholder)',
    deadline: 'Deadline TBD',
    registrationStatus: 'Upcoming',
    shortDescription:
      'A collaborative team coding challenge focused on solving campus and industry problem statements.',
    description:
      'This is a placeholder description for an upcoming hackathon. Problem tracks, judging criteria, team size rules, and prize details will be managed through the Admin CMS and loaded from Supabase.',
    posterUrl: null,
  },
  {
    id: 'evt-placeholder-3',
    title: 'Sample Tech Talk Series (Placeholder)',
    category: 'Seminar',
    timeline: 'upcoming',
    date: 'Date TBD',
    time: 'Time TBD',
    venue: 'Main Auditorium (Placeholder)',
    deadline: 'Deadline TBD',
    registrationStatus: 'Closed',
    shortDescription:
      'Guest session with engineers and alumni sharing insights on emerging technologies and careers.',
    description:
      'This is a placeholder description for a technical seminar. Guest speaker details and session takeaways will be updated dynamically via the Admin CMS.',
    posterUrl: null,
  },
  {
    id: 'evt-placeholder-4',
    title: 'Past Cloud Bootcamp (Placeholder)',
    category: 'Workshop',
    timeline: 'past',
    date: 'Previous Semester (Placeholder)',
    time: 'Time TBD',
    venue: 'Lab Block (Placeholder)',
    deadline: 'Closed',
    registrationStatus: 'Closed',
    shortDescription:
      'Archived sample event illustrating how past workshops appear in the chapter history.',
    description:
      'Archived event summary placeholder. Real event highlights, attendance counts, and certificate availability will load from Supabase.',
    posterUrl: null,
  },
  {
    id: 'evt-placeholder-5',
    title: 'Past Industry Seminar (Placeholder)',
    category: 'Seminar',
    timeline: 'past',
    date: 'Previous Semester (Placeholder)',
    time: 'Time TBD',
    venue: 'Auditorium (Placeholder)',
    deadline: 'Closed',
    registrationStatus: 'Closed',
    shortDescription:
      'Archived seminar placeholder demonstrating past event filtering and detail routing.',
    description:
      'Archived seminar description placeholder. Replace with official chapter event records once connected to Supabase.',
    posterUrl: null,
  },
];

export const TEAM_ARCHIVES_PLACEHOLDER = {
  '2025-26': {
    label: '2025–26 (Current Term — Placeholder)',
    isArchive: false,
    groups: [
      {
        id: 'faculty',
        title: 'Faculty Coordinators',
        members: [
          { id: 't-f1', name: 'Faculty Coordinator 1 (Placeholder)', role: 'Faculty Advisor', department: 'Department TBD', initials: 'F1' },
          { id: 't-f2', name: 'Faculty Coordinator 2 (Placeholder)', role: 'Faculty Co-Advisor', department: 'Department TBD', initials: 'F2' },
        ],
      },
      {
        id: 'executives',
        title: 'Executive Leadership',
        members: [
          { id: 't-p', name: 'President Name (Placeholder)', role: 'President', department: 'Branch / Year TBD', initials: 'PR' },
          { id: 't-vp', name: 'Vice President Name (Placeholder)', role: 'Vice President', department: 'Branch / Year TBD', initials: 'VP' },
          { id: 't-sec', name: 'Secretary Name (Placeholder)', role: 'Secretary', department: 'Branch / Year TBD', initials: 'SC' },
        ],
      },
      {
        id: 'tech-leads',
        title: 'Technical Leads',
        members: [
          { id: 't-tl1', name: 'Technical Lead 1 (Placeholder)', role: 'Technical Lead', department: 'Branch / Year TBD', initials: 'T1' },
          { id: 't-tl2', name: 'Technical Lead 2 (Placeholder)', role: 'Technical Lead', department: 'Branch / Year TBD', initials: 'T2' },
        ],
      },
      {
        id: 'coordinators',
        title: 'Event Coordinators',
        members: [
          { id: 't-ec1', name: 'Event Coordinator 1 (Placeholder)', role: 'Event Coordinator', department: 'Branch / Year TBD', initials: 'E1' },
          { id: 't-ec2', name: 'Event Coordinator 2 (Placeholder)', role: 'Event Coordinator', department: 'Branch / Year TBD', initials: 'E2' },
        ],
      },
      {
        id: 'core',
        title: 'Core Members',
        members: [
          { id: 't-c1', name: 'Core Member 1 (Placeholder)', role: 'Core Member', department: 'Branch / Year TBD', initials: 'C1' },
          { id: 't-c2', name: 'Core Member 2 (Placeholder)', role: 'Core Member', department: 'Branch / Year TBD', initials: 'C2' },
          { id: 't-c3', name: 'Core Member 3 (Placeholder)', role: 'Core Member', department: 'Branch / Year TBD', initials: 'C3' },
          { id: 't-c4', name: 'Core Member 4 (Placeholder)', role: 'Core Member', department: 'Branch / Year TBD', initials: 'C4' },
        ],
      },
    ],
  },
  '2024-25': {
    label: '2024–25 (Previous Team Archive — Placeholder)',
    isArchive: true,
    groups: [
      {
        id: 'faculty',
        title: 'Faculty Coordinators',
        members: [
          { id: 'a-f1', name: 'Former Faculty Advisor (Placeholder)', role: 'Faculty Advisor', department: 'Department TBD', initials: 'FA' },
        ],
      },
      {
        id: 'executives',
        title: 'Executive Leadership',
        members: [
          { id: 'a-p', name: 'Past President (Placeholder)', role: 'President', department: 'Branch / Batch TBD', initials: 'PP' },
          { id: 'a-vp', name: 'Past Vice President (Placeholder)', role: 'Vice President', department: 'Branch / Batch TBD', initials: 'PV' },
          { id: 'a-sec', name: 'Past Secretary (Placeholder)', role: 'Secretary', department: 'Branch / Batch TBD', initials: 'PS' },
        ],
      },
    ],
  },
};

export const GALLERY_ALBUMS_PLACEHOLDER = [
  { id: 'all', title: 'All Albums', count: 6 },
  { id: 'workshops', title: 'Workshops (Placeholder)', count: 2 },
  { id: 'hackathons', title: 'Hackathons (Placeholder)', count: 2 },
  { id: 'seminars', title: 'Seminars (Placeholder)', count: 2 },
];

export const GALLERY_ITEMS_PLACEHOLDER = [
  {
    id: 'gal-1',
    albumId: 'workshops',
    event: 'Sample Technical Workshop',
    title: 'Workshop Session Snapshot (Placeholder)',
    date: 'Date TBD',
    caption: 'Placeholder image slot. Actual event photos will be served from Supabase Storage.',
    imageUrl: null,
  },
  {
    id: 'gal-2',
    albumId: 'workshops',
    event: 'Sample Technical Workshop',
    title: 'Hands-on Lab Moment (Placeholder)',
    date: 'Date TBD',
    caption: 'Placeholder image slot for workshop collaboration photos.',
    imageUrl: null,
  },
  {
    id: 'gal-3',
    albumId: 'hackathons',
    event: 'Sample Hackathon Event',
    title: 'Team Brainstorming (Placeholder)',
    date: 'Date TBD',
    caption: 'Placeholder image slot for hackathon prototyping photos.',
    imageUrl: null,
  },
  {
    id: 'gal-4',
    albumId: 'hackathons',
    event: 'Sample Hackathon Event',
    title: 'Project Demo Hour (Placeholder)',
    date: 'Date TBD',
    caption: 'Placeholder image slot for judging and demo showcase photos.',
    imageUrl: null,
  },
  {
    id: 'gal-5',
    albumId: 'seminars',
    event: 'Sample Tech Talk Series',
    title: 'Keynote Address (Placeholder)',
    date: 'Date TBD',
    caption: 'Placeholder image slot for auditorium seminar photos.',
    imageUrl: null,
  },
  {
    id: 'gal-6',
    albumId: 'seminars',
    event: 'Sample Tech Talk Series',
    title: 'Audience Q&A Session (Placeholder)',
    date: 'Date TBD',
    caption: 'Placeholder image slot for interactive Q&A moments.',
    imageUrl: null,
  },
];

export const ACHIEVEMENTS_CATALOG_PLACEHOLDER = [
  {
    id: 'ach-1',
    type: 'Award',
    title: 'Chapter Excellence Award (Placeholder)',
    date: 'Date TBD',
    teamOrRecipient: 'ISTE GRIET Chapter (Placeholder)',
    description: 'Recognition for consistent student engagement and impactful technical activities.',
  },
  {
    id: 'ach-2',
    type: 'Competition',
    title: 'National Hackathon Finalist (Placeholder)',
    date: 'Date TBD',
    teamOrRecipient: 'Student Team (Placeholder)',
    description: 'Shortlisted among top finalists in a national-level engineering hackathon.',
  },
  {
    id: 'ach-3',
    type: 'Recognition',
    title: 'Best Technical Event Series (Placeholder)',
    date: 'Date TBD',
    teamOrRecipient: 'Organizing Committee (Placeholder)',
    description: 'Appreciated for high student participation and practical workshop quality.',
  },
  {
    id: 'ach-4',
    type: 'Competition',
    title: 'Inter-College Coding Challenge Winner (Placeholder)',
    date: 'Date TBD',
    teamOrRecipient: 'Winning Team (Placeholder)',
    description: 'Top placement achieved by chapter members in a regional competitive coding event.',
  },
];
