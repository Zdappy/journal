<template>
  <div class="teacher-dashboard">
    <h2>Панель учителя</h2>

    <div class="card import-section">
      <h4>Импорт оценок из Excel</h4>
      <p class="hint">
        Файл <code>.xlsx</code> должен содержать колонки:
        <strong>фамилия, имя, класс, предмет, дата, тип работы, оценка</strong>.
      </p>
      <div class="file-upload">
        <input type="file" accept=".xlsx, .xls" @change="handleFileUpload" ref="fileInput" />
        <button @click="uploadFile" :disabled="!selectedFile || isUploading">
          {{ isUploading ? 'Загрузка...' : 'Загрузить в журнал' }}
        </button>
      </div>
      <p v-if="uploadMessage" :class="uploadStatus === 'error' ? 'text-red' : 'text-green'">
        {{ uploadMessage }}
      </p>
    </div>

    <div class="card">
      <h4>Справочник предметов</h4>
      <form @submit.prevent="createSubject" class="inline-form">
        <input v-model.trim="newSubjectName" placeholder="Название предмета (мин. 3 символа)" />
        <input v-model.trim="newSubjectDesc" placeholder="Описание (необязательно)" />
        <button type="submit">Добавить предмет</button>
      </form>
      <p v-if="subjectError" class="text-red">{{ subjectError }}</p>
      <ul class="subject-list" v-if="subjects.length">
        <li v-for="sub in subjects" :key="sub.id">
          <span><strong>{{ sub.name }}</strong> — {{ sub.description || 'без описания' }}</span>
          <button class="delete-btn" @click="deleteSubject(sub.id)">Удалить</button>
        </li>
      </ul>
    </div>

    <div class="card">
      <h4>Мои классы и предметы</h4>
      <div v-if="assignments.length === 0" class="empty">Назначений пока нет</div>
      <ul v-else class="assignment-list">
        <li v-for="assign in assignments" :key="assign.id">
          <span>
            <strong>{{ assign.school_class?.name || assign.schoolClass?.name || assign.class?.name || 'Класс' }}</strong>
            — {{ assign.subject?.name }}
          </span>
          <button @click="openAssignment(assign.id)">Открыть журнал</button>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';
import api from '@/api/axios';
import type { Assignment, Subject } from '@/types/api';

const router = useRouter();
const assignments = ref<Assignment[]>([]);
const subjects = ref<Subject[]>([]);
const newSubjectName = ref('');
const newSubjectDesc = ref('');
const subjectError = ref('');

const fileInput = ref<HTMLInputElement | null>(null);
const selectedFile = ref<File | null>(null);
const isUploading = ref(false);
const uploadMessage = ref('');
const uploadStatus = ref<'success' | 'error' | ''>('');

const getErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const msg = (err.response?.data as { message?: string | string[] } | undefined)?.message;
    if (Array.isArray(msg)) return msg.join(', ');
    if (typeof msg === 'string') return msg;
  }
  return fallback;
};

const fetchAssignments = async () => {
  try {
    const res = await api.get<Assignment[]>('/assignments/my');
    assignments.value = res.data;
  } catch (e: unknown) {
    console.error('Ошибка загрузки назначений:', e);
  }
};

const fetchSubjects = async () => {
  try {
    const res = await api.get<Subject[] | { items?: Subject[] }>('/subjects?limit=50');
    subjects.value = Array.isArray(res.data) ? res.data : res.data.items || [];
  } catch (e: unknown) {
    console.error(e);
  }
};

const createSubject = async () => {
  subjectError.value = '';
  if (newSubjectName.value.length < 3) {
    subjectError.value = 'Название предмета должно содержать минимум 3 символа';
    return;
  }
  try {
    await api.post('/subjects', {
      name: newSubjectName.value,
      description: newSubjectDesc.value || undefined,
    });
    newSubjectName.value = '';
    newSubjectDesc.value = '';
    await fetchSubjects();
  } catch (e: unknown) {
    subjectError.value = getErrorMessage(e, 'Ошибка при создании предмета');
  }
};

const deleteSubject = async (id: number) => {
  try {
    await api.delete(`/subjects/${id}`);
    await fetchSubjects();
  } catch (e: unknown) {
    alert(getErrorMessage(e, 'Не удалось удалить предмет'));
  }
};

const openAssignment = (id: number) => {
  router.push({ name: 'teacher-assignment', params: { assignmentId: id } });
};

const handleFileUpload = (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  uploadMessage.value = '';
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    uploadStatus.value = 'error';
    uploadMessage.value = 'Размер файла не должен превышать 5 МБ.';
    selectedFile.value = null;
    return;
  }
  if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
    uploadStatus.value = 'error';
    uploadMessage.value = 'Неверный формат. Загрузите файл Excel (.xlsx, .xls).';
    selectedFile.value = null;
    return;
  }
  selectedFile.value = file;
  uploadStatus.value = 'success';
  uploadMessage.value = 'Файл выбран и готов к загрузке.';
};

const uploadFile = async () => {
  if (!selectedFile.value) return;
  isUploading.value = true;
  uploadMessage.value = '';
  const formData = new FormData();
  formData.append('file', selectedFile.value);

  try {
    await api.post('/import/grades?academic_year=2026', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    uploadStatus.value = 'success';
    uploadMessage.value = 'Оценки успешно импортированы!';
    selectedFile.value = null;
    if (fileInput.value) fileInput.value.value = '';
  } catch (error: unknown) {
    uploadStatus.value = 'error';
    uploadMessage.value = getErrorMessage(error, 'Ошибка при загрузке файла.');
  } finally {
    isUploading.value = false;
  }
};

onMounted(() => {
  fetchAssignments();
  fetchSubjects();
});
</script>

<style scoped>
.teacher-dashboard { max-width: 900px; margin: 0 auto; }
.card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.05); margin-bottom: 1.5rem; }
.inline-form { display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.75rem; }
.inline-form input { padding: 0.5rem; border: 1px solid #d1d5db; border-radius: 4px; }
.subject-list, .assignment-list { list-style: none; padding: 0; margin: 0; }
.subject-list li, .assignment-list li {
  display: flex; justify-content: space-between; align-items: center;
  padding: 0.5rem 0; border-bottom: 1px solid #f1f5f9;
}
.delete-btn { background: #ef4444; color: white; border: none; padding: 0.25rem 0.75rem; border-radius: 4px; cursor: pointer; }
button { background: #3b82f6; color: white; border: none; padding: 0.4rem 0.9rem; border-radius: 4px; cursor: pointer; }
button:disabled { background: #d1d5db; cursor: not-allowed; }
.text-green { color: #16a34a; font-size: 0.9rem; margin-top: 0.5rem; }
.text-red { color: #dc2626; font-size: 0.9rem; margin-top: 0.5rem; }
.empty { text-align: center; color: #94a3b8; padding: 1.5rem 0; }
.hint {
  margin: 0 0 0.75rem 0;
  color: #64748b;
  font-size: 0.9rem;
}
.hint code {
  background: #f1f5f9;
  padding: 0.1rem 0.3rem;
  border-radius: 3px;
}
</style>