<template>
  <div class="subject-page">
    <div class="top-bar">
      <button class="back-btn" @click="router.push('/student')">← Назад в кабинет</button>
    </div>

    <div v-if="isLoading" class="loading">Загрузка...</div>

    <template v-else>
      <h2>{{ subjectName || 'Предмет' }}</h2>

      <div class="stats-grid">
        <div class="stat-card">
          <span class="stat-value" :class="getGradeClass(Number(avg ?? 0))">{{ avg ?? '—' }}</span>
          <span class="stat-label">Средний балл</span>
        </div>
        <div class="stat-card">
          <span class="stat-value">{{ grades.length }}</span>
          <span class="stat-label">Оценок</span>
        </div>
        <div class="stat-card">
          <span class="stat-value">{{ totalWeight }}</span>
          <span class="stat-label">Общий вес</span>
        </div>
      </div>

      <div class="card">
        <h3>Все оценки по предмету</h3>
        <table class="grades-table" v-if="grades.length">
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
            <tr v-for="g in grades" :key="g.id">
              <td>{{ formatDate(g.lesson_date) }}</td>
              <td>
                <span :class="['grade-badge', getGradeClass(Number(g.value || 0))]">
                  {{ g.value }}
                </span>
              </td>
              <td>{{ g.grade_type }}</td>
              <td>{{ g.weight ?? 1 }}</td>
              <td>{{ g.comment || '—' }}</td>
            </tr>
          </tbody>
        </table>
        <div v-else class="empty">По этому предмету оценок пока нет</div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '@/api/axios';
import type { GradeItem, SubjectAverage } from '@/types/api';

const route = useRoute();
const router = useRouter();
const subjectIdParam = String(route.params.subjectId);

const isLoading = ref(true);
const subjectName = ref('');
const avg = ref<number | null>(null);
const grades = ref<GradeItem[]>([]);

const totalWeight = computed(() =>
  grades.value.reduce((sum, g) => sum + (g.weight ?? 1), 0),
);

const getGradeSubjectName = (g: GradeItem): string | undefined =>
  g.assignment?.subject?.name || g.subject?.name || g.teacherSubjectClass?.subject?.name;

const fetchData = async () => {
  try {
    const avgRes = await api.get<SubjectAverage[] | { subjects?: SubjectAverage[] }>('/grades/average');
    let subjects: SubjectAverage[] = [];
    if (Array.isArray(avgRes.data)) {
      const first = avgRes.data[0] as unknown as { subjects?: SubjectAverage[] } | undefined;
      subjects = first && Array.isArray(first.subjects) ? first.subjects : avgRes.data;
    } else if (avgRes.data && Array.isArray(avgRes.data.subjects)) {
      subjects = avgRes.data.subjects;
    }

    const decoded = decodeURIComponent(subjectIdParam);
    const found = subjects.find(
      (s) =>
        (s.subject_id !== undefined && String(s.subject_id) === subjectIdParam) ||
        s.subject_name === decoded,
    );

    if (found) {
      subjectName.value = found.subject_name;
      avg.value = found.average;
    } else {
      subjectName.value = decoded;
    }

    const gradesRes = await api.get<GradeItem[] | { items?: GradeItem[]; data?: GradeItem[] }>('/grades');
    let allGrades: GradeItem[] = [];
    if (Array.isArray(gradesRes.data)) allGrades = gradesRes.data;
    else allGrades = gradesRes.data.items || gradesRes.data.data || [];

    grades.value = allGrades.filter((g) => {
      const name = getGradeSubjectName(g);
      if (found) return name === found.subject_name;
      return name === decoded;
    });
  } catch (e: unknown) {
    console.error('Ошибка загрузки предмета:', e);
  } finally {
    isLoading.value = false;
  }
};

const formatDate = (dateString?: string) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  return Number.isNaN(date.getTime()) ? dateString : date.toLocaleDateString('ru-RU');
};

const getGradeClass = (val: number) => {
  if (!val) return 'bad';
  if (val >= 4.5) return 'excellent';
  if (val >= 3.5) return 'good';
  if (val >= 2.5) return 'satisfactory';
  return 'bad';
};

onMounted(fetchData);
</script>

<style scoped>
.subject-page { max-width: 900px; margin: 0 auto; }
.top-bar { margin-bottom: 1rem; }
.back-btn {
  background: #e5e7eb; color: #1f2937; border: none;
  padding: 0.5rem 1rem; border-radius: 4px; cursor: pointer;
}
.stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin-bottom: 1.5rem; }
.stat-card {
  background: white; padding: 1rem; border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05); text-align: center;
  display: flex; flex-direction: column;
}
.stat-value { font-size: 1.8rem; font-weight: bold; }
.stat-label { color: #64748b; font-size: 0.9rem; }
.card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.05); }
.grades-table { width: 100%; border-collapse: collapse; }
.grades-table th, .grades-table td { padding: 0.75rem; border-bottom: 1px solid #f1f5f9; text-align: left; }
.grades-table th { background: #f8fafc; color: #64748b; }
.grade-badge {
  display: inline-block; width: 30px; height: 30px; line-height: 30px;
  text-align: center; border-radius: 50%; color: white; font-weight: bold;
}
.excellent { background: #16a34a; color: white; padding: 0.2rem 0.5rem; border-radius: 4px; }
.good { background: #2563eb; color: white; padding: 0.2rem 0.5rem; border-radius: 4px; }
.satisfactory { background: #d97706; color: white; padding: 0.2rem 0.5rem; border-radius: 4px; }
.bad { background: #dc2626; color: white; padding: 0.2rem 0.5rem; border-radius: 4px; }
.empty { text-align: center; color: #94a3b8; padding: 2rem 0; }
</style>