"use client"

import { useEffect, useMemo, useState } from "react"
import {
  ActivityIcon,
  AlarmClockIcon,
  BarChart3Icon,
  BellRingIcon,
  BookOpenIcon,
  BotIcon,
  CalendarDaysIcon,
  ChevronRightIcon,
  ClipboardCheckIcon,
  Clock3Icon,
  FileTextIcon,
  FlameIcon,
  Layers3Icon,
  LogOutIcon,
  MessageSquareTextIcon,
  NotebookPenIcon,
  PanelLeftIcon,
  PlayIcon,
  RadioIcon,
  RouteIcon,
  SearchIcon,
  SendIcon,
  ShieldAlertIcon,
  SparklesIcon,
  TargetIcon,
  TrendingUpIcon,
  UsersIcon,
  WifiIcon,
} from "lucide-react"
import { toast } from "sonner"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { signOut } from "@/app/login/actions"
import {
  applyScenarioToStudents,
  buildWeeklyReport,
  classProfile,
  getPriorityStudents,
  initialMessages,
  initialStudents,
  initialTasks,
  initialTrace,
  quickScenarios,
  summarizeAttendance,
  todaySchedule,
  weeklyAttendance,
  type AttendanceStatus,
  type ChatMessage,
  type Scenario,
  type StudentSignal,
} from "@/lib/jagooclass-data"
import { cn } from "@/lib/utils"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"

const navItems = [
  { value: "overview", label: "Dashboard", icon: BarChart3Icon },
  { value: "simulator", label: "WA Simulator", icon: MessageSquareTextIcon },
  { value: "agent", label: "AI Agent", icon: BotIcon },
  { value: "report", label: "Laporan", icon: FileTextIcon },
]

const attendanceLabels: Record<AttendanceStatus, string> = {
  present: "Hadir",
  sick: "Sakit",
  permit: "Izin",
  absent: "Alfa",
}

const attendanceChartConfig = {
  hadir: {
    label: "Hadir",
    color: "var(--chart-1)",
  },
  izin: {
    label: "Izin/Sakit",
    color: "var(--chart-2)",
  },
  alfa: {
    label: "Alfa",
    color: "var(--chart-4)",
  },
} satisfies ChartConfig

function statusVariant(status: AttendanceStatus) {
  if (status === "absent") {
    return "destructive" as const
  }

  if (status === "present") {
    return "secondary" as const
  }

  return "outline" as const
}

function taskVariant(status: "active" | "warning" | "overdue") {
  if (status === "overdue") {
    return "destructive" as const
  }

  if (status === "warning") {
    return "outline" as const
  }

  return "secondary" as const
}

function matchScenario(input: string) {
  const normalized = input.toLowerCase()

  if (
    normalized.includes("sakit") ||
    normalized.includes("izin") ||
    normalized.includes("alfa")
  ) {
    return quickScenarios[0]
  }

  if (normalized.includes("tugas") || normalized.includes("reminder")) {
    return quickScenarios[1]
  }

  if (
    normalized.includes("pantau") ||
    normalized.includes("prioritas") ||
    normalized.includes("siapa")
  ) {
    return quickScenarios[2]
  }

  return undefined
}

function currentTime() {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date())
}

export function JagooclassApp({
  currentUser = {
    fullName: "Bu Eska Rini Mursiti",
    email: "guru@jagooclass.local",
    role: "teacher",
  },
}: {
  currentUser?: {
    fullName: string
    email: string
    role: string
  }
}) {
  const [activeTab, setActiveTab] = useState("overview")
  const [students, setStudents] = useState<StudentSignal[]>(initialStudents)
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)
  const [trace, setTrace] = useState(initialTrace)
  const [customMessage, setCustomMessage] = useState("")
  const [lastIntent, setLastIntent] = useState("dashboard.summary")

  const summary = useMemo(() => summarizeAttendance(students), [students])
  const priorityStudents = useMemo(() => getPriorityStudents(students), [students])
  const report = useMemo(() => buildWeeklyReport(students), [students])
  const attendanceRate = Math.round(
    (summary.present / classProfile.studentsTotal) * 100
  )
  const pendingSubmissions = initialTasks.reduce(
    (total, task) => total + (task.total - task.submitted),
    0
  )

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" })
  }, [activeTab])

  function runScenario(scenario: Scenario) {
    const time = currentTime()

    setStudents((current) => applyScenarioToStudents(current, scenario))
    setTrace(scenario.trace)
    setLastIntent(scenario.intent)
    setMessages((current) => [
      ...current,
      {
        id: `${scenario.id}-teacher-${Date.now()}`,
        sender: "teacher",
        text: scenario.input,
        time,
      },
      {
        id: `${scenario.id}-agent-${Date.now()}`,
        sender: "agent",
        text: scenario.reply,
        time,
      },
    ])
    toast.success("Aksi agent selesai")
  }

  function sendCustomMessage() {
    const trimmed = customMessage.trim()

    if (!trimmed) {
      return
    }

    const scenario = matchScenario(trimmed)

    if (scenario) {
      runScenario({ ...scenario, input: trimmed })
      setCustomMessage("")
      return
    }

    const time = currentTime()
    setTrace([
      { label: "Intent", value: "general.question", confidence: 0.81 },
      { label: "Data", value: "class context", confidence: 0.78 },
      { label: "Aksi", value: "draft answer", confidence: 0.76 },
    ])
    setLastIntent("general.question")
    setMessages((current) => [
      ...current,
      {
        id: `custom-teacher-${Date.now()}`,
        sender: "teacher",
        text: trimmed,
        time,
      },
      {
        id: `custom-agent-${Date.now()}`,
        sender: "agent",
        text: "Saya catat. Untuk demo ini, agent memprioritaskan presensi, reminder tugas, dan analisis siswa yang perlu dipantau wali kelas.",
        time,
      },
    ])
    setCustomMessage("")
  }

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-sm">
              JC
            </div>
            <div className="grid min-w-0 gap-0.5 group-data-[collapsible=icon]:hidden">
              <p className="truncate text-sm font-medium">JagooClass</p>
              <p className="truncate text-xs text-muted-foreground">
                {classProfile.name}
              </p>
            </div>
          </div>
          <div className="mx-2 rounded-xl border bg-background/80 p-3 group-data-[collapsible=icon]:hidden">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium">Demo readiness</p>
                <p className="truncate text-xs text-muted-foreground">
                  Video pitch mode
                </p>
              </div>
              <Badge variant="secondary">90%</Badge>
            </div>
            <Progress value={90} className="mt-3" />
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {navItems.map((item) => (
                  <SidebarMenuItem key={item.value}>
                    <SidebarMenuButton
                      isActive={activeTab === item.value}
                      tooltip={item.label}
                      onClick={() => setActiveTab(item.value)}
                    >
                      <item.icon />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Signal</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton>
                    <ActivityIcon />
                    <span>Agent aktif</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge>{trace.length}</SidebarMenuBadge>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton>
                    <ShieldAlertIcon />
                    <span>Prioritas</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge>{priorityStudents.length}</SidebarMenuBadge>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <div className="rounded-xl border bg-background/80 p-3 group-data-[collapsible=icon]:hidden">
            <div className="flex items-start gap-2">
              <Avatar className="size-8">
                <AvatarFallback>
                  {currentUser.fullName
                    .split(" ")
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">
                  {currentUser.fullName}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {currentUser.role} - {classProfile.competition}
                </p>
              </div>
            </div>
            <form action={signOut} className="mt-3">
              <Button variant="outline" size="sm" className="w-full">
                <LogOutIcon data-icon="inline-start" />
                Keluar
              </Button>
            </form>
          </div>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="bg-transparent">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex flex-1 flex-col gap-0"
        >
          <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b bg-background/90 px-4 backdrop-blur md:px-6">
            <SidebarTrigger>
              <PanelLeftIcon />
            </SidebarTrigger>
            <Separator orientation="vertical" className="h-5" />
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="truncate text-sm font-medium">
                AI Agent Sekretaris Digital Kelas
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {classProfile.theme}
              </p>
            </div>
            <div className="hidden min-w-64 max-w-sm flex-1 items-center gap-2 rounded-lg border bg-card px-2.5 py-1.5 lg:flex">
              <SearchIcon className="size-4 text-muted-foreground" />
              <span className="truncate text-sm text-muted-foreground">
                Cari siswa, tugas, presensi...
              </span>
            </div>
            <Badge variant="secondary" className="hidden max-w-48 gap-1.5 lg:inline-flex">
              <UsersIcon data-icon="inline-start" />
              <span className="truncate">{currentUser.fullName}</span>
            </Badge>
            <Badge variant="outline" className="hidden gap-1.5 md:inline-flex">
              <WifiIcon data-icon="inline-start" />
              Live
            </Badge>
            <Badge variant="secondary" className="hidden gap-1.5 xl:inline-flex">
              <CalendarDaysIcon data-icon="inline-start" />
              4 Mei 2026
            </Badge>
            <TabsList className="hidden md:inline-flex">
              {navItems.map((item) => (
                <TabsTrigger key={item.value} value={item.value}>
                  {item.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </header>

          <main className="flex flex-1 flex-col gap-5 p-4 md:p-6">
            <TabsContent value="overview">
              <OverviewPanel
                attendanceRate={attendanceRate}
                pendingSubmissions={pendingSubmissions}
                priorityStudents={priorityStudents}
                summary={summary}
                lastIntent={lastIntent}
                runScenario={runScenario}
              />
            </TabsContent>

            <TabsContent value="simulator">
              <SimulatorPanel
                messages={messages}
                customMessage={customMessage}
                setCustomMessage={setCustomMessage}
                sendCustomMessage={sendCustomMessage}
                runScenario={runScenario}
              />
            </TabsContent>

            <TabsContent value="agent">
              <AgentPanel
                trace={trace}
                students={students}
                priorityStudents={priorityStudents}
                lastIntent={lastIntent}
              />
            </TabsContent>

            <TabsContent value="report">
              <ReportPanel
                report={report}
                attendanceRate={attendanceRate}
                pendingSubmissions={pendingSubmissions}
              />
            </TabsContent>
          </main>
        </Tabs>
      </SidebarInset>
    </SidebarProvider>
  )
}

function OverviewPanel({
  attendanceRate,
  pendingSubmissions,
  priorityStudents,
  summary,
  lastIntent,
  runScenario,
}: {
  attendanceRate: number
  pendingSubmissions: number
  priorityStudents: ReturnType<typeof getPriorityStudents>
  summary: ReturnType<typeof summarizeAttendance>
  lastIntent: string
  runScenario: (scenario: Scenario) => void
}) {
  const focusItems = [
    {
      label: "Presensi pagi",
      value: `${summary.present}/${classProfile.studentsTotal}`,
      detail: "Sudah siap direkap",
      icon: ClipboardCheckIcon,
      tone: "success" as const,
    },
    {
      label: "Perlu follow-up",
      value: priorityStudents[0]?.name ?? "Aman",
      detail: priorityStudents[0]?.note ?? "Belum ada sinyal berat",
      icon: ShieldAlertIcon,
      tone: "warning" as const,
    },
    {
      label: "Jam berikutnya",
      value: todaySchedule[1]?.subject ?? todaySchedule[0]?.subject,
      detail: todaySchedule[1]?.time ?? todaySchedule[0]?.time,
      icon: AlarmClockIcon,
      tone: "info" as const,
    },
  ]

  const actionQueue = [
    {
      title: "Validasi 1 alfa sebelum istirahat",
      detail: "Agent menyarankan wali kelas cek konteks siswa prioritas.",
      icon: ShieldAlertIcon,
      scenario: quickScenarios[2],
    },
    {
      title: "Kirim reminder tugas VLAN",
      detail: `${pendingSubmissions} submission belum masuk dari tugas aktif.`,
      icon: NotebookPenIcon,
      scenario: quickScenarios[1],
    },
    {
      title: "Simulasikan presensi natural",
      detail: "Tunjukkan AI membaca pesan guru dari WhatsApp.",
      icon: MessageSquareTextIcon,
      scenario: quickScenarios[0],
    },
  ]

  const demoSteps = [
    {
      label: "WhatsApp",
      detail: "Guru kirim pesan natural",
      icon: MessageSquareTextIcon,
      tone: "success" as const,
    },
    {
      label: "AI Agent",
      detail: "Intent dan entitas dipahami",
      icon: BotIcon,
      tone: "lilac" as const,
    },
    {
      label: "Dashboard",
      detail: "Data kelas berubah otomatis",
      icon: BarChart3Icon,
      tone: "info" as const,
    },
    {
      label: "Laporan",
      detail: "Rekomendasi siap dibagikan",
      icon: FileTextIcon,
      tone: "warning" as const,
    },
  ]

  return (
    <div className="flex flex-col gap-5">
      <Card className="border-0 bg-primary text-primary-foreground shadow-sm">
        <CardContent className="grid gap-5 p-5 md:grid-cols-[1.15fr_0.85fr] xl:grid-cols-[1.35fr_0.65fr]">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">Brief Sabtu, 2 Mei 2026</Badge>
              <Badge variant="secondary">
                <Layers3Icon data-icon="inline-start" />
                4 layer agent
              </Badge>
              <Badge variant="secondary">
                <BellRingIcon data-icon="inline-start" />
                Notifikasi aktif
              </Badge>
            </div>
            <div className="max-w-3xl">
              <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
                Pagi ini kelas relatif aman, tapi ada sinyal yang perlu Bu Eska
                lihat dulu.
              </h1>
              <p className="mt-2 text-sm leading-6 text-primary-foreground/80">
                JagooClass merangkum presensi, tugas tertunda, jadwal blok, dan
                siswa prioritas menjadi daftar aksi harian yang siap dijalankan.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => runScenario(quickScenarios[0])}>
                <RadioIcon data-icon="inline-start" />
                Jalankan Demo Presensi
              </Button>
              <Button variant="outline" onClick={() => runScenario(quickScenarios[2])}>
                <TargetIcon data-icon="inline-start" />
                Lihat Rekomendasi
              </Button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 md:grid-cols-1">
            {focusItems.map((item) => (
              <FocusStrip key={item.label} {...item} />
            ))}
          </div>
        </CardContent>
      </Card>

      <DemoJourney steps={demoSteps} />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Tingkat Hadir"
          value={`${attendanceRate}%`}
          description={`${summary.present} dari ${classProfile.studentsTotal} siswa hadir`}
          icon={ClipboardCheckIcon}
          tone="success"
        />
        <MetricCard
          title="Izin/Sakit"
          value={`${summary.sick + summary.permit}`}
          description="Perlu validasi bila berulang"
          icon={UsersIcon}
          tone="info"
        />
        <MetricCard
          title="Tugas Tertunda"
          value={`${pendingSubmissions}`}
          description="Total submission belum masuk"
          icon={BookOpenIcon}
          tone="warning"
        />
        <MetricCard
          title="Intent Terakhir"
          value={lastIntent}
          description="Jejak keputusan agent aktif"
          icon={SparklesIcon}
          tone="lilac"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr_0.85fr]">
        <Card>
          <CardHeader>
            <CardTitle>Aksi yang Disarankan</CardTitle>
            <CardDescription>
              Urutan kerja singkat supaya guru tidak perlu menebak prioritas.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {actionQueue.map((item, index) => (
              <ActionRow
                key={item.title}
                index={index + 1}
                item={item}
                onRun={() => runScenario(item.scenario)}
              />
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pulse Kelas Hari Ini</CardTitle>
            <CardDescription>
              Sinyal operasional harian agar dashboard terasa hidup.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            <PulseTile
              icon={TrendingUpIcon}
              label="Kesiapan belajar"
              value="Stabil"
              detail="Mayoritas siswa hadir sebelum mapel produktif."
              tone="success"
            />
            <PulseTile
              icon={Clock3Icon}
              label="Deadline dekat"
              value="2 tugas"
              detail="VLAN dan jurnal DevOps perlu reminder personal."
              tone="warning"
            />
            <PulseTile
              icon={FlameIcon}
              label="Momen demo"
              value="Kuat"
              detail="Skenario WA ke laporan bisa ditunjukkan dalam 90 detik."
              tone="lilac"
            />
            <PulseTile
              icon={BotIcon}
              label="Agent confidence"
              value="92%"
              detail="Intent terakhir terdeteksi dengan konteks kelas lengkap."
              tone="info"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Aktivitas Agent</CardTitle>
            <CardDescription>
              Membuat kerja AI terlihat dan bisa dipercaya.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <TimelineItem
              icon={MessageSquareTextIcon}
              title="07.05 Pesan guru dibaca"
              detail="Agent memetakan intent dari bahasa natural."
              tone="info"
            />
            <TimelineItem
              icon={RouteIcon}
              title="07.06 Data kelas disinkronkan"
              detail="Presensi, tugas, dan jadwal dipakai sebagai konteks."
              tone="success"
            />
            <TimelineItem
              icon={ShieldAlertIcon}
              title="07.07 Sinyal risiko dihitung"
              detail="Siswa prioritas dinaikkan ke daftar follow-up."
              tone="warning"
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
        <Card>
          <CardHeader>
            <CardTitle>Tren Presensi Mingguan</CardTitle>
            <CardDescription>
              Ringkasan hadir, izin/sakit, dan alfa untuk video pitch.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={attendanceChartConfig}
              className="h-72 w-full"
            >
              <BarChart data={weeklyAttendance}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="day" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} width={28} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="hadir" fill="var(--color-hadir)" radius={4} />
                <Bar dataKey="izin" fill="var(--color-izin)" radius={4} />
                <Bar dataKey="alfa" fill="var(--color-alfa)" radius={4} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Prioritas Wali Kelas</CardTitle>
            <CardDescription>
              Dipilih dari kombinasi presensi dan tugas.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {priorityStudents.map((student) => (
              <div
                key={student.nis}
                className="flex items-center justify-between gap-3 rounded-lg border p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{student.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {student.note}
                  </p>
                </div>
                <Badge variant={student.score > 4 ? "destructive" : "outline"}>
                  Skor {student.score}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Jadwal Blok Hari Ini</CardTitle>
            <CardDescription>
              Narasi demo fokus ke kelas produktif XI SIJA 2.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Waktu</TableHead>
                  <TableHead>Mapel</TableHead>
                  <TableHead>Guru</TableHead>
                  <TableHead>Blok</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {todaySchedule.map((item) => (
                  <TableRow key={`${item.time}-${item.subject}`}>
                    <TableCell>{item.time}</TableCell>
                    <TableCell>{item.subject}</TableCell>
                    <TableCell>{item.teacher}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{item.block}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tugas Aktif</CardTitle>
            <CardDescription>
              Agent memprioritaskan reminder dari progress pengumpulan.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {initialTasks.map((task) => {
              const progress = Math.round((task.submitted / task.total) * 100)

              return (
                <div key={task.title} className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{task.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {task.subject} sampai {task.due}
                      </p>
                    </div>
                    <Badge variant={taskVariant(task.status)}>{progress}%</Badge>
                  </div>
                  <Progress value={progress} />
                </div>
              )
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function FocusStrip({
  label,
  value,
  detail,
  icon: Icon,
  tone,
}: {
  label: string
  value: string
  detail: string
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>
  tone: "success" | "warning" | "info"
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-primary-foreground/10 p-3 ring-1 ring-primary-foreground/15">
      <div
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-lg",
          tone === "success" && "bg-success text-success-foreground",
          tone === "warning" && "bg-warning text-warning-foreground",
          tone === "info" && "bg-info text-info-foreground"
        )}
      >
        <Icon className="size-4" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs text-primary-foreground/70">{label}</p>
        <p className="truncate text-sm font-medium">{value}</p>
        <p className="truncate text-xs text-primary-foreground/70">{detail}</p>
      </div>
    </div>
  )
}

function DemoJourney({
  steps,
}: {
  steps: Array<{
    label: string
    detail: string
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>
    tone: "success" | "warning" | "info" | "lilac"
  }>
}) {
  return (
    <div className="grid gap-3 rounded-xl border bg-card p-3 shadow-sm md:grid-cols-4">
      {steps.map((step, index) => (
        <div key={step.label} className="flex items-center gap-3">
          <div
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-xl",
              step.tone === "success" && "bg-success/10 text-success",
              step.tone === "warning" && "bg-warning/20 text-warning-foreground",
              step.tone === "info" && "bg-info/10 text-info",
              step.tone === "lilac" && "bg-lilac/10 text-lilac"
            )}
          >
            <step.icon className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{step.label}</p>
            <p className="truncate text-xs text-muted-foreground">
              {step.detail}
            </p>
          </div>
          {index < steps.length - 1 && (
            <ChevronRightIcon className="hidden size-4 shrink-0 text-muted-foreground md:block" />
          )}
        </div>
      ))}
    </div>
  )
}

function ActionRow({
  index,
  item,
  onRun,
}: {
  index: number
  item: {
    title: string
    detail: string
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>
  }
  onRun: () => void
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/60">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-info/10 text-sm font-medium text-info">
        {index}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium">{item.title}</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              {item.detail}
            </p>
          </div>
          <item.icon className="size-4 shrink-0 text-muted-foreground" />
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 px-0 hover:bg-transparent"
          onClick={onRun}
        >
          Jalankan
          <PlayIcon data-icon="inline-end" />
        </Button>
      </div>
    </div>
  )
}

function TimelineItem({
  icon: Icon,
  title,
  detail,
  tone,
}: {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>
  title: string
  detail: string
  tone: "success" | "warning" | "info"
}) {
  return (
    <div className="flex gap-3">
      <div
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-lg",
          tone === "success" && "bg-success/10 text-success",
          tone === "warning" && "bg-warning/20 text-warning-foreground",
          tone === "info" && "bg-info/10 text-info"
        )}
      >
        <Icon className="size-4" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{detail}</p>
      </div>
    </div>
  )
}

function PulseTile({
  icon: Icon,
  label,
  value,
  detail,
  tone,
}: {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>
  label: string
  value: string
  detail: string
  tone: "success" | "warning" | "info" | "lilac"
}) {
  return (
    <div
      className={cn(
        "flex min-h-32 flex-col justify-between rounded-lg border p-4",
        tone === "success" && "bg-success/5",
        tone === "warning" && "bg-warning/10",
        tone === "info" && "bg-info/5",
        tone === "lilac" && "bg-lilac/5"
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <Icon
          className={cn(
            "size-4",
            tone === "success" && "text-success",
            tone === "warning" && "text-warning-foreground",
            tone === "info" && "text-info",
            tone === "lilac" && "text-lilac"
          )}
        />
      </div>
      <div>
        <p className="text-xl font-semibold">{value}</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{detail}</p>
      </div>
    </div>
  )
}

function SimulatorPanel({
  messages,
  customMessage,
  setCustomMessage,
  sendCustomMessage,
  runScenario,
}: {
  messages: ChatMessage[]
  customMessage: string
  setCustomMessage: (value: string) => void
  sendCustomMessage: () => void
  runScenario: (scenario: Scenario) => void
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-[0.7fr_1.3fr]">
      <Card>
        <CardHeader>
          <CardTitle>Skenario Demo</CardTitle>
          <CardDescription>
            Preset untuk memperlihatkan alur agent dalam video 7 menit.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {quickScenarios.map((scenario) => (
            <Button
              key={scenario.id}
              variant="outline"
              className="h-auto justify-start text-left whitespace-normal"
              onClick={() => runScenario(scenario)}
            >
              <PlayIcon data-icon="inline-start" />
              {scenario.title}
            </Button>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>WhatsApp Simulator</CardTitle>
          <CardDescription>
            Simulasi pesan guru, parsing intent, dan balasan agent.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ScrollArea className="h-[420px] rounded-lg border p-4">
            <div className="flex flex-col gap-3">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={
                    message.sender === "teacher"
                      ? "ml-auto flex max-w-[82%] flex-col gap-1 rounded-lg bg-primary px-3 py-2 text-primary-foreground"
                      : "mr-auto flex max-w-[82%] flex-col gap-1 rounded-lg bg-muted px-3 py-2"
                  }
                >
                  <p className="text-sm leading-6">{message.text}</p>
                  <span className="text-xs opacity-70">{message.time}</span>
                </div>
              ))}
            </div>
          </ScrollArea>

          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="wa-message" className="sr-only">
                Pesan WhatsApp
              </FieldLabel>
              <div className="flex gap-2">
                <Input
                  id="wa-message"
                  value={customMessage}
                  placeholder="Ketik pesan guru untuk agent"
                  onChange={(event) => setCustomMessage(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      sendCustomMessage()
                    }
                  }}
                />
                <Button onClick={sendCustomMessage}>
                  <SendIcon data-icon="inline-start" />
                  Kirim
                </Button>
              </div>
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>
    </div>
  )
}

function AgentPanel({
  trace,
  students,
  priorityStudents,
  lastIntent,
}: {
  trace: typeof initialTrace
  students: StudentSignal[]
  priorityStudents: ReturnType<typeof getPriorityStudents>
  lastIntent: string
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
      <Card>
        <CardHeader>
          <CardTitle>Jejak Keputusan Agent</CardTitle>
          <CardDescription>
            Bukti bahwa demo bukan hanya dashboard, tetapi agent yang bertindak.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Alert>
            <BotIcon />
            <AlertTitle>{lastIntent}</AlertTitle>
            <AlertDescription>
              Intent terakhir dipakai untuk memilih aksi, update data, dan
              membuat rekomendasi wali kelas.
            </AlertDescription>
          </Alert>
          {trace.map((item) => (
            <div key={item.label} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">{item.label}</p>
                  <p className="text-sm text-muted-foreground">{item.value}</p>
                </div>
                <Badge variant="secondary">{Math.round(item.confidence * 100)}%</Badge>
              </div>
              <Progress value={Math.round(item.confidence * 100)} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sinyal Siswa</CardTitle>
          <CardDescription>
            Data yang digunakan agent untuk early warning.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Siswa</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Tugas</TableHead>
                <TableHead>Catatan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map((student) => (
                <TableRow key={student.nis}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="size-8">
                        <AvatarFallback>
                          {student.name
                            .split(" ")
                            .map((part) => part[0])
                            .join("")
                            .slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{student.name}</p>
                        <p className="text-xs text-muted-foreground">{student.nis}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(student.status)}>
                      {attendanceLabels[student.status]}
                    </Badge>
                  </TableCell>
                  <TableCell>{student.missingTasks}</TableCell>
                  <TableCell className="max-w-56 truncate">{student.note}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="xl:col-span-2">
        <CardHeader>
          <CardTitle>Early Warning</CardTitle>
          <CardDescription>
            Rekomendasi aksi yang bisa dijadikan adegan klimaks pitch.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {priorityStudents.map((student) => (
            <div key={student.nis} className="flex flex-col gap-2 rounded-lg border p-4">
              <Badge variant={student.score > 4 ? "destructive" : "outline"}>
                Skor {student.score}
              </Badge>
              <p className="font-medium">{student.name}</p>
              <p className="text-sm text-muted-foreground">{student.note}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

function ReportPanel({
  report,
  attendanceRate,
  pendingSubmissions,
}: {
  report: string[]
  attendanceRate: number
  pendingSubmissions: number
}) {
  const pitchScore = [
    { label: "Inovasi", value: 92 },
    { label: "Fungsionalitas", value: 88 },
    { label: "Dampak", value: 86 },
    { label: "Presentasi", value: 90 },
  ]

  return (
    <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
      <Card>
        <CardHeader>
          <CardTitle>Draft Laporan Mingguan</CardTitle>
          <CardDescription>
            Output agent untuk wali kelas dan bahan narasi demo.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="weekly-report">Ringkasan AI</FieldLabel>
              <Textarea
                id="weekly-report"
                readOnly
                value={report.join("\n\n")}
                className="min-h-48"
              />
            </Field>
          </FieldGroup>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => toast.success("Laporan demo disiapkan")}
            >
              <FileTextIcon data-icon="inline-start" />
              Generate Laporan
            </Button>
            <Button
              variant="outline"
              onClick={() => toast.success("Reminder demo masuk antrean")}
            >
              <SendIcon data-icon="inline-start" />
              Queue Reminder
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-5">
        <Card>
          <CardHeader>
            <CardTitle>Rubrik Pitch</CardTitle>
            <CardDescription>
              Fokus narasi disesuaikan dengan bobot penilaian.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {pitchScore.map((item) => (
              <div key={item.label} className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium">{item.label}</span>
                  <Badge variant="secondary">{item.value}%</Badge>
                </div>
                <Progress value={item.value} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Angka Demo</CardTitle>
            <CardDescription>
              Statistik ringkas untuk pembuka dan penutup video.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
            <MiniStat label="Siswa" value={classProfile.studentsTotal} />
            <MiniStat label="Hadir" value={`${attendanceRate}%`} />
            <MiniStat label="Tertunda" value={pendingSubmissions} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function MetricCard({
  title,
  value,
  description,
  icon: Icon,
  tone = "info",
}: {
  title: string
  value: string
  description: string
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>
  tone?: "success" | "warning" | "info" | "lilac"
}) {
  const valueClassName =
    value.length > 10 ? "text-lg leading-7 break-words" : "text-2xl"

  return (
    <Card className="relative overflow-hidden">
      <div
        className={cn(
          "absolute inset-x-0 top-0 h-1",
          tone === "success" && "bg-success",
          tone === "warning" && "bg-warning",
          tone === "info" && "bg-info",
          tone === "lilac" && "bg-lilac"
        )}
      />
      <CardHeader className="flex flex-row items-center justify-between gap-3 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <div
          className={cn(
            "flex size-8 items-center justify-center rounded-lg",
            tone === "success" && "bg-success/10 text-success",
            tone === "warning" && "bg-warning/20 text-warning-foreground",
            tone === "info" && "bg-info/10 text-info",
            tone === "lilac" && "bg-lilac/10 text-lilac"
          )}
        >
          <Icon className="size-4" />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        <p className={cn("font-semibold", valueClassName)}>{value}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  )
}

function MiniStat({
  label,
  value,
}: {
  label: string
  value: string | number
}) {
  return (
    <div className="rounded-lg border p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold">{value}</p>
    </div>
  )
}
