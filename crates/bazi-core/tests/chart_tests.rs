// 核心引擎回归测试：以问真八字 1990-01-01 00:00 命例为基准。
use bazi_core::model::ChartInput;

fn input() -> ChartInput {
    ChartInput {
        name: "测试".into(),
        gender: "男".into(),
        calendar: "solar".into(),
        year: 1990,
        month: 1,
        day: 1,
        hour: 0,
        minute: 0,
        place: "北京市".into(),
        longitude: 116.4074,
        latitude: 39.9042,
        current_year: 2026,
        ..Default::default()
    }
}

#[test]
fn known_case_four_pillars() {
    let c = bazi_core::chart::build_chart(&input()).expect("排盘失败");
    assert_eq!(c.ba_zi, "己巳 丙子 丙寅 戊子");
    assert_eq!(c.lunar_text.contains("1989") || c.lunar_text.contains("己巳"), true);
    // 日支寅藏甲丙戊
    let day = &c.pillars[2];
    assert_eq!(day.branch, "寅");
    assert_eq!(day.hidden.len(), 3);
    assert_eq!(day.hidden[0].stem, "甲");
    assert_eq!(day.na_yin, "炉中火");
    // 日干丙在寅为长生
    assert_eq!(day.xing_yun, "长生");
}

#[test]
fn luck_direction_and_sequence() {
    let c = bazi_core::chart::build_chart(&input()).expect("排盘失败");
    // 己巳年为阴年，男命逆排
    assert!(!c.luck.forward);
    assert_eq!(c.luck.da_yun[0].gan_zhi, "乙亥");
    assert_eq!(c.luck.da_yun[1].gan_zhi, "甲戌");
    assert_eq!(c.luck.da_yun[2].gan_zhi, "癸酉");
    assert!(c.luck.da_yun.iter().any(|d| d.current));
}

#[test]
fn ten_god_consistency() {
    use bazi_core::tables::ten_god;
    // 丙日主：见戊为食神，见壬为七杀，见癸为正官，见己为伤官
    assert_eq!(ten_god(2, 4), "食神");
    assert_eq!(ten_god(2, 8), "七杀");
    assert_eq!(ten_god(2, 9), "正官");
    assert_eq!(ten_god(2, 5), "伤官");
    assert_eq!(ten_god(2, 2), "比肩");
    assert_eq!(ten_god(2, 3), "劫财");
    assert_eq!(ten_god(2, 6), "偏财");
    assert_eq!(ten_god(2, 7), "正财");
    assert_eq!(ten_god(2, 0), "偏印");
    assert_eq!(ten_god(2, 1), "正印");
}

#[test]
fn true_solar_time_shifts_minutes() {
    let mut i = input();
    i.use_true_solar = true;
    let c = bazi_core::chart::build_chart(&i).expect("排盘失败");
    assert!(c.solar.true_solar_text.is_some());
    // 北京时间 00:00 用真太阳时会落到前一天 23:5x，四柱变化属正常
    assert!(c.solar.offset_minutes.abs() > 0.0);
}
