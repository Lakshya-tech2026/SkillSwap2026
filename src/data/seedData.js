import { BOOKING_STATUS, STARTING_CREDITS } from '../config/constants';

/**
 * Generates deterministic relative timestamps from a reference `now` timestamp
 * so demo slots always span the next 7 days cleanly upon initialization or reset.
 */
function hoursFromNow(now, hours) {
  return now + Math.round(hours * 60 * 60 * 1000);
}

function minutesFromNow(now, minutes) {
  return now + Math.round(minutes * 60 * 1000);
}

/**
 * Helper to create a clean slot on a future day at a specific hour & minute.
 */
function dayAtTime(now, daysAhead, hour, minute = 0) {
  const d = new Date(now + daysAhead * 24 * 60 * 60 * 1000);
  d.setHours(hour, minute, 0, 0);
  // Safety: if somehow in past (e.g. daysAhead === 0 and hour passed), push by 1 day
  if (d.getTime() <= now) {
    d.setDate(d.getDate() + 1);
  }
  return d.getTime();
}

export function createInitialState(now = Date.now()) {
  const members = [
    {
      id: 'aryan',
      name: 'Aryan',
      fullName: 'Aryan Sharma',
      role: 'CS Sophomore',
      skills: ['Python', 'HTML', 'CSS'],
      bio: 'Loves building clean web interfaces and automating workflows with Python.',
      avatarBg: 'from-blue-600 to-indigo-600',
      initials: 'AR',
      startingCredits: STARTING_CREDITS,
    },
    {
      id: 'rahul',
      name: 'Rahul',
      fullName: 'Rahul Verma',
      role: 'Pre-Final Year CSE',
      skills: ['Java', 'Data Structures', 'Algorithms'],
      bio: 'Competitive programmer & peer mentor for DSA, OOP, and coding interviews.',
      avatarBg: 'from-violet-600 to-purple-600',
      initials: 'RV',
      startingCredits: STARTING_CREDITS,
    },
    {
      id: 'priya',
      name: 'Priya',
      fullName: 'Priya Nair',
      role: 'Product Design Lead',
      skills: ['UI/UX', 'Figma', 'Design Systems'],
      bio: 'Designs intuitive student apps and helps peers master Figma auto-layout & prototyping.',
      avatarBg: 'from-cyan-500 to-blue-600',
      initials: 'PN',
      startingCredits: STARTING_CREDITS,
    },
    {
      id: 'aman',
      name: 'Aman',
      fullName: 'Aman Gupta',
      role: 'Visual Creator',
      skills: ['Graphic Design', 'Photoshop', 'Branding'],
      bio: 'Campus design club lead specializing in posters, pitch decks, and photo retouching.',
      avatarBg: 'from-emerald-500 to-teal-600',
      initials: 'AG',
      startingCredits: STARTING_CREDITS,
    },
    {
      id: 'sneha',
      name: 'Sneha',
      fullName: 'Sneha Kulkarni',
      role: 'Debate & Career Mentor',
      skills: ['Communication', 'English', 'Public Speaking'],
      bio: 'Helps students ace technical presentations, interviews, and fluent English communication.',
      avatarBg: 'from-fuchsia-500 to-pink-600',
      initials: 'SK',
      startingCredits: STARTING_CREDITS,
    },
  ];

  // Shared slot timestamps for easy testing of overlapping sessions across different offers
  const sharedDay1Morning = dayAtTime(now, 1, 10, 0);
  const sharedDay2Evening = dayAtTime(now, 2, 17, 0);

  const offers = [
    {
      id: 'OFF-101',
      title: 'Python Automation & Scripting',
      description: 'Learn practical Python scripts for file handling, web scraping basics, and automating repetitive study tasks.',
      mentorId: 'aryan',
      category: 'Programming',
      level: 'Beginner',
      duration: 60,
      creditCost: 3,
      createdAt: now - 86400000 * 3,
      slots: [
        { id: 'OFF-101-S1', startTime: minutesFromNow(now, 50), isBooked: false, bookingId: null },
        { id: 'OFF-101-S2', startTime: hoursFromNow(now, 5), isBooked: false, bookingId: null },
        { id: 'OFF-101-S3', startTime: sharedDay1Morning, isBooked: false, bookingId: null },
        { id: 'OFF-101-S4', startTime: dayAtTime(now, 3, 15, 0), isBooked: false, bookingId: null },
      ],
      ratings: [
        { id: 'seed-r-1', bookingId: 'seed-b-1', learnerId: 'priya', rating: 5, comment: 'Super clear explanations and great practice exercises!', createdAt: now - 86400000 * 2 },
        { id: 'seed-r-2', bookingId: 'seed-b-2', learnerId: 'sneha', rating: 5, comment: 'Automated my notes workflow in one session.', createdAt: now - 86400000 },
      ],
    },
    {
      id: 'OFF-102',
      title: 'Modern HTML5 & CSS Flexbox/Grid',
      description: 'Build responsive landing pages from scratch using semantic HTML, CSS Grid, and Flexbox layout patterns.',
      mentorId: 'aryan',
      category: 'Web Development',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      createdAt: now - 86400000 * 3,
      slots: [
        { id: 'OFF-102-S1', startTime: hoursFromNow(now, 4), isBooked: false, bookingId: null },
        { id: 'OFF-102-S2', startTime: dayAtTime(now, 2, 11, 0), isBooked: false, bookingId: null },
        { id: 'OFF-102-S3', startTime: dayAtTime(now, 4, 16, 30), isBooked: false, bookingId: null },
      ],
      ratings: [
        { id: 'seed-r-3', bookingId: 'seed-b-3', learnerId: 'aman', rating: 4, comment: 'Grid finally makes sense now.', createdAt: now - 86400000 * 2 },
      ],
    },
    {
      id: 'OFF-103',
      title: 'Java & Data Structures Fundamentals',
      description: 'Master arrays, linked lists, stacks, queues, and recursion in Java with live problem solving.',
      mentorId: 'rahul',
      category: 'Programming',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      createdAt: now - 86400000 * 4,
      slots: [
        // Pre-booked peer session whose start time has already passed so Mentor Desk completion can be demonstrated immediately
        { id: 'OFF-103-S0', startTime: minutesFromNow(now, -45), isBooked: true, bookingId: 'BK-1000' },
        { id: 'OFF-103-S1', startTime: minutesFromNow(now, 65), isBooked: false, bookingId: null },
        { id: 'OFF-103-S2', startTime: hoursFromNow(now, 5), isBooked: false, bookingId: null },
        { id: 'OFF-103-S3', startTime: sharedDay1Morning, isBooked: false, bookingId: null },
        { id: 'OFF-103-S4', startTime: dayAtTime(now, 3, 18, 0), isBooked: false, bookingId: null },
      ],
      ratings: [
        { id: 'seed-r-4', bookingId: 'seed-b-4', learnerId: 'aryan', rating: 5, comment: 'Rahul breaks down recursion step by step!', createdAt: now - 86400000 * 2 },
        { id: 'seed-r-5', bookingId: 'seed-b-5', learnerId: 'priya', rating: 5, comment: 'Best DSA walkthrough on campus.', createdAt: now - 86400000 },
      ],
    },
    {
      id: 'OFF-104',
      title: 'Dynamic Programming & Graph Algorithms',
      description: 'Tackle BFS, DFS, shortest paths, and memoization patterns for technical coding rounds.',
      mentorId: 'rahul',
      category: 'Programming',
      level: 'Advanced',
      duration: 60,
      creditCost: 5,
      createdAt: now - 86400000 * 2,
      slots: [
        { id: 'OFF-104-S1', startTime: hoursFromNow(now, 6), isBooked: false, bookingId: null },
        { id: 'OFF-104-S2', startTime: sharedDay2Evening, isBooked: false, bookingId: null },
        { id: 'OFF-104-S3', startTime: dayAtTime(now, 5, 19, 0), isBooked: false, bookingId: null },
      ],
      ratings: [
        { id: 'seed-r-6', bookingId: 'seed-b-6', learnerId: 'aryan', rating: 5, comment: 'Tough topic made approachable.', createdAt: now - 86400000 },
      ],
    },
    {
      id: 'OFF-105',
      title: 'UI/UX Wireframing & Figma Auto-Layout',
      description: 'Design clean mobile and web screens in Figma using components, variants, and auto-layout.',
      mentorId: 'priya',
      category: 'Design',
      level: 'Beginner',
      duration: 60,
      creditCost: 3,
      createdAt: now - 86400000 * 5,
      slots: [
        { id: 'OFF-105-S1', startTime: minutesFromNow(now, 75), isBooked: false, bookingId: null },
        { id: 'OFF-105-S2', startTime: sharedDay1Morning, isBooked: false, bookingId: null },
        { id: 'OFF-105-S3', startTime: dayAtTime(now, 2, 14, 0), isBooked: false, bookingId: null },
        { id: 'OFF-105-S4', startTime: dayAtTime(now, 4, 11, 30), isBooked: false, bookingId: null },
      ],
      ratings: [
        { id: 'seed-r-7', bookingId: 'seed-b-7', learnerId: 'sneha', rating: 5, comment: 'Learned Figma components in 60 minutes!', createdAt: now - 86400000 * 2 },
        { id: 'seed-r-8', bookingId: 'seed-b-8', learnerId: 'rahul', rating: 4, comment: 'Great feedback on my hackathon UI.', createdAt: now - 86400000 },
      ],
    },
    {
      id: 'OFF-106',
      title: 'Interactive Prototyping & Design Systems',
      description: 'Create clickable SaaS prototypes with micro-interactions, design tokens, and developer handoff.',
      mentorId: 'priya',
      category: 'Design',
      level: 'Advanced',
      duration: 60,
      creditCost: 5,
      createdAt: now - 86400000 * 2,
      // Intentionally Fully Booked so Marketplace displays Fully Booked badge and disables booking
      slots: [
        { id: 'OFF-106-S1', startTime: dayAtTime(now, 1, 16, 0), isBooked: true, bookingId: 'EXT-901' },
        { id: 'OFF-106-S2', startTime: dayAtTime(now, 3, 16, 0), isBooked: true, bookingId: 'EXT-902' },
      ],
      ratings: [
        { id: 'seed-r-9', bookingId: 'seed-b-9', learnerId: 'aman', rating: 5, comment: 'High demand for a reason — top tier mentor.', createdAt: now - 86400000 },
      ],
    },
    {
      id: 'OFF-107',
      title: 'Photoshop Essentials & Poster Design',
      description: 'Master layers, masking, typography hierarchy, and color grading for crisp event posters.',
      mentorId: 'aman',
      category: 'Creative Skills',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      createdAt: now - 86400000 * 4,
      slots: [
        { id: 'OFF-107-S1', startTime: minutesFromNow(now, 80), isBooked: false, bookingId: null },
        { id: 'OFF-107-S2', startTime: hoursFromNow(now, 7), isBooked: false, bookingId: null },
        { id: 'OFF-107-S3', startTime: sharedDay2Evening, isBooked: false, bookingId: null },
        { id: 'OFF-107-S4', startTime: dayAtTime(now, 5, 15, 0), isBooked: false, bookingId: null },
      ],
      ratings: [
        { id: 'seed-r-10', bookingId: 'seed-b-10', learnerId: 'priya', rating: 4, comment: 'Quick and super practical shortcuts.', createdAt: now - 86400000 * 2 },
      ],
    },
    {
      id: 'OFF-108',
      title: 'Brand Identity & Hackathon Pitch Decks',
      description: 'Design memorable product logos, visual palettes, and persuasive 8-slide hackathon decks.',
      mentorId: 'aman',
      category: 'Business',
      level: 'Intermediate',
      duration: 60,
      creditCost: 4,
      createdAt: now - 86400000 * 3,
      slots: [
        { id: 'OFF-108-S1', startTime: dayAtTime(now, 1, 14, 0), isBooked: false, bookingId: null },
        { id: 'OFF-108-S2', startTime: dayAtTime(now, 3, 11, 0), isBooked: false, bookingId: null },
        { id: 'OFF-108-S3', startTime: dayAtTime(now, 6, 17, 0), isBooked: false, bookingId: null },
      ],
      ratings: [
        { id: 'seed-r-11', bookingId: 'seed-b-11', learnerId: 'aryan', rating: 5, comment: 'Helped our team win best presentation!', createdAt: now - 86400000 },
      ],
    },
    {
      id: 'OFF-109',
      title: 'Public Speaking & Confident Pitching',
      description: 'Overcome stage fright, structure compelling 3-minute demos, and handle judge Q&A smoothly.',
      mentorId: 'sneha',
      category: 'Communication',
      level: 'Beginner',
      duration: 30,
      creditCost: 1,
      createdAt: now - 86400000 * 5,
      slots: [
        { id: 'OFF-109-S1', startTime: minutesFromNow(now, 45), isBooked: false, bookingId: null },
        { id: 'OFF-109-S2', startTime: hoursFromNow(now, 4), isBooked: false, bookingId: null },
        { id: 'OFF-109-S3', startTime: dayAtTime(now, 2, 10, 30), isBooked: false, bookingId: null },
        { id: 'OFF-109-S4', startTime: dayAtTime(now, 4, 18, 0), isBooked: false, bookingId: null },
      ],
      ratings: [
        { id: 'seed-r-12', bookingId: 'seed-b-12', learnerId: 'rahul', rating: 5, comment: 'So encouraging and actionable feedback.', createdAt: now - 86400000 * 2 },
        { id: 'seed-r-13', bookingId: 'seed-b-13', learnerId: 'aman', rating: 5, comment: 'Best 1-credit session on SkillSwap.', createdAt: now - 86400000 },
      ],
    },
    {
      id: 'OFF-110',
      title: 'English Fluency & Interview Communication',
      description: 'Practice behavioral answers, clear articulation, and structured storytelling for campus placements.',
      mentorId: 'sneha',
      category: 'Communication',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      createdAt: now - 86400000 * 3,
      slots: [
        { id: 'OFF-110-S1', startTime: hoursFromNow(now, 5), isBooked: false, bookingId: null },
        { id: 'OFF-110-S2', startTime: dayAtTime(now, 1, 18, 0), isBooked: false, bookingId: null },
        { id: 'OFF-110-S3', startTime: dayAtTime(now, 4, 15, 0), isBooked: false, bookingId: null },
      ],
      ratings: [
        { id: 'seed-r-14', bookingId: 'seed-b-14', learnerId: 'aryan', rating: 4, comment: 'Mock interview felt super realistic.', createdAt: now - 86400000 },
      ],
    },
    {
      id: 'OFF-111',
      title: 'React & Tailwind Rapid Prototyping',
      description: 'Go from idea to responsive React SPA using reusable hooks, state patterns, and Tailwind utilities.',
      mentorId: 'aryan',
      category: 'Web Development',
      level: 'Intermediate',
      duration: 60,
      creditCost: 4,
      createdAt: now - 86400000 * 2,
      slots: [
        { id: 'OFF-111-S1', startTime: hoursFromNow(now, 8), isBooked: false, bookingId: null },
        { id: 'OFF-111-S2', startTime: dayAtTime(now, 2, 19, 0), isBooked: false, bookingId: null },
        { id: 'OFF-111-S3', startTime: dayAtTime(now, 5, 11, 0), isBooked: false, bookingId: null },
      ],
      ratings: [
        { id: 'seed-r-15', bookingId: 'seed-b-15', learnerId: 'priya', rating: 5, comment: 'Clean architecture tips saved me hours.', createdAt: now - 86400000 },
      ],
    },
    {
      id: 'OFF-112',
      title: 'Intro to Machine Learning with Scikit-Learn',
      description: 'Understand train/test splits, regression, classification, and model evaluation metrics hands-on.',
      mentorId: 'rahul',
      category: 'AI & Machine Learning',
      level: 'Beginner',
      duration: 60,
      creditCost: 4,
      createdAt: now - 86400000 * 2,
      slots: [
        { id: 'OFF-112-S1', startTime: dayAtTime(now, 1, 17, 0), isBooked: false, bookingId: null },
        { id: 'OFF-112-S2', startTime: dayAtTime(now, 3, 19, 0), isBooked: false, bookingId: null },
        { id: 'OFF-112-S3', startTime: dayAtTime(now, 6, 11, 0), isBooked: false, bookingId: null },
      ],
      ratings: [
        { id: 'seed-r-16', bookingId: 'seed-b-16', learnerId: 'sneha', rating: 4, comment: 'Clear intuitive explanation without math overload.', createdAt: now - 86400000 },
      ],
    },
    {
      id: 'OFF-113',
      title: 'Calculus & Linear Algebra Exam Prep',
      description: 'Intuitive review of eigenvalues, matrices, derivatives, and solved past university exam problems.',
      mentorId: 'rahul',
      category: 'Academics',
      level: 'Intermediate',
      duration: 30,
      creditCost: 2,
      createdAt: now - 86400000 * 3,
      slots: [
        { id: 'OFF-113-S1', startTime: hoursFromNow(now, 3), isBooked: false, bookingId: null },
        { id: 'OFF-113-S2', startTime: dayAtTime(now, 2, 16, 0), isBooked: false, bookingId: null },
        { id: 'OFF-113-S3', startTime: dayAtTime(now, 5, 10, 0), isBooked: false, bookingId: null },
      ],
      ratings: [
        { id: 'seed-r-17', bookingId: 'seed-b-17', learnerId: 'aman', rating: 5, comment: 'Saved my midterm grade!', createdAt: now - 86400000 },
      ],
    },
    {
      id: 'OFF-114',
      title: 'Prompt Engineering & AI Workflows',
      description: 'Learn structured prompting, RAG basics, and practical AI productivity workflows for research and coding.',
      mentorId: 'priya',
      category: 'AI & Machine Learning',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      createdAt: now - 86400000,
      slots: [
        { id: 'OFF-114-S1', startTime: hoursFromNow(now, 4), isBooked: false, bookingId: null },
        { id: 'OFF-114-S2', startTime: dayAtTime(now, 2, 12, 0), isBooked: false, bookingId: null },
        { id: 'OFF-114-S3', startTime: dayAtTime(now, 4, 17, 30), isBooked: false, bookingId: null },
      ],
      ratings: [
        { id: 'seed-r-18', bookingId: 'seed-b-18', learnerId: 'aryan', rating: 5, comment: 'Immediately useful templates.', createdAt: now - 43200000 },
      ],
    },
  ];

  // One pre-existing peer booking on Rahul's offer whose start time has already passed (-45m)
  // so Rahul can demonstrate "Mark Completed" immediately without touching any of the 5 demo members' 10 starting credits.
  const bookings = [
    {
      id: 'BK-1000',
      offerId: 'OFF-103',
      slotId: 'OFF-103-S0',
      skillTitle: 'Java & Data Structures Fundamentals',
      category: 'Programming',
      mentorId: 'rahul',
      mentorName: 'Rahul',
      learnerId: 'peer-guest-kabir',
      learnerName: 'Kabir (Peer)',
      startTime: minutesFromNow(now, -45),
      duration: 60,
      creditCost: 3,
      status: BOOKING_STATUS.BOOKED,
      createdAt: now - 86400000,
      cancelledAt: null,
      completedAt: null,
      refundAmount: 0,
      rated: false,
      ratingValue: null,
      ratingComment: '',
    },
  ];

  const transactions = [];

  const notifications = [
    {
      id: 'NTF-1',
      memberId: 'aryan',
      title: 'Welcome to SkillSwap!',
      message: 'You have 10 starting time credits. Explore 14 peer skill offers in the Marketplace.',
      type: 'info',
      read: false,
      createdAt: now - 3600000,
    },
    {
      id: 'NTF-2',
      memberId: 'rahul',
      title: 'Session Ready to Complete',
      message: 'Booking BK-1000 (Java & Data Structures Fundamentals) has passed its start time. Mark it Completed in Mentor Desk to earn +3 credits.',
      type: 'info',
      read: false,
      createdAt: now - 1800000,
    },
  ];

  return {
    activeMemberId: 'aryan',
    members,
    offers,
    bookings,
    transactions,
    notifications,
    counters: {
      booking: 1001,
      transaction: 5001,
      offer: 115,
      slot: 1001,
      rating: 101,
      notification: 10,
    },
  };
}
