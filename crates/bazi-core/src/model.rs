use serde::{Deserialize, Serialize};

/// 排盘入参。字段全部 camelCase，方便前端直接传对象。
#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", default)]
pub struct ChartInput {
    pub name: String,
    /// 男 / 女
    pub gender: String,
    /// solar（公历）/ lunar（农历）
    pub calendar: String,
    pub year: i32,
    pub month: u32,
    pub day: u32,
    pub hour: u32,
    pub minute: u32,
    /// 农历是否闰月
    pub is_leap_month: bool,
    pub place: String,
    /// 出生地经度，东经为正
    pub longitude: f64,
    pub latitude: f64,
    /// 时区偏移，默认 +8
    pub timezone: f64,
    /// 是否启用真太阳时修正
    pub use_true_solar: bool,
    /// 子时规则：nextDay（子时换日，默认）/ sameDay（晚子时不换日）
    pub zi_rule: String,
    /// 当前公历年，用于标记「当前大运 / 流年」，0 表示不标记
    pub current_year: i32,
}

impl Default for ChartInput {
    fn default() -> Self {
        Self {
            name: String::new(),
            gender: "男".into(),
            calendar: "solar".into(),
            year: 1990,
            month: 1,
            day: 1,
            hour: 0,
            minute: 0,
            is_leap_month: false,
            place: "北京市".into(),
            longitude: 116.4074,
            latitude: 39.9042,
            timezone: 8.0,
            use_true_solar: false,
            zi_rule: "nextDay".into(),
            current_year: 0,
        }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HiddenStem {
    pub stem: String,
    pub element: String,
    pub ten_god: String,
    /// 本气 / 中气 / 余气
    pub kind: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Pillar {
    pub key: String,
    pub label: String,
    pub stem: String,
    pub branch: String,
    pub stem_element: String,
    pub branch_element: String,
    /// 天干十神（日柱为 元男 / 元女）
    pub stem_ten_god: String,
    pub hidden: Vec<HiddenStem>,
    pub na_yin: String,
    /// 星运：日干在本柱地支的十二长生
    pub xing_yun: String,
    /// 自坐：本柱天干在本柱地支的十二长生
    pub zi_zuo: String,
    /// 本柱地支是否落日柱旬空
    pub kong_wang: bool,
    pub shen_sha: Vec<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BranchRelation {
    /// 六合 / 三合 / 三会 / 六冲 / 相刑 / 自刑 / 六害 / 六破
    pub kind: String,
    /// 例如「寅亥六合·木」「申子辰三合·水局」
    pub note: String,
    /// 涉及的柱位：年 / 月 / 日 / 时 / 运 / 岁 / 流月
    pub members: Vec<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FlowHidden {
    pub stem: String,
    pub ten_god: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LiuYue {
    /// 0 = 正月(寅月) … 11 = 腊月(丑月)
    pub index: usize,
    /// 农历月名：正月…腊月
    pub label: String,
    /// 该月起始的「节」：立春、惊蛰…
    pub term: String,
    pub gan_zhi: String,
    /// 月干十神
    pub ten_god: String,
    /// 月支本气十神
    pub branch_ten_god: String,
    /// 月支藏干及其十神
    pub hidden: Vec<FlowHidden>,
    /// 该月支与原局四支的刑冲合害
    pub relations: Vec<BranchRelation>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LiuNian {
    pub year: i32,
    /// 虚岁
    pub age: i32,
    pub gan_zhi: String,
    /// 年干十神
    pub ten_god: String,
    /// 年支本气十神
    pub branch_ten_god: String,
    /// 年支藏干及其十神
    pub hidden: Vec<FlowHidden>,
    /// 该年支与原局四支的刑冲合害
    pub relations: Vec<BranchRelation>,
    pub current: bool,
    /// 该年的十二个流月
    pub months: Vec<LiuYue>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DaYun {
    pub index: usize,
    pub gan_zhi: String,
    pub start_age: i32,
    pub end_age: i32,
    pub start_year: i32,
    pub end_year: i32,
    /// 运干十神
    pub ten_god: String,
    /// 运支本气十神
    pub branch_ten_god: String,
    /// 运支藏干及其十神
    pub hidden: Vec<FlowHidden>,
    /// 该运支与原局四支的刑冲合害
    pub relations: Vec<BranchRelation>,
    pub years: Vec<LiuNian>,
    pub current: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct XiaoYun {
    pub age: i32,
    pub gan_zhi: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ElementStat {
    pub element: String,
    pub score: f64,
    pub percent: f64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Strength {
    /// 身强 / 身弱 / 中和
    pub label: String,
    /// 同党占比 0~1
    pub score: f64,
    pub same_party: Vec<String>,
    pub other_party: Vec<String>,
    pub advice: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TermInfo {
    pub name: String,
    pub time: String,
    pub is_jie: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SolarInfo {
    pub year: i32,
    pub month: u32,
    pub day: u32,
    pub hour: u32,
    pub minute: u32,
    /// 若开启真太阳时，这里是修正后的时间
    pub true_solar_text: Option<String>,
    pub offset_minutes: f64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ChartData {
    pub name: String,
    pub gender: String,
    /// 乾造 / 坤造
    pub gender_label: String,
    pub solar: SolarInfo,
    /// 农历文本
    pub lunar_text: String,
    pub zodiac: String,
    pub pillars: Vec<Pillar>,
    pub day_master: String,
    pub day_master_element: String,
    pub elements: Vec<ElementStat>,
    pub strength: Strength,
    pub luck: LuckInfo,
    pub shen_sha_summary: Vec<String>,
    /// 原局四支之间的刑冲合害破
    pub branch_relations: Vec<BranchRelation>,
    pub fetal_origin: String,
    pub own_sign: String,
    pub body_sign: String,
    pub prev_term: TermInfo,
    pub next_term: TermInfo,
    /// 四柱干支一行文本
    pub ba_zi: String,
    /// 计算耗时（毫秒）
    pub elapsed_ms: f64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LuckInfo {
    /// 顺排 / 逆排
    pub forward: bool,
    /// 起运说明，如「8 年 3 个月 12 天后起运」
    pub start_desc: String,
    /// 起运虚岁
    pub start_age: i32,
    pub start_time: String,
    pub da_yun: Vec<DaYun>,
    pub xiao_yun: Vec<XiaoYun>,
}
