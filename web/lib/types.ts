export type Test = {
  id: string; name: string; fields: string[]; organiser: string; date_note: string; pattern: string;
  marking: string; eligibility: string; fee: string; apply: string; merit: string; link: string; source: string; sort: number;
  mock_format: { duration_min: number; sections: { subject: string; count: number }[] } | null;
};
export type TestEvent = { id: number; test_id: string; date: string; type: "Test" | "Deadline"; title: string; official: boolean; source: string };
export type Profile = { id: string; full_name: string; email: string; city: string; target_tests: string[]; role: "student" | "admin"; daily_goal: number };
export type Plan = {
  id: string; name: string; description: string; price_pkr: number; test_ids: string[]; per_test: boolean;
  excluded_test_ids: string[]; days: number | null; valid_until: string | null; active: boolean; featured: boolean; sort: number;
};
export type QuizQuestion = { id: string; subject: string; topic?: string; body: string; options: string[] };
export type ResultItem = QuizQuestion & { question_id: string; chosen: number | null; correct: number; is_correct: boolean; explanation: string };
export type QuizMode = "practice" | "mock" | "review" | "daily";
export type AttemptResult = {
  attempt_id: string; test_id: string; mode: QuizMode; score: number; total: number; submitted_at: string; results: ResultItem[];
  challenge_date?: string | null; seconds?: number; rank?: number | null; ranked_students?: number | null; percentile?: number | null;
};
export type NewsPost = { id: string; title: string; body: string; kind: "verified" | "update" | "rumour"; test_id: string | null; source_url: string; published_at: string };
export type LeaderRow = { place: number; name: string; city: string; score: number; total: number; seconds: number; is_me: boolean };
export type PaymentAccount = { title: string; account_name: string; account_number: string; bank_name?: string };

export const FIELD_NAMES: Record<string, string> = {
  medical: "Medical", engineering: "Engineering", computer: "Computer Science", business: "Business",
};
export const METHOD_NAMES: Record<string, string> = { easypaisa: "Easypaisa", jazzcash: "JazzCash", raast: "Raast", bank: "Bank transfer" };
