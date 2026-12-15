<template>
  <div class="parent-dashboard">
    <h2>Кабинет родителя</h2>
    
    <div v-if="isLoading" class="loading">Загрузка данных...</div>
    
    <div v-else>
      <!-- Если у родителя нет детей -->
      <div v-if="children.length === 0" class="empty-state">
        У вас пока нет привязанных детей. Обратитесь к классному руководителю.
      </div>

      <!-- Если есть дети -->
      <div v-else class="children-section">
        <div class="child-selector">
          <label>Выберите ребенка: </label>
          <select v-model="selectedChildId" @change="fetchReport">
            <option v-for="child in children" :key="child.id" :value="child.student_id">
              {{ child.student?.user?.lastname }} {{ child.student?.user?.firstname }}
            </option>
          </select>
        </div>

        <!-- Отчет об успеваемости -->
        <div v-if="report" class="report-card">
          <h3>Отчет об успеваемости</h3>
          
          <table class="grades-table">
            <thead>
              <tr>
                <th>Предмет</th>
                <th>Средний балл</th>
                <th>Пропуски</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in report.subjects" :key="item.subject_name">
                <td>{{ item.subject_name }}</td>
                <td :class="getGradeClass(item.average)">{{ item.average }}</td>
                <td>{{ item.absences_count || 0 }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import api from '@/api/axios';

const isLoading = ref(true);
const children = ref<any[]>([]);
const selectedChildId = ref<number | null>(null);
const report = ref<any>(null);

// Получение списка детей
const fetchChildren = async () => {
  try {
    const response = await api.get('/parent-student/my-children');
    console.log('СПИСОК ДЕТЕЙ ОТ БЭКЕНДА:', JSON.stringify(response.data, null, 2));
    children.value = response.data;
    
    if (children.value.length > 0) {
      selectedChildId.value = children.value[0].student_id;
      await fetchReport();
    }
  } catch (error) {
    console.error('Ошибка при получении списка детей:', error);
  } finally {
    isLoading.value = false;
  }
};

// Получение отчета по выбранному ребенку
const fetchReport = async () => {
  if (!selectedChildId.value) return;
  try {
    const response = await api.get(`/reports/parent?student_id=${selectedChildId.value}`);
    report.value = response.data[0]; 
  } catch (error) {
    console.error('Ошибка при получении отчета:', error);
  }
};
// Цвет оценки
const getGradeClass = (avg: number) => {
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
  max-width: 900px;
  margin: 0 auto;
}

.child-selector {
  margin-bottom: 2rem;
  background: white;
  padding: 1rem;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

select {
  padding: 0.5rem;
  font-size: 1rem;
  border-radius: 4px;
  border: 1px solid #ccc;
}

.report-card {
  background: white;
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
}

.grades-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 1rem;
}

.grades-table th, .grades-table td {
  padding: 1rem;
  text-align: left;
  border-bottom: 1px solid #e5e7eb;
}

.grades-table th {
  background-color: #f9fafb;
  font-weight: 600;
  color: #374151;
}

.grade-excellent { color: #16a34a; font-weight: bold; }
.grade-good { color: #2563eb; font-weight: bold; }
.grade-satisfactory { color: #d97706; font-weight: bold; }
.grade-bad { color: #dc2626; font-weight: bold; }
</style>