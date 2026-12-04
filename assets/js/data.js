/* ViMuse prototype — dữ liệu mô phỏng (không gọi API thật) */
(function () {
  'use strict';

  var TIERS = {
    FAST: { id: 'FAST', label: 'Fast', rate: 1, desc: 'Nhanh, đủ dùng cho bản nháp', caps: { emotion: false, style: false, diarize: false } },
    STANDARD: { id: 'STANDARD', label: 'Standard', rate: 2, desc: 'Cân bằng chất lượng và chi phí', caps: { emotion: true, style: true, diarize: false } },
    PREMIUM: { id: 'PREMIUM', label: 'Premium', rate: 4, desc: 'Biểu cảm cao nhất, tách người nói', caps: { emotion: true, style: true, diarize: true } }
  };

  var VOICES = [
    { id: 'ngoc-minh', name: 'Ngọc Minh', region: 'NORTH', regionShort: 'Bắc', regionLabel: 'Miền Bắc (Hà Nội)', gender: 'FEMALE', tier: 'PREMIUM', lang: 'vi', purpose: ['NEWS', 'REVIEW', 'EDUCATION'], tags: ['Truyền cảm', 'Chuẩn Hà Nội', 'Trang trọng'], quote: 'Chào mừng quý vị và các bạn đến với bản tin thời sự sáng của ViMuse.', initials: 'NM', demo: true, pitch: 1.12 },
    { id: 'hoang-bao', name: 'Hoàng Bảo', region: 'SOUTH', regionShort: 'Nam', regionLabel: 'Miền Nam (Sài Gòn)', gender: 'MALE', tier: 'STANDARD', lang: 'vi', purpose: ['COMMERCIAL', 'REVIEW', 'PODCAST'], tags: ['Hào sảng', 'Trầm ấm', 'Năng động'], quote: 'Khám phá công nghệ lồng tiếng giúp bạn rút ngắn thời gian sản xuất.', initials: 'HB', demo: true, pitch: 0.82 },
    { id: 'khanh-linh', name: 'Khánh Linh', region: 'CENTRAL', regionShort: 'Trung', regionLabel: 'Miền Trung (Huế/Đà Nẵng)', gender: 'FEMALE', tier: 'STANDARD', lang: 'vi', purpose: ['STORY', 'PODCAST'], tags: ['Ấm áp', 'Nhẹ nhàng', 'Sâu lắng'], quote: 'Đêm đã về khuya, mời các bạn cùng lắng đọng qua những trang sách.', initials: 'KL', demo: true, pitch: 1.05 },
    { id: 'claire', name: 'Claire', region: 'GLOBAL', regionShort: 'English', regionLabel: 'Quốc tế (US English)', gender: 'FEMALE', tier: 'PREMIUM', lang: 'en', purpose: ['COMMERCIAL', 'EDUCATION'], tags: ['Natural', 'Native US', 'Enthusiastic'], quote: 'Welcome to ViMuse. Experience the future of generative voice.', initials: 'CL', demo: true, pitch: 1.1 },
    { id: 'minh-duc', name: 'Minh Đức', region: 'NORTH', regionShort: 'Bắc', regionLabel: 'Miền Bắc (Hà Nội)', gender: 'MALE', tier: 'PREMIUM', lang: 'vi', purpose: ['NEWS', 'COMMERCIAL'], tags: ['Trầm hùng', 'Chuyên nghiệp'], quote: 'Mỗi bước đi của công nghệ đều mở ra một tương lai mới.', initials: 'MĐ', pitch: 0.78 },
    { id: 'huong-giang', name: 'Hương Giang', region: 'SOUTH', regionShort: 'Nam', regionLabel: 'Miền Nam (Sài Gòn)', gender: 'FEMALE', tier: 'FAST', lang: 'vi', purpose: ['COMMERCIAL', 'REVIEW'], tags: ['Ngọt ngào', 'Vui tươi', 'Thân thiện'], quote: 'Dạ em chào mọi người nha! Hôm nay em có một deal siêu hời nè!', initials: 'HG', pitch: 1.2 },
    { id: 'bao-long', name: 'Bảo Long', region: 'CENTRAL', regionShort: 'Trung', regionLabel: 'Miền Trung (Đà Nẵng)', gender: 'MALE', tier: 'STANDARD', lang: 'vi', purpose: ['STORY', 'EDUCATION'], tags: ['Mộc mạc', 'Chân thành'], quote: 'Dọc dải đất miền Trung nắng gió, ký ức xưa vẫn vẹn nguyên.', initials: 'BL', pitch: 0.86 },
    { id: 'arthur', name: 'Arthur', region: 'GLOBAL', regionShort: 'English', regionLabel: 'Quốc tế (British English)', gender: 'MALE', tier: 'PREMIUM', lang: 'en', purpose: ['STORY', 'REVIEW'], tags: ['Sophisticated', 'Deep', 'Cinematic'], quote: 'In the quiet corners of the empire, secrets whispered louder than the wind.', initials: 'AR', pitch: 0.8 }
  ];

  var REGIONS = [
    { id: 'NORTH', label: 'Miền Bắc' }, { id: 'CENTRAL', label: 'Miền Trung' },
    { id: 'SOUTH', label: 'Miền Nam' }, { id: 'GLOBAL', label: 'English' }
  ];
  var GENDERS = [{ id: 'FEMALE', label: 'Nữ' }, { id: 'MALE', label: 'Nam' }];
  var PURPOSES = [
    { id: 'NEWS', label: 'Tin tức' }, { id: 'STORY', label: 'Đọc truyện' }, { id: 'COMMERCIAL', label: 'Quảng cáo' },
    { id: 'REVIEW', label: 'Thuyết minh' }, { id: 'PODCAST', label: 'Podcast' }, { id: 'EDUCATION', label: 'Bài giảng' }
  ];

  var EMOTIONS = [
    { id: 'default', label: 'Mặc định' }, { id: 'happy', label: 'Vui' }, { id: 'calm', label: 'Điềm tĩnh' },
    { id: 'formal', label: 'Trang trọng' }, { id: 'sad', label: 'Trầm lắng' }
  ];
  var STYLES = [
    { id: 'narration', label: 'Kể chuyện' }, { id: 'news', label: 'Bản tin' }, { id: 'ad', label: 'Quảng cáo' },
    { id: 'chat', label: 'Trò chuyện' }
  ];
  var SPEEDS = [0.75, 0.9, 1.0, 1.1, 1.25, 1.5];
  var FORMATS = ['WAV', 'MP3'];

  var TAGS = [
    { insert: '[pause=500ms]', label: '0.5s', icon: 'pause' },
    { insert: '[pause=1000ms]', label: '1s', icon: 'pause' },
    { insert: '[cười]', label: 'cười', icon: 'smile' },
    { insert: '[thở dài]', label: 'thở dài', icon: 'wind' },
    { insert: '[hắng giọng]', label: 'hắng giọng', icon: 'mic' },
    { insert: '[nhấn mạnh]', label: 'nhấn mạnh', icon: 'spark' }
  ];

  var JOB_STATUS = {
    QUEUED: { label: 'Đang chờ', cls: 'queued' },
    RUNNING: { label: 'Đang xử lý', cls: 'running' },
    DONE: { label: 'Hoàn tất', cls: 'done' },
    FAILED: { label: 'Thất bại', cls: 'failed' },
    CANCELED: { label: 'Đã hủy', cls: 'canceled' }
  };

  var now = Date.now();
  var H = 3600 * 1000;
  var JOBS = [
    { id: 'job_8f21', service: 'TTS', title: 'Giới thiệu sản phẩm — Hoàng Bảo', status: 'DONE', est: 412, used: 412, at: now - 2 * H },
    { id: 'job_8f1c', service: 'STT', title: 'phong-van-khach-hang.mp3', status: 'DONE', est: 180, used: 168, at: now - 5 * H },
    { id: 'job_8f0a', service: 'TTS', title: 'Bản tin sáng — Ngọc Minh', status: 'RUNNING', est: 960, used: 0, at: now - 0.2 * H },
    { id: 'job_8ef3', service: 'TTS', title: 'Chương 3 — Khánh Linh', status: 'FAILED', est: 1240, used: 0, at: now - 26 * H },
    { id: 'job_8ee0', service: 'STT', title: 'hop-nhom-thu-2.wav', status: 'CANCELED', est: 300, used: 0, at: now - 30 * H },
    { id: 'job_8ed7', service: 'TTS', title: 'Quảng cáo khuyến mãi — Hương Giang', status: 'QUEUED', est: 96, used: 0, at: now - 0.05 * H },
    { id: 'job_8ec2', service: 'TTS', title: 'Welcome script — Claire', status: 'DONE', est: 248, used: 248, at: now - 52 * H }
  ];

  var LEDGER = [
    { at: now - 2 * H, desc: 'Tạo giọng nói · job_8f21', amount: -412, bucket: 'Gói tháng' },
    { at: now - 5 * H, desc: 'Chép lời · job_8f1c (hoàn 12 credit dư)', amount: -168, bucket: 'Gói tháng' },
    { at: now - 26 * H, desc: 'Hoàn credit tạm giữ · job_8ef3 thất bại', amount: +1240, bucket: 'Gói tháng' },
    { at: now - 26 * H, desc: 'Tạm giữ · job_8ef3', amount: -1240, bucket: 'Gói tháng' },
    { at: now - 72 * H, desc: 'Cấp credit gói Standard', amount: +10000, bucket: 'Gói tháng' },
    { at: now - 96 * H, desc: 'Credit thử nghiệm khi đăng ký', amount: +3000, bucket: 'Nạp thêm' }
  ];

  var API_KEYS = [
    { id: 'k1', name: 'Website chính', prefix: 'vm_live_7Hq2', created: now - 20 * 24 * H, lastUsed: now - 3 * H, scope: 'tts, stt' },
    { id: 'k2', name: 'Ứng dụng nội bộ', prefix: 'vm_live_p9Xc', created: now - 8 * 24 * H, lastUsed: null, scope: 'tts' }
  ];

  var MEMBERS = [
    { id: 'm1', name: 'Demo ViMuse', email: 'demo@vimuse.test', role: 'Chủ sở hữu', initials: 'DV' },
    { id: 'm2', name: 'Trần An', email: 'editor@vimuse.test', role: 'Biên tập', initials: 'TA' },
    { id: 'm3', name: 'Lê Hà', email: 'ha.le@vimuse.test', role: 'Xem', initials: 'LH' }
  ];

  var WORKSPACES = [
    { id: 'personal', name: 'Cá nhân', initials: 'C' },
    { id: 'team-demo', name: 'Nhóm Demo', initials: 'N' }
  ];

  var USAGE_30D = [120, 340, 80, 0, 260, 410, 520, 180, 90, 640, 300, 220, 0, 0, 470, 380, 290, 610, 720, 150, 260, 330, 0, 410, 560, 210, 180, 690, 412, 168];

  window.VM = window.VM || {};
  VM.data = {
    TIERS: TIERS, VOICES: VOICES, REGIONS: REGIONS, GENDERS: GENDERS, PURPOSES: PURPOSES,
    EMOTIONS: EMOTIONS, STYLES: STYLES, SPEEDS: SPEEDS, FORMATS: FORMATS, TAGS: TAGS,
    JOB_STATUS: JOB_STATUS, JOBS: JOBS, LEDGER: LEDGER, API_KEYS: API_KEYS, MEMBERS: MEMBERS,
    WORKSPACES: WORKSPACES, USAGE_30D: USAGE_30D,
    voice: function (id) { for (var i = 0; i < VOICES.length; i++) if (VOICES[i].id === id) return VOICES[i]; return VOICES[0]; }
  };

  /* Tài khoản demo của prototype (chỉ dùng thử, không phải tài khoản thật).
     Chủ sở hữu: đủ quyền. Biên tập: không quản lý API key / thành viên. */
  var DEMO_ACCOUNTS = [
    { email: 'demo@vimuse.test', password: 'ViMuse@2026', name: 'Demo ViMuse', role: 'Chủ sở hữu', initials: 'DV' },
    { email: 'editor@vimuse.test', password: 'Editor@2026', name: 'Trần An', role: 'Biên tập', initials: 'TA' }
  ];
  VM.data.DEMO_ACCOUNTS = DEMO_ACCOUNTS;

  function store() { try { return window.sessionStorage; } catch (e) { return null; } }
  function readJSON(k, d) { try { var s = store(); var v = s && s.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function writeJSON(k, v) { try { var s = store(); if (!s) return; if (v == null) s.removeItem(k); else s.setItem(k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } }

  VM.session = {
    accounts: function () { return DEMO_ACCOUNTS.concat(readJSON('vimuse.accounts', [])); },
    find: function (email) {
      email = String(email || '').trim().toLowerCase();
      return this.accounts().filter(function (a) { return a.email.toLowerCase() === email; })[0] || null;
    },
    login: function (email, password) {
      var a = this.find(email);
      if (!a || a.password !== password) return null;
      writeJSON('vimuse.session', { email: a.email, name: a.name, role: a.role, initials: a.initials });
      return a;
    },
    register: function (acc) {
      var list = readJSON('vimuse.accounts', []);
      list.push(acc); writeJSON('vimuse.accounts', list);
      writeJSON('vimuse.pending', acc.email);
    },
    pending: function () { return readJSON('vimuse.pending', null); },
    activatePending: function () {
      var a = this.find(this.pending());
      writeJSON('vimuse.pending', null);
      if (a) writeJSON('vimuse.session', { email: a.email, name: a.name, role: a.role, initials: a.initials });
      return a;
    },
    current: function () { return readJSON('vimuse.session', null); },
    isOwner: function () { var c = this.current(); return !!c && c.role === 'Chủ sở hữu'; },
    logout: function () { writeJSON('vimuse.session', null); },
    setNext: function (h) { writeJSON('vimuse.next', h); },
    takeNext: function () { var n = readJSON('vimuse.next', null); writeJSON('vimuse.next', null); return n; }
  };

  /* Trạng thái dùng chung giữa landing và Studio */
  VM.state = {
    credits: 12400,
    workspace: 'personal',
    composer: { voice: 'ngoc-minh', emotion: 'default', tier: 'STANDARD' },
    tts: { text: 'Xin chào, đây là ViMuse Studio. [pause=500ms] Hôm nay chúng ta sẽ cùng tạo một bản thu giới thiệu sản phẩm, với giọng đọc tự nhiên và [nhấn mạnh] thật truyền cảm.', voice: 'ngoc-minh', emotion: 'default', style: 'narration', speed: 1.0, format: 'WAV', tier: 'STANDARD', results: [] },
    stt: { lang: 'vi', punct: true, diarize: false, tier: 'STANDARD' }
  };
})();
