import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/login' },
    { path: '/login', name: 'login', component: () => import('../views/LoginView.vue') },
    {
      path: '/teacher',
      name: 'teacher',
      component: () => import('../views/TeacherView.vue'),
      meta: { requiresAuth: true, role: 'Учитель' },
    },
    {
      path: '/teacher/assignment/:assignmentId',
      name: 'teacher-assignment',
      component: () => import('../views/TeacherAssignmentView.vue'),
      meta: { requiresAuth: true, role: 'Учитель' },
    },
    {
      path: '/student',
      name: 'student',
      component: () => import('../views/StudentView.vue'),
      meta: { requiresAuth: true, role: 'Ученик' },
    },
    {
      path: '/student/subject/:subjectId',
      name: 'student-subject',
      component: () => import('../views/StudentSubjectView.vue'),
      meta: { requiresAuth: true, role: 'Ученик' },
    },
    {
      path: '/parent',
      name: 'parent',
      component: () => import('../views/ParentView.vue'),
      meta: { requiresAuth: true, role: 'Родитель' },
    },
    { path: '/403', name: 'forbidden', component: () => import('../views/Error403.vue') },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../views/Error404.vue') },
  ],
});

router.beforeEach(async (to, _from) => {
  const authStore = useAuthStore();

  if (authStore.token && !authStore.user) {
    await authStore.fetchProfile();
  }

  if (to.meta.requiresAuth && !authStore.isAuthenticated) return '/login';

  if (to.meta.role && authStore.userRole !== to.meta.role) return '/403';

  if (to.name === 'login' && authStore.isAuthenticated && authStore.userRole) {
    if (authStore.userRole === 'Учитель') return '/teacher';
    if (authStore.userRole === 'Ученик') return '/student';
    if (authStore.userRole === 'Родитель') return '/parent';
  }
});

export default router;