export type Test = {
  id: string; name: string; fields: string[]; organiser: string; date_note: string; pattern: string;
  marking: string; eligibility: string; fee: string; apply: string; merit: string; link: string; source: string; sort: number;
  mock_format: { duration_min: number; sections: { subject: string; count: number }[] } | null;
};
export type TestEvent = { id: number; test_id: string; date: string; type: "Test" | "Deadline"; title: string; official: boolean; source: string };
export type Profile = { id: string; full_name: string; email: string; city: string; target_tests: string[]; role: "student" | "reviewer" | "admin"; daily_goal: number };
export type Plan = {
  id: string; name: string; description: string; price_pkr: number; test_ids: string[]; per_test: boolean;
  excluded_test_ids: string[]; days: number | null; valid_until: string | null; active: boolean; featured: boolean; sort: number;
};
export type QuizQuestion = { id: string; subject: string; topic?: string; body: string; options: string[] };
export type ResultItem = QuizQuestion & { question_id: string; chosen: number | null; correct: number; is_correct: boolean; explanation: string; reviewed?: boolean };
export type QuizMode = "practice" | "mock" | "review" | "daily" | "weekly";
export const MODE_NAMES: Record<QuizMode, string> = {
  practice: "Practice", mock: "Timed mock", review: "Smart revision", daily: "Daily challenge", weekly: "Weekend mock",
};
export type AttemptResult = {
  attempt_id: string; test_id: string; mode: QuizMode; score: number; total: number; submitted_at: string; results: ResultItem[];
  challenge_date?: string | null; locked?: boolean; seconds?: number; rank?: number | null; ranked_students?: number | null; percentile?: number | null;
};
export type NewsPost = { id: string; title: string; body: string; kind: "verified" | "update" | "rumour"; test_id: string | null; source_url: string; published_at: string };
export type LeaderRow = { place: number; name: string; city: string; score: number; total: number; seconds: number; is_me: boolean; players?: number };
export type WeeklyWindow = { opens_on: string; closes_on: string; is_open: boolean; next_opens_on: string };
export type StudyPlan = { test_id: string; exam_date: string; daily_questions: number };
export type ReviewQuestion = QuizQuestion & { correct: number; explanation: string; tests: string[] };
export type ReviewState = { left: number; done: number; question: ReviewQuestion | null };
export type PaymentAccount = { title: string; account_name: string; account_number: string; bank_name?: string };

export const FIELD_NAMES: Record<string, string> = {
  medical: "Medical", engineering: "Engineering", computer: "Computer Science", business: "Business",
};
export const METHOD_NAMES: Record<string, string> = { easypaisa: "Easypaisa", jazzcash: "JazzCash", raast: "Raast", bank: "Bank transfer" };
