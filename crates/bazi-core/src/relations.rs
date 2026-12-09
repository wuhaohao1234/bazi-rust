//! 地支关系：六合、三合、三会、六冲、相刑、六害、六破。
//!
//! 输入是若干「(地支下标, 柱位标签)」，输出两两/三支之间成立的关系。
//! 原局四柱、以及「原局 + 大运/流年/流月」都用同一套表，口径一致。

use crate::model::BranchRelation;

/// 六合：子丑土、寅亥木、卯戌火、辰酉金、巳申水、午未土
const LIU_HE: [(usize, usize, &str); 6] = [
    (0, 1, "子丑六合·土"),
    (2, 11, "寅亥六合·木"),
    (3, 10, "卯戌六合·火"),
    (4, 9, "辰酉六合·金"),
    (5, 8, "巳申六合·水"),
    (6, 7, "午未六合·土"),
];

/// 六冲：子午、丑未、寅申、卯酉、辰戌、巳亥
const LIU_CHONG: [(usize, usize, &str); 6] = [
    (0, 6, "子午冲"),
    (1, 7, "丑未冲"),
    (2, 8, "寅申冲"),
    (3, 9, "卯酉冲"),
    (4, 10, "辰戌冲"),
    (5, 11, "巳亥冲"),
];

/// 六害：子未、丑午、寅巳、卯辰、申亥、酉戌
const LIU_HAI: [(usize, usize, &str); 6] = [
    (0, 7, "子未害"),
    (1, 6, "丑午害"),
    (2, 5, "寅巳害"),
    (3, 4, "卯辰害"),
    (8, 11, "申亥害"),
    (9, 10, "酉戌害"),
];

/// 六破：子酉、卯午、丑辰、未戌、寅亥、巳申
const LIU_PO: [(usize, usize, &str); 6] = [
    (0, 9, "子酉破"),
    (3, 6, "卯午破"),
    (1, 4, "丑辰破"),
    (7, 10, "未戌破"),
    (2, 11, "寅亥破"),
    (5, 8, "巳申破"),
];

/// 三刑成组：寅巳申「无恩之刑」、丑未戌「恃势之刑」，两支相见即为半刑。
const XING_GROUPS: [(usize, usize, usize, &str); 2] = [
    (2, 5, 8, "无恩之刑"),
    (1, 7, 10, "恃势之刑"),
];

/// 子卯刑（无礼之刑）
const XING_ZI_MAO: (usize, usize, &str) = (0, 3, "子卯刑·无礼");

/// 自刑：辰、午、酉、亥 见同支
const SELF_XING: [usize; 4] = [4, 6, 9, 11];

/// 三合局：申子辰水、亥卯未木、寅午戌火、巳酉丑金
const SAN_HE: [(&str, [usize; 3]); 4] = [
    ("申子辰三合·水局", [8, 0, 4]),
    ("亥卯未三合·木局", [11, 3, 7]),
    ("寅午戌三合·火局", [2, 6, 10]),
    ("巳酉丑三合·金局", [5, 9, 1]),
];

/// 三会方：寅卯辰东方木、巳午未南方火、申酉戌西方金、亥子丑北方水
const SAN_HUI: [(&str, [usize; 3]); 4] = [
    ("寅卯辰三会·木", [2, 3, 4]),
    ("巳午未三会·火", [5, 6, 7]),
    ("申酉戌三会·金", [8, 9, 10]),
    ("亥子丑三会·水", [11, 0, 1]),
];

fn ordered(a: usize, b: usize) -> (usize, usize) {
    if a <= b {
        (a, b)
    } else {
        (b, a)
    }
}

/// 两个地支之间（不含三合/三会）成立的全部关系
fn pair_relations(a: usize, b: usize) -> Vec<(&'static str, &'static str)> {
    let mut out: Vec<(&'static str, &'static str)> = Vec::new();
    let (x, y) = ordered(a, b);

    for (p, q, note) in LIU_HE {
        if ordered(p, q) == (x, y) {
            out.push(("六合", note));
        }
    }
    for (p, q, note) in LIU_CHONG {
        if ordered(p, q) == (x, y) {
            out.push(("六冲", note));
        }
    }
    for (p, q, note) in LIU_HAI {
        if ordered(p, q) == (x, y) {
            out.push(("六害", note));
        }
    }
    for (p, q, note) in LIU_PO {
        if ordered(p, q) == (x, y) {
            out.push(("六破", note));
        }
    }
    for (p, q, note) in [XING_ZI_MAO] {
        if ordered(p, q) == (x, y) {
            out.push(("相刑", note));
        }
    }
    for (p, q, r, group) in XING_GROUPS {
        // 必须是两个不同的地支相见；同支重复不构成三刑
        if a == b {
            continue;
        }
        let members = [p, q, r];
        let hit = [x, y].iter().all(|v| members.contains(v));
        if hit {
            out.push(("相刑", group));
        }
    }
    if a == b && SELF_XING.contains(&a) {
        out.push(("自刑", "同支自刑"));
    }
    out
}

/// 分析一组地支。`only_involving` 传入标签时，只保留「与该标签所在柱有关」的关系
/// （用于大运/流年/流月对原局的互动）。
pub fn analyze(items: &[(usize, &'static str)], only_involving: Option<&str>) -> Vec<BranchRelation> {
    let mut out: Vec<BranchRelation> = Vec::new();

    let keep = |members: &[String]| -> bool {
        match only_involving {
            Some(tag) => members.iter().any(|m| m == tag),
            None => true,
        }
    };

    let push = |out: &mut Vec<BranchRelation>, kind: &str, note: &str, members: Vec<String>| {
        if members.len() < 2 {
            return;
        }
        if !keep(&members) {
            return;
        }
        // 同一关系（同 kind + 同 note + 同柱位）去重
        if out
            .iter()
            .any(|r| r.kind == kind && r.note == note && r.members == members)
        {
            return;
        }
        out.push(BranchRelation {
            kind: kind.to_string(),
            note: note.to_string(),
            members,
        });
    };

    // 两两关系
    for i in 0..items.len() {
        for j in (i + 1)..items.len() {
            let (bi, bj) = (items[i].0, items[j].0);
            for (kind, note) in pair_relations(bi, bj) {
                push(
                    &mut out,
                    kind,
                    note,
                    vec![items[i].1.to_string(), items[j].1.to_string()],
                );
            }
        }
    }

    // 三合 / 三会：要求三支各就各位（同支重复不成立）
    for (note, tri) in SAN_HE {
        if tri.iter().all(|b| items.iter().any(|(x, _)| x == b)) {
            let members = tri
                .iter()
                .filter_map(|b| items.iter().find(|(x, _)| x == b).map(|(_, l)| l.to_string()))
                .collect::<Vec<_>>();
            push(&mut out, "三合", note, members);
        }
    }
    for (note, tri) in SAN_HUI {
        if tri.iter().all(|b| items.iter().any(|(x, _)| x == b)) {
            let members = tri
                .iter()
                .filter_map(|b| items.iter().find(|(x, _)| x == b).map(|(_, l)| l.to_string()))
                .collect::<Vec<_>>();
            push(&mut out, "三会", note, members);
        }
    }

    // 排序：合 → 会 → 冲 → 刑 → 害 → 破
    let rank = |k: &str| match k {
        "三合" => 0,
        "三会" => 1,
        "六合" => 2,
        "六冲" => 3,
        "相刑" => 4,
        "自刑" => 5,
        "六害" => 6,
        "六破" => 7,
        _ => 9,
    };
    out.sort_by_key(|r| rank(&r.kind));
    out
}
