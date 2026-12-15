import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue')
    },
    {
      path: '/teacher',
      name: 'teacher',
      component: () => import('../views/TeacherView.vue'),
      meta: { requiresAuth: true, role: 'Учитель' }
    },
    {
      path: '/student',
      name: 'student',
      component: () => import('../views/StudentView.vue'),
      meta: { requiresAuth: true, role: 'Ученик' }
    },
    {
      path: '/parent',
      name: 'parent',
      component: () => import('../views/ParentView.vue'),
      meta: { requiresAuth: true, role: 'Родитель' }
    },
    {
      path: '/403',
      name: 'forbidden',
      component: () => import('../views/Error403.vue')
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/Error404.vue')
    }
  ]
})

router.beforeEach((to, _from) => { // <- убрали next
  const authStore = useAuthStore();
  
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return '/login'; // <- теперь просто return
  } 
  
  if (to.meta.role && authStore.userRole !== to.meta.role) {
    return '/403'; // <- теперь просто return
  }
});

export default router