type Copy = { en: string; vi: string }
type Reading = { page: number; topic: Copy }
type Reference = {
  id: string
  title: string
  credit?: string
  overview: Copy
  readings: Reading[]
  source?: string
}

export const references: Reference[] = [
  {
    id: 'dc-dc', title: 'DC/DC Book of Knowledge', credit: 'Steve Roberts · RECOM · 3rd ed., 2016',
    overview: { en: 'Start with buck conversion, then compare output ripple and constant-current LED drive.', vi: 'Bắt đầu với mạch hạ áp buck, sau đó tìm hiểu độ gợn điện áp đầu ra và cách cấp dòng không đổi cho LED.' },
    readings: [
      { page: 19, topic: { en: '§1.2.2.1.2 · Buck converter', vi: 'Mục 1.2.2.1.2 · Bộ biến đổi hạ áp buck' } },
      { page: 101, topic: { en: '§3.2.16 · Output ripple and noise', vi: 'Mục 3.2.16 · Độ gợn và nhiễu đầu ra' } },
      { page: 195, topic: { en: '§8.1 · Constant-current LED drive', vi: 'Mục 8.1 · Cấp dòng không đổi cho LED' } },
    ],
    source: 'https://recom-power.com/en/knowledgebase/media-center/book-of-knowledge.html',
  },
  {
    id: 'power-electronics', title: 'Power Electronics', credit: 'Daniel W. Hart · McGraw-Hill · 2011',
    overview: { en: 'Read about electronic switches, power calculations, half-wave rectifiers and DC/DC converters.', vi: 'Đọc về khóa bán dẫn, tính công suất, chỉnh lưu nửa chu kỳ và các bộ biến đổi DC/DC.' },
    readings: [
      { page: 22, topic: { en: '§1.4 · Electronic switching devices', vi: 'Mục 1.4 · Linh kiện đóng cắt điện tử' } },
      { page: 38, topic: { en: 'Chapter 2 · Power calculations', vi: 'Chương 2 · Tính công suất' } },
      { page: 82, topic: { en: 'Chapter 3 · Half-wave rectifiers and resistive loads', vi: 'Chương 3 · Chỉnh lưu nửa chu kỳ và tải điện trở' } },
      { page: 213, topic: { en: 'Chapter 6 · DC/DC converters', vi: 'Chương 6 · Bộ biến đổi DC/DC' } },
    ],
    source: 'https://www.mheducation.com/highered/product/Power-Electronics-Hart.html',
  },
  {
    id: 'electrical-measurement', title: 'Electrical Measurement, Signal Processing, and Displays', credit: 'John G. Webster (ed.) · CRC Press · ISBN 9780203009406',
    overview: { en: 'A reference for voltage measurement and how instruments display waveforms.', vi: 'Tài liệu về đo điện áp và cách thiết bị đo hiển thị dạng sóng.' },
    readings: [
      { page: 22, topic: { en: 'Chapter 1 · Voltage measurement', vi: 'Chương 1 · Đo điện áp' } },
      { page: 69, topic: { en: 'Oscilloscope readings for time-varying signals', vi: 'Quan sát tín hiệu biến thiên bằng máy hiện sóng' } },
    ],
  },
  {
    id: 'biomedical-instrumentation', title: 'Handbook of Biomedical Instrumentation', credit: 'R. S. Khandpur · McGraw Hill Education · 3rd ed., 2014',
    overview: { en: 'The transducer chapter extends the sensor lesson with examples of converting physical quantities into electrical signals.', vi: 'Chương về bộ chuyển đổi đo lường mở rộng bài cảm biến bằng các ví dụ chuyển đại lượng vật lý thành tín hiệu điện.' },
    readings: [
      { page: 96, topic: { en: 'Chapter 3 · Physiological transducers', vi: 'Chương 3 · Bộ chuyển đổi đo tín hiệu sinh lý' } },
      { page: 99, topic: { en: '§3.3 · Transducer performance characteristics', vi: 'Mục 3.3 · Đặc tính làm việc của bộ chuyển đổi' } },
    ],
    source: 'https://www.mheducation.co.in/hb-of-biomed-instrumentation-9789355328021-india',
  },
  {
    id: 'automotive-electronics', title: 'Bài giảng Điện tử ô tô', credit: 'Võ Quang Sơn, Hồ Thành Trung · NXB Giao thông Vận tải',
    overview: { en: 'Follow the relationship between sensors, the electronic control unit (ECU) and actuators in a vehicle.', vi: 'Theo dõi mối liên hệ giữa cảm biến, bộ điều khiển điện tử (ECU) và cơ cấu chấp hành trên ô tô.' },
    readings: [
      { page: 54, topic: { en: '§2.1 · Electronic control unit', vi: 'Mục 2.1 · Bộ xử lý trung tâm ECU' } },
      { page: 61, topic: { en: '§2.2 · Automotive sensors', vi: 'Mục 2.2 · Cảm biến trên ô tô' } },
      { page: 82, topic: { en: '§2.3 · Actuators', vi: 'Mục 2.3 · Thiết bị chấp hành' } },
    ],
  },
  {
    id: 'automotive-lighting', title: 'Sơ đồ mạch điện hệ thống chiếu sáng',
    overview: { en: 'Examples for tracing a lighting circuit from the supply through switches, relays and lamps to ground.', vi: 'Ví dụ đọc đường đi của dòng điện từ nguồn qua công tắc, rơ-le và bóng đèn về mass.' },
    readings: [
      { page: 1, topic: { en: 'Tail-lamp warning and voltage comparison', vi: 'Cảnh báo đèn hậu và so sánh điện áp' } },
      { page: 2, topic: { en: 'Left turn-signal circuit', vi: 'Mạch xi nhan trái' } },
      { page: 14, topic: { en: 'High- and low-beam relay circuit with a permanent positive feed', vi: 'Mạch rơ-le đèn pha–cốt kiểu dương chờ' } },
    ],
  },
  {
    id: 'vehicle-overview', title: 'Các thành phần chính trong cấu tạo ô tô',
    overview: { en: 'A one-page block diagram showing where electrical and electronic systems fit within the vehicle.', vi: 'Sơ đồ khối một trang cho thấy vị trí của hệ thống điện–điện tử trong cấu tạo tổng thể của xe.' },
    readings: [
      { page: 1, topic: { en: 'Vehicle block diagram and the role of electrical systems', vi: 'Sơ đồ khối của xe và vai trò của hệ thống điện–điện tử' } },
    ],
  },
]

const related: Record<string, string[]> = {
  'region:power': ['power-electronics', 'dc-dc'],
  'region:automation': ['automotive-electronics', 'vehicle-overview'],
  'lesson:divider': ['electrical-measurement', 'automotive-lighting'],
  'lesson:diodes': ['power-electronics'],
  'lesson:mosfet': ['power-electronics', 'dc-dc'],
  'lesson:power': ['power-electronics'],
  'lesson:sensors': ['automotive-electronics', 'biomedical-instrumentation'],
  'lesson:control': ['automotive-electronics', 'vehicle-overview'],
  'part:relay': ['automotive-lighting'],
  'part:switch': ['automotive-lighting'],
  'part:thermistor': ['automotive-electronics', 'biomedical-instrumentation'],
  'part:led': ['dc-dc'],
  'part:inductor': ['dc-dc', 'power-electronics'],
  'circuit:divider': ['electrical-measurement', 'automotive-lighting'],
  'circuit:rectifier': ['power-electronics', 'electrical-measurement'],
  'circuit:mosfet': ['power-electronics'],
  'circuit:led': ['dc-dc'],
  'circuit:pwm': ['power-electronics', 'dc-dc'],
  'circuit:low-pass': ['electrical-measurement'],
  'part:instrumentation-amp': ['electrical-measurement', 'biomedical-instrumentation'],
  'part:contactor': ['automotive-electronics'],
}
export const referenceById = (id: string) => references.find(item => item.id === id)
export const referencesFor = (context: string) => (related[context] ?? []).flatMap(id => referenceById(id) ?? [])
