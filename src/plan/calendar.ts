// 日付ユーティリティ・祝日・期分け。日付は "YYYY-MM-DD"（JST）の文字列で扱う。

export const RACE_DATE = "2027-03-14";
export const SUB4_SECONDS = 4 * 3600 - 60; // 3:59:00 を狙う
export const RACE_KM = 42.195;

const DAY = 86400_000;

export function todayJst(now = Date.now()): string {
  return new Date(now + 9 * 3600_000).toISOString().slice(0, 10);
}

export function addDays(date: string, n: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);
}

/** 0=月 … 6=日 */
export function weekday(date: string): number {
  return (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
}

export function mondayOf(date: string): string {
  return addDays(date, -weekday(date));
}

export const WEEKDAY_JA = ["月", "火", "水", "木", "金", "土", "日"];

// 祝日（大会までの期間分。内閣府の公表に基づく）。外部サービスに頼らないため固定で持つ。
// 期間を延ばすときはここに追記する。
export const HOLIDAYS: Record<string, string> = {
  "2026-09-21": "敬老の日",
  "2026-09-22": "国民の休日",
  "2026-09-23": "秋分の日",
  "2026-10-12": "スポーツの日",
  "2026-11-03": "文化の日",
  "2026-11-23": "勤労感謝の日",
  "2027-01-01": "元日",
  "2027-01-11": "成人の日",
  "2027-02-11": "建国記念の日",
  "2027-02-23": "天皇誕生日",
  "2027-03-21": "春分の日",
  "2027-03-22": "振替休日",
};

export const isHoliday = (date: string) => date in HOLIDAYS;
export const isWeekendOrHoliday = (date: string) => weekday(date) >= 5 || isHoliday(date);

export type Phase = "recovery" | "base" | "build" | "peak" | "taper" | "race";

export const PHASE_JA: Record<Phase, string> = {
  recovery: "回復期",
  base: "基礎期",
  build: "強化期",
  peak: "ピーク期",
  taper: "テーパー期",
  race: "大会週",
};

/** 週の種類。key は週末のメイン練習 */
export interface WeekSpec {
  monday: string;
  phase: Phase;
  down?: boolean; // 軽めの週（任意ジョグなし）
  label?: string; // 週の説明（例：台北前の調整週）
  monRest?: boolean; // 月曜を休養にする（大会の翌日など）
  key:
    | { kind: "jog"; km: number }
    | { kind: "long"; km: number }
    | { kind: "mp"; km: number } // マラソンペース区間の距離（前後にアップ・ダウン2kmずつ）
    | { kind: "race" }
    | { kind: "tuneup"; name: string; short: string; km: number; day: number }; // 途中の大会（day: 0=月…6=日）
  wed: "jog" | "strides" | "buildup" | "interval" | "tempo" | "sharpen";
  intervalReps?: number;
  tempoMin?: number;
}

// 大会日（3/14）から逆算した週ごとの計画（月曜始まり）。
// ロング走は週+4km以内で伸ばし、3〜4週に1回は軽めの週を入れる。30km走はピーク期に2回。
// 12/20 台北マラソン（サブ4は狙わない）：前の週を調整週、後の週を回復週にする。
// 1/23（土）ハーフマラソン：本番ペースの確認。その週は調整週、翌週の水曜はポイント練習をやめて流しに。
export const WEEKS: WeekSpec[] = [
  { monday: "2026-11-02", phase: "recovery", key: { kind: "jog", km: 5 }, wed: "jog" },
  { monday: "2026-11-09", phase: "recovery", key: { kind: "jog", km: 8 }, wed: "jog" },
  { monday: "2026-11-16", phase: "base", key: { kind: "long", km: 14 }, wed: "strides" },
  { monday: "2026-11-23", phase: "base", key: { kind: "long", km: 16 }, wed: "strides" },
  { monday: "2026-11-30", phase: "base", key: { kind: "long", km: 18 }, wed: "buildup" },
  { monday: "2026-12-07", phase: "base", key: { kind: "long", km: 20 }, wed: "buildup" },
  { monday: "2026-12-14", phase: "base", down: true, label: "台北前の調整週", key: { kind: "tuneup", name: "台北マラソン", short: "台北", km: 42.2, day: 6 }, wed: "strides" },
  { monday: "2026-12-21", phase: "recovery", down: true, label: "台北後の回復週", monRest: true, key: { kind: "jog", km: 10 }, wed: "jog" },
  { monday: "2026-12-28", phase: "build", key: { kind: "mp", km: 8 }, wed: "interval", intervalReps: 4 },
  { monday: "2027-01-04", phase: "build", key: { kind: "long", km: 22 }, wed: "tempo", tempoMin: 20 },
  { monday: "2027-01-11", phase: "build", key: { kind: "mp", km: 12 }, wed: "interval", intervalReps: 5 },
  { monday: "2027-01-18", phase: "build", down: true, label: "ハーフ前の調整週", key: { kind: "tuneup", name: "ハーフマラソン", short: "ハーフ", km: 21.1, day: 5 }, wed: "strides" },
  { monday: "2027-01-25", phase: "build", key: { kind: "long", km: 26 }, wed: "strides" },
  { monday: "2027-02-01", phase: "peak", key: { kind: "mp", km: 15 }, wed: "interval", intervalReps: 5 },
  { monday: "2027-02-08", phase: "peak", key: { kind: "long", km: 30 }, wed: "tempo", tempoMin: 25 },
  { monday: "2027-02-15", phase: "peak", down: true, key: { kind: "mp", km: 10 }, wed: "strides" },
  { monday: "2027-02-22", phase: "peak", key: { kind: "long", km: 30 }, wed: "interval", intervalReps: 6 },
  { monday: "2027-03-01", phase: "taper", key: { kind: "mp", km: 10 }, wed: "interval", intervalReps: 4 },
  { monday: "2027-03-08", phase: "race", key: { kind: "race" }, wed: "sharpen" },
];

export function weekSpecFor(date: string): WeekSpec | null {
  const mon = mondayOf(date);
  return WEEKS.find((w) => w.monday === mon) ?? null;
}

/** その日が途中の大会（台北・ハーフ）なら、その内容 */
export function tuneupOn(date: string): { name: string; short: string; km: number } | null {
  const w = weekSpecFor(date);
  if (w?.key.kind !== "tuneup" || addDays(w.monday, w.key.day) !== date) return null;
  return { name: w.key.name, short: w.key.short, km: w.key.km };
}

/** 大会までの流れ（コーチ画面の帯）：同じ期・同じ説明の週をまとめる */
export function seasonTimeline(): { label: string; phase: Phase; from: string; to: string; tuneup?: boolean }[] {
  const out: { label: string; phase: Phase; from: string; to: string; tuneup?: boolean }[] = [];
  for (const w of WEEKS) {
    const label = w.key.kind === "tuneup" ? w.key.short : w.label?.includes("台北後") ? "回復" : PHASE_JA[w.phase].replace("期", "").replace("大会週", "本番");
    const last = out.at(-1);
    if (last && last.label === label) last.to = addDays(w.monday, 6);
    else out.push({ label, phase: w.phase, from: w.monday, to: addDays(w.monday, 6), ...(w.key.kind === "tuneup" ? { tuneup: true } : {}) });
  }
  return out;
}

/** 補強（筋トレ）の予定：曜日（0=月）・セット数・軽めか。2026-11-07 ユーザーと合意した量 */
export interface StrengthSpec {
  days: number[];
  sets: number;
  light: boolean;
}
export function strengthFor(spec: WeekSpec): StrengthSpec | null {
  if (spec.phase === "recovery" || spec.phase === "race") return null; // 大会後の回復週・大会週はなし
  if (spec.key.kind === "tuneup" || spec.phase === "taper") return { days: [0], sets: 1, light: true };
  const thirty = spec.key.kind === "long" && spec.key.km >= 30;
  if (spec.down || thirty) return { days: [0], sets: 2, light: false }; // 軽めの週・30km走の週は1回
  // ハーフの翌週は、月曜（レースの2日後）を外して木曜だけ
  const prev = WEEKS.find((w) => w.monday === addDays(spec.monday, -7));
  if (prev?.key.kind === "tuneup" && prev.key.km < 30) return { days: [3], sets: spec.phase === "build" ? 3 : 2, light: false };
  return { days: [0, 3], sets: spec.phase === "build" ? 3 : 2, light: false }; // 月（ジョグのあと）と木
}
