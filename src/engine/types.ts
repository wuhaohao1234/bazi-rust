// 与 Rust 引擎输出一一对应的类型（serde rename_all = "camelCase"）

export interface ChartInput {
  name: string;
  gender: "男" | "女";
  calendar: "solar" | "lunar";
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  isLeapMonth: boolean;
  place: string;
  longitude: number;
  latitude: number;
  timezone: number;
  useTrueSolar: boolean;
  ziRule: "nextDay" | "sameDay";
  currentYear: number;
}

export interface HiddenStem {
  stem: string;
  element: string;
  tenGod: string;
  kind: string;
}

export interface Pillar {
  key: string;
  label: string;
  stem: string;
  branch: string;
  stemElement: string;
  branchElement: string;
  stemTenGod: string;
  hidden: HiddenStem[];
  naYin: string;
  xingYun: string;
  ziZuo: string;
  kongWang: boolean;
  shenSha: string[];
}

export interface BranchRelation {
  kind: string;
  note: string;
  members: string[];
}

export interface FlowHidden {
  stem: string;
  tenGod: string;
}

export interface LiuYue {
  index: number;
  label: string;
  term: string;
  ganZhi: string;
  tenGod: string;
  branchTenGod: string;
  hidden: FlowHidden[];
  relations: BranchRelation[];
}

export interface LiuNian {
  year: number;
  age: number;
  ganZhi: string;
  tenGod: string;
  branchTenGod: string;
  hidden: FlowHidden[];
  relations: BranchRelation[];
  current: boolean;
  /** 该年的十二个流月（旧引擎可能缺失） */
  months?: LiuYue[];
}

export interface DaYun {
  index: number;
  ganZhi: string;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  tenGod: string;
  branchTenGod: string;
  hidden: FlowHidden[];
  relations: BranchRelation[];
  years: LiuNian[];
  current: boolean;
}

export interface XiaoYun {
  age: number;
  ganZhi: string;
}

export interface ElementStat {
  element: string;
  score: number;
  percent: number;
}

export interface Strength {
  label: string;
  score: number;
  sameParty: string[];
  otherParty: string[];
  advice: string;
}

export interface TermInfo {
  name: string;
  time: string;
  isJie: boolean;
}

export interface SolarInfo {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  trueSolarText?: string | null;
  offsetMinutes: number;
}

export interface LuckInfo {
  forward: boolean;
  startDesc: string;
  startAge: number;
  startTime: string;
  daYun: DaYun[];
  xiaoYun: XiaoYun[];
}

export interface ChartData {
  name: string;
  gender: string;
  genderLabel: string;
  solar: SolarInfo;
  lunarText: string;
  zodiac: string;
  pillars: Pillar[];
  dayMaster: string;
  dayMasterElement: string;
  elements: ElementStat[];
  strength: Strength;
  luck: LuckInfo;
  shenShaSummary: string[];
  branchRelations: BranchRelation[];
  fetalOrigin: string;
  ownSign: string;
  bodySign: string;
  prevTerm: TermInfo;
  nextTerm: TermInfo;
  baZi: string;
  elapsedMs: number;
}

export interface Profile {
  id: string;
  name: string;
  gender: "男" | "女";
  input: ChartInput;
  note: string;
  chartJson?: string;
  updatedAt: number;
}

export interface CacheStats {
  entries: number;
  hits: number;
  bytes: number;
}
