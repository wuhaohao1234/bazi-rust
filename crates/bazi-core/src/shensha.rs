//! 常用神煞（子平、三合、天干系）查表实现。
//!
//! 说明：神煞流派差异极大，这里实现的是问真/元亨利贞一类软件常见的
//! 「天乙、太极、文昌、国印、福星、德秀、天德、月德、驿马、桃花、将星、
//! 华盖、劫煞、灾煞、亡神、羊刃、禄神、金舆、红艳、孤辰、寡宿、天医、
//! 天赦、魁罡、十恶大败、阴差阳错、童子煞、天罗地网」等表。
//! 仅作参考，不作为断事唯一依据。

use crate::tables::{san_he_group, BRANCHES, STEMS};

enum Target {
    Stem(usize),
    Branch(usize),
}

/// 天乙贵人：以日干（兼看年干）取支
const TIAN_YI: [&[usize]; 10] = [
    &[1, 7],
    &[0, 8],
    &[11, 9],
    &[11, 9],
    &[1, 7],
    &[0, 8],
    &[1, 7],
    &[6, 2],
    &[3, 5],
    &[3, 5],
];

const TAI_JI: [&[usize]; 10] = [
    &[0, 6],
    &[0, 6],
    &[3, 9],
    &[3, 9],
    &[4, 10, 1, 7],
    &[4, 10, 1, 7],
    &[2, 11],
    &[2, 11],
    &[5, 8],
    &[5, 8],
];

const WEN_CHANG: [usize; 10] = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];
const GUO_YIN: [usize; 10] = [10, 11, 1, 2, 1, 2, 4, 5, 7, 8];
const FU_XING: [usize; 10] = [2, 1, 0, 11, 8, 7, 6, 5, 4, 3];
const LU_SHEN: [usize; 10] = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
const YANG_REN: [usize; 10] = [3, 2, 6, 5, 6, 5, 9, 8, 0, 11];
const JIN_YU: [usize; 10] = [4, 5, 7, 8, 7, 8, 10, 11, 1, 2];
const HONG_YAN: [usize; 10] = [6, 6, 2, 7, 4, 4, 10, 9, 0, 8];

const YI_MA: [usize; 4] = [2, 8, 11, 5];
const TAO_HUA: [usize; 4] = [9, 3, 6, 0];
const JIANG_XING: [usize; 4] = [0, 6, 9, 3];
const HUA_GAI: [usize; 4] = [4, 10, 1, 7];
const JIE_SHA: [usize; 4] = [5, 11, 2, 8];
const ZAI_SHA: [usize; 4] = [6, 0, 3, 9];
const WANG_SHEN: [usize; 4] = [11, 5, 8, 2];

/// 年支三会局：0 亥子丑 1 寅卯辰 2 巳午未 3 申酉戌
fn san_hui_group(branch: usize) -> usize {
    match branch {
        11 | 0 | 1 => 0,
        2 | 3 | 4 => 1,
        5 | 6 | 7 => 2,
        _ => 3,
    }
}

const GU_CHEN: [usize; 4] = [2, 5, 8, 11];
const GUA_SU: [usize; 4] = [10, 1, 4, 7];

fn tian_de(month_branch: usize) -> Target {
    match month_branch {
        2 => Target::Stem(3),   // 寅月见丁
        3 => Target::Branch(8), // 卯月见申
        4 => Target::Stem(8),   // 辰月见壬
        5 => Target::Stem(7),   // 巳月见辛
        6 => Target::Branch(11),// 午月见亥
        7 => Target::Stem(0),   // 未月见甲
        8 => Target::Stem(9),   // 申月见癸
        9 => Target::Branch(2), // 酉月见寅
        10 => Target::Stem(2),  // 戌月见丙
        11 => Target::Stem(1),  // 亥月见乙
        0 => Target::Branch(5), // 子月见巳
        _ => Target::Stem(6),   // 丑月见庚
    }
}

const YUE_DE: [usize; 4] = [2, 8, 0, 6]; // 寅午戌丙、申子辰壬、亥卯未甲、巳酉丑庚

const DE_XIU_DE: [&[usize]; 4] = [&[8, 9, 4, 5], &[2, 3], &[6, 7], &[0, 1]];
const DE_XIU_XIU: [&[usize]; 4] = [&[2, 7, 0, 5], &[4, 9], &[1, 6], &[3, 8]];

pub fn compute(
    day_stem: usize,
    year_stem: usize,
    month_branch: usize,
    year_branch: usize,
    day_pillar: &str,
    stems: &[usize; 4],
    branches: &[usize; 4],
) -> (Vec<Vec<String>>, Vec<String>) {
    let mut per_pillar: Vec<Vec<String>> = vec![Vec::new(); 4];
    let mut summary: Vec<String> = Vec::new();

    fn push(per_pillar: &mut Vec<Vec<String>>, summary: &mut Vec<String>, name: &str, i: usize) {
        if i < 4 && !per_pillar[i].iter().any(|x| x == name) {
            per_pillar[i].push(name.to_string());
        }
        if !summary.iter().any(|x| x == name) {
            summary.push(name.to_string());
        }
    }

    // 天干系：日干
    let branch_tables: [(&str, &[&[usize]]); 2] =
        [("天乙贵人", &TIAN_YI[..]), ("太极贵人", &TAI_JI[..])];
    for (name, table) in branch_tables {
        for &b in table[day_stem] {
            for (i, &br) in branches.iter().enumerate() {
                if br == b {
                    push(&mut per_pillar, &mut summary, name, i);
                }
            }
        }
        // 年干也参看
        for &b in table[year_stem] {
            for (i, &br) in branches.iter().enumerate() {
                if br == b {
                    push(&mut per_pillar, &mut summary, name, i);
                }
            }
        }
    }

    let single_tables: [(&str, &[usize]); 7] = [
        ("文昌贵人", &WEN_CHANG[..]),
        ("国印贵人", &GUO_YIN[..]),
        ("福星贵人", &FU_XING[..]),
        ("禄神", &LU_SHEN[..]),
        ("羊刃", &YANG_REN[..]),
        ("金舆", &JIN_YU[..]),
        ("红艳煞", &HONG_YAN[..]),
    ];
    for (name, table) in single_tables {
        let b = table[day_stem];
        for (i, &br) in branches.iter().enumerate() {
            if br == b {
                push(&mut per_pillar, &mut summary, name, i);
            }
        }
    }

    // 三合系：年支、日支皆看
    let day_branch = branches[2];
    let san_he_tables: [(&str, &[usize]); 7] = [
        ("驿马", &YI_MA[..]),
        ("桃花", &TAO_HUA[..]),
        ("将星", &JIANG_XING[..]),
        ("华盖", &HUA_GAI[..]),
        ("劫煞", &JIE_SHA[..]),
        ("灾煞", &ZAI_SHA[..]),
        ("亡神", &WANG_SHEN[..]),
    ];
    for anchor in [year_branch, day_branch] {
        let g = san_he_group(anchor);
        for (name, table) in san_he_tables {
            let b = table[g];
            for (i, &br) in branches.iter().enumerate() {
                if br == b {
                    push(&mut per_pillar, &mut summary, name, i);
                }
            }
        }
    }

    // 孤辰寡宿（年支）
    let sg = san_hui_group(year_branch);
    for (i, &br) in branches.iter().enumerate() {
        if br == GU_CHEN[sg] {
            push(&mut per_pillar, &mut summary, "孤辰", i);
        }
        if br == GUA_SU[sg] {
            push(&mut per_pillar, &mut summary, "寡宿", i);
        }
    }

    // 天德 / 月德 / 德秀
    match tian_de(month_branch) {
        Target::Stem(s) => {
            for (i, &st) in stems.iter().enumerate() {
                if st == s {
                    push(&mut per_pillar, &mut summary, "天德贵人", i);
                }
            }
        }
        Target::Branch(b) => {
            for (i, &br) in branches.iter().enumerate() {
                if br == b {
                    push(&mut per_pillar, &mut summary, "天德贵人", i);
                }
            }
        }
    }

    let g = san_he_group(month_branch);
    let md = YUE_DE[g];
    for (i, &st) in stems.iter().enumerate() {
        if st == md {
            push(&mut per_pillar, &mut summary, "月德贵人", i);
        }
        if DE_XIU_DE[g].contains(&st) {
            push(&mut per_pillar, &mut summary, "德秀贵人", i);
        }
        if DE_XIU_XIU[g].contains(&st) {
            push(&mut per_pillar, &mut summary, "德秀贵人", i);
        }
    }

    // 天医：月支前一位
    let ty = (month_branch + 11) % 12;
    for (i, &br) in branches.iter().enumerate() {
        if br == ty {
            push(&mut per_pillar, &mut summary, "天医", i);
        }
    }

    // 日柱专属
    let day_zhi = day_pillar.to_string();
    if ["庚辰", "庚戌", "壬辰", "戊戌"].contains(&day_zhi.as_str()) {
        push(&mut per_pillar, &mut summary, "魁罡", 2);
    }
    if [
        "甲辰", "乙巳", "丙申", "丁亥", "戊戌", "己丑", "庚辰", "辛巳", "壬申", "癸亥",
    ]
    .contains(&day_zhi.as_str())
    {
        push(&mut per_pillar, &mut summary, "十恶大败", 2);
    }
    if [
        "丙子", "丁丑", "戊寅", "辛卯", "壬辰", "癸巳", "丙午", "丁未", "戊申", "辛酉", "壬戌",
        "癸亥",
    ]
    .contains(&day_zhi.as_str())
    {
        push(&mut per_pillar, &mut summary, "阴差阳错", 2);
    }

    // 天赦
    let tian_she = match month_branch {
        2 | 3 | 4 => "戊寅",
        5 | 6 | 7 => "甲午",
        8 | 9 | 10 => "戊申",
        _ => "甲子",
    };
    if day_zhi == tian_she {
        push(&mut per_pillar, &mut summary, "天赦", 2);
    }

    // 童子煞：季节 + 日干五行
    let season_hit = match month_branch {
        2 | 3 | 4 | 8 | 9 | 10 => branches.iter().any(|&b| b == 2 || b == 0),
        _ => branches.iter().any(|&b| b == 3 || b == 7 || b == 4),
    };
    let stem_elem_hit = {
        let e = crate::tables::STEM_ELEMENT[day_stem];
        match e {
            2 => branches.iter().any(|&b| b == 4 || b == 5),
            0 | 3 => branches.iter().any(|&b| b == 6 || b == 3),
            _ => branches.iter().any(|&b| b == 9 || b == 10),
        }
    };
    if season_hit || stem_elem_hit {
        push(&mut per_pillar, &mut summary, "童子煞", 2);
    }

    // 天罗地网
    if branches.iter().any(|&b| b == 10 || b == 11) {
        for (i, &br) in branches.iter().enumerate() {
            if br == 10 || br == 11 {
                push(&mut per_pillar, &mut summary, "天罗", i);
            }
        }
    }
    if branches.iter().any(|&b| b == 4 || b == 5) {
        for (i, &br) in branches.iter().enumerate() {
            if br == 4 || br == 5 {
                push(&mut per_pillar, &mut summary, "地网", i);
            }
        }
    }

    // 供调试的名字常量使用，避免未使用告警
    let _ = (BRANCHES, STEMS);

    (per_pillar, summary)
}
