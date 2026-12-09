//! 真太阳时换算。
//!
//! 真太阳时 = 当地平太阳时 + 时差(Equation of Time)
//! 当地平太阳时 = 区时 + (出生地经度 - 时区中央经线) × 4 分钟/度

/// 年内第几天（1 起），用于时差近似计算。
pub fn day_of_year(year: i32, month: u32, day: u32) -> f64 {
    const CUM: [u32; 12] = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    let leap = (year % 4 == 0 && year % 100 != 0) || year % 400 == 0;
    let mut n = CUM[(month as usize).saturating_sub(1).min(11)] + day;
    if leap && month > 2 {
        n += 1;
    }
    n as f64
}

/// 时差（分钟），近似公式，误差约 ±30 秒，足够排盘使用。
pub fn equation_of_time(n_day: f64) -> f64 {
    let b = 2.0 * std::f64::consts::PI * (n_day - 81.0) / 364.0;
    9.87 * (2.0 * b).sin() - 7.53 * b.cos() - 1.5 * b.sin()
}

/// 相对 zone 标准时的总偏移（分钟）：经度差 + 时差。
pub fn true_solar_offset_minutes(longitude: f64, timezone: f64, n_day: f64) -> f64 {
    (longitude - timezone * 15.0) * 4.0 + equation_of_time(n_day)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn offset_for_beijing_is_small() {
        // 北京 116.4°E、东八区，经度差约 -14.4 分钟，加时差后依旧在半小时内
        let off = true_solar_offset_minutes(116.4, 8.0, 1.0);
        assert!(off.abs() < 40.0, "offset={off}");
    }

    #[test]
    fn offset_for_urumqi_is_large() {
        // 乌鲁木齐 87.6°E，会差出约两小时
        let off = true_solar_offset_minutes(87.6, 8.0, 180.0);
        assert!(off < -100.0, "offset={off}");
    }
}
