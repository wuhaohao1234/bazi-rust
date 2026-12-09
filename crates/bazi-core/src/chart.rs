//! 排盘主流程：公历/农历 → 真太阳时 → 四柱 → 十神藏干 → 神煞 → 五行旺衰 → 大运流年。

use crate::model::*;
use crate::relations;
use crate::tables::*;
use crate::time;

use tyme4rs::tyme::eightchar::{ChildLimit, EightChar};
use tyme4rs::tyme::enums::Gender;
use tyme4rs::tyme::lunar::LunarDay;
use tyme4rs::tyme::solar::{SolarDay, SolarTime};
use tyme4rs::tyme::sixtycycle::{SixtyCycleMonth, SixtyCycleYear};
use tyme4rs::tyme::Tyme;

const MONTH_NAMES: [&str; 12] = [
    "正月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "冬月", "腊月",
];

/// 十二「节」：与正月(寅)…腊月(丑) 一一对应，作为流月的月建起点。
const MONTH_TERMS: [&str; 12] = [
    "立春", "惊蛰", "清明", "立夏", "芒种", "小暑", "立秋", "白露", "寒露", "立冬", "大雪", "小寒",
];

const ZODIAC: [&str; 12] = [
    "鼠", "牛", "虎", "兔", "龙", "蛇", "马", "羊", "猴", "鸡", "狗", "猪",
];

/// 大运 / 流年 / 流月 的地支层：支本气十神 + 该支全部藏干及其十神。
fn flow_branch_layer(branch: usize, day_stem: usize) -> (String, Vec<FlowHidden>) {
    let hidden: Vec<FlowHidden> = HIDE_STEMS[branch]
        .iter()
        .map(|&hs| FlowHidden {
            stem: STEMS[hs].to_string(),
            ten_god: ten_god(day_stem, hs).to_string(),
        })
        .collect();
    let branch_god = ten_god(day_stem, HIDE_STEMS[branch][0]).to_string();
    (branch_god, hidden)
}

fn cn_num(n: usize) -> String {
    const DIG: [&str; 10] = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
    if n <= 10 {
        if n == 10 {
            "十".to_string()
        } else {
            DIG[n].to_string()
        }
    } else if n < 20 {
        format!("十{}", DIG[n % 10])
    } else if n % 10 == 0 {
        format!("{}十", DIG[n / 10])
    } else {
        format!("{}十{}", DIG[n / 10], DIG[n % 10])
    }
}

fn lunar_day_text(d: usize) -> String {    match d {
        1..=10 => format!("初{}", cn_num(d)),
        11..=19 => format!("十{}", cn_num(d - 10)),
        20 => "二十".to_string(),
        21..=29 => format!("廿{}", cn_num(d - 20)),
        30 => "三十".to_string(),
        _ => d.to_string(),
    }
}

pub fn build_chart(input: &ChartInput) -> Result<ChartData, String> {
    let male = input.gender != "女";

    // ---------- 1. 公历日期 ----------
    let mut y = input.year;
    let mut mo = input.month;
    let mut d = input.day;

    if input.calendar == "lunar" {
        let mut m = input.month as isize;
        if input.is_leap_month {
            m = -m;
        }
        let solar = LunarDay::from_ymd(y as isize, m, d as usize).get_solar_day();
        y = solar.get_year() as i32;
        mo = solar.get_month() as u32;
        d = solar.get_day() as u32;
    }

    // ---------- 2. 真太阳时 ----------
    let mut hour = input.hour;
    let mut minute = input.minute;
    let mut offset_minutes = 0.0f64;
    let mut true_solar_text: Option<String> = None;

    if input.use_true_solar {
        let nday = time::day_of_year(y, mo, d);
        offset_minutes = time::true_solar_offset_minutes(input.longitude, input.timezone, nday);
        let mut total = input.hour as i32 * 60 + input.minute as i32 + offset_minutes.round() as i32;
        let mut shift = 0i32;
        while total < 0 {
            total += 1440;
            shift -= 1;
        }
        while total >= 1440 {
            total -= 1440;
            shift += 1;
        }
        hour = (total / 60) as u32;
        minute = (total % 60) as u32;
        if shift != 0 {
            let sd = SolarDay::from_ymd(y as isize, mo as usize, d as usize).next(shift as isize);
            y = sd.get_year() as i32;
            mo = sd.get_month() as u32;
            d = sd.get_day() as u32;
        }
        true_solar_text = Some(format!(
            "{:04}-{:02}-{:02} {:02}:{:02}",
            y, mo, d, hour, minute
        ));
    }

    let st = SolarTime::new(
        y as isize,
        mo as usize,
        d as usize,
        hour as usize,
        minute as usize,
        0,
    )
    .map_err(|e| format!("出生时间无效：{e}"))?;

    // ---------- 3. 四柱 ----------
    let mut ec = st.get_sixty_cycle_hour().get_eight_char();
    if input.zi_rule == "sameDay" && hour == 23 {
        let day_cycle = st.get_solar_day().get_sixty_cycle_day().get_sixty_cycle();
        ec = EightChar::from_sixty_cycle(ec.get_year(), ec.get_month(), day_cycle, ec.get_hour());
    }

    let cycles = [ec.get_year(), ec.get_month(), ec.get_day(), ec.get_hour()];
    let mut stems = [0usize; 4];
    let mut branches = [0usize; 4];
    let mut gz: Vec<String> = Vec::with_capacity(4);
    for i in 0..4 {
        stems[i] = cycles[i].get_heaven_stem().get_index() as usize;
        branches[i] = cycles[i].get_earth_branch().get_index() as usize;
        gz.push(format!("{}", cycles[i]));
    }

    let day_stem = stems[2];
    let (kw_a, kw_b) = kong_wang_branches(cycles[2].get_index() as usize);

    // ---------- 4. 四柱明细 ----------
    let labels = ["年柱", "月柱", "日柱", "时柱"];
    let keys = ["year", "month", "day", "hour"];
    let hide_kinds = ["本气", "中气", "余气"];
    let mut pillars: Vec<Pillar> = Vec::with_capacity(4);

    for i in 0..4 {
        let stem = stems[i];
        let branch = branches[i];

        let hidden: Vec<HiddenStem> = HIDE_STEMS[branch]
            .iter()
            .enumerate()
            .map(|(k, &hs)| HiddenStem {
                stem: STEMS[hs].to_string(),
                element: ELEMENTS[STEM_ELEMENT[hs]].to_string(),
                ten_god: ten_god(day_stem, hs).to_string(),
                kind: hide_kinds.get(k).unwrap_or(&"余气").to_string(),
            })
            .collect();

        pillars.push(Pillar {
            key: keys[i].to_string(),
            label: labels[i].to_string(),
            stem: STEMS[stem].to_string(),
            branch: BRANCHES[branch].to_string(),
            stem_element: ELEMENTS[STEM_ELEMENT[stem]].to_string(),
            branch_element: ELEMENTS[BRANCH_ELEMENT[branch]].to_string(),
            stem_ten_god: ten_god_label(day_stem, stem, i == 2, male),
            hidden,
            na_yin: format!("{}", cycles[i].get_sound()),
            xing_yun: terrain(day_stem, branch).to_string(),
            zi_zuo: terrain(stem, branch).to_string(),
            kong_wang: branch == kw_a || branch == kw_b,
            shen_sha: Vec::new(),
        });
    }

    // ---------- 5. 神煞 ----------
    let (per_pillar_ss, ss_summary) = crate::shensha::compute(
        day_stem, stems[0], branches[1], branches[0], &gz[2], &stems, &branches,
    );
    for i in 0..4 {
        pillars[i].shen_sha = per_pillar_ss[i].clone();
    }

    // ---------- 6. 五行统计 ----------
    let mut scores = [0.0f64; 5];
    for i in 0..4 {
        scores[STEM_ELEMENT[stems[i]]] += 1.0;
        let coef = if i == 1 { 1.5 } else { 1.0 };
        for (k, &hs) in HIDE_STEMS[branches[i]].iter().enumerate() {
            scores[STEM_ELEMENT[hs]] += HIDE_WEIGHT[k.min(2)] * coef;
        }
    }
    let total: f64 = scores.iter().sum();
    let elements: Vec<ElementStat> = (0..5)
        .map(|i| ElementStat {
            element: ELEMENTS[i].to_string(),
            score: (scores[i] * 10.0).round() / 10.0,
            percent: ((scores[i] / total) * 1000.0).round() / 10.0,
        })
        .collect();

    // ---------- 7. 旺衰（简化估算） ----------
    let dm = STEM_ELEMENT[day_stem];
    let same_score = scores[dm] + scores[(dm + 4) % 5];
    let mut ratio = same_score / total;
    if BRANCH_ELEMENT[branches[1]] == dm || BRANCH_ELEMENT[branches[1]] == (dm + 4) % 5 {
        ratio += 0.06; // 月令得气的加权
    }
    let ratio = ratio.clamp(0.0, 1.0);
    let label = if ratio >= 0.55 {
        "身强"
    } else if ratio <= 0.45 {
        "身弱"
    } else {
        "中和"
    };

    let advice = if label == "身强" {
        format!(
            "日主得令得势，喜克泄耗：以{}（官杀）、{}（财星）、{}（食伤）为用，忌再行印比生扶。",
            ELEMENTS[(dm + 3) % 5],
            ELEMENTS[(dm + 2) % 5],
            ELEMENTS[(dm + 1) % 5]
        )
    } else if label == "身弱" {
        format!(
            "日主根气不足，喜生扶：以{}（印星）、{}（比劫）为用，忌官杀、财、食伤过重。",
            ELEMENTS[(dm + 4) % 5],
            ELEMENTS[dm]
        )
    } else {
        "日主与克泄力量接近，取用需结合月令、透干与调候，不可单以分数定喜忌。".to_string()
    };

    let strength = Strength {
        label: label.to_string(),
        score: (ratio * 1000.0).round() / 1000.0,
        same_party: vec![ELEMENTS[dm].to_string(), ELEMENTS[(dm + 4) % 5].to_string()],
        other_party: vec![
            ELEMENTS[(dm + 1) % 5].to_string(),
            ELEMENTS[(dm + 2) % 5].to_string(),
            ELEMENTS[(dm + 3) % 5].to_string(),
        ],
        advice,
    };

    // ---------- 8. 大运流年 ----------
    let cl = ChildLimit::from_solar_time(st, if male { Gender::MAN } else { Gender::WOMAN });
    let start_time_text = format!("{}", cl.get_end_time());
    let start_desc = {
        let yc = cl.get_year_count();
        let mc = cl.get_month_count();
        let dc = cl.get_day_count();
        let mut parts: Vec<String> = Vec::new();
        if yc > 0 {
            parts.push(format!("{yc} 年"));
        }
        if mc > 0 {
            parts.push(format!("{mc} 个月"));
        }
        if dc > 0 {
            parts.push(format!("{dc} 天"));
        }
        if parts.is_empty() {
            "出生即起运".to_string()
        } else {
            format!("{}后起运", parts.join(" "))
        }
    };
    let start_age = cl.get_end_age() as i32;
    let current_year = input.current_year;

    // 原局四支，作为与大运/流年/流月互动的基准
    let base_items: Vec<(usize, &'static str)> = vec![
        (branches[0], "年"),
        (branches[1], "月"),
        (branches[2], "日"),
        (branches[3], "时"),
    ];
    let branch_relations = relations::analyze(&base_items, None);

    let mut da_yun: Vec<DaYun> = Vec::with_capacity(10);
    for i in 0..10usize {
        let df = cl.get_start_decade_fortune().next(i as isize);
        let cyc = df.get_sixty_cycle();
        let s_age = df.get_start_age() as i32;
        let e_age = df.get_end_age() as i32;
        let s_year = df.get_start_sixty_cycle_year().get_year() as i32;
        let e_year = df.get_end_sixty_cycle_year().get_year() as i32;

        let mut years: Vec<LiuNian> = Vec::with_capacity(10);
        for yr in s_year..=e_year {
            let c = SixtyCycleYear::from_year(yr as isize).get_sixty_cycle();
            let stem_idx = c.get_heaven_stem().get_index() as usize;
            let (ny_branch_god, ny_hidden) =
                flow_branch_layer(c.get_earth_branch().get_index() as usize, day_stem);
            // 该年十二个流月：月建由寅月起，干支月用 Tyme 的 SixtyCycleMonth 保证与历法一致
            let mut months: Vec<LiuYue> = Vec::with_capacity(12);
            for mi in 0..12usize {
                let m = SixtyCycleMonth::from_index(yr as isize, mi as isize);
                let mc = m.get_sixty_cycle();
                let (my_branch_god, my_hidden) =
                    flow_branch_layer(mc.get_earth_branch().get_index() as usize, day_stem);
                let mut mitems = base_items.clone();
                mitems.push((mc.get_earth_branch().get_index() as usize, "流月"));
                let my_relations = relations::analyze(&mitems, Some("流月"));
                months.push(LiuYue {
                    index: mi,
                    label: MONTH_NAMES[mi].to_string(),
                    term: MONTH_TERMS[mi].to_string(),
                    gan_zhi: format!("{mc}"),
                    ten_god: ten_god(day_stem, mc.get_heaven_stem().get_index() as usize)
                        .to_string(),
                    branch_ten_god: my_branch_god,
                    hidden: my_hidden,
                    relations: my_relations,
                });
            }
            let mut yitems = base_items.clone();
            yitems.push((c.get_earth_branch().get_index() as usize, "流年"));
            let ny_relations = relations::analyze(&yitems, Some("流年"));
            years.push(LiuNian {
                year: yr,
                age: yr - y + 1,
                gan_zhi: format!("{c}"),
                ten_god: ten_god(day_stem, stem_idx).to_string(),
                branch_ten_god: ny_branch_god,
                hidden: ny_hidden,
                relations: ny_relations,
                current: current_year > 0 && yr == current_year,
                months,
            });
        }

        let (dy_branch_god, dy_hidden) =
            flow_branch_layer(cyc.get_earth_branch().get_index() as usize, day_stem);
        let mut ditems = base_items.clone();
        ditems.push((cyc.get_earth_branch().get_index() as usize, "大运"));
        let dy_relations = relations::analyze(&ditems, Some("大运"));
        da_yun.push(DaYun {
            index: i,
            gan_zhi: format!("{cyc}"),
            start_age: s_age,
            end_age: e_age,
            start_year: s_year,
            end_year: e_year,
            ten_god: ten_god(day_stem, cyc.get_heaven_stem().get_index() as usize).to_string(),
            branch_ten_god: dy_branch_god,
            hidden: dy_hidden,
            relations: dy_relations,
            years,
            current: current_year > 0 && current_year >= s_year && current_year <= e_year,
        });
    }

    let sf = cl.get_start_fortune();
    let mut xiao_yun: Vec<XiaoYun> = Vec::with_capacity(10);
    for i in 0..10isize {
        let f = sf.next(i);
        xiao_yun.push(XiaoYun {
            age: f.get_age() as i32,
            gan_zhi: format!("{}", f.get_sixty_cycle()),
        });
    }

    // ---------- 9. 农历 / 节气 ----------
    let lunar_day = st.get_solar_day().get_lunar_day();
    let lunar_month = lunar_day.get_lunar_month();
    let lunar_year_gz = SixtyCycleYear::from_year(lunar_month.get_lunar_year().get_year() as isize)
        .get_sixty_cycle();
    let lunar_text = format!(
        "{}年{}{}{} {}时",
        lunar_year_gz,
        if lunar_month.is_leap() { "闰" } else { "" },
        MONTH_NAMES[(lunar_month.get_month() - 1).min(11)],
        lunar_day_text(lunar_day.get_day()),
        BRANCHES[branches[3]]
    );

    let term = st.get_term();
    let prev_term_obj = term.next(-1);
    let next_term_obj = term.next(1);

    let chart = ChartData {
        name: input.name.clone(),
        gender: input.gender.clone(),
        gender_label: if male { "乾造" } else { "坤造" }.to_string(),
        solar: SolarInfo {
            year: y,
            month: mo,
            day: d,
            hour,
            minute,
            true_solar_text,
            offset_minutes: (offset_minutes * 10.0).round() / 10.0,
        },
        lunar_text,
        zodiac: ZODIAC[branches[0]].to_string(),
        pillars,
        day_master: STEMS[day_stem].to_string(),
        day_master_element: ELEMENTS[dm].to_string(),
        elements,
        strength,
        luck: LuckInfo {
            forward: cl.is_forward(),
            start_desc,
            start_age,
            start_time: start_time_text,
            da_yun,
            xiao_yun,
        },
        shen_sha_summary: ss_summary,
        branch_relations,
        fetal_origin: format!("{}", ec.get_fetal_origin()),
        own_sign: format!("{}", ec.get_own_sign()),
        body_sign: format!("{}", ec.get_body_sign()),
        prev_term: TermInfo {
            name: format!("{}", term),
            time: format!("{}", term.get_julian_day().get_solar_time()),
            is_jie: term.is_jie(),
        },
        next_term: TermInfo {
            name: format!("{}", next_term_obj),
            time: format!("{}", next_term_obj.get_julian_day().get_solar_time()),
            is_jie: next_term_obj.is_jie(),
        },
        ba_zi: gz.join(" "),
        elapsed_ms: 0.0,
    };

    let _ = (prev_term_obj, hour);
    Ok(chart)
}
