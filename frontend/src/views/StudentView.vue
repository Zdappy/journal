<template>
  <div class="student-dashboard">
    <h2>Личный кабинет ученика</h2>

    <div v-if="isLoading" class="loading">Загрузка данных...</div>

    <div v-else class="dashboard-grid">
      <!-- Блок 1: Средний балл по предметам -->
      <div class="card">
        <h3>Средний балл по предметам</h3>
        <div v-if="averageGrades.length === 0" class="empty">Оценок пока нет</div>
        <ul v-else class="subject-list">
          <li v-for="item in averageGrades" :key="item.subject_name" class="subject-item">
            <span class="subject-name">{{ item.subject_name }}</span>
            <span :class="['subject-avg', getGradeClass(item.average)]">
              {{ item.average }}
            </span>
          </li>
        </ul>
      </div>

      <!-- Блок 2: Сводка по пропускам -->
      <div class="card">
        <h3>Пропуски</h3>
        <div v-if="!absencesSummary" class="empty">Данных нет</div>
        <div v-else class="absences-stats">
          <div class="stat-box">
            <span class="stat-value">{{ absencesSummary.total || 0 }}</span>
            <span class="stat-label">Всего</span>
          </div>
          <div class="stat-box">
            <span class="stat-value">{{ absencesSummary.sick || 0 }}</span>
            <span class="stat-label">По болезни</span>
          </div>
          <div class="stat-box">
            <span class="stat-value">{{ absencesSummary.valid || 0 }}</span>
            <span class="stat-label">Уважительные</span>
          </div>
          <div class="stat-box">
            <span class="stat-value">{{ absencesSummary.invalid || 0 }}</span>
            <span class="stat-label">Неуважительные</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Блок 3: Последние оценки -->
    <div v-if="!isLoading" class="card recent-grades">
      <h3>Последние оценки</h3>
      <table class="grades-table">
        <thead>
          <tr>
            <th>Дата</th>
            <th>Предмет</th>
            <th>Оценка</th>
            <th>Тип</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="grade in recentGrades" :key="grade.id">
            <td>{{ formatDate(grade.lesson_date) }}</td>
              <td>{{ grade.assignment?.subject?.name || grade.subject?.name || grade.teacherSubjectClass?.subject?.name || 'Предмет' }}</td>
              <td>
                <span :class="['grade-badge', getGradeClass(grade.value)]">
                  {{ grade.value || grade.grade_value || '?' }}
                </span>
              </td>
            <td>{{ grade.grade_type }}</td>
          </tr>
          <tr v-if="recentGrades.length === 0">
            <td colspan="4" class="empty">Оценок пока нет</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import api from '@/api/axios';

const isLoading = ref(true);
const averageGrades = ref<any[]>([]);
const absencesSummary = ref<any>(null);
const recentGrades = ref<any[]>([]);

const fetchData = async () => {
  try {
    // 1. Средний балл
    const avgRes = await api.get('/grades/average');
    // Проверяем, не спрятан ли массив в items или data
    const avgData = avgRes.data.items || avgRes.data.data || avgRes.data;
    averageGrades.value = Array.isArray(avgData) ? avgData : [];

    // 2. Сводка по пропускам
    const absRes = await api.get('/absences/summary');
    absencesSummary.value = absRes.data;

    // 3. Список оценок
    const gradesRes = await api.get('/grades');
    console.log('ОЦЕНКИ УЧЕНИКА ОТ БЭКЕНДА:', gradesRes.data); // Посмотрим структуру в консоли
    
    const gradesData = gradesRes.data.items || gradesRes.data.data || gradesRes.data;
    recentGrades.value = Array.isArray(gradesData) ? gradesData : [];
    
  } catch (error) {
    console.error('Ошибка при загрузке данных ученика:', error);
  } finally {
    isLoading.value = false;
  }
};

const formatDate = (dateString: string) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  return isNaN(date.getTime()) ? dateString : date.toLocaleDateString('ru-RU');
};

const getGradeClass = (val: number) => {
  if (!val) return 'bad';
  if (val >= 4.5) return 'excellent';
  if (val >= 3.5) return 'good';
  if (val >= 2.5) return 'satisfactory';
  return 'bad';
};

onMounted(() => {
  fetchData();
});
</script>

<style scoped>
.student-dashboard {
  max-width: 1000px;
  margin: 0 auto;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
  margin-bottom: 1.5rem;
}

.card {
  background: white;
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

h3 {
  margin-top: 0;
  color: #1e293b;
  border-bottom: 2px solid #f1f5f9;
  padding-bottom: 0.5rem;
  margin-bottom: 1rem;
}

.subject-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.subject-item {
  display: flex;
  justify-content: space-between;
  padding: 0.75rem 0;
  border-bottom: 1px solid #f1f5f9;
}

.subject-item:last-child {
  border-bottom: none;
}

.subject-avg {
  font-weight: bold;
  padding: 0.2rem 0.6rem;
  border-radius: 4px;
}

.absences-stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.stat-box {
  background: #f8fafc;
  padding: 1rem;
  border-radius: 8px;
  text-align: center;
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: 2rem;
  font-weight: bold;
  color: #1e293b;
}

.stat-label {
  font-size: 0.875rem;
  color: #64748b;
}

.grades-table {
  width: 100%;
  border-collapse: collapse;
}

.grades-table th, .grades-table td {
  padding: 0.75rem;
  text-align: left;
  border-bottom: 1px solid #f1f5f9;
}

.grades-table th {
  background-color: #f8fafc;
  color: #64748b;
  font-weight: 600;
}

.grade-badge {
  display: inline-block;
  width: 30px;
  height: 30px;
  line-height: 30px;
  text-align: center;
  border-radius: 50%;
  font-weight: bold;
  color: white;
}

.excellent { background-color: #16a34a; }
.good { background-color: #2563eb; }
.satisfactory { background-color: #d97706; }
.bad { background-color: #dc2626; }

.empty {
  text-align: center;
  color: #94a3b8;
  padding: 2rem 0;
}
</style>