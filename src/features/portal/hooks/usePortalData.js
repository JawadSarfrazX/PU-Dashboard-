import { useEffect, useState } from "react";
import { supabase } from "../../../services/supabase";

export default function usePortalData(user) {
  const [record, setRecord] = useState(null);
  const [courses, setCourses] = useState([]);
  const [attendance, setAttendance] = useState({ total: 0, present: 0, late: 0, absent: 0, percent: null, byCourse: [] });
  const [results, setResults] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [notices, setNotices] = useState([]);
  const [events, setEvents] = useState([]);
  const [feesSummary, setFeesSummary] = useState({ paid: 0, pending: 0, count: 0 });
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  const userId = user?.id;
  const role = user?.role;

  useEffect(() => {
    if (!userId || !supabase) return;
    let alive = true;

    async function load() {
      setLoading(true);
      try {
        const isTeacher = role === "teacher";
        const [{ data: rec, error }, noticesRes, eventsRes] = await Promise.all([
          supabase
            .from(isTeacher ? "teachers" : "students")
            .select("*")
            .eq("profile_id", userId)
            .maybeSingle(),
          supabase
            .from("announcements")
            .select("id, title, message, created_at, course:courses(code)")
            .order("created_at", { ascending: false })
            .limit(4),
          supabase
            .from("campus_events")
            .select("id, title, event_date, location, category")
            .order("event_date", { ascending: true })
            .limit(4),
        ]);
        if (error) throw error;

        let list = [];
        let attSummary = { total: 0, present: 0, late: 0, absent: 0, percent: null, byCourse: [] };
        let resList = [];
        let assignList = [];
        let feeInfo = { paid: 0, pending: 0, count: 0 };

        if (rec && isTeacher) {
          const { data, error: cErr } = await supabase
            .from("courses")
            .select("id, code, title, enrollments(count)")
            .eq("teacher_id", rec.id)
            .order("code");
          if (cErr) throw cErr;
          list = (data ?? []).map((c) => ({
            ...c,
            students: c.enrollments?.[0]?.count ?? 0,
          }));

          const courseIds = list.map((c) => c.id);
          if (courseIds.length) {
            const { data: aData } = await supabase
              .from("assignments")
              .select("id, title, due_date, course_id, course:courses(code, title)")
              .in("course_id", courseIds)
              .order("due_date", { ascending: true, nullsFirst: false })
              .limit(6);
            assignList = aData ?? [];
          }
        } else if (rec) {
          const { data: enrollData, error: eErr } = await supabase
            .from("enrollments")
            .select("id, course:courses(id, code, title, teacher:teachers(name))")
            .eq("student_id", rec.id);
          if (eErr) throw eErr;

          const enrollments = (enrollData ?? []).filter((e) => e.course);
          list = enrollments.map((e) => e.course);

          const enrollmentIds = enrollments.map((e) => e.id);
          const courseIds = list.map((c) => c.id);
          const enrollToCourse = Object.fromEntries(enrollments.map((e) => [e.id, e.course]));

          const [attRes, resRes, feeRes, assignRes] = await Promise.all([
            enrollmentIds.length
              ? supabase.from("attendance").select("enrollment_id, date, status").in("enrollment_id", enrollmentIds)
              : { data: [] },
            enrollmentIds.length
              ? supabase.from("results").select("id, enrollment_id, title, marks, max_marks").in("enrollment_id", enrollmentIds)
              : { data: [] },
            supabase.from("fees").select("amount, paid").eq("student_id", rec.id),
            courseIds.length
              ? supabase
                  .from("assignments")
                  .select("id, title, due_date, course_id, course:courses(code, title)")
                  .in("course_id", courseIds)
                  .order("due_date", { ascending: true, nullsFirst: false })
              : { data: [] },
          ]);

          const attRows = attRes.data ?? [];
          const present = attRows.filter((a) => a.status === "present").length;
          const late = attRows.filter((a) => a.status === "late").length;
          const absent = attRows.filter((a) => a.status === "absent").length;
          const total = attRows.length;

          const byCourse = enrollments.map((enr) => {
            const cRows = attRows.filter((a) => a.enrollment_id === enr.id);
            const cTotal = cRows.length;
            const cPresent = cRows.filter((a) => a.status === "present" || a.status === "late").length;
            return {
              courseId: enr.course.id,
              code: enr.course.code,
              title: enr.course.title,
              total: cTotal,
              present: cRows.filter((a) => a.status === "present").length,
              late: cRows.filter((a) => a.status === "late").length,
              absent: cRows.filter((a) => a.status === "absent").length,
              percent: cTotal ? Math.round((cPresent / cTotal) * 100) : null,
            };
          });

          attSummary = {
            total,
            present,
            late,
            absent,
            percent: total ? Math.round(((present + late) / total) * 100) : null,
            byCourse,
          };

          resList = (resRes.data ?? []).map((r) => ({
            ...r,
            course: enrollToCourse[r.enrollment_id] ?? null,
          }));

          const fees = feeRes.data ?? [];
          feeInfo = {
            paid: fees.filter((f) => f.paid).reduce((s, f) => s + Number(f.amount), 0),
            pending: fees.filter((f) => !f.paid).reduce((s, f) => s + Number(f.amount), 0),
            count: fees.length,
          };

          assignList = assignRes.data ?? [];
        }

        if (alive) {
          setRecord(rec ?? null);
          setCourses(list);
          setAttendance(attSummary);
          setResults(resList);
          setAssignments(assignList);
          setNotices(noticesRes.error ? [] : noticesRes.data ?? []);
          setEvents(eventsRes.error ? [] : eventsRes.data ?? []);
          setFeesSummary(feeInfo);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => { alive = false; };
  }, [userId, role, tick]);

  return { record, courses, attendance, results, assignments, notices, events, feesSummary, loading, reload: () => setTick((t) => t + 1) };
}
