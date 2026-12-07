import {
  LayoutDashboard,
  GraduationCap,
  Users,
  BookOpen,
  CalendarCheck,
  Award,
  Wallet,
  FileText,
  Megaphone,
  Layers,
  LifeBuoy,
  ClipboardList,
} from "lucide-react";
import { ROUTES } from "./routes";

export const NAV = [
  {
    section: "Main Menu",
    items: [
      { label: "Dashboard", to: ROUTES.dashboard, icon: LayoutDashboard },
      { label: "Campus CMS", to: ROUTES.cms, icon: Layers },
    ],
  },
  {
    section: "People",
    items: [
      { label: "Students", to: ROUTES.students, icon: GraduationCap },
      { label: "Teachers", to: ROUTES.teachers, icon: Users },
      { label: "Admissions", to: ROUTES.applications, icon: ClipboardList },
    ],
  },
  {
    section: "Academics",
    items: [
      { label: "Courses", to: ROUTES.courses, icon: BookOpen },
      { label: "Attendance", to: ROUTES.attendance, icon: CalendarCheck },
      { label: "Results", to: ROUTES.results, icon: Award },
      { label: "Assignments", to: ROUTES.assignments, icon: FileText },
    ],
  },
  {
    section: "Campus & Services",
    items: [
      { label: "Notices & Events", to: ROUTES.announcements, icon: Megaphone },
      { label: "Student Services", to: ROUTES.services, icon: LifeBuoy },
    ],
  },
  {
    section: "Finance",
    items: [{ label: "Fees", to: ROUTES.fees, icon: Wallet }],
  },
];