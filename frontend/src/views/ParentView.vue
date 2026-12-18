<template>
  <div class="parent-dashboard">
    <div class="page-header no-print">
      <h2>Кабинет родителя</h2>
    </div>

    <div v-if="isLoading" class="loading">Загрузка данных...</div>

    <div v-else>
      <div v-if="children.length === 0" class="empty-state card">
        У вас пока нет привязанных детей. Обратитесь к классному руководителю.
      </div>

      <template v-else>
        <div class="child-selector card no-print">
          <label>Выберите ребенка: </label>
          <select v-model="selectedChildId" @change="loadChildData">
            <option v-for="child in children" :key="child.id" :value="child.student_id">
              {{ child.student?.user?.lastname }} {{ child.student?.user?.firstname }}
            </option>
          </select>
        </div>

        <!-- Шапка отчёта -->
        <div v-if="report" class="card report-header">
          <div class="report-title">
            <div>
              <h3>Отчёт об успеваемости</h3>
              <p class="student-meta">
                <strong>{{ report.student_name || childFio }}</strong>
                <span v-if="report.class_name"> — {{ report.class_name }}</span>
              </p>
              <p class="report-date">Дата формирования: {{ todayFormatted }}</p>
            </div>

            <div class="overall-box">
              <span class="overall-label">Общий средний балл</span>
              <span :class="['overall-value', getGradeClass(Number(overallAverage ?? 0))]">
                {{ overallAverage ?? '—' }}
              </span>
            </div>
          </div>

          <div class="report-actions no-print">
            <button @click="printReport">Печать отчёта</button>
          </div>
        </div>

        <!-- Пропуски -->
        <div class="card">
          <h3>Пропуски</h3>
          <div class="absences-stats">
            <div class="stat-box">
              <span class="stat-value">{{ absences.total }}</span>
              <span class="stat-label">Всего</span>
            </div>
            <div class="stat-box">
              <span class="stat-value">{{ absences.sick }}</span>
              <span class="stat-label">По болезни</span>
            </div>
            <div class="stat-box">
              <span class="stat-value">{{ absences.valid }}</span>
              <span class="stat-label">Уважительные</span>
            </div>
            <div class="stat-box">
              <span class="stat-value">{{ absences.invalid }}</span>
              <span class="stat-label">Неуважительные</span>
            </div>
            <div class="stat-box">
              <span class="stat-value">{{ absences.late }}</span>
              <span class="stat-label">Опоздания</span>
            </div>
          </div>

          <details v-if="childAbsences.length" class="absences-details">
            <summary>Показать список пропусков ({{ childAbsences.length }})</summary>
            <table class="mini-table">
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Тип</th>
                  <th>Причина</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="a in childAbsences" :key="a.id">
                  <td>{{ formatDate(a.lesson_date) }}</td>
                  <td>{{ a.absence_type }}</td>
                  <td>{{ a.reason || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </details>
        </div>

        <!-- Отчёт по предметам -->
        <div v-if="report" class="card">
          <h3>Средний балл по предметам</h3>

          <table class="grades-table">
            <thead>
              <tr>
                <th>Предмет</th>
                <th>Средний балл</th>
                <th>Оценок</th>
                <th>Вес</th>
                <th class="no-print">Подробнее</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="item in report.subjects" :key="item.subject_name">
                <tr>
                  <td>{{ item.subject_name }}</td>
                  <td :class="getGradeClass(Number(item.average ?? 0))">
                    {{ item.average ?? '—' }}
                  </td>
                  <td>{{ item.grades_count ?? '—' }}</td>
                  <td>{{ item.total_weight ?? '—' }}</td>
                  <td class="no-print">
                    <button class="small-btn" @click="toggleSubject(item.subject_name)">
                      {{ expandedSubject === item.subject_name ? 'Скрыть' : 'Оценки' }}
                    </button>
                  </td>
                </tr>

                <tr v-if="expandedSubject === item.subject_name" class="details-row">
                  <td colspan="5">
                    <div v-if="gradesForSubject(item.subject_name).length">
                      <table class="mini-table">
                        <thead>
                          <tr>
                            <th>Дата</th>
                            <th>Оценка</th>
                            <th>Тип работы</th>
                            <th>Вес</th>
                            <th>Комментарий</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr v-for="g in gradesForSubject(item.subject_name)" :key="g.id">
                            <td>{{ formatDate(g.lesson_date) }}</td>
                            <td>
                              <span :class="['grade-mini', getGradeClass(Number(g.value || 0))]">
                                {{ g.value }}
                              </span>
                            </td>
                            <td>{{ g.grade_type }}</td>
                            <td>{{ g.weight ?? 1 }}</td>
                            <td>{{ g.comment || '—' }}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <div v-else class="muted">Оценок по этому предмету пока нет</div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import api from '@/api/axios';
import type { AbsenceItem, ChildLink, GradeItem, ParentReport } from '@/types/api';
import { normalizeAbsenceSummary, type NormalizedAbsenceSummary } from '@/utils/absence';

const isLoading = ref(true);
const children = ref<ChildLink[]>([]);
const selectedChildId = ref<number | null>(null);
const report = ref<ParentReport | null>(null);
const childGrades = ref<GradeItem[]>([]);
const childAbsences = ref<AbsenceItem[]>([]);
const summaryFromApi = ref<NormalizedAbsenceSummary>({
  total: 0,
  sick: 0,
  valid: 0,
  invalid: 0,
  late: 0,
});
const expandedSubject = ref<string | null>(null);

const todayFormatted = new Date().toLocaleDateString('ru-RU');

const childFio = computed(() => {
  const child = children.value.find((c) => c.student_id === selectedChildId.value);
  if (!child?.student?.user) return '—';
  const u = child.student.user;
  return `${u.lastname} ${u.firstname}${u.middlename ? ' ' + u.middlename : ''}`;
});

const absences = computed<NormalizedAbsenceSummary>(() => {
  if (summaryFromApi.value.total > 0) return summaryFromApi.value;
  // Fallback: считаем по списку пропусков ребёнка, если summary вернул нули
  const res: NormalizedAbsenceSummary = { total: 0, sick: 0, valid: 0, invalid: 0, late: 0 };
  for (const a of childAbsences.value) {
    const t = (a.absence_type || '').toLowerCase();
    if (t.includes('болезн')) res.sick++;
    else if (t.includes('неуважит')) res.invalid++;
    else if (t.includes('уважит')) res.valid++;
    else if (t.includes('опоздан')) res.late++;
    else res.total++;
  }
  res.total = res.total || res.sick + res.valid + res.invalid + res.late;
  return res;
});

const overallAverage = computed<number | null>(() => {
  if (report.value?.overall_average != null) {
    return Number(report.value.overall_average);
  }
  if (!childGrades.value.length) return null;
  let sum = 0;
  let weight = 0;
  for (const g of childGrades.value) {
    const v = Number(g.value || 0);
    const w = Number(g.weight ?? 1);
    sum += v * w;
    weight += w;
  }
  if (!weight) return null;
  return Math.round((sum / weight) * 100) / 100;
});

const getSubjectName = (g: GradeItem): string =>
  g.assignment?.subject?.name ||
  g.subject?.name ||
  g.teacherSubjectClass?.subject?.name ||
  '';

const gradesForSubject = (subjectName: string): GradeItem[] =>
  childGrades.value.filter((g) => getSubjectName(g) === subjectName);

const toggleSubject = (name: string) => {
  expandedSubject.value = expandedSubject.value === name ? null : name;
};

const fetchChildren = async () => {
  try {
    const response = await api.get<ChildLink[]>('/parent-student/my-children');
    children.value = response.data;

    if (children.value.length > 0) {
      selectedChildId.value = children.value[0].student_id;
      await loadChildData();
    }
  } catch (error: unknown) {
    console.error('Ошибка при получении списка детей:', error);
  } finally {
    isLoading.value = false;
  }
};

const loadChildData = async () => {
  if (!selectedChildId.value) return;
  expandedSubject.value = null;
  await Promise.all([fetchReport(), fetchAbsences(), fetchGrades()]);
};

const fetchReport = async () => {
  if (!selectedChildId.value) return;
  try {
    const response = await api.get<ParentReport[]>(
      `/reports/parent?student_id=${selectedChildId.value}`,
    );
    report.value = response.data[0] ?? null;
  } catch (error: unknown) {
    console.error('Ошибка при получении отчета:', error);
  }
};

const fetchAbsences = async () => {
  if (!selectedChildId.value) return;
  try {
    const summaryRes = await api.get<unknown>(
      `/absences/summary?student_id=${selectedChildId.value}`,
    );
    summaryFromApi.value = normalizeAbsenceSummary(summaryRes.data);
  } catch {
    summaryFromApi.value = { total: 0, sick: 0, valid: 0, invalid: 0, late: 0 };
  }

  try {
    const res = await api.get<AbsenceItem[] | { items?: AbsenceItem[] }>('/absences');
    const all = Array.isArray(res.data) ? res.data : res.data.items || [];
    childAbsences.value = all.filter((a) => a.student_id === selectedChildId.value);
  } catch (error: unknown) {
    console.error('Ошибка при получении списка пропусков:', error);
    childAbsences.value = [];
  }
};

const fetchGrades = async () => {
  if (!selectedChildId.value) return;
  try {
    const res = await api.get<GradeItem[] | { items?: GradeItem[] }>('/grades');
    const all = Array.isArray(res.data) ? res.data : res.data.items || [];
    childGrades.value = all.filter((g) => g.student_id === selectedChildId.value);
  } catch (error: unknown) {
    console.error('Ошибка при получении оценок ребенка:', error);
    childGrades.value = [];
  }
};

const printReport = () => {
  window.print();
};

const formatDate = (dateString?: string) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  return Number.isNaN(date.getTime()) ? dateString : date.toLocaleDateString('ru-RU');
};

const getGradeClass = (avg: number) => {
  if (!avg) return 'grade-bad';
  if (avg >= 4.5) return 'grade-excellent';
  if (avg >= 3.5) return 'grade-good';
  if (avg >= 2.5) return 'grade-satisfactory';
  return 'grade-bad';
};

onMounted(() => {
  fetchChildren();
});
</script>

<style scoped>
.parent-dashboard {
  max-width: 950px;
  margin: 0 auto;
}

.card {
  background: white;
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  margin-bottom: 1.5rem;
}

.child-selector {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

select {
  padding: 0.5rem;
  font-size: 1rem;
  border-radius: 4px;
  border: 1px solid #ccc;
}

.report-header {
  border-left: 4px solid #3b82f6;
}

.report-title {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  flex-wrap: wrap;
}

.report-title h3 {
  margin: 0 0 0.4rem 0;
}

.student-meta {
  margin: 0 0 0.25rem 0;
  font-size: 1.05rem;
  color: #1e293b;
}

.report-date {
  margin: 0;
  color: #64748b;
  font-size: 0.9rem;
}

.overall-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  background: #f8fafc;
  padding: 0.75rem 1.25rem;
  border-radius: 8px;
  min-width: 140px;
}

.overall-label {
  font-size: 0.8rem;
  color: #64748b;
  margin-bottom: 0.25rem;
}

.overall-value {
  font-size: 1.8rem;
  font-weight: bold;
  padding: 0.1rem 0.5rem;
  border-radius: 4px;
}

.report-actions {
  margin-top: 1rem;
}

.report-actions button,
.small-btn {
  background: #3b82f6;
  color: white;
  border: none;
  padding: 0.45rem 0.9rem;
  border-radius: 4px;
  cursor: pointer;
}

.small-btn {
  padding: 0.25rem 0.6rem;
  font-size: 0.85rem;
}

.absences-stats {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 0.75rem;
}

.stat-box {
  background: #f8fafc;
  padding: 1rem 0.5rem;
  border-radius: 8px;
  text-align: center;
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: 1.8rem;
  font-weight: bold;
  color: #1e293b;
}

.stat-label {
  font-size: 0.85rem;
  color: #64748b;
}

.absences-details {
  margin-top: 1rem;
}

.absences-details summary {
  cursor: pointer;
  color: #3b82f6;
  font-weight: 500;
}

.grades-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 0.5rem;
}

.grades-table th,
.grades-table td {
  padding: 0.85rem 1rem;
  text-align: left;
  border-bottom: 1px solid #e5e7eb;
}

.grades-table th {
  background-color: #f9fafb;
  font-weight: 600;
  color: #374151;
}

.details-row td {
  background: #f8fafc;
  padding: 0.75rem 1rem;
}

.mini-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}

.mini-table th,
.mini-table td {
  padding: 0.4rem 0.5rem;
  border-bottom: 1px solid #e2e8f0;
  text-align: left;
}

.grade-mini {
  display: inline-block;
  min-width: 24px;
  padding: 0.1rem 0.4rem;
  border-radius: 4px;
  color: white;
  text-align: center;
  font-weight: bold;
}

.grade-excellent {
  color: #16a34a;
  font-weight: bold;
}
.grade-good {
  color: #2563eb;
  font-weight: bold;
}
.grade-satisfactory {
  color: #d97706;
  font-weight: bold;
}
.grade-bad {
  color: #dc2626;
  font-weight: bold;
}

.grade-mini.grade-excellent { background: #16a34a; color: #fff; }
.grade-mini.grade-good { background: #2563eb; color: #fff; }
.grade-mini.grade-satisfactory { background: #d97706; color: #fff; }
.grade-mini.grade-bad { background: #dc2626; color: #fff; }

.muted {
  color: #94a3b8;
  font-size: 0.9rem;
}

.loading,
.empty-state {
  text-align: center;
  color: #64748b;
  padding: 2rem;
}

@media print {
  .no-print {
    display: none !important;
  }
  .parent-dashboard {
    max-width: none;
    margin: 0;
  }
  .card {
    box-shadow: none;
    border: 1px solid #cbd5e1;
    page-break-inside: avoid;
  }
}
</style>