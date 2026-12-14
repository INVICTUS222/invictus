function addHomeworkTask(db, subject, title, due = 'Tomorrow', priority = 'Medium') {
  if (!title.trim()) return db;
  const task = {
    id: `hw-${Date.now()}`,
    subject: subject || 'General',
    title: title.trim(),
    due,
    priority,
    done: false,
  };
  return { ...db, homework: [task, ...db.homework] };
}

function toggleHomeworkTask(db, id) {
  return {
    ...db,
    homework: db.homework.map((h) => (h.id === id ? { ...h, done: !h.done } : h)),
  };
}

function addTimetableEntry(db, time, title, tag = 'Class') {
  if (!title.trim()) return db;
  const entry = {
    id: `t-${Date.now()}`,
    time: time.trim() || '15:00 – 15:50',
    title: title.trim(),
    tag,
  };
  return { ...db, timetable: [...db.timetable, entry] };
}

function addStudentGoal(db, title, target = 100) {
  if (!title.trim()) return db;
  const goal = {
    id: `g-${Date.now()}`,
    title: title.trim(),
    current: 0,
    target: Math.max(1, Number(target) || 100),
  };
  return { ...db, goals: [goal, ...db.goals] };
}

function incrementStudentGoal(db, id) {
  return {
    ...db,
    goals: db.goals.map((g) =>
      g.id === id ? { ...g, current: Math.min(g.target, g.current + 1) } : g
    ),
    points: db.points + 25,
  };
}
