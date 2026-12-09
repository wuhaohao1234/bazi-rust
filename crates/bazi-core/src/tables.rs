//! 干支、五行、藏干、十神、十二长生等静态表。

pub const STEMS: [&str; 10] = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
pub const BRANCHES: [&str; 12] = [
    "子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥",
];

pub const ELEMENTS: [&str; 5] = ["木", "火", "土", "金", "水"];

/// 天干五行下标：0 木 1 火 2 土 3 金 4 水
pub const STEM_ELEMENT: [usize; 10] = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];

/// 地支五行下标
pub const BRANCH_ELEMENT: [usize; 12] = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];

/// 地支藏干（本气、中气、余气）
pub const HIDE_STEMS: [&[usize]; 12] = [
    &[9],
    &[5, 9, 7],
    &[0, 2, 4],
    &[1],
    &[4, 1, 9],
    &[2, 6, 4],
    &[3, 5],
    &[5, 3, 1],
    &[6, 8, 4],
    &[7],
    &[4, 7, 3],
    &[8, 0],
];

/// 藏干权重（本气 / 中气 / 余气）
pub const HIDE_WEIGHT: [f64; 3] = [1.0, 0.45, 0.25];

/// 十二长生名称
pub const TERRAINS: [&str; 12] = [
    "长生", "沐浴", "冠带", "临官", "帝旺", "衰", "病", "死", "墓", "绝", "胎", "养",
];

/// 各天干「长生」所在地支下标
pub const CHANG_SHENG_BRANCH: [usize; 10] = [
    11, // 甲 亥
    6,  // 乙 午
    2,  // 丙 寅
    9,  // 丁 酉
    2,  // 戊 寅
    9,  // 己 酉
    5,  // 庚 巳
    0,  // 辛 子
    8,  // 壬 申
    3,  // 癸 卯
];

pub fn is_yang_stem(i: usize) -> bool {
    i % 2 == 0
}

pub fn is_yang_branch(i: usize) -> bool {
    i % 2 == 0
}

/// 十神：以日干为「我」，判断目标天干的十神。
pub fn ten_god(day_stem: usize, target_stem: usize) -> &'static str {
    let de = STEM_ELEMENT[day_stem];
    let te = STEM_ELEMENT[target_stem];
    let same = is_yang_stem(day_stem) == is_yang_stem(target_stem);

    if de == te {
        if same { "比肩" } else { "劫财" }
    } else if (de + 1) % 5 == te {
        if same { "食神" } else { "伤官" }
    } else if (te + 1) % 5 == de {
        if same { "偏印" } else { "正印" }
    } else if (de + 2) % 5 == te {
        if same { "偏财" } else { "正财" }
    } else if same {
        "七杀"
    } else {
        "正官"
    }
}

/// 十二长生：某天干在某地支上的地势。
pub fn terrain(stem: usize, branch: usize) -> &'static str {
    let start = CHANG_SHENG_BRANCH[stem];
    let idx = if is_yang_stem(stem) {
        (branch + 12 - start) % 12
    } else {
        (start + 12 - branch) % 12
    };
    TERRAINS[idx]
}

/// 十神在命盘里的简称（用于「主星」列，日柱显示元男 / 元女）
pub fn ten_god_label(day_stem: usize, stem: usize, is_day_pillar: bool, male: bool) -> String {
    if is_day_pillar {
        return if male { "元男".to_string() } else { "元女".to_string() };
    }
    ten_god(day_stem, stem).to_string()
}

/// 六旬空亡：由干支序号推出旬空的两个地支下标。
pub fn kong_wang_branches(cycle_index: usize) -> (usize, usize) {
    let xun_start = cycle_index - (cycle_index % 10);
    let branch = xun_start % 12;
    ((branch + 10) % 12, (branch + 11) % 12)
}

/// 三合局分组：0 申子辰(水) 1 寅午戌(火) 2 巳酉丑(金) 3 亥卯未(木)
pub fn san_he_group(branch: usize) -> usize {
    match branch {
        8 | 0 | 4 => 0,
        2 | 6 | 10 => 1,
        5 | 9 | 1 => 2,
        _ => 3,
    }
}
