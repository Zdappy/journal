<template>
  <div class="assignment-page">
    <div class="top-bar">
      <button class="back-btn" @click="router.push('/teacher')">← Назад к панели учителя</button>
    </div>

    <div v-if="isLoading" class="loading">Загрузка...</div>

    <template v-else>
      <h2>Журнал: {{ className }} — {{ subjectName }}</h2>

      <div class="card">
        <div class="search-bar">
          <input v-model.trim="searchQuery" @input="onSearch" placeholder="Поиск по ФИО..." />
          <span>Найдено: {{ totalStudents }}</span>
        </div>

        <table class="journal-table" v-if="students.length">
          <thead>
            <tr>
              <th>ФИО Ученика</th>
              <th>Оценки по предмету</th>
              <th>Пропуски</th>
              <th>Средний балл</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="student in students" :key="student.id">
              <td>{{ student.user?.lastname }} {{ student.user?.firstname }} {{ student.user?.middlename }}</td>

              <td>
                <div class="grades-list">
                  <span
                    v-for="g in gradesForStudent(student.id)"
                    :key="g.id"
                    :class="['grade-badge', getGradeClass(Number(g.value || 0)), 'clickable-badge']"
                    :title="`${formatDate(g.lesson_date)} — ${g.grade_type}. Нажмите, чтобы изменить`"
                    @click="openGradeEdit(g)"
                  >
                    {{ g.value }}
                  </span>
                  <span v-if="gradesForStudent(student.id).length === 0" class="muted">нет оценок</span>
                </div>
              </td>

              <td>
                <div class="grades-list">
                  <span
                    v-for="a in absencesForStudent(student.id)"
                    :key="a.id"
                    :class="['absence-badge', absenceClass(a.absence_type), 'clickable-badge']"
                    :title="`${formatDate(a.lesson_date)} — ${a.absence_type}${a.reason ? ': ' + a.reason : ''}. Нажмите, чтобы изменить`"
                    @click="openAbsenceEdit(a)"
                  >
                    {{ absenceLetter(a.absence_type) }}
                  </span>
                  <span v-if="absencesForStudent(student.id).length === 0" class="muted">нет пропусков</span>
                </div>
              </td>

              <td>
                <span :class="['avg-badge', getGradeClass(Number(studentAverage(student.id) ?? 0))]">
                  {{ studentAverage(student.id) ?? '—' }}
                </span>
              </td>

              <td>
                <div class="action-group">
                  <div class="date-row">
                    <label>Дата занятия:</label>
                    <input type="date" v-model="gradeForms[student.id].lessonDate" />
                  </div>

                  <div class="grade-form">
                    <select v-model="gradeForms[student.id].value">
                      <option value="" disabled>Оценка</option>
                      <option v-for="n in 5" :key="n" :value="n">{{ n }}</option>
                    </select>
                    <select v-model="gradeForms[student.id].type">
                      <option value="Ответ на уроке">Ответ на уроке</option>
                      <option value="Домашнее задание">Домашнее задание</option>
                      <option value="Контрольная работа">Контрольная работа</option>
                      <option value="Проект">Проект</option>
                    </select>
                    <button @click="submitGrade(student.id)" :disabled="!isValidGrade(student.id)">
                      Поставить
                    </button>
                  </div>

                  <div class="grade-form absence-form">
                    <select v-model="gradeForms[student.id].absenceType">
                      <option value="Болезнь">Болезнь</option>
                      <option value="Уважительная причина">Уважительная причина</option>
                      <option value="Неуважительная причина">Неуважительная причина</option>
                      <option value="Опоздание">Опоздание</option>
                    </select>
                    <input v-model.trim="gradeForms[student.id].absenceReason" placeholder="Причина (необяз.)" />
                    <button class="absence-btn" @click="submitAbsence(student.id)">Отметить пропуск</button>
                  </div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-else class="empty">Ученики не найдены</div>

        <div class="pagination" v-if="totalPages > 1">
          <button :disabled="currentPage <= 1" @click="changePage(currentPage - 1)">Назад</button>
          <span>Страница {{ currentPage }} из {{ totalPages }}</span>
          <button :disabled="currentPage >= totalPages" @click="changePage(currentPage + 1)">Вперед</button>
        </div>
      </div>
    </template>

    <!-- Модальное окно редактирования оценки -->
    <div v-if="editingGrade" class="modal-overlay" @click.self="editingGrade = null">
      <div class="modal">
        <h3>Редактировать оценку</h3>
        <form @submit.prevent="saveGrade" class="modal-form">
          <label>
            Оценка
            <select v-model.number="editingGrade.value">
              <option v-for="n in 5" :key="n" :value="n">{{ n }}</option>
            </select>
          </label>
          <label>
            Тип работы
            <select v-model="editingGrade.grade_type">
              <option value="Ответ на уроке">Ответ на уроке</option>
              <option value="Домашнее задание">Домашнее задание</option>
              <option value="Контрольная работа">Контрольная работа</option>
              <option value="Проект">Проект</option>
            </select>
          </label>
          <label>
            Дата
            <input type="date" v-model="editingGrade.lesson_date" required />
          </label>
          <label>
            Комментарий
            <input v-model.trim="editingGrade.comment" placeholder="Необязательно" />
          </label>
          <div class="modal-actions">
            <button type="submit">Сохранить</button>
            <button type="button" class="delete-modal-btn" @click="deleteCurrentGrade">Удалить</button>
            <button type="button" class="cancel-btn" @click="editingGrade = null">Отмена</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Модальное окно редактирования пропуска -->
    <div v-if="editingAbsence" class="modal-overlay" @click.self="editingAbsence = null">
      <div class="modal">
        <h3>Редактировать пропуск</h3>
        <form @submit.prevent="saveAbsence" class="modal-form">
          <label>
            Тип пропуска
            <select v-model="editingAbsence.absence_type">
              <option value="Болезнь">Болезнь</option>
              <option value="Уважительная причина">Уважительная причина</option>
              <option value="Неуважительная причина">Неуважительная причина</option>
              <option value="Опоздание">Опоздание</option>
            </select>
          </label>
          <label>
            Дата
            <input type="date" v-model="editingAbsence.lesson_date" required />
          </label>
          <label>
            Причина
            <input v-model.trim="editingAbsence.reason" placeholder="Необязательно" />
          </label>
          <div class="modal-actions">
            <button type="submit">Сохранить</button>
            <button type="button" class="delete-modal-btn" @click="deleteCurrentAbsence">Удалить</button>
            <button type="button" class="cancel-btn" @click="editingAbsence = null">Отмена</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import axios from 'axios';
import api from '@/api/axios';
import type { AbsenceItem, Assignment, GradeItem, Student } from '@/types/api';

const route = useRoute();
const router = useRouter();
const assignmentId = Number(route.params.assignmentId);

const isLoading = ref(true);
const assignment = ref<Assignment | null>(null);
const students = ref<Student[]>([]);
const assignmentGrades = ref<GradeItem[]>([]);
const assignmentAbsences = ref<AbsenceItem[]>([]);

const searchQuery = ref('');
const currentPage = ref(1);
const totalPages = ref(1);
const totalStudents = ref(0);
const limit = 10;

interface StudentForm {
  value: number | string;
  type: string;
  absenceType: string;
  absenceReason: string;
  lessonDate: string;
}
const gradeForms = reactive<Record<number, StudentForm>>({});

interface EditingGrade {
  id: number;
  value: number;
  grade_type: string;
  lesson_date: string;
  comment: string;
}
const editingGrade = ref<EditingGrade | null>(null);

interface EditingAbsence {
  id: number;
  absence_type: string;
  lesson_date: string;
  reason: string;
}
const editingAbsence = ref<EditingAbsence | null>(null);

const today = () => new Date().toISOString().split('T')[0];

const toDateInput = (value?: string): string => {
  if (!value) return today();
  return value.includes('T') ? value.slice(0, 10) : value;
};

const className = computed(
  () => assignment.value?.school_class?.name || assignment.value?.schoolClass?.name || assignment.value?.class?.name || 'Класс',
);
const subjectName = computed(() => assignment.value?.subject?.name || 'Предмет');

const getErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const msg = (err.response?.data as { message?: string | string[] } | undefined)?.message;
    if (Array.isArray(msg)) return msg.join(', ');
    if (typeof msg === 'string') return msg;
  }
  return fallback;
};

const formatDate = (dateString?: string) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  return Number.isNaN(date.getTime()) ? dateString : date.toLocaleDateString('ru-RU');
};

const fetchAssignment = async () => {
  const res = await api.get<Assignment[]>('/assignments/my');
  const found = res.data.find((a) => a.id === assignmentId);
  assignment.value = found || null;
};

const fetchGrades = async () => {
  const res = await api.get<GradeItem[] | { items?: GradeItem[] }>('/grades');
  const all = Array.isArray(res.data) ? res.data : res.data.items || [];
  assignmentGrades.value = all.filter(
    (g) => g.assignment_id === assignmentId || g.assignment?.id === assignmentId,
  );
};

const fetchAbsences = async () => {
  try {
    const res = await api.get<AbsenceItem[] | { items?: AbsenceItem[] }>('/absences');
    const all = Array.isArray(res.data) ? res.data : res.data.items || [];
    assignmentAbsences.value = all.filter(
      (a) => a.assignment_id === assignmentId || a.assignment?.id === assignmentId,
    );
  } catch (e: unknown) {
    console.error('Ошибка загрузки пропусков:', e);
  }
};

const fetchStudents = async () => {
  const classId = assignment.value?.class_id || assignment.value?.classId;
  if (!classId) return;
  try {
    const params: Record<string, string | number> = {
      class_id: classId,
      page: currentPage.value,
      limit,
    };
    if (searchQuery.value) params.search = searchQuery.value;

    const res = await api.get<Student[] | { items?: Student[]; data?: Student[]; total?: number; pages?: number }>('/students', { params });
    let items: Student[] = [];
    if (Array.isArray(res.data)) items = res.data;
    else items = res.data.items || res.data.data || [];

    if (searchQuery.value) {
      const q = searchQuery.value.toLowerCase();
      items = items.filter((s) => {
        const fio = `${s.user?.lastname || ''} ${s.user?.firstname || ''} ${s.user?.middlename || ''}`.toLowerCase();
        return fio.includes(q);
      });
    }

    students.value = items;
    const total = Array.isArray(res.data) ? items.length : (res.data.total ?? items.length);
    const pages = Array.isArray(res.data) ? 1 : (res.data.pages ?? (Math.ceil(total / limit) || 1));
    totalStudents.value = total;
    totalPages.value = pages;

    Object.keys(gradeForms).forEach((key) => delete gradeForms[Number(key)]);
    items.forEach((s) => {
      gradeForms[s.id] = {
        value: '',
        type: 'Ответ на уроке',
        absenceType: 'Болезнь',
        absenceReason: '',
        lessonDate: today(),
      };
    });
  } catch (e: unknown) {
    console.error('Ошибка загрузки учеников:', e);
  }
};

const onSearch = () => { currentPage.value = 1; fetchStudents(); };
const changePage = (p: number) => { currentPage.value = p; fetchStudents(); };

const gradesForStudent = (studentId: number) =>
  assignmentGrades.value.filter((g) => g.student_id === studentId);

const absencesForStudent = (studentId: number) =>
  assignmentAbsences.value.filter((a) => a.student_id === studentId);

const studentAverage = (studentId: number): number | null => {
  const list = gradesForStudent(studentId);
  if (!list.length) return null;
  let sum = 0;
  let weights = 0;
  for (const g of list) {
    const val = Number(g.value || 0);
    const w = Number(g.weight ?? 1);
    sum += val * w;
    weights += w;
  }
  if (!weights) return null;
  return Math.round((sum / weights) * 100) / 100;
};

const isValidGrade = (studentId: number) => {
  const val = Number(gradeForms[studentId]?.value);
  return val >= 1 && val <= 5;
};

const submitGrade = async (studentId: number) => {
  const form = gradeForms[studentId];
  if (!isValidGrade(studentId)) return;
  if (!form.lessonDate) {
    alert('Выберите дату занятия');
    return;
  }
  try {
    await api.post('/grades', {
      student_id: studentId,
      assignment_id: assignmentId,
      value: Number(form.value),
      lesson_date: form.lessonDate,
      grade_type: form.type,
    });
    alert('Оценка успешно выставлена!');
    form.value = '';
    await fetchGrades();
  } catch (e: unknown) {
    alert(getErrorMessage(e, 'Ошибка при выставлении оценки'));
  }
};

const submitAbsence = async (studentId: number) => {
  const form = gradeForms[studentId];
  if (!form.lessonDate) {
    alert('Выберите дату занятия');
    return;
  }
  try {
    await api.post('/absences', {
      student_id: studentId,
      assignment_id: assignmentId,
      lesson_date: form.lessonDate,
      absence_type: form.absenceType,
      reason: form.absenceReason || undefined,
    });
    alert('Пропуск успешно отмечен!');
    form.absenceReason = '';
    await fetchAbsences();
  } catch (e: unknown) {
    alert(getErrorMessage(e, 'Ошибка при отметке пропуска'));
  }
};

const openGradeEdit = (g: GradeItem) => {
  editingGrade.value = {
    id: g.id,
    value: Number(g.value ?? 0),
    grade_type: g.grade_type || 'Ответ на уроке',
    lesson_date: toDateInput(g.lesson_date),
    comment: g.comment || '',
  };
};

const saveGrade = async () => {
  if (!editingGrade.value) return;
  try {
    await api.patch(`/grades/${editingGrade.value.id}`, {
      value: editingGrade.value.value,
      grade_type: editingGrade.value.grade_type,
      lesson_date: editingGrade.value.lesson_date,
      comment: editingGrade.value.comment || undefined,
    });
    editingGrade.value = null;
    await fetchGrades();
  } catch (e: unknown) {
    alert(getErrorMessage(e, 'Ошибка при изменении оценки'));
  }
};

const deleteCurrentGrade = async () => {
  if (!editingGrade.value) return;
  if (!confirm('Удалить оценку?')) return;
  try {
    await api.delete(`/grades/${editingGrade.value.id}`);
    editingGrade.value = null;
    await fetchGrades();
  } catch (e: unknown) {
    alert(getErrorMessage(e, 'Ошибка при удалении оценки'));
  }
};

const openAbsenceEdit = (a: AbsenceItem) => {
  editingAbsence.value = {
    id: a.id,
    absence_type: a.absence_type || 'Болезнь',
    lesson_date: toDateInput(a.lesson_date),
    reason: a.reason || '',
  };
};

const saveAbsence = async () => {
  if (!editingAbsence.value) return;
  try {
    await api.patch(`/absences/${editingAbsence.value.id}`, {
      absence_type: editingAbsence.value.absence_type,
      lesson_date: editingAbsence.value.lesson_date,
      reason: editingAbsence.value.reason || undefined,
    });
    editingAbsence.value = null;
    await fetchAbsences();
  } catch (e: unknown) {
    alert(getErrorMessage(e, 'Ошибка при изменении пропуска'));
  }
};

const deleteCurrentAbsence = async () => {
  if (!editingAbsence.value) return;
  if (!confirm('Удалить пропуск?')) return;
  try {
    await api.delete(`/absences/${editingAbsence.value.id}`);
    editingAbsence.value = null;
    await fetchAbsences();
  } catch (e: unknown) {
    alert(getErrorMessage(e, 'Ошибка при удалении пропуска'));
  }
};

const getGradeClass = (val: number) => {
  if (!val) return 'bad';
  if (val >= 4.5) return 'excellent';
  if (val >= 3.5) return 'good';
  if (val >= 2.5) return 'satisfactory';
  return 'bad';
};

const absenceLetter = (type?: string): string => {
  if (!type) return '?';
  const t = type.toLowerCase();
  if (t.includes('болезн')) return 'Б';
  if (t.includes('неуважит')) return 'Н';
  if (t.includes('уважит')) return 'У';
  if (t.includes('опоздан')) return 'О';
  return '?';
};

const absenceClass = (type?: string): string => {
  if (!type) return 'abs-other';
  const t = type.toLowerCase();
  if (t.includes('болезн')) return 'abs-sick';
  if (t.includes('неуважит')) return 'abs-invalid';
  if (t.includes('уважит')) return 'abs-valid';
  if (t.includes('опоздан')) return 'abs-late';
  return 'abs-other';
};

onMounted(async () => {
  try {
    await fetchAssignment();
    await Promise.all([fetchGrades(), fetchStudents(), fetchAbsences()]);
  } finally {
    isLoading.value = false;
  }
});
</script>

<style scoped>
.assignment-page { max-width: 1250px; margin: 0 auto; }
.top-bar { margin-bottom: 1rem; }
.back-btn { background: #e5e7eb; color: #1f2937; border: none; padding: 0.5rem 1rem; border-radius: 4px; cursor: pointer; }
.card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.05); }
.search-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
.search-bar input { padding: 0.5rem; border: 1px solid #d1d5db; border-radius: 4px; width: 250px; }
.journal-table { width: 100%; border-collapse: collapse; }
.journal-table th, .journal-table td { padding: 0.75rem; border-bottom: 1px solid #f1f5f9; vertical-align: top; text-align: left; }
.journal-table th { background: #f8fafc; }
.grades-list { display: flex; gap: 0.3rem; flex-wrap: wrap; }
.grade-badge { display: inline-block; width: 26px; height: 26px; line-height: 26px; text-align: center; border-radius: 50%; color: white; font-weight: bold; font-size: 0.85rem; }
.clickable-badge { cursor: pointer; transition: transform 0.15s; }
.clickable-badge:hover { transform: scale(1.15); }
.absence-badge { display: inline-block; width: 26px; height: 26px; line-height: 26px; text-align: center; border-radius: 4px; color: white; font-weight: bold; font-size: 0.8rem; }
.abs-sick { background: #2563eb; }
.abs-valid { background: #16a34a; }
.abs-invalid { background: #dc2626; }
.abs-late { background: #d97706; }
.abs-other { background: #64748b; }
.avg-badge { font-weight: bold; padding: 0.2rem 0.5rem; border-radius: 4px; }
.excellent { background: #16a34a; color: white; }
.good { background: #2563eb; color: white; }
.satisfactory { background: #d97706; color: white; }
.bad { background: #dc2626; color: white; }
.action-group { display: flex; flex-direction: column; gap: 0.5rem; }
.date-row { display: flex; align-items: center; gap: 0.5rem; font-size: 0.9rem; }
.date-row input { padding: 0.3rem 0.5rem; border: 1px solid #d1d5db; border-radius: 4px; }
.grade-form { display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; }
.grade-form input { padding: 0.35rem 0.5rem; border: 1px solid #d1d5db; border-radius: 4px; width: 140px; }
button { background: #3b82f6; color: white; border: none; padding: 0.4rem 0.8rem; border-radius: 4px; cursor: pointer; }
button:disabled { background: #d1d5db; cursor: not-allowed; }
.absence-btn { background: #f59e0b; }
.absence-btn:hover { background: #d97706; }
.pagination { display: flex; justify-content: center; align-items: center; gap: 1rem; margin-top: 1rem; }
.empty { text-align: center; color: #94a3b8; padding: 1.5rem 0; }
.muted { color: #94a3b8; font-size: 0.85rem; }
select { padding: 0.4rem; font-size: 0.9rem; border-radius: 4px; border: 1px solid #ccc; }

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}
.modal {
  background: white;
  padding: 1.5rem;
  border-radius: 8px;
  width: 100%;
  max-width: 420px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
}
.modal h3 { margin-top: 0; margin-bottom: 1rem; color: #1e293b; }
.modal-form { display: flex; flex-direction: column; gap: 0.75rem; }
.modal-form label { display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.9rem; color: #374151; }
.modal-form input, .modal-form select { padding: 0.45rem; border: 1px solid #d1d5db; border-radius: 4px; }
.modal-actions { display: flex; gap: 0.5rem; margin-top: 0.5rem; }
.delete-modal-btn { background: #ef4444; }
.delete-modal-btn:hover { background: #dc2626; }
.cancel-btn { background: #e5e7eb; color: #1f2937; }
</style>