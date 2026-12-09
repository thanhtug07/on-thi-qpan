(() => {
  'use strict';

  const RANK_TIERS = [
    {
      id: 'iron', name: 'Sắt', min: 0, range: '< 3.0',
      fg: '#475569', bg: '#e2e8f0', border: '#94a3b8', glow: 'rgba(100,116,139,0.28)',
      title: 'Bậc Sắt — Khởi đầu hành trình',
      quote: 'Bạn cần dành thêm thời gian đọc lại chế độ Xem đáp án và luyện từng bài một.'
    },
    {
      id: 'bronze', name: 'Đồng', min: 3.0, range: '3.0+',
      fg: '#92400e', bg: '#fef3c7', border: '#d97706', glow: 'rgba(180,83,9,0.28)',
      title: 'Bậc Đồng — Đã làm quen kiến thức',
      quote: 'Đã nắm được các ý nền tảng, hãy ôn kỹ các câu sai để bứt phá lên Bạc nhé!'
    },
    {
      id: 'silver', name: 'Bạc', min: 4.5, range: '4.5+',
      fg: '#334155', bg: '#f1f5f9', border: '#64748b', glow: 'rgba(100,116,139,0.32)',
      title: 'Bậc Bạc — Tiến bộ rõ rệt',
      quote: 'Bạn đã gần đạt mức khá. Tập trung rà lại những câu dễ nhầm lẫn để lên Vàng!'
    },
    {
      id: 'gold', name: 'Vàng', min: 6.0, range: '6.0+',
      fg: '#a16207', bg: '#fef9c3', border: '#eab308', glow: 'rgba(234,179,8,0.38)',
      title: 'Bậc Vàng — Nền tảng vững chắc',
      quote: 'Mức điểm an toàn và chắc tay! Thêm một vòng ôn câu sai là sẵn sàng đạt điểm cao.'
    },
    {
      id: 'platinum', name: 'Bạch Kim', min: 7.0, range: '7.0+',
      fg: '#0f766e', bg: '#ccfbf1', border: '#14b8a6', glow: 'rgba(20,184,166,0.36)',
      title: 'Bậc Bạch Kim — Thành thạo tốt',
      quote: 'Tư duy chọn đáp án rất chắc chắn, nắm vững phần lớn trọng tâm của học phần!'
    },
    {
      id: 'diamond', name: 'Kim Cương', min: 8.0, range: '8.0+',
      fg: '#1d4ed8', bg: '#dbeafe', border: '#2563eb', glow: 'rgba(37,99,235,0.40)',
      title: 'Bậc Kim Cương — Trình độ xuất sắc',
      quote: 'Phong độ cực kỳ ấn tượng! Bạn đã làm chủ gần như trọn vẹn ngân hàng câu hỏi.'
    },
    {
      id: 'master', name: 'Cao Thủ', min: 9.0, range: '9.0+',
      fg: '#6d28d9', bg: '#ede9fe', border: '#7c3aed', glow: 'rgba(124,58,237,0.40)',
      title: 'Bậc Cao Thủ — Gần chạm đỉnh tuyệt đối',
      quote: 'Đẳng cấp cao thủ thực thụ! Chỉ còn vài chi tiết nhỏ nữa là đạt ngưỡng hoàn hảo.'
    },
    {
      id: 'challenger', name: 'Thách Đấu', min: 9.7, range: '9.7+',
      fg: '#1d4ed8', bg: 'linear-gradient(135deg,#fef08a,#bfdbfe)', border: '#f59e0b', glow: 'rgba(245,158,11,0.48)',
      title: 'Bậc Thách Đấu — Đỉnh cao tuyệt đối!',
      quote: 'Quá xuất sắc! Bạn thuộc lòng gần như 100% bộ đề — tự tin ẵm trọn điểm tối đa!'
    }
  ];

  function getRankSvg(tierId) {
    switch (tierId) {
      case 'iron':
        return '<svg viewBox="0 0 64 64" fill="none"><path d="M32 7L52 15V31C52 44.5 43.2 53.6 32 57C20.8 53.6 12 44.5 12 31V15L32 7Z" fill="#94A3B8" stroke="#475569" stroke-width="3"/><path d="M32 13L46 19V31C46 41 39.8 48 32 51C24.2 48 18 41 18 31V19L32 13Z" fill="#CBD5E1"/><path d="M24 30L32 23L40 30L32 39L24 30Z" fill="#475569"/></svg>';
      case 'bronze':
        return '<svg viewBox="0 0 64 64" fill="none"><path d="M32 6L53 15V31C53 44.8 43.8 54 32 58C20.2 54 11 44.8 11 31V15L32 6Z" fill="#D97706" stroke="#92400E" stroke-width="3"/><path d="M32 13L46 19V31C46 41 39.8 48 32 51C24.2 48 18 41 18 31V19L32 13Z" fill="#F59E0B"/><path d="M24 34L32 24L40 34H24Z" fill="#78350F"/><circle cx="32" cy="39" r="3" fill="#FEF3C7"/></svg>';
      case 'silver':
        return '<svg viewBox="0 0 64 64" fill="none"><path d="M32 5L54 14V31C54 45 44.5 54.5 32 59C19.5 54.5 10 45 10 31V14L32 5Z" fill="#E2E8F0" stroke="#64748B" stroke-width="3"/><path d="M32 12L47 18.5V31C47 41.2 40.2 48.2 32 51.5C23.8 48.2 17 41.2 17 31V18.5L32 12Z" fill="#F8FAFC"/><path d="M22 27L32 19L42 27L39 30.5L32 25L25 30.5L22 27Z" fill="#475569"/><path d="M24 36L32 29.5L40 36L37.5 39L32 34.5L26.5 39L24 36Z" fill="#64748B"/></svg>';
      case 'gold':
        return '<svg viewBox="0 0 64 64" fill="none"><path d="M32 5L54 14V31C54 45 44.5 54.5 32 59C19.5 54.5 10 45 10 31V14L32 5Z" fill="#FACC15" stroke="#B45309" stroke-width="3"/><path d="M32 12L47 18.5V31C47 41.2 40.2 48.2 32 51.5C23.8 48.2 17 41.2 17 31V18.5L32 12Z" fill="#FEF08A"/><path d="M32 19L35.6 26.8L44 27.8L37.8 33.6L39.4 42L32 37.8L24.6 42L26.2 33.6L20 27.8L28.4 26.8L32 19Z" fill="#D97706"/></svg>';
      case 'platinum':
        return '<svg viewBox="0 0 64 64" fill="none"><path d="M32 4L55 15L50 43L32 59L14 43L9 15L32 4Z" fill="#2DD4BF" stroke="#0F766E" stroke-width="3" stroke-linejoin="round"/><path d="M32 11L48 19L44 40L32 51L20 40L16 19L32 11Z" fill="#CCFBF1"/><path d="M32 17L42 30L32 44L22 30L32 17Z" fill="#0D9488"/><path d="M32 22L37 30L32 38L27 30L32 22Z" fill="#99F6E4"/></svg>';
      case 'diamond':
        return '<svg viewBox="0 0 64 64" fill="none"><path d="M20 9H44L57 25L32 57L7 25L20 9Z" fill="#38BDF8" stroke="#1D4ED8" stroke-width="3" stroke-linejoin="round"/><path d="M20 9L32 25L44 9" stroke="#1D4ED8" stroke-width="2.2" fill="#BAE6FD"/><path d="M7 25H57" stroke="#1D4ED8" stroke-width="2.2"/><path d="M22 25L32 57L42 25" fill="#2563EB" opacity="0.82"/><path d="M26 25L32 15L38 25L32 45L26 25Z" fill="#E0F2FE"/></svg>';
      case 'master':
        return '<svg viewBox="0 0 64 64" fill="none"><path d="M10 42L6 18L21 28L32 10L43 28L58 18L54 42H10Z" fill="#A855F7" stroke="#5B21B6" stroke-width="3" stroke-linejoin="round"/><rect x="11" y="42" width="42" height="9" rx="4" fill="#7C3AED" stroke="#5B21B6" stroke-width="2.5"/><path d="M32 20L37 30L32 37L27 30L32 20Z" fill="#F5D0FE"/><circle cx="32" cy="8" r="3.5" fill="#FACC15" stroke="#5B21B6" stroke-width="1.8"/><circle cx="6" cy="16" r="3" fill="#FACC15"/><circle cx="58" cy="16" r="3" fill="#FACC15"/></svg>';
      case 'challenger':
        return '<svg viewBox="0 0 64 64" fill="none"><path d="M5 24L18 19L16 37L5 24Z" fill="#38BDF8" stroke="#1D4ED8" stroke-width="2.2" stroke-linejoin="round"/><path d="M59 24L46 19L48 37L59 24Z" fill="#38BDF8" stroke="#1D4ED8" stroke-width="2.2" stroke-linejoin="round"/><path d="M15 44L13 17L24 27L32 8L40 27L51 17L49 44H15Z" fill="#FACC15" stroke="#B45309" stroke-width="3" stroke-linejoin="round"/><rect x="15" y="44" width="34" height="10" rx="4.5" fill="#1D5CE5" stroke="#1E3A8A" stroke-width="2.5"/><path d="M32 19L38 30L32 40L26 30L32 19Z" fill="#38BDF8" stroke="#1D4ED8" stroke-width="2"/><circle cx="32" cy="7" r="4" fill="#F59E0B" stroke="#B45309" stroke-width="2"/></svg>';
      default:
        return '';
    }
  }

  function getRankForScore(score10) {
    let idx = 0;
    for (let i = 0; i < RANK_TIERS.length; i++) {
      if (score10 >= RANK_TIERS[i].min) idx = i;
    }
    return { tier: RANK_TIERS[idx], index: idx, next: RANK_TIERS[idx + 1] || null };
  }

  window.QPAN_RANKS = { RANK_TIERS, getRankSvg, getRankForScore };
})();
