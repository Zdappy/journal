<template>
  <div class="teacher-dashboard">
    <h2>Панель учителя</h2>

    <div v-if="isLoading" class="loading">Загрузка...</div>

    <div v-else>
      <!-- Выбор назначения (Класс + Предмет) -->
      <div class="controls">
        <label>Выберите класс и предмет:</label>
        <select v-model="selectedAssignmentId" @change="fetchStudents">
          <option value="" disabled>-- Выберите назначение --</option>
            <option v-for="assign in assignments" :key="assign.id" :value="assign.id">
              {{ assign.school_class?.name || assign.schoolClass?.name || assign.class?.name || 'Класс' }} — {{ assign.subject?.name }}
            </option>
        </select>
      </div>

      <!-- Таблица с учениками (появляется, если выбрано назначение) -->
      <div v-if="selectedAssignmentId && students.length > 0" class="journal-container">
        <h3>Ученики класса</h3>
        <table class="journal-table">
          <thead>
            <tr>
              <th>ФИО Ученика</th>
              <th>Действия (Выставить оценку)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="student in students" :key="student.id">
              <td>{{ student.user?.lastname }} {{ student.user?.firstname }}</td>
              <td>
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
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      
      <div v-else-if="selectedAssignmentId" class="empty-state">
        В этом классе пока нет учеников.
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue';
import api from '@/api/axios';

const isLoading = ref(true);
const assignments = ref<any[]>([]);
const students = ref<any[]>([]);
const selectedAssignmentId = ref<number | string>('');

// Объект для хранения введенных оценок для каждого ученика
const gradeForms = reactive<Record<number, { value: number | string, type: string }>>({});

// Получаем назначения (какие предметы и классы ведет учитель)
const fetchAssignments = async () => {
  try {
    const response = await api.get('/assignments/my');
    assignments.value = response.data;
  } catch (error) {
    console.error('Ошибка при загрузке назначений:', error);
  } finally {
    isLoading.value = false;
  }
};

// Получаем список учеников при выборе назначения
// Получаем список учеников при выборе назначения
// Получаем список учеников при выборе назначения
const fetchStudents = async () => {
  const assignment = assignments.value.find(a => a.id === selectedAssignmentId.value);
  if (!assignment) return;

  try {
    // Запрашиваем учеников конкретного класса
    const response = await api.get(`/students?class_id=${assignment.class_id}`);
    
    // Бэкенд возвращает { items: [...] }, поэтому берем именно items
    const studentsArray = response.data.items || [];
    students.value = studentsArray;
    
    // Очищаем старые данные форм
    Object.keys(gradeForms).forEach(key => delete gradeForms[Number(key)]);
    
    // Инициализируем формы для каждого ученика
    studentsArray.forEach((student: any) => {
      gradeForms[student.id] = { value: '', type: 'Ответ на уроке' };
    });
  } catch (error) {
    console.error('Ошибка при загрузке учеников:', error);
  }
};

// Валидация перед отправкой
const isValidGrade = (studentId: number) => {
  const val = Number(gradeForms[studentId]?.value);
  return val >= 1 && val <= 5;
};

// Отправка оценки на сервер
const submitGrade = async (studentId: number) => {
  const form = gradeForms[studentId];
  if (!isValidGrade(studentId)) return;

  try {
    await api.post('/grades', {
      student_id: studentId,
      assignment_id: Number(selectedAssignmentId.value),
      value: Number(form.value),
      lesson_date: new Date().toISOString().split('T')[0], // Сегодняшняя дата
      grade_type: form.type,
    });

    alert('Оценка успешно выставлена!');
    // Сбрасываем форму
    gradeForms[studentId].value = '';
  } catch (error: any) {
    console.error(error);
    alert(error.response?.data?.message || 'Ошибка при выставлении оценки');
  }
};

onMounted(() => {
  fetchAssignments();
});
</script>

<style scoped>
.teacher-dashboard {
  max-width: 1000px;
  margin: 0 auto;
}

.controls {
  background: white;
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
  margin-bottom: 2rem;
}

select {
  padding: 0.5rem;
  font-size: 1rem;
  border-radius: 4px;
  border: 1px solid #ccc;
  margin-left: 1rem;
}

.journal-container {
  background: white;
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
}

.journal-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 1rem;
}

.journal-table th, .journal-table td {
  padding: 1rem;
  text-align: left;
  border-bottom: 1px solid #e5e7eb;
}

.journal-table th {
  background-color: #f9fafb;
  font-weight: 600;
}

.grade-form {
  display: flex;
  gap: 0.5rem;
}

.grade-form select {
  margin-left: 0;
  padding: 0.25rem;
  font-size: 0.9rem;
}

button {
  background-color: #3b82f6;
  color: white;
  border: none;
  padding: 0.25rem 1rem;
  border-radius: 4px;
  cursor: pointer;
}

button:disabled {
  background-color: #d1d5db;
  cursor: not-allowed;
}

.empty-state {
  text-align: center;
  color: #6b7280;
  margin-top: 2rem;
}
</style>