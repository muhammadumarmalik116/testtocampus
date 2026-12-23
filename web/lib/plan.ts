// Works out a study plan from the real paper's shape, the days left and the student's own results.
export type TopicStat = { subject: string; topic: string; questions: number; free: number; answered: number; correct: number };
export type Section = { subject: string; count: number };
export type Focus = TopicStat & { score: number; accuracy: number | null };
export type PlanDay = { date: string; tasks: { kind: "topic" | "mock" | "weekend" | "revise"; label: string; subject?: string; topic?: string; count?: number }[] };

// Few answers say little, so accuracy starts at 50% and moves as answers come in.
const smooth = (s: TopicStat) => (s.correct + 2) / (s.answered + 4);

// Topics worth the most marks to improve: weight in the paper x how much is still going wrong,
// with a small push for topics never tried.
export function rankTopics(stats: TopicStat[], sections: Section[] | null): Focus[] {
  const total = sections?.reduce((n, s) => n + s.count, 0) ?? 0;
  const perSubject = new Map<string, number>();
  for (const s of stats) perSubject.set(s.subject, (perSubject.get(s.subject) ?? 0) + s.questions);
  return stats.map((s) => {
    const weight = total ? (sections!.find((x) => x.subject === s.subject)?.count ?? 0) / total : 1 / perSubject.size;
    const share = s.questions / Math.max(perSubject.get(s.subject) ?? 1, 1);
    return { ...s, accuracy: s.answered ? Math.round((s.correct / s.answered) * 100) : null, score: weight * share * (1 - smooth(s)) * (s.answered ? 1 : 1.2) };
  }).filter((s) => s.questions > 0 && s.score > 0).sort((a, b) => b.score - a.score || a.topic.localeCompare(b.topic));
}

export const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);

// How often to sit a full mock: rarely when the test is far away, twice a week at the end.
export function mockEvery(daysLeft: number): number {
  return daysLeft > 90 ? 14 : daysLeft > 30 ? 7 : 3;
}

// The next seven days (fewer if the test is sooner). Topics take turns, weakest first. The day
// before the test is for light revision only.
export function buildWeek(o: { today: string; examDate: string; daily: number; focus: Focus[]; weekend: boolean }): PlanDay[] {
  const left = daysBetween(o.today, o.examDate);
  const every = mockEvery(left);
  const days: PlanDay[] = [];
  const topics = o.focus.slice(0, 14);
  const perTopic = Math.min(10, o.daily);
  const slots = Math.max(1, Math.min(3, Math.round(o.daily / 10)));
  let turn = 0;
  for (let i = 0; i < Math.min(7, left); i++) {
    const date = addDays(o.today, i);
    const toGo = left - i;
    const tasks: PlanDay["tasks"] = [{ kind: "revise", label: "Smart revision" }];
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    if (toGo > 1) {
      const weekend = o.weekend && weekday === 6;
      const mock = !weekend && toGo % every === 0;
      if (weekend) tasks.push({ kind: "weekend", label: "Weekend national mock" });
      if (mock) tasks.push({ kind: "mock", label: "Full timed mock" });
      const n = weekend || mock ? 1 : slots;
      for (let k = 0; k < n && topics.length; k++) {
        const t = topics[turn++ % topics.length];
        if (tasks.some((x) => x.topic === t.topic && x.subject === t.subject)) continue;
        tasks.push({ kind: "topic", label: `${t.topic} (${t.subject})`, subject: t.subject, topic: t.topic, count: Math.min(perTopic, t.questions) });
      }
    }
    days.push({ date, tasks });
  }
  return days;
}

// Marks on a full paper at the student's current accuracy. Null until every section has 10 answers,
// because a guess from less would mislead.
export function estimateScore(stats: TopicStat[], sections: Section[] | null): { score: number; total: number } | null {
  if (!sections?.length) return null;
  let score = 0, total = 0;
  for (const s of sections) {
    const mine = stats.filter((x) => x.subject === s.subject);
    const answered = mine.reduce((n, x) => n + x.answered, 0);
    if (answered < 10) return null;
    score += s.count * (mine.reduce((n, x) => n + x.correct, 0) / answered);
    total += s.count;
  }
  return { score: Math.round(score), total };
}
