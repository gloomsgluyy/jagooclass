export type AttendanceStatus = "present" | "sick" | "permit" | "absent"

export type StudentSignal = {
  name: string
  nis: string
  status: AttendanceStatus
  missingTasks: number
  note: string
}

export type AttendanceSummary = Record<AttendanceStatus, number>

export type AgentTrace = {
  label: string
  value: string
  confidence: number
}

export type ChatMessage = {
  id: string
  sender: "teacher" | "agent"
  text: string
  time: string
}

export type Scenario = {
  id: string
  title: string
  input: string
  reply: string
  intent: string
  trace: AgentTrace[]
  updates: Array<{
    name: string
    status?: AttendanceStatus
    missingTasks?: number
    note?: string
  }>
}

export type TaskItem = {
  title: string
  subject: string
  due: string
  submitted: number
  total: number
  status: "active" | "warning" | "overdue"
}

export type ScheduleItem = {
  time: string
  subject: string
  teacher: string
  block: "B1" | "B2" | "EV"
}

export type WeeklyPoint = {
  day: string
  hadir: number
  izin: number
  alfa: number
}

export const classProfile = {
  name: "XI SIJA 2",
  homeroom: "Bu Eska Rini Mursiti, S.Si",
  studentsTotal: 35,
  competition: "TechnoFest 2026",
  theme: "Peran AI dalam masyarakat modern",
}

export const initialStudents: StudentSignal[] = [
  {
    name: "Al Fito",
    nis: "XI2-014",
    status: "present",
    missingTasks: 0,
    note: "Stabil",
  },
  {
    name: "Lingga Pratama",
    nis: "XI2-021",
    status: "present",
    missingTasks: 1,
    note: "Perlu reminder tugas",
  },
  {
    name: "Rizky Maulana",
    nis: "XI2-028",
    status: "present",
    missingTasks: 2,
    note: "Pantau presensi",
  },
  {
    name: "Nabila Putri",
    nis: "XI2-032",
    status: "permit",
    missingTasks: 0,
    note: "Izin keluarga",
  },
  {
    name: "Daffa Ramadhan",
    nis: "XI2-007",
    status: "present",
    missingTasks: 1,
    note: "Belum unggah modul",
  },
  {
    name: "Salsa Nabila",
    nis: "XI2-030",
    status: "sick",
    missingTasks: 0,
    note: "Sakit",
  },
  {
    name: "Farel Aditya",
    nis: "XI2-011",
    status: "present",
    missingTasks: 0,
    note: "Aktif",
  },
  {
    name: "Zahra Aulia",
    nis: "XI2-035",
    status: "present",
    missingTasks: 0,
    note: "Aktif",
  },
]

export const weeklyAttendance: WeeklyPoint[] = [
  { day: "Sen", hadir: 32, izin: 2, alfa: 1 },
  { day: "Sel", hadir: 31, izin: 3, alfa: 1 },
  { day: "Rab", hadir: 33, izin: 1, alfa: 1 },
  { day: "Kam", hadir: 30, izin: 3, alfa: 2 },
  { day: "Jum", hadir: 31, izin: 2, alfa: 2 },
]

export const initialTasks: TaskItem[] = [
  {
    title: "Konfigurasi VLAN dan Routing",
    subject: "Network Engineering",
    due: "4 Mei 2026",
    submitted: 27,
    total: 35,
    status: "warning",
  },
  {
    title: "Refactor Landing Page Kelas",
    subject: "Web Development",
    due: "6 Mei 2026",
    submitted: 19,
    total: 35,
    status: "active",
  },
  {
    title: "Jurnal Praktik DevOps",
    subject: "DevOps",
    due: "1 Mei 2026",
    submitted: 30,
    total: 35,
    status: "overdue",
  },
]

export const todaySchedule: ScheduleItem[] = [
  {
    time: "07.00",
    subject: "Network Engineering",
    teacher: "Pak Subari",
    block: "B1",
  },
  {
    time: "09.45",
    subject: "Web Development",
    teacher: "Pak Donianto",
    block: "B1",
  },
  {
    time: "13.00",
    subject: "DevOps Practice",
    teacher: "Tim Produktif",
    block: "B1",
  },
]

export const quickScenarios: Scenario[] = [
  {
    id: "attendance",
    title: "Catat presensi campuran",
    input: "Al Fito sakit, Lingga izin, Rizky alfa",
    reply:
      "Presensi diperbarui: Al Fito sakit, Lingga izin, Rizky alfa. Rizky masuk daftar pantauan karena alfa dan punya 2 tugas tertunda.",
    intent: "attendance.update",
    trace: [
      { label: "Intent", value: "catat presensi", confidence: 0.96 },
      { label: "Entitas", value: "3 siswa, 3 status", confidence: 0.93 },
      { label: "Aksi", value: "update attendance", confidence: 0.91 },
    ],
    updates: [
      { name: "Al Fito", status: "sick", note: "Sakit dari pesan WA" },
      { name: "Lingga Pratama", status: "permit", note: "Izin dari pesan WA" },
      { name: "Rizky Maulana", status: "absent", note: "Alfa, perlu follow-up" },
    ],
  },
  {
    id: "task",
    title: "Tambah reminder tugas",
    input: "Ingatkan tugas VLAN ke siswa yang belum kumpul sebelum Jumat",
    reply:
      "Reminder tugas VLAN disiapkan untuk 8 siswa yang belum mengumpulkan. Pesan diprioritaskan ke siswa dengan presensi tidak stabil.",
    intent: "task.reminder",
    trace: [
      { label: "Intent", value: "buat reminder", confidence: 0.94 },
      { label: "Filter", value: "belum kumpul VLAN", confidence: 0.9 },
      { label: "Aksi", value: "queue WhatsApp reminder", confidence: 0.88 },
    ],
    updates: [
      {
        name: "Lingga Pratama",
        missingTasks: 2,
        note: "Masuk daftar reminder tugas",
      },
      {
        name: "Daffa Ramadhan",
        missingTasks: 2,
        note: "Masuk daftar reminder tugas",
      },
    ],
  },
  {
    id: "risk",
    title: "Minta siswa prioritas",
    input: "Siapa yang perlu dipantau wali kelas minggu ini?",
    reply:
      "Prioritas minggu ini: Rizky karena alfa dan 2 tugas tertunda, Lingga karena izin dan tugas belum selesai, Daffa karena dua tugas tertunda.",
    intent: "risk.summary",
    trace: [
      { label: "Intent", value: "analisis risiko", confidence: 0.95 },
      { label: "Sinyal", value: "presensi + tugas", confidence: 0.92 },
      { label: "Aksi", value: "rank student risk", confidence: 0.9 },
    ],
    updates: [
      { name: "Rizky Maulana", note: "Prioritas follow-up wali kelas" },
      { name: "Lingga Pratama", note: "Perlu reminder personal" },
      { name: "Daffa Ramadhan", note: "Perlu cek progres tugas" },
    ],
  },
]

export const initialMessages: ChatMessage[] = [
  {
    id: "m1",
    sender: "teacher",
    text: "JagooClass, tampilkan ringkasan kelas hari ini.",
    time: "07.05",
  },
  {
    id: "m2",
    sender: "agent",
    text: "Kelas XI SIJA 2 dalam kondisi aktif. Hadir 31 siswa, 3 izin/sakit, 1 alfa, dan ada 3 tugas yang perlu dipantau.",
    time: "07.05",
  },
]

export const initialTrace: AgentTrace[] = [
  { label: "Intent", value: "dashboard.summary", confidence: 0.97 },
  { label: "Data", value: "presensi, tugas, jadwal", confidence: 0.92 },
  { label: "Aksi", value: "generate daily brief", confidence: 0.9 },
]

export function summarizeAttendance(students: StudentSignal[]) {
  const summary: AttendanceSummary = {
    present: 0,
    sick: 0,
    permit: 0,
    absent: 0,
  }

  for (const student of students) {
    summary[student.status] += 1
  }

  const knownStudents = students.length
  const unlistedPresent = Math.max(classProfile.studentsTotal - knownStudents, 0)
  summary.present += unlistedPresent

  return summary
}

export function getRiskScore(student: StudentSignal) {
  const attendanceWeight =
    student.status === "absent"
      ? 3
      : student.status === "sick" || student.status === "permit"
        ? 1
        : 0

  return attendanceWeight + student.missingTasks * 2
}

export function getPriorityStudents(students: StudentSignal[]) {
  return [...students]
    .map((student) => ({ ...student, score: getRiskScore(student) }))
    .filter((student) => student.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
}

export function applyScenarioToStudents(
  students: StudentSignal[],
  scenario: Scenario
) {
  return students.map((student) => {
    const update = scenario.updates.find((item) => item.name === student.name)

    if (!update) {
      return student
    }

    return {
      ...student,
      status: update.status ?? student.status,
      missingTasks: update.missingTasks ?? student.missingTasks,
      note: update.note ?? student.note,
    }
  })
}

export function buildWeeklyReport(students: StudentSignal[]) {
  const priorityStudents = getPriorityStudents(students)
  const summary = summarizeAttendance(students)
  const attendanceRate = Math.round(
    (summary.present / classProfile.studentsTotal) * 100
  )

  return [
    `Ringkasan XI SIJA 2: tingkat hadir ${attendanceRate}% dengan ${summary.absent} alfa dan ${summary.sick + summary.permit} izin/sakit.`,
    `Prioritas wali kelas: ${priorityStudents.map((student) => student.name).join(", ") || "tidak ada siswa prioritas"}.`,
    "Rekomendasi agent: kirim reminder personal untuk tugas tertunda, validasi alfa melalui wali kelas, dan siapkan rekap Jumat untuk orang tua bila pola berulang.",
  ]
}
